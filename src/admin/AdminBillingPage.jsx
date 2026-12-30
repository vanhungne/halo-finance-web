import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { adminBillingApi } from "../services/admin/billing";
import { formatMoney } from "../services/billing/checkoutFormat.mjs";
import AdminNoAccess from "./AdminNoAccess";
import { AdminPageHeader, AdminState } from "./AdminState";
import { AdminDangerConfirmation, AdminPanel, AdminSearchBox, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { Check, CommandNote, Field, FormDialog, QueryState } from "./AdminBillingParts";
import AdminBillingPlans from "./AdminBillingPlans";
import AdminBillingVouchers from "./AdminBillingVouchers";
import { adminQueryKey } from "./adminQueryClient";
import { grantPayload, isUuid, settingsForm, settingsPayload, vietnamDateTime } from "./billingAdmin";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { useAdminText, writeFilters } from "./useAdminText";

const TABS = [["plans", "Gói", "Plans"], ["orders", "Đơn hàng", "Orders"], ["transfers", "Tiền chưa khớp", "Unmatched money"], ["vouchers", "Voucher", "Vouchers"], ["grants", "Tra cứu & tặng gói", "Look up & grant"], ["settings", "Áp dụng", "When plans apply"]];
const ORDER_STATUS = ["pending", "paid", "cancelled", "expired", "review"];

function Settings({ settings, plans, command, canWrite, english, x }) {
  const [form, setForm] = useState(() => settingsForm(settings));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const set = (changes) => { command.reset(); setForm((current) => ({ ...current, ...changes })); };
  const state = { off: x("Chưa áp dụng", "Not applied"), scheduled: x("Đã hẹn ngày", "Scheduled"), on: x("Đang áp dụng", "Applied") }[settings.businessEnforcement];
  const review = () => {
    const result = settingsPayload(settings, form);
    if (result.error) { setError(result.error === "trialDays" ? x("Số ngày dùng thử từ 1 đến 60.", "Trial days are 1 to 60.") : x("Ngày giờ chưa hợp lệ.", "A date is not valid.")); return; }
    setError(""); setPending(result.payload);
  };
  const save = () => {
    const payload = pending; setPending(null);
    void command.run({ action: "BILLING_SETTINGS_UPDATE", version: settings.version, send: (c) => adminBillingApi.updateSettings(payload, c) });
  };
  return <AdminPanel title={x("Khi nào gói có hiệu lực", "When plans take effect")} meta={x("Cập nhật ", "Updated ") + vietnamDateTime(settings.updatedAt, english)}>
    <form className="admin-subscription-editor" onSubmit={(event) => { event.preventDefault(); review(); }}>
      <fieldset className="admin-editor-fields" disabled={!canWrite || command.busy || command.blocked}>
        <h3 className="admin-editor-heading">{x("Gói kinh doanh", "Business plans")} <AdminStatusBadge tone={settings.businessEnforcement === "on" ? "success" : "neutral"}>{state}</AdminStatusBadge></h3>
        <div className="admin-form-grid"><Field label={x("Áp giới hạn từ (giờ Việt Nam)", "Apply limits from (Vietnam time)")} help={x(`Để trống là không áp giới hạn cho công ty nào. Công ty vượt giới hạn có ${settings.businessGraceDays} ngày trước khi chỉ xem được.`,
          `Empty applies no limits to any company. A company over its limits has ${settings.businessGraceDays} days before it becomes view-only.`)}>
          <input className="admin-search" type="datetime-local" value={form.businessFrom} onChange={(e) => set({ businessFrom: e.target.value })} /></Field></div>
        <div className="admin-form-grid">
          <Field label={x("Gói dùng thử", "Trial plan")}><select className="admin-search" value={form.trialPlanId} onChange={(e) => set({ trialPlanId: e.target.value })}><option value="">{x("Không cho dùng thử", "No trial")}</option>
            {plans.filter((plan) => plan.kind === "business" && !plan.isDefault && (!plan.retiredAt || plan.id === settings.trialPlanId)).map((plan) => <option key={plan.id} value={plan.id}>{english ? plan.nameEn : plan.nameVi}</option>)}</select></Field>
          <Field label={x("Số ngày dùng thử", "Trial days")}><input className="admin-search" inputMode="numeric" value={form.trialDays} onChange={(e) => set({ trialDays: e.target.value })} /></Field>
        </div>
        <h3 className="admin-editor-heading">{x("Gói cá nhân", "Personal plans")} <AdminStatusBadge>{{ free: x("Đang miễn phí", "Free"), scheduled: x("Đã hẹn ngày", "Scheduled"), enforced: x("Đang áp dụng", "Applied") }[settings.personalMode]}</AdminStatusBadge></h3>
        <div className="admin-form-grid"><Field label={x("Áp gói cá nhân từ (giờ Việt Nam)", "Apply personal plans from (Vietnam time)")} help={x(`Để trống là phần cá nhân miễn phí hoàn toàn. Phải báo trước ít nhất ${settings.personalNoticeDays} ngày và đã phát hành gói cá nhân mặc định.`,
          `Empty keeps the personal side entirely free. Needs at least ${settings.personalNoticeDays} days' notice and a published default personal plan.`)}>
          <input className="admin-search" type="datetime-local" value={form.personalFrom} onChange={(e) => set({ personalFrom: e.target.value })} /></Field></div>
        <Check label={x("Tạm miễn phí toàn bộ phần cá nhân, bất kể ngày trên", "Make the personal side free for now, whatever the date above")} checked={form.personalPaused} onChange={(personalPaused) => set({ personalPaused })} />
        <h3 className="admin-editor-heading">{x("Nút mua trong app", "Buy button in the app")}</h3>
        <Check label={x("Android: cho mở trang thanh toán", "Android: may open the checkout")} checked={form.android} onChange={(android) => set({ android })} />
        <Check label={x("iOS: cho mở trang thanh toán", "iOS: may open the checkout")} checked={form.ios} onChange={(ios) => set({ ios })} />
        <p className="admin-editor-help">{x("Tắt là chặn cả đơn mới trên website. Chỉ dùng khi có sự cố; không tắt để qua kiểm duyệt cửa hàng rồi bật lại.", "Turning it off also stops new orders on the website. Only for an incident, never to pass a store review and switch back on.")}</p>
      </fieldset>
      {error && <AdminState tone="danger" title={x("Kiểm tra lại", "Check this")}>{error}</AdminState>}
      <CommandNote state={command.state} x={x} />
      <div className="admin-dialog-actions"><button type="submit" className="admin-primary-button" disabled={!canWrite || command.busy || command.blocked}>{x("Lưu cài đặt", "Save settings")}</button></div>
    </form>
    <AdminDangerConfirmation open={Boolean(pending)} title={x("Lưu cài đặt gói?", "Save plan settings?")} confirmLabel={x("Lưu", "Save")} onCancel={() => setPending(null)} onConfirm={save}
      description={pending && <>
        <div>{x("Gói kinh doanh: ", "Business plans: ")}<strong>{pending.businessEnforcedFrom ? x("áp giới hạn từ ", "limits apply from ") + vietnamDateTime(pending.businessEnforcedFrom, english) : x("không áp giới hạn", "no limits")}</strong></div>
        <div>{x("Gói cá nhân: ", "Personal plans: ")}<strong>{!pending.personalEnforcedFrom || pending.personalPaused ? x("miễn phí", "free") : x("áp dụng từ ", "apply from ") + vietnamDateTime(pending.personalEnforcedFrom, english)}</strong></div>
        <div>{x("Mua qua app: ", "Buying from the app: ")}<strong>Android {pending.checkoutAndroidEnabled ? x("bật", "on") : x("tắt", "off")}, iOS {pending.checkoutIosEnabled ? x("bật", "on") : x("tắt", "off")}</strong></div></>} />
  </AdminPanel>;
}

// What the server did with money that paid no order (SePayPaymentOutcome); a value this page does not know is shown as it is.
const outcomeNames = (x) => ({ Activated: x("đã kích hoạt", "activated"), Underpaid: x("chuyển thiếu", "too little"), AlreadyPaid: x("trả thừa, cần hoàn tiền", "already paid, refund it"),
  NoSubscriber: x("người mua không còn, cần hoàn tiền", "the buyer is gone, refund it"), NoOrder: x("không có mã đơn trong nội dung", "no order code in the content"),
  VoucherTaken: x("trả trễ, mã giảm giá đã hết lượt", "paid late, the voucher is used up") });

function Transfers({ query, settled, onSettled, command, canWrite, english, x }) {
  const [row, setRow] = useState(null);
  const [note, setNote] = useState("");
  const outcomes = outcomeNames(x);
  const settle = async () => { if (await command.run({ action: "BILLING_TRANSFER_SETTLE", targetId: row.id, send: (c) => adminBillingApi.settleTransfer(row.id, note.trim(), c) })) setRow(null); };
  return <AdminPanel>
    <div className="admin-toolbar"><AdminSelectFilter label={x("Trạng thái", "Status")} value={settled ? "settled" : ""} onChange={(value) => onSettled(value === "settled")} options={[["", x("Chờ xử lý", "Waiting")], ["settled", x("Đã xử lý", "Settled")]]} />
      <p className="admin-editor-help">{x("Tiền đã vào tài khoản nhưng chưa mở được gói nào. Tìm đơn của khách ở mục Đơn hàng rồi Xác nhận tay, hoặc hoàn tiền; xong thì đánh dấu ở đây.",
        "Money that reached the account and started no plan. Find the customer's order under Orders and confirm it by hand, or refund it; then mark it here.")}</p></div>
    {!row && <CommandNote state={command.state} x={x} />}
    <QueryState query={query} x={x} empty={settled ? x("Chưa xử lý khoản nào", "Nothing settled yet") : x("Không có khoản nào chờ xử lý", "Nothing is waiting")} />
    {query.data?.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Nhận lúc", "Received")}</th><th className="admin-number">{x("Số tiền", "Amount")}</th><th>{x("Vì sao", "Why")}</th><th>{x("Đơn", "Order")}</th><th>{settled ? x("Đã xử lý thế nào", "What was done") : x("Mã giao dịch", "Reference")}</th>{!settled && <th className="admin-actions">{x("Thao tác", "Actions")}</th>}</tr></thead><tbody>
      {query.data.map((item) => <tr key={item.id}><td data-label={x("Nhận lúc", "Received")} className="admin-nowrap">{vietnamDateTime(item.receivedAt, english)}</td>
        <td data-label={x("Số tiền", "Amount")} className="admin-number"><strong>{formatMoney(item.amount, english)}</strong></td><td data-label={x("Vì sao", "Why")}>{outcomes[item.outcome] ?? item.outcome}</td>
        <td data-label={x("Đơn", "Order")}>{item.orderCode ? <><span className="admin-mono">{item.orderCode}</span>{item.orderAmount && <span className="admin-freshness">{x("Giá đơn ", "Order amount ")}{formatMoney(item.orderAmount, english)}</span>}</> : "—"}</td>
        <td data-label={settled ? x("Xử lý", "Done") : x("Mã giao dịch", "Reference")}>{settled ? <>{item.settleNote}<span className="admin-freshness">{vietnamDateTime(item.settledAt, english)}</span></> : <><span className="admin-mono">{item.referenceCode ?? "—"}</span><span className="admin-freshness">SePay {item.sePayTransactionId}</span></>}</td>
        {!settled && <td className="admin-actions"><button type="button" className="admin-text-button" disabled={!canWrite || command.busy || command.blocked} onClick={() => { command.reset(); setNote(""); setRow(item); }}>{x("Đã xử lý", "Mark settled")}</button></td>}</tr>)}
    </tbody></table></div>}
    {row && <FormDialog title={x("Đánh dấu đã xử lý", "Mark as settled")} onClose={() => setRow(null)} onSubmit={settle} submitLabel={x("Lưu", "Save")} disabled={!canWrite || !note.trim()} command={command} x={x}>
      <p className="admin-editor-help"><strong>{formatMoney(row.amount, english)}</strong>, {outcomes[row.outcome] ?? row.outcome}. {x("Chỉ ghi lại việc đã làm: không chuyển tiền và không mở gói.", "This only records what was done: it moves no money and starts no plan.")}</p>
      <Field label={x("Đã xử lý thế nào", "What was done")}><textarea className="admin-search" required rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={x("Ví dụ: đã hoàn tiền, mã FT…", "For example: refunded, reference FT…")} /></Field>
    </FormDialog>}
  </AdminPanel>;
}

function Orders({ query, status, onStatus, search, onSearch, command, canWrite, english, x }) {
  const [order, setOrder] = useState(null);
  const [reason, setReason] = useState("");
  const names = { pending: x("Chờ chuyển khoản", "Awaiting transfer"), paid: x("Đã thanh toán", "Paid"), cancelled: x("Đã huỷ", "Cancelled"), expired: x("Hết hạn", "Expired") };
  const outcomes = outcomeNames(x);
  const confirm = async () => {
    if (await command.run({ action: "BILLING_ORDER_CONFIRM", targetId: order.id, version: order.version, send: (c) => adminBillingApi.confirmOrder(order.id, reason.trim(), c) })) setOrder(null);
  };
  return <AdminPanel>
    <div className="admin-toolbar"><AdminSearchBox label={x("Tìm đơn", "Find an order")} value={search} onChange={onSearch} maxLength={40} placeholder={x("Mã đơn, ví dụ HALOABCD2345", "Order code, for example HALOABCD2345")} />
      <AdminSelectFilter label={x("Trạng thái", "Status")} value={status} onChange={onStatus} options={[["", x("Tất cả", "All")], ...Object.entries(names), ["review", x("Cần xem lại", "Needs review")]]} /><p className="admin-editor-help">{x("Hiện tối đa 100 đơn mới nhất.", "Shows the latest 100 at most.")}</p></div>
    {!order && <CommandNote state={command.state} x={x} />}
    <QueryState query={query} x={x} empty={x("Không có đơn nào", "No orders")} />
    {query.data?.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Đơn", "Order")}</th><th>{x("Gói", "Plan")}</th><th className="admin-number">{x("Số tiền", "Amount")}</th><th>{x("Trạng thái", "Status")}</th><th>{x("Tiền đã nhận", "Money received")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
      {query.data.map((row) => <tr key={row.id}>
        <td data-label={x("Đơn", "Order")}><strong className="admin-mono">{row.code}</strong><div className="admin-freshness">{vietnamDateTime(row.createdAt, english)}</div><div className="admin-freshness">{row.subjectType === "company" ? x("Công ty ", "Company ") : x("Người dùng ", "User ")}{row.subjectId}</div></td>
        <td data-label={x("Gói", "Plan")}>{row.planName}<div className="admin-freshness">{x(`${row.periodDays} ngày`, `${row.periodDays} days`)}{row.creditDays ? x(` + ${row.creditDays} ngày quy đổi`, ` + ${row.creditDays} credit days`) : ""}</div></td>
        <td data-label={x("Số tiền", "Amount")} className="admin-number"><strong>{formatMoney(row.amount, english)}</strong>{row.discount !== "0" && <div className="admin-freshness">{x("Giảm ", "Off ")}{formatMoney(row.discount, english)}</div>}</td>
        <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={{ paid: "success", pending: "info" }[row.status] ?? "neutral"}>{names[row.status] ?? row.status}</AdminStatusBadge>{row.needsReview && <AdminStatusBadge tone="warning">{x("Cần xem lại", "Needs review")}</AdminStatusBadge>}{row.confirmNote && <div className="admin-freshness">{row.confirmNote}</div>}</td>
        <td data-label={x("Tiền đã nhận", "Money received")}>{row.transfers.length === 0 ? "—" : row.transfers.map((transfer) => <div key={transfer.sePayTransactionId}>{formatMoney(transfer.amount, english)} <span className="admin-freshness">{outcomes[transfer.outcome] ?? transfer.outcome} · {vietnamDateTime(transfer.receivedAt, english)}</span></div>)}</td>
        <td className="admin-actions">{row.status !== "paid" && <button type="button" className="admin-text-button" disabled={!canWrite || command.busy || command.blocked} onClick={() => { command.reset(); setReason(""); setOrder(row); }}>{x("Xác nhận tay", "Confirm by hand")}</button>}</td>
      </tr>)}
    </tbody></table></div>}
    {order && <FormDialog title={x("Xác nhận đơn ", "Confirm order ") + order.code} onClose={() => setOrder(null)} onSubmit={confirm} submitLabel={x("Xác nhận và kích hoạt", "Confirm and activate")} disabled={!canWrite || !reason.trim()} command={command} x={x}>
      <p className="admin-editor-help">{x("Gói được kích hoạt ngay như đã trả đủ ", "The plan starts at once as if fully paid: ")}<strong>{formatMoney(order.amount, english)}</strong>. {x("Chỉ dùng khi đã thấy tiền vào tài khoản. Không hoàn tác được ở đây.", "Only when you have seen the money arrive. It cannot be undone here.")}</p>
      <Field label={x("Lý do", "Reason")}><textarea className="admin-search" required rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    </FormDialog>}
  </AdminPanel>;
}

function Grants({ actorId, enabled, plans, command, canWrite, english, language, x }) {
  const [form, setForm] = useState({ subjectType: "company", subjectId: "", planId: "", days: "30", reason: "" });
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(null);
  const set = (changes) => { command.reset(); setForm((current) => ({ ...current, ...changes })); };
  const subject = form.subjectId.trim();
  const holder = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "billing-holder", { type: form.subjectType, id: subject, language }),
    queryFn: ({ signal }) => adminBillingApi.holder(form.subjectType, subject, { signal, headers: { "Accept-Language": language } }), enabled: enabled && isUuid(subject) });
  const options = plans.filter((plan) => plan.kind === (form.subjectType === "company" ? "business" : "personal") && !plan.isDefault && !plan.retiredAt && plan.versions.some((row) => row.status === "published"));
  const planName = (plan) => plan ? english ? plan.nameEn : plan.nameVi : "";
  const review = () => {
    const result = grantPayload(form);
    if (result.error) { setError({ subjectId: x("Nhập đúng ID.", "Enter a valid ID."), planId: x("Chọn gói.", "Choose a plan."), days: x("Số ngày từ 1 đến 366.", "Days are 1 to 366."), reason: x("Nhập lý do.", "Enter a reason.") }[result.error]); return; }
    setError(""); setConfirming(result.payload);
  };
  const grant = async () => {
    const payload = confirming; setConfirming(null);
    if (await command.run({ action: "BILLING_GRANT", targetId: payload.subjectId, send: (c) => adminBillingApi.grant(payload, c) })) setForm((current) => ({ ...current, reason: "" }));
  };
  const current = holder.data?.current;
  return <AdminPanel title={x("Tra cứu và tặng gói", "Look up and grant a plan")}>
    <form className="admin-subscription-editor" onSubmit={(event) => { event.preventDefault(); review(); }}>
      <div className="admin-form-grid">
        <Field label={x("Đối tượng", "For")}><select className="admin-search" value={form.subjectType} onChange={(e) => set({ subjectType: e.target.value, planId: "" })}><option value="company">{x("Công ty", "Company")}</option><option value="user">{x("Người dùng", "User")}</option></select></Field>
        <Field label="ID"><input className="admin-search admin-mono" value={form.subjectId} onChange={(e) => set({ subjectId: e.target.value })} /></Field>
      </div>
      {isUuid(subject) && <QueryState query={holder} x={x} />}
      {current && <AdminState title={current.plan?.name ?? x("Chưa có gói", "No plan")}>
        {current.coveredUntil && <div>{x("Dùng đến ", "Until ")}{vietnamDateTime(current.coveredUntil, english)}</div>}
        {current.readOnly && <div>{x("Đang chỉ xem được vì vượt giới hạn hoặc chưa có gói.", "View-only: over its limits or without a plan.")}</div>}
        {!current.readOnly && current.graceEndsAt && <div>{x("Vượt giới hạn, chỉ xem được từ ", "Over its limits, view-only from ")}{vietnamDateTime(current.graceEndsAt, english)}</div>}
        {(current.usage ?? []).map((row) => <div key={row.key}>{row.name}: {row.used}{row.limit === null ? "" : ` / ${row.limit}`}{row.over ? x(" (vượt)", " (over)") : ""}</div>)}
        {holder.data.periods.length > 0 && <details><summary className="admin-text-button">{x("Các kỳ đã có", "Periods")}</summary>{holder.data.periods.map((row) => <div key={row.id}>{row.planName}: {vietnamDateTime(row.startsAt, english)} – {vietnamDateTime(row.endsAt, english)} · {{ trial: x("dùng thử", "trial"), grant: x("tặng", "granted") }[row.source] ?? x("mua", "paid")}{row.reason ? ` · ${row.reason}` : ""}</div>)}</details>}
      </AdminState>}
      <fieldset className="admin-editor-fields" disabled={!canWrite || command.busy || command.blocked || !current}>
        <h3 className="admin-editor-heading">{x("Tặng gói", "Grant a plan")}</h3>
        <p className="admin-editor-help">{x("Kỳ tặng nối sau những gì đang có.", "The granted days follow what is already held.")}</p>
        <div className="admin-form-grid">
          <Field label={x("Gói", "Plan")}><select className="admin-search" value={form.planId} onChange={(e) => set({ planId: e.target.value })}><option value="">{options.length ? x("Chọn gói", "Choose a plan") : x("Chưa có gói đang bán", "No plan on sale")}</option>{options.map((plan) => <option key={plan.id} value={plan.id}>{planName(plan)}</option>)}</select></Field>
          <Field label={x("Số ngày (1–366)", "Days (1–366)")}><input className="admin-search" inputMode="numeric" value={form.days} onChange={(e) => set({ days: e.target.value })} /></Field>
          <Field label={x("Lý do", "Reason")}><textarea className="admin-search" rows={2} maxLength={500} value={form.reason} onChange={(e) => set({ reason: e.target.value })} /></Field>
        </div>
      </fieldset>
      {error && <AdminState tone="danger" title={x("Kiểm tra lại", "Check this")}>{error}</AdminState>}
      <CommandNote state={command.state} x={x} />
      <div className="admin-dialog-actions"><button type="submit" className="admin-primary-button" disabled={!canWrite || command.busy || command.blocked || !current}>{x("Tặng gói", "Grant")}</button></div>
    </form>
    <AdminDangerConfirmation open={Boolean(confirming)} title={x("Tặng gói này?", "Grant this plan?")} confirmLabel={x("Tặng", "Grant")} onCancel={() => setConfirming(null)} onConfirm={() => void grant()}
      description={confirming && <><strong>{planName(plans.find((plan) => plan.id === confirming.planId))}, {x(`${confirming.days} ngày`, `${confirming.days} days`)}</strong><div className="admin-mono">{confirming.subjectId}</div><div>{confirming.reason}</div></>} />
  </AdminPanel>;
}

