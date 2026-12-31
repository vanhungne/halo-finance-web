import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Loader2 } from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import {
  cancelCheckoutOrder,
  createCheckoutOrder,
  getCheckout,
  getCheckoutOrder,
  openCheckoutSession,
  quoteCheckout,
  serverClock,
} from "../../services/billing/checkoutApi.js";
import {
  effectiveSessionExpiry,
  formatCountdown,
  formatDate,
  formatDateTime,
  formatMoney,
  orderKeys,
  periodLabel,
  readHandoffCode,
  safeQrUrl,
  secondsUntil,
  stillMissing,
} from "../../services/billing/checkoutFormat.mjs";
import "../../styles/landingTheme.css";

// Buying a plan (/checkout). The app's "Nâng cấp" button opens this page with a one-time code in the fragment (#c=…), which the
// page exchanges once for a 30-minute session and removes from the address bar. The session token lives in memory only: reloading
// the page needs a new link from the app. Prices, vouchers and what a purchase does are always computed by the server; the page
// shows the SePay transfer and waits for the payment, then sends the customer back to the app.

const APP_RESULT_URL = "trolytaichinh://billing/result";
const POLL_MS = 4000;
// An expired order is still paid by money that arrives late, so it is watched too, less often.
const LATE_POLL_MS = 15_000;

function newKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Error details are written by the server with PascalCase member names.
function camelize(value) {
  if (Array.isArray(value)) return value.map(camelize);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key.charAt(0).toLowerCase() + key.slice(1), camelize(inner)]));
}

function useHeadMeta(name, content) {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = name;
    meta.content = content;
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [name, content]);
}

