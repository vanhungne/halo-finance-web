import { useState } from "react";
import { motion as Motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  BadgePercent,
  Check,
  ClipboardPaste,
  ExternalLink,
  Flame,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TicketPercent,
  Zap,
} from "lucide-react";
import images from "../../assets/image";
import { useLanguage } from "../../contexts/LanguageContext";

const SHOPPING_URL = "https://trolymuasam.vn/?utm_source=trolytaichinh&utm_medium=home_showcase";
const SHOPPING_DEALS_URL = "https://trolymuasam.vn/deals?utm_source=trolytaichinh&utm_medium=home_deals";

const SAMPLE_CATEGORIES = [
  {
    id: "mall",
    tabVi: "Mỹ phẩm Mall",
    tabEn: "Beauty Mall",
    productVi: "Kem chống nắng La Roche-Posay Anthelios 50ml",
    productEn: "La Roche-Posay Anthelios Sunscreen 50ml",
    shopBadge: "Shopee Mall",
    orderPrice: "415.000₫",
    voucherSaved: "-45.000₫",
    cashback: "+68.500₫",
  },
  {
    id: "tech",
    tabVi: "Đồ công nghệ",
    tabEn: "Tech & Audio",
    productVi: "Tai nghe chống ồn Sony WF-C700N Chính hãng",
    productEn: "Sony WF-C700N Wireless Noise Canceling Earbuds",
    shopBadge: "Official Store",
    orderPrice: "1.990.000₫",
    voucherSaved: "-150.000₫",
    cashback: "+142.000₫",
  },
  {
    id: "home",
    tabVi: "Gia dụng Xtra",
    tabEn: "Home Appliances",
    productVi: "Nồi chiên không dầu Philips HD9252/90 4.1L",
    productEn: "Philips Essential Airfryer HD9252/90 4.1L",
    shopBadge: "Thưởng Xtra",
    orderPrice: "1.650.000₫",
    voucherSaved: "-120.000₫",
    cashback: "+115.000₫",
  },
];