/** Everything the admin sets about plans sold to companies and people. The server checks every rule again and asks for the password where money or access changes. */
export default function AdminBillingPage() {
  const { english, x } = useAdminText();
  const language = english ? "en-US" : "vi-VN";
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.billing.read");
  const canWrite = enabled && can("admin.billing.mutate");
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([key]) => key === params.get("tab")) ? params.get("tab") : "plans";
  const status = ORDER_STATUS.includes(params.get("status")) ? params.get("status") : "";
  const search = (params.get("code") ?? "").slice(0, 40);
  const settled = params.get("settled") === "1";
  const command = useAdminCommand(actorId);
  const query = (resource, load, on = true, filters = {}) => ({ queryKey: adminQueryKey(actorId ?? "anonymous", resource, { language, ...filters }),
    queryFn: ({ signal }) => load({ signal, headers: { "Accept-Language": language } }), enabled: Boolean(enabled && on) });
  const plans = useQuery(query("billing-plans", adminBillingApi.plans));
  const settings = useQuery(query("billing-settings", adminBillingApi.settings, tab === "settings"));
  const vouchers = useQuery(query("billing-vouchers", adminBillingApi.campaigns, tab === "vouchers"));
  const orders = useQuery(query("billing-orders", (options) => adminBillingApi.orders(status, options, search), tab === "orders", { status, search }));
  const transfers = useQuery(query("billing-transfers", (options) => adminBillingApi.transfers(settled, options), tab === "transfers", { settled }));
  const filter = (changes) => writeFilters(setParams, changes);
  const shared = { command, canWrite, english, x };

  return <div className="admin-content">
    <AdminPageHeader title={x("Gói & thanh toán", "Plans & payments")} description={x("Gói cho công ty và cá nhân, voucher, đơn hàng và ngày áp giới hạn. Thao tác làm thay đổi tiền hoặc quyền dùng sẽ hỏi lại mật khẩu.",
      "Plans for companies and people, vouchers, orders and when limits apply. Anything that changes money or access asks for your password again.")} />
    {!enabled ? <AdminNoAccess /> : <>
      <div className="admin-tabs" role="tablist" aria-label={x("Phần quản lý gói", "Plan sections")}>{TABS.map(([key, vi, en]) => <button key={key} type="button" role="tab" id={`billing-tab-${key}`} aria-controls="billing-panel" aria-selected={tab === key}
        disabled={command.busy} onClick={() => { command.reset(); setParams({ tab: key }); }}>{x(vi, en)}</button>)}</div>
      <div id="billing-panel" role="tabpanel" aria-labelledby={`billing-tab-${tab}`}>
        {tab === "settings" && (settings.data && plans.data ? <Settings key={`${settings.data.version}:${language}`} settings={settings.data} plans={plans.data} {...shared} /> : <QueryState query={settings.data ? plans : settings} x={x} />)}
        {tab === "plans" && <AdminBillingPlans query={plans} {...shared} />}
        {tab === "vouchers" && <AdminBillingVouchers query={vouchers} plans={plans.data ?? []} {...shared} />}
        {tab === "orders" && <Orders query={orders} status={status} search={search} {...shared} onStatus={(next) => { command.reset(); filter({ status: next }); }} onSearch={(next) => filter({ code: next })} />}
        {tab === "transfers" && <Transfers query={transfers} settled={settled} {...shared} onSettled={(next) => { command.reset(); filter({ settled: next ? "1" : "" }); }} />}
        {tab === "grants" && <Grants actorId={actorId} enabled={enabled} plans={plans.data ?? []} language={language} {...shared} />}
      </div>
    </>}
  </div>;
}