function useNow(active) {
  const read = () => Date.now() + (serverClock.skew ?? 0);
  const [now, setNow] = useState(read);
  useEffect(() => {
    if (!active) return undefined;
    setNow(read());
    const timer = setInterval(() => setNow(read()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

function Row({ label, children, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#dfe5ef] py-3 last:border-b-0">
      <span className="text-[15px] text-[#475467]">{label}</span>
      <span className={`text-right tabular-nums ${strong ? "text-lg font-semibold text-[#0f172a]" : "text-[15px] text-[#0f172a]"}`}>{children}</span>
    </div>
  );
}

function CopyRow({ label, value, display, isEnglish, emphasis = false }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#dfe5ef] py-2 last:border-b-0">
      <div className="min-w-0">
        <div className="text-[13px] text-[#475467]">{label}</div>
        <div className={`break-all tabular-nums ${emphasis ? "text-lg font-semibold text-[#2845ed]" : "text-[15px] font-medium text-[#0f172a]"}`}>{display ?? value}</div>
      </div>
      <button
        type="button"
        onClick={copy}
        className="grid h-11 w-11 shrink-0 place-items-center text-[#475467] hover:text-[#0f172a] focus-visible:outline-2 focus-visible:outline-[#2845ed]"
        aria-label={copied ? (isEnglish ? "Copied" : "Đã chép") : (isEnglish ? `Copy ${label}` : `Chép ${label}`)}
      >
        {copied ? <Check className="h-5 w-5 text-emerald-600" aria-hidden /> : <Copy className="h-5 w-5" aria-hidden />}
      </button>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="border-b border-[#dfe5ef] px-4 py-5 sm:px-6">
      {title && <h2 className="mb-3 text-[17px] font-semibold text-[#0f172a]">{title}</h2>}
      {children}
    </section>
  );
}

function Message({ title, children }) {
  return (
    <Section>
      <h1 className="text-[22px] font-semibold text-[#0f172a]">{title}</h1>
      <div className="mt-2 text-[15.5px] leading-relaxed text-[#475467]">{children}</div>
    </Section>
  );
}

export default function CheckoutPage() {
  const { isEnglish } = useLanguage();
  const t = useCallback((vi, en) => (isEnglish ? en : vi), [isEnglish]);
  const language = useRef(isEnglish);
  useEffect(() => { language.current = isEnglish; }, [isEnglish]);

  const [phase, setPhase] = useState("opening"); // opening | no-link | failed | ready
  const [failure, setFailure] = useState("");
  const [token, setToken] = useState(null);
  const [page, setPage] = useState(null);
  const [sessionLost, setSessionLost] = useState(false);
  const [planId, setPlanId] = useState("");
  const [periodDays, setPeriodDays] = useState(0);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucher, setVoucher] = useState("");
  const [voucherNote, setVoucherNote] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [quoteTry, setQuoteTry] = useState(0);
  const [pollTrouble, setPollTrouble] = useState(false);
  const [keys] = useState(() => orderKeys(newKey));
  const quoteRun = useRef(0);
  const appOpened = useRef(false);
  const started = useRef(false);

  useHeadMeta("robots", "noindex, nofollow");
  useHeadMeta("referrer", "no-referrer");
  useEffect(() => {
    document.title = isEnglish ? "Buy a plan | Trợ Lý Tài Chính" : "Mua gói | Trợ Lý Tài Chính";
  }, [isEnglish]);

  const lose = useCallback((error) => {
    if (error?.status === 401) {
      setSessionLost(true);
      return true;
    }
    return false;
  }, []);

  const load = useCallback(async (session) => {
    const data = await getCheckout(session, language.current);
    setPage(data);
    const chosen = data.plans.find((p) => p.id === data.selectedPlanId) ?? data.plans[0];
    if (chosen) {
      setPlanId(chosen.id);
      const price = chosen.prices.find((p) => p.periodDays === data.selectedPeriodDays) ?? chosen.prices[0];
      setPeriodDays(price?.periodDays ?? 0);
    }
    if (data.pendingOrder) setOrder(data.pendingOrder);
    setPhase("ready");
  }, []);

  // A session opened but the page did not load (a network failure): load again with the same session.
  const reload = async () => {
    setPhase("opening");
    try {
      await load(token);
    } catch (error) {
      setFailure(error.message);
      setPhase("failed");
    }
  };

  // The code is used once: it leaves the address bar (and the history entry) before anything else happens.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = readHandoffCode(window.location.hash);
    window.history.replaceState(null, "", window.location.pathname);
    if (!code) {
      setPhase("no-link");
      return;
    }
    (async () => {
      try {
        const opened = await openCheckoutSession(code, language.current);
        setToken(opened.token);
        await load(opened.token);
      } catch (error) {
        setFailure(error.message);
        setPhase("failed");
      }
    })();
  }, [load]);

  const plan = page?.plans.find((p) => p.id === planId) ?? null;

  // Reads the page again: the session lasts longer once an order is open, and the plan held changes once it is paid.
  const refresh = useCallback(async () => {
    try {
      setPage(await getCheckout(token, language.current));
    } catch (error) {
      lose(error);
    }
  }, [token, lose]);

  // A new quote whenever the choice changes; only the latest answer counts.
  useEffect(() => {
    if (phase !== "ready" || order || sessionLost || !planId || !periodDays) return;
    const run = ++quoteRun.current;
    setQuoting(true);
    setQuoteError("");
    quoteCheckout(token, { planId, periodDays, voucherCode: voucher }, language.current)
      .then((data) => {
        if (run === quoteRun.current) setQuote(data);
      })
      .catch((error) => {
        if (run !== quoteRun.current || lose(error)) return;
        if (voucher && error.code?.startsWith("BILLING_VOUCHER_")) {
          // The code does not fit this choice: drop it and price without it.
          setVoucherNote(error.message);
          setVoucher("");
          return;
        }
        setQuote(null);
        setQuoteError(error.message);
      })
      .finally(() => {
        if (run === quoteRun.current) setQuoting(false);
      });
  }, [phase, order, sessionLost, token, planId, periodDays, voucher, lose, quoteTry]);

  const now = useNow(phase === "ready");
  const sessionExpiresAtRef = useRef(null);
  useEffect(() => { sessionExpiresAtRef.current = page?.sessionExpiresAt ?? null; }, [page?.sessionExpiresAt]);
  const effectiveExpiresAt = page ? effectiveSessionExpiry(page.sessionExpiresAt, order) : null;
  const sessionLeft = page ? secondsUntil(effectiveExpiresAt, now) : 0;
  // The server decides when a session is over; the countdown only says so first when this device is known to agree on the time.
  const lost = sessionLost || (phase === "ready" && page !== null && sessionLeft === 0 && serverClock.skew !== null);

  // Waiting for the transfer: the order is read again every few seconds until it is no longer pending or the session genuinely ended.
  const waitingFor = (order?.status === "pending" || order?.status === "expired") && !lost ? order.code : null;
  const waitMs = order?.status === "expired" ? LATE_POLL_MS : POLL_MS;
  useEffect(() => {
    if (!waitingFor) return undefined;
    const timer = setInterval(async () => {
      try {
        const latest = await getCheckoutOrder(token, waitingFor, language.current);
        setSessionLost(false);
        setOrder(latest);
        setPollTrouble(false);
        const pageExp = sessionExpiresAtRef.current ? Date.parse(sessionExpiresAtRef.current) : NaN;
        const ordExp = latest?.expiresAt ? Date.parse(latest.expiresAt) : NaN;
        if (!Number.isNaN(ordExp) && (Number.isNaN(pageExp) || pageExp < ordExp)) void refresh();
      } catch (error) {
        if (!lose(error)) setPollTrouble(true);
      }
    }, waitMs);
    return () => clearInterval(timer);
  }, [waitingFor, waitMs, token, lose, refresh]);

  useEffect(() => {
    if (order?.status !== "paid" || appOpened.current) return undefined;
    appOpened.current = true;
    refresh();
    const timer = setTimeout(() => { window.location.href = APP_RESULT_URL; }, 1500);
    return () => clearTimeout(timer);
  }, [order?.status, refresh]);

  const choosePlan = (id) => {
    const next = page.plans.find((p) => p.id === id);
    setPlanId(id);
    if (next && !next.prices.some((p) => p.periodDays === periodDays)) setPeriodDays(next.prices[0]?.periodDays ?? 0);
    setNotice("");
  };

  // The quote above prices with the code; a code that does not fit is dropped there with the server's reason.
  const applyVoucher = (event) => {
    event.preventDefault();
    const code = voucherInput.trim();
    setVoucherNote("");
    setNotice("");
    if (code) setVoucher(code);
  };

  const removeVoucher = () => {
    setVoucher("");
    setVoucherInput("");
    setVoucherNote("");
  };

  const submit = async () => {
    if (!quote || busy) return;
    const key = keys.keyFor([planId, periodDays, voucher, quote.amount].join("|"));
    setBusy(true);
    setNotice("");
    try {
      setOrder(await createCheckoutOrder(token, { planId, periodDays, voucherCode: voucher, expectedAmount: quote.amount }, key, isEnglish));
      refresh();
    } catch (error) {
      if (lose(error)) return;
      if (error.code === "BILLING_PRICE_CHANGED" && error.details?.quote) {
        setQuote(camelize(error.details.quote));
        setNotice(t("Giá vừa thay đổi. Hãy xem lại số tiền rồi bấm lại.", "The price has just changed. Check the amount and tap again."));
      } else {
        setNotice(error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!order || busy) return;
    setBusy(true);
    try {
      const result = await cancelCheckoutOrder(token, order.code, isEnglish);
      if (result.status === "cancelled") {
        keys.forget();
        setOrder(null);
        setQuote(null);
      } else {
        setOrder(result);
      }
    } catch (error) {
      if (!lose(error)) setNotice(error.message);
    } finally {
      setBusy(false);
    }
  };

  const startOver = () => {
    keys.forget();
    setOrder(null);
    setQuote(null);
    setNotice("");
  };

  const statusLabel = (status) => ({
    free: t("Miễn phí", "Free"),
    trial: t("Đang dùng thử", "Trial"),
    paid: t("Đã mua", "Paid"),
    granted: t("Được tặng", "Granted"),
    needs_plan: t("Chưa có gói", "No plan"),
    free_unlimited: t("Miễn phí", "Free"),
  }[status] ?? status);

  const placementText = (q) => {
    const start = formatDateTime(q.startsAt, isEnglish);
    const end = formatDateTime(q.endsAt, isEnglish);
    switch (q.placement) {
      case "upgrade":
        return q.creditDays > 0
          ? t(`Nâng cấp ngay khi tiền về. Phần đã trả chưa dùng của gói hiện tại được đổi thành ${q.creditDays} ngày cộng thêm: dùng đến ${end}.`,
            `Upgrades as soon as the money arrives. The paid, unused part of your current plan becomes ${q.creditDays} extra days: until ${end}.`)
          : t(`Nâng cấp ngay khi tiền về, dùng đến ${end}.`, `Upgrades as soon as the money arrives, until ${end}.`);
      case "renew":
        return t(`Gia hạn nối tiếp gói hiện tại: từ ${start} đến ${end}.`, `Extends your current plan: from ${start} to ${end}.`);
      case "downgrade":
        return t(`Gói mới bắt đầu khi gói hiện tại hết hạn: từ ${start} đến ${end}.`, `Starts when your current plan ends: from ${start} to ${end}.`);
      default:
        return secondsUntil(q.startsAt, now) > 120
          ? t(`Gói bắt đầu từ ${start} đến ${end}.`, `The plan runs from ${start} to ${end}.`)
          : t(`Gói bắt đầu khi tiền về và dùng đến khoảng ${end}.`, `The plan starts when the money arrives and runs until about ${end}.`);
    }
  };

  const shell = (content) => (
    <div className="landing-page flex min-h-screen flex-col bg-white text-[#0f172a]">
      <header className="border-b border-[#dfe5ef]">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4 sm:px-6">
          <span className="text-[16px] font-semibold">Trợ Lý Tài Chính</span>
          <span className="text-[14px] text-[#475467]">{t("Mua gói", "Buy a plan")}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1">{content}</main>
      <footer className="border-t border-[#dfe5ef]">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap gap-x-5 gap-y-1 px-4 py-4 text-[14px] text-[#475467] sm:px-6">
          <Link to="/terms" className="hover:text-[#0f172a]">{t("Điều khoản", "Terms")}</Link>
          <Link to="/privacy" className="hover:text-[#0f172a]">{t("Quyền riêng tư", "Privacy")}</Link>
          <a href="mailto:hotro.trolytaichinh@gmail.com" className="hover:text-[#0f172a]">{t("Hỗ trợ", "Support")}</a>
        </div>
      </footer>
    </div>
  );

  if (phase === "opening") {
    return shell(
      <Section>
        <p className="flex items-center gap-2 text-[15.5px] text-[#475467]" role="status">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t("Đang mở trang thanh toán…", "Opening the checkout…")}
        </p>
      </Section>,
    );
  }
  if (phase === "no-link") {
    return shell(
      <Message title={t("Mở từ ứng dụng", "Open from the app")}>
        {t("Trang này chỉ mở được từ nút Nâng cấp trong ứng dụng Trợ Lý Tài Chính. Hãy quay lại ứng dụng và bấm Nâng cấp.",
          "This page opens only from the Upgrade button in the Trợ Lý Tài Chính app. Go back to the app and tap Upgrade.")}
      </Message>,
    );
  }
  if (phase === "failed") {
    return shell(
      <Message title={t("Không mở được trang thanh toán", "The checkout could not be opened")}>
        <p>{failure}</p>
        {token ? (
          <button type="button" onClick={reload} className="mt-4 h-11 bg-[#2845ed] px-5 text-[15px] font-semibold text-white hover:bg-[#1f38c9]">
            {t("Thử lại", "Try again")}
          </button>
        ) : (
          <p className="mt-2">{t("Liên kết chỉ dùng được một lần và trong vài phút. Hãy bấm Nâng cấp lại trong ứng dụng.",
            "A link works once and for a few minutes. Tap Upgrade in the app again.")}</p>
        )}
      </Message>,
    );
  }

  const orderLeft = order ? secondsUntil(order.expiresAt, now) : 0;
  const missing = order && order.status !== "paid" ? stillMissing(order.amount, order.received) : null;
  const partPaid = missing !== null && (
    <p className="my-3 border-l-2 border-amber-600 pl-3 text-[15px] leading-relaxed text-amber-800" role="status">
      {missing === "0"
        ? t(`Đã nhận ${formatMoney(order.received)}. Đơn này cần cửa hàng kiểm tra trước khi kích hoạt; bạn không cần chuyển thêm. Hãy liên hệ hỗ trợ kèm mã đơn ${order.code}.`,
          `${formatMoney(order.received, true)} has arrived. This order needs a check before it is activated; do not send more. Contact support with order ${order.code}.`)
        : t(`Đã nhận ${formatMoney(order.received)}, còn thiếu ${formatMoney(missing)}. Chuyển nốt phần còn thiếu với cùng nội dung ${order.code} là gói tự kích hoạt.`,
          `${formatMoney(order.received, true)} has arrived, ${formatMoney(missing, true)} is missing. Send the rest with the same content ${order.code} and the plan activates by itself.`)}
    </p>
  );
  const qr = order?.transfer ? safeQrUrl(order.transfer.qrImageUrl) : null;

  return shell(
    <>
      <Section>
        <div className="text-[14px] text-[#475467]">{t("Mua gói cho", "Buying for")}</div>
        <h1 className="mt-0.5 text-[22px] font-semibold leading-snug">{page.subjectName}</h1>
        <div className="mt-3">
          <Row label={t("Đang dùng", "Current plan")}>
            {page.plan?.name ?? "—"} · {statusLabel(page.status)}
          </Row>
          {page.periodEndsAt && <Row label={t("Hết hạn", "Ends")}>{formatDate(page.periodEndsAt, isEnglish)}</Row>}
        </div>
        {!lost && !order && sessionLeft > 0 && (
          <p className="mt-3 text-[13px] text-[#475467]">
            {t(`Phiên thanh toán còn ${formatCountdown(sessionLeft)}.`, `This checkout session ends in ${formatCountdown(sessionLeft)}.`)}
          </p>
        )}
      </Section>

      {lost && (
        <Message title={t("Phiên thanh toán đã hết hạn", "The checkout session has ended")}>
          {order?.status === "pending"
            ? t("Nếu bạn đã chuyển khoản đúng nội dung, gói vẫn được kích hoạt khi tiền về. Hãy xem lại trong ứng dụng.",
              "If you transferred with the right content, the plan is still activated when the money arrives. Check in the app.")
            : t("Hãy bấm Nâng cấp lại trong ứng dụng để mở phiên mới.", "Tap Upgrade in the app again to open a new session.")}
        </Message>
      )}

      {!lost && order?.status === "paid" && (
        <Section>
          <h2 className="text-[22px] font-semibold text-emerald-700">{t("Đã kích hoạt gói", "Plan activated")}</h2>
          <div className="mt-3">
            <Row label={t("Gói", "Plan")}>{order.planName}</Row>
            {order.periodStartsAt && <Row label={t("Từ", "From")}>{formatDateTime(order.periodStartsAt, isEnglish)}</Row>}
            {order.periodEndsAt && <Row label={t("Đến", "Until")}>{formatDateTime(order.periodEndsAt, isEnglish)}</Row>}
            <Row label={t("Đã thanh toán", "Paid")} strong>{formatMoney(order.amount, isEnglish)}</Row>
          </div>
          <a href={APP_RESULT_URL} className="mt-5 flex h-12 w-full items-center justify-center bg-[#2845ed] text-[16px] font-semibold text-white hover:bg-[#1f38c9]">
            {t("Quay lại ứng dụng", "Back to the app")}
          </a>
        </Section>
      )}

      {!lost && order?.status === "pending" && (
        <Section title={t("Chuyển khoản để thanh toán", "Pay by bank transfer")}>
          {partPaid}
          {missing !== "0" && (order.transfer ? (
            <>
              <p className="text-[15px] leading-relaxed text-[#475467]">
                {t("Quét mã bằng ứng dụng ngân hàng, hoặc chuyển khoản đúng số tiền và nội dung dưới đây. Gói tự kích hoạt khi tiền về.",
                  "Scan the code with your banking app, or transfer exactly the amount and content below. The plan activates when the money arrives.")}
              </p>
              {qr && (
                <img
                  src={qr}
                  alt={t("Mã QR chuyển khoản", "Transfer QR code")}
                  referrerPolicy="no-referrer"
                  className="mx-auto my-4 h-64 w-64 border border-[#dfe5ef] bg-white object-contain"
                />
              )}
              {qr && (
                <p className="mb-3 text-center text-[13px] text-[#475467] sm:hidden">
                  {t("Đang mở trên điện thoại? Nhấn giữ mã QR để lưu ảnh, rồi chọn ảnh đó trong ứng dụng ngân hàng.",
                    "On your phone? Press and hold the QR code to save it, then pick that image in your banking app.")}
                </p>
              )}
              <div className="border-t border-[#dfe5ef]">
                <CopyRow label={t("Số tiền", "Amount")} value={order.transfer.amount} display={formatMoney(order.transfer.amount, isEnglish)} isEnglish={isEnglish} emphasis />
                <CopyRow label={t("Nội dung chuyển khoản", "Transfer content")} value={order.transfer.content} isEnglish={isEnglish} emphasis />
                <CopyRow label={t("Số tài khoản", "Account number")} value={order.transfer.accountNumber} isEnglish={isEnglish} />
                <CopyRow label={t("Chủ tài khoản", "Account holder")} value={order.transfer.accountName} isEnglish={isEnglish} />
                <CopyRow label={t("Ngân hàng", "Bank")} value={order.transfer.bankCode} isEnglish={isEnglish} />
              </div>
              <p className="mt-4 flex items-center gap-2 text-[15px] text-[#0f172a]" role="status" aria-live="polite">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {orderLeft > 0
                  ? t(`Đang chờ tiền về · đơn còn ${formatCountdown(orderLeft)}`, `Waiting for the money · order open for ${formatCountdown(orderLeft)}`)
                  : t("Đơn đã hết giờ. Nếu bạn vừa chuyển khoản, hãy chờ thêm ít phút.", "The order has run out of time. If you have just transferred, wait a few minutes.")}
              </p>
              {pollTrouble && (
                <p className="mt-1 text-[13px] text-amber-700" role="status">
                  {t("Mất kết nối, đang thử lại… Khoản chuyển vẫn được ghi nhận khi tiền về.", "Connection lost, retrying… The transfer is still recorded when the money arrives.")}
                </p>
              )}
              <p className="mt-1 text-[13px] text-[#475467]">
                {t("Nhập đúng nội dung để hệ thống nhận ra khoản chuyển. Nếu tiền về sau khi đơn hết hạn, gói vẫn được kích hoạt.",
                  "Use the exact content so the transfer is recognised. Money arriving after the order expires still activates the plan.")}
              </p>
            </>
          ) : (
            <p className="text-[15px] text-[#475467]">{t("Thanh toán đang tạm ngừng. Hãy thử lại sau.", "Payment is unavailable right now. Try again later.")}</p>
          ))}
          {missing === "0" && pollTrouble && (
            <p className="mt-1 text-[13px] text-amber-700" role="status">
              {t("Mất kết nối, đang thử lại… Khoản chuyển vẫn được ghi nhận khi tiền về.", "Connection lost, retrying… The transfer is still recorded when the money arrives.")}
            </p>
          )}
          <div className="mt-4">
            <Row label={t("Gói", "Plan")}>{order.planName} · {periodLabel(order.periodDays, isEnglish)}</Row>
            {order.discount !== "0" && <Row label={t("Giảm giá", "Discount")}>−{formatMoney(order.discount, isEnglish)}</Row>}
            <Row label={t("Mã đơn", "Order")}>{order.code}</Row>
          </div>
          <button type="button" onClick={cancel} disabled={busy}
            className="mt-4 h-11 text-[15px] font-medium text-[#475467] underline underline-offset-4 hover:text-[#0f172a] disabled:opacity-50">
            {t("Huỷ đơn để chọn lại", "Cancel the order to choose again")}
          </button>
          {notice && <p className="mt-2 text-[14px] text-red-700" role="alert">{notice}</p>}
        </Section>
      )}

      {!lost && order && (order.status === "expired" || order.status === "cancelled") && (
        <Section>
          <h2 className="text-[17px] font-semibold">
            {order.status === "expired" ? t("Đơn đã hết hạn", "The order has expired") : t("Đơn đã huỷ", "The order was cancelled")}
          </h2>
          {partPaid}
          <p className="mt-2 text-[15px] leading-relaxed text-[#475467]">
            {t("Nếu bạn đã chuyển khoản đúng nội dung, gói vẫn được kích hoạt khi tiền về.",
              "If you already transferred with the right content, the plan is still activated when the money arrives.")}
          </p>
          <button type="button" onClick={startOver} className="mt-4 h-11 bg-[#2845ed] px-5 text-[15px] font-semibold text-white hover:bg-[#1f38c9]">
            {t("Tạo đơn mới", "Start a new order")}
          </button>
        </Section>
      )}

      {!lost && !order && (
        <>
          <Section title={t("Chọn gói", "Choose a plan")}>
            {page.plans.length === 0 ? (
              <p className="text-[15px] text-[#475467]">{t("Hiện chưa có gói nào để mua.", "There is no plan on sale right now.")}</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[14px] text-[#475467]">{t("Gói", "Plan")}</span>
                  <select value={planId} onChange={(e) => choosePlan(e.target.value)}
                    className="mt-1 h-11 w-full border border-[#dfe5ef] bg-white px-3 text-[16px] focus-visible:outline-2 focus-visible:outline-[#2845ed]">
                    {page.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[14px] text-[#475467]">{t("Kỳ hạn", "Period")}</span>
                  <select value={periodDays} onChange={(e) => { setPeriodDays(Number(e.target.value)); setNotice(""); }}
                    className="mt-1 h-11 w-full border border-[#dfe5ef] bg-white px-3 text-[16px] focus-visible:outline-2 focus-visible:outline-[#2845ed]">
                    {(plan?.prices ?? []).map((p) => (
                      <option key={p.periodDays} value={p.periodDays}>{periodLabel(p.periodDays, isEnglish)} — {formatMoney(p.amount, isEnglish)}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {plan?.description && <p className="mt-3 text-[15px] leading-relaxed text-[#475467]">{plan.description}</p>}
            {plan && (
              <ul className="mt-3 border-t border-[#dfe5ef]">
                {plan.features.filter((f) => f.type === "limit" || f.enabled).map((f) => (
                  <li key={f.key} className="flex justify-between gap-4 border-b border-[#dfe5ef] py-2 text-[15px]">
                    <span className="text-[#475467]">{f.name}</span>
                    <span className="tabular-nums">
                      {f.type === "limit" ? (f.limit == null ? t("Không giới hạn", "Unlimited") : `${f.limit}${f.daily ? t("/ngày", "/day") : ""}`) : t("Có", "Yes")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("Mã giảm giá", "Voucher")}>
            {voucher ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[15px]">
                  {t("Đang áp dụng mã", "Applied")} <strong className="tabular-nums">…{quote?.voucher?.hint ?? ""}</strong>
                </span>
                <button type="button" onClick={removeVoucher} className="h-11 text-[15px] text-[#475467] underline underline-offset-4 hover:text-[#0f172a]">
                  {t("Bỏ mã", "Remove")}
                </button>
              </div>
            ) : (
              <form onSubmit={applyVoucher} className="flex gap-2">
                <label className="sr-only" htmlFor="voucher">{t("Mã giảm giá", "Voucher code")}</label>
                <input id="voucher" value={voucherInput} onChange={(e) => setVoucherInput(e.target.value)} autoComplete="off" autoCapitalize="characters"
                  spellCheck={false} maxLength={40} placeholder={t("Nhập mã nếu có", "Enter a code if you have one")}
                  className="h-11 min-w-0 flex-1 border border-[#dfe5ef] px-3 text-[16px] uppercase focus-visible:outline-2 focus-visible:outline-[#2845ed]" />
                <button type="submit" disabled={!voucherInput.trim() || quoting}
                  className="h-11 shrink-0 border border-[#0f172a] px-4 text-[15px] font-medium hover:bg-slate-50 disabled:opacity-50">
                  {t("Áp dụng", "Apply")}
                </button>
              </form>
            )}
            {voucherNote && <p className="mt-2 text-[14px] text-red-700" role="alert">{voucherNote}</p>}
          </Section>

          <Section title={t("Thanh toán", "Payment")}>
            {quoteError && (
              <div role="alert">
                <p className="text-[14px] text-red-700">{quoteError}</p>
                <button type="button" onClick={() => setQuoteTry((n) => n + 1)} disabled={quoting}
                  className="mt-2 h-11 text-[15px] font-medium text-[#2845ed] underline underline-offset-4 disabled:opacity-50">
                  {t("Tính lại giá", "Price again")}
                </button>
              </div>
            )}
            {!quote && quoting && (
              <p className="flex items-center gap-2 text-[15px] text-[#475467]" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t("Đang tính giá…", "Pricing…")}
              </p>
            )}
            {quote && (
              <div aria-busy={quoting}>
                <Row label={t("Giá gói", "List price")}>{formatMoney(quote.listPrice, isEnglish)}</Row>
                {quote.discount !== "0" && <Row label={t("Giảm giá", "Discount")}>−{formatMoney(quote.discount, isEnglish)}</Row>}
                <Row label={t("Cần thanh toán", "To pay")} strong>{formatMoney(quote.amount, isEnglish)}</Row>
                <p className="mt-3 text-[15px] leading-relaxed text-[#475467]">{placementText(quote)}</p>
                {notice && <p className="mt-2 text-[14px] text-red-700" role="alert">{notice}</p>}
                <button type="button" onClick={submit} disabled={busy || quoting}
                  className="mt-5 flex h-12 w-full items-center justify-center gap-2 bg-[#2845ed] text-[16px] font-semibold text-white hover:bg-[#1f38c9] disabled:opacity-60">
                  {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
                  {quote.amount === "0"
                    ? t("Kích hoạt miễn phí", "Activate for free")
                    : t(`Tạo mã QR thanh toán ${formatMoney(quote.amount, isEnglish)}`, `Create the payment QR · ${formatMoney(quote.amount, isEnglish)}`)}
                </button>
              </div>
            )}
          </Section>
        </>
      )}
    </>,
  );
}