export default function CashbackShoppingSection() {
  const reduceMotion = useReducedMotion();
  const { isEnglish } = useLanguage();
  const [activeIdx, setActiveIdx] = useState(0);
  const [quickLink, setQuickLink] = useState("");

  const sample = SAMPLE_CATEGORIES[activeIdx];

  function handleQuickOpen(e) {
    e.preventDefault();
    const target = quickLink.trim()
      ? "https://trolymuasam.vn/?utm_source=trolytaichinh&utm_medium=quick_paste#paste-box"
      : SHOPPING_URL;
    window.open(target, "_blank", "noopener,noreferrer");
  }

  return (
    <section
      id="cashback-shopping"
      aria-labelledby="cashback-shopping-title"
      className="relative overflow-hidden border-y border-slate-200/80 bg-gradient-to-b from-[#F4F9FF] via-white to-[#F8FAFC] py-14 sm:py-20 text-slate-900"
    >
      {/* Subtle Ambient Accent Glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-28 right-[6%] h-72 w-72 rounded-full bg-sky-400/15 blur-[95px]" />
        <div className="absolute -bottom-24 left-[8%] h-64 w-64 rounded-full bg-amber-400/12 blur-[90px]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* LEFT 7 COLUMNS: ECOSYSTEM STORY + DIRECT ACTION BAR */}
          <Motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-4 sm:space-y-5"
          >
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#0065C9]/20 bg-white px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#0065C9] shadow-2xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-[#B56B06]">
                <Sparkles className="h-3 w-3" />
                {isEnglish ? "NEW IN ECOSYSTEM" : "TIỆN ÍCH MỚI"}
              </span>
              <span>
                {isEnglish
                  ? "TRỢ LÝ MUA SẮM • TROLYMUASAM.VN"
                  : "HỆ SINH THÁI TRỢ LÝ TÀI CHÍNH • TRỢ LÝ MUA SẮM"}
              </span>
            </div>

            <h2
              id="cashback-shopping-title"
              className="text-2xl sm:text-4xl lg:text-[2.45rem] font-black leading-[1.16] tracking-tight text-[#0A1F44] title-3d"
            >
              {isEnglish ? (
                <>
                  Spend smarter on Shopee,{" "}
                  <span className="text-[#0065C9]">earn real cashback</span> on every order.
                </>
              ) : (
                <>
                  Mua sắm Shopee tiết kiệm hơn,{" "}
                  <span className="block sm:inline text-[#0065C9]">nhận tiền hoàn</span> cùng{" "}
                  <span className="text-[#C97E10] whitespace-nowrap">Trợ Lý Mua Sắm.</span>
                </>
              )}
            </h2>

            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600">
              {isEnglish
                ? "Managing personal finances starts with saving on everyday purchases. Paste any Shopee product link before checkout to keep 100% of your Freeship & Shopee Vouchers while earning extra cashback withdrawable via VietQR."
                : "Quản lý chi tiêu thông minh bắt đầu từ việc tối ưu từng đơn mua sắm hằng ngày. Chỉ 3 giây dán link sản phẩm Shopee trước khi đặt đơn: giữ nguyên 100% mã Freeship, Voucher & Shopee Xu, cộng thêm tiền hoàn rút miễn phí qua VietQR."}
            </p>

            {/* Quick-Launch Interactive Capsule */}
            <form
              onSubmit={handleQuickOpen}
              className="max-w-xl rounded-2xl bg-gradient-to-r from-[#0065C9] via-[#0095FF] to-[#F59E0B] p-[2px] shadow-[0_16px_40px_-12px_rgba(0,101,201,0.28)]"
            >
              <div className="flex flex-col gap-2 rounded-[14px] bg-white p-2 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-2.5 pl-1.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 ring-1 ring-amber-200/80">
                    <img
                      src={images.logo}
                      alt="Trợ Lý Mua Sắm"
                      className="h-6 w-6 object-contain"
                      loading="lazy"
                    />
                  </span>
                  <input
                    type="text"
                    value={quickLink}
                    onChange={(e) => setQuickLink(e.target.value)}
                    placeholder={
                      isEnglish
                        ? "Paste a Shopee link or try Trợ Lý Mua Sắm..."
                        : "Dán thử link Shopee hoặc bấm Mở Trợ Lý Mua Sắm..."
                    }
                    className="w-full min-w-0 bg-transparent py-2 text-sm font-semibold text-slate-900 placeholder:font-medium placeholder:text-slate-400 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0A1F44] to-[#0065C9] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:brightness-110 cursor-pointer"
                >
                  <Zap className="h-4 w-4 fill-[#F6C453] text-[#F6C453]" />
                  <span>{isEnglish ? "Get Cashback Now" : "Nhận Hoàn Tiền Ngay"}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Secondary CTA & 3 Crisp Guarantees */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-0.5 text-xs sm:text-[13px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                {isEnglish ? "Keep 100% Shopee Vouchers" : "Giữ 100% Voucher & Freeship"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-sky-100 text-[#0065C9]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                {isEnglish ? "No Shopee login required" : "Không cần đăng nhập Shopee"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-amber-100 text-[#C97E10]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                {isEnglish ? "100% Free • VietQR payout" : "Miễn phí • Rút VietQR từ 50.000₫"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={SHOPPING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0065C9]/25 bg-[#EBF4FE]/70 px-4 py-2 text-xs font-extrabold text-[#0065C9] transition hover:bg-[#0065C9] hover:text-white"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>{isEnglish ? "Visit trolymuasam.vn" : "Khám phá trolymuasam.vn"}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={SHOPPING_DEALS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-50/80 px-4 py-2 text-xs font-extrabold text-[#B56B06] transition hover:bg-amber-100"
              >
                <Flame className="h-3.5 w-3.5 fill-current" />
                <span>{isEnglish ? "Browse Hot Cashback Deals" : "Săn Deal Hoàn Tiền Cao"}</span>
              </a>
            </div>
          </Motion.div>

          {/* RIGHT 5 COLUMNS: INTERACTIVE FINTECH CASHBACK PREVIEW CARD */}
          <Motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 16 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="overflow-hidden rounded-[28px] border border-slate-200/90 bg-white p-4 sm:p-5 shadow-[0_24px_60px_-18px_rgba(10,31,68,0.14)]">
              {/* Top Interactive Category Switcher */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0A1F44]">
                  <BadgePercent className="h-4 w-4 text-[#0065C9]" />
                  {isEnglish ? "Real Cashback Preview" : "Mô phỏng tiền hoàn thực tế"}
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700">
                  0đ {isEnglish ? "service fee" : "phí dịch vụ"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {SAMPLE_CATEGORIES.map((cat, idx) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`rounded-xl px-2.5 py-2 text-[11.5px] font-extrabold transition cursor-pointer ${
                      activeIdx === idx
                        ? "bg-[#0A1F44] text-white shadow-xs"
                        : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    {isEnglish ? cat.tabEn : cat.tabVi}
                  </button>
                ))}
              </div>

              {/* Simulated Cashback Breakdown Card */}
              <div className="mt-3.5 rounded-2xl border border-slate-200/80 bg-[#F8FAFD] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-[#d0011b] px-1.5 py-0.5 text-[9.5px] font-black uppercase text-white">
                      {sample.shopBadge}
                    </span>
                    <p className="mt-1.5 text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                      {isEnglish ? sample.productEn : sample.productVi}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs sm:text-sm font-black text-slate-700">
                    {sample.orderPrice}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                    <span className="flex items-center gap-1 text-[10.5px] font-bold text-slate-500">
                      <TicketPercent className="h-3.5 w-3.5 text-amber-500" />
                      {isEnglish ? "Shopee Voucher" : "Voucher trên Shopee"}
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-black text-slate-800">
                      {sample.voucherSaved}{" "}
                      <span className="text-[10px] font-bold text-emerald-600">
                        ({isEnglish ? "Kept 100%" : "Giữ 100%"})
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5">
                    <span className="flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-800">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                      {isEnglish ? "Extra Cashback" : "Hoàn thêm về Ví"}
                    </span>
                    <p className="mt-0.5 font-mono text-base font-black text-emerald-700">
                      {sample.cashback}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3-Step Mini Flow Strip */}
              <div className="mt-3.5 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-xl bg-slate-50 px-2 py-2 border border-slate-100">
                  <ClipboardPaste className="mx-auto h-4 w-4 text-[#0065C9]" />
                  <span className="mt-1 block font-bold text-slate-700">
                    {isEnglish ? "1. Paste Link" : "1. Dán link"}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 px-2 py-2 border border-slate-100">
                  <ShoppingBag className="mx-auto h-4 w-4 text-[#C97E10]" />
                  <span className="mt-1 block font-bold text-slate-700">
                    {isEnglish ? "2. Buy on App" : "2. Mở Shopee"}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 px-2 py-2 border border-slate-100">
                  <QrCode className="mx-auto h-4 w-4 text-emerald-600" />
                  <span className="mt-1 block font-bold text-slate-700">
                    {isEnglish ? "3. VietQR Cash" : "3. Rút VietQR"}
                  </span>
                </div>
              </div>

              {/* Direct Card Footer CTA */}
              <a
                href={SHOPPING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 flex w-full items-center justify-between rounded-2xl bg-[#0A1F44] px-4 py-3 text-xs font-extrabold text-white transition hover:bg-[#0065C9]"
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#F6C453]" />
                  <span>
                    {isEnglish
                      ? "Official utility by Trợ Lý Tài Chính"
                      : "Nền tảng hoàn tiền chính thức từ Trợ Lý Tài Chính"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[#F6C453] shrink-0">
                  <span>{isEnglish ? "Open" : "Mở ngay"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            </div>
          </Motion.div>
        </div>
      </div>
    </section>
  );
}
