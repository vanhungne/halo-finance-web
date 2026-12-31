import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { adminBillingApi } from "../services/admin/billing";
import { formatMoney } from "../services/billing/checkoutFormat.mjs";
import { CommandNote, Field, FormDialog, QueryState } from "./AdminBillingParts";
import { AdminPanel, AdminReasonDialog, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { adminNavigationById } from "./adminNavigation";
import { adminQueryKey } from "./adminQueryClient";
import { grantDays, grantPayload, grantablePlans, holderNote, periodStatusOf, vietnamDateTime } from "./billingAdmin";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { useAdminText } from "./useAdminText";

const orderPath = (code) => `${adminNavigationById.billing.path}?tab=orders&code=${encodeURIComponent(code)}`;

/** Plan of one company or person: what is held, giving a plan, taking a mistaken gift back, and the orders. type: "company" or "user". */
export default function AdminPlanHolder({ type, id, name }) {
  const { english, x } = useAdminText();
  const language = english ? "en-US" : "vi-VN";
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.billing.read");
  const canWrite = enabled && can("admin.billing.mutate", "grants");
  const command = useAdminCommand(actorId);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [revoking, setRevoking] = useState(null);
  const options = (signal) => ({ signal, headers: { "Accept-Language": language } });
  const key = (resource, filters) => adminQueryKey(actorId ?? "anonymous", resource, { language, ...filters });
  const holder = useQuery({ queryKey: key("billing-holder", { type, id }), queryFn: ({ signal }) => adminBillingApi.holder(type, id, options(signal)), enabled });
  const plans = useQuery({ queryKey: key("billing-plans"), queryFn: ({ signal }) => adminBillingApi.plans(options(signal)), enabled });
  const orders = useQuery({ queryKey: key("billing-orders", { type, id }), queryFn: ({ signal }) => adminBillingApi.ordersOf(type, id, options(signal)), enabled });
  if (!enabled) return null;

  const current = holder.data?.current;
  const periods = holder.data?.periods ?? [];
  const sale = grantablePlans(plans.data ?? [], type);
  const locked = !canWrite || command.busy || command.blocked;
  const set = (changes) => { command.reset(); setError(""); setForm((old) => ({ ...old, ...changes })); };
  const grant = async () => {
    const result = grantPayload({ ...form, subjectType: type, subjectId: id });
    if (result.error) { setError({ planId: x("Chọn gói.", "Choose a plan."), days: x("Số ngày từ 1 đến 366.", "Days are 1 to 366."), reason: x("Nhập lý do.", "Enter a reason.") }[result.error] ?? ""); return; }
    if (await command.run({ action: "BILLING_GRANT", targetId: id, send: (c) => adminBillingApi.grant(result.payload, c) })) setForm(null);
  };
  const revoke = async () => {
    if (await command.run({ action: "BILLING_GRANT_REVOKE", targetId: revoking.row.id, send: (c) => adminBillingApi.revokeGrant(revoking.row.id, revoking.reason.trim(), c) })) setRevoking(null);
  };
  const sources = { grant: x("Được tặng", "Gift"), order: x("Đã mua", "Bought"), trial: x("Dùng thử", "Trial") };
  const states = { pending: x("Chờ chuyển khoản", "Awaiting transfer"), paid: x("Đã thanh toán", "Paid"), cancelled: x("Đã huỷ", "Cancelled"), expired: x("Hết hạn", "Expired") };
  const now = holder.dataUpdatedAt;
  const stateOf = (row) => ({
    revoked: [x("Đã thu hồi", "Taken back"), "danger"],
    ended: [x("Đã hết", "Ended"), "neutral"],
    upcoming: [x("Chưa bắt đầu", "Not started"), "info"],
    running: [x("Đang dùng", "Running"), "success"],
  }[periodStatusOf(row, now)]);
  const note = current && holderNote(type, current, x);

  return <>
    <AdminPanel title={x("Gói dịch vụ", "Plan")} actions={<button type="button" className="admin-primary-button" disabled={locked || !holder.data || !plans.data}
      onClick={() => { command.reset(); setError(""); setForm({ planId: sale.length === 1 ? sale[0].id : "", days: "30", reason: "" }); }}>{x("Tặng gói", "Give a plan")}</button>}>
      {!form && !revoking && <CommandNote state={command.state} x={x} />}
      <QueryState query={holder} x={x} />
      {current && <AdminState title={current.plan?.name ?? (type === "user" ? x("Miễn phí", "Free") : x("Chưa có gói", "No plan"))}>
        {current.coveredUntil && <div>{x("Dùng đến ", "Until ")}{vietnamDateTime(current.coveredUntil, english)}</div>}
        {current.readOnly && <div>{x("Đang chỉ xem được vì vượt giới hạn hoặc chưa có gói.", "View-only: over its limits or without a plan.")}</div>}
        {!current.readOnly && current.graceEndsAt && <div>{x("Vượt giới hạn, chỉ xem được từ ", "Over its limits, view-only from ")}{vietnamDateTime(current.graceEndsAt, english)}</div>}
        {(current.usage ?? []).map((row) => <div key={row.key}>{row.name}: {row.used}{row.limit === null ? "" : ` / ${row.limit}`}{row.over ? x(" (vượt)", " (over)") : ""}</div>)}
        {note && <div>{note}</div>}
      </AdminState>}
      {periods.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Gói", "Plan")}</th><th>{x("Thời gian", "Dates")}</th><th>{x("Nguồn", "Source")}</th><th>{x("Tình trạng", "Status")}</th><th><span className="sr-only">{x("Thao tác", "Actions")}</span></th></tr></thead><tbody>
        {periods.map((row) => { const [label, tone] = stateOf(row); return <tr key={row.id}>
          <td data-label={x("Gói", "Plan")}><strong>{row.planName}</strong></td>
          <td data-label={x("Thời gian", "Dates")}>{vietnamDateTime(row.startsAt, english)} – {vietnamDateTime(row.endsAt, english)}
            {row.plannedEndsAt && <div className="admin-freshness">{x("Ban đầu đến ", "Originally until ")}{vietnamDateTime(row.plannedEndsAt, english)}</div>}</td>
          <td data-label={x("Nguồn", "Source")}>{sources[row.source] ?? row.source}{row.reason && <div className="admin-freshness">{row.reason}</div>}</td>
          <td data-label={x("Tình trạng", "Status")}><AdminStatusBadge tone={tone}>{label}</AdminStatusBadge>{row.revokeReason && <div className="admin-freshness">{row.revokeReason}</div>}</td>
          <td className="admin-actions">{row.canRevoke && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => { command.reset(); setRevoking({ row, reason: "" }); }}>{x("Thu hồi", "Take back")}</button>}</td></tr>; })}
      </tbody></table></div>}
    </AdminPanel>
    <AdminPanel title={x("Đơn hàng", "Orders")}>
      <QueryState query={orders} x={x} empty={x("Chưa có đơn nào", "No orders yet")} />
      {orders.data?.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Đơn", "Order")}</th><th>{x("Gói", "Plan")}</th><th className="admin-number">{x("Số tiền", "Amount")}</th><th>{x("Trạng thái", "Status")}</th></tr></thead><tbody>
        {orders.data.map((row) => <tr key={row.id}>
          <td data-label={x("Đơn", "Order")}><Link className="admin-text-button admin-name-link" to={orderPath(row.code)}>{row.code}</Link><div className="admin-freshness">{vietnamDateTime(row.createdAt, english)}</div></td>
          <td data-label={x("Gói", "Plan")}>{row.planName}{type === "user" && row.subjectType === "company" && <div className="admin-freshness">{x("Mua cho ", "For ")}{row.subjectName ?? row.subjectId}</div>}</td>
          <td data-label={x("Số tiền", "Amount")} className="admin-number"><strong>{formatMoney(row.amount, english)}</strong></td>
          <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={{ paid: "success", pending: "info" }[row.status] ?? "neutral"}>{states[row.status] ?? row.status}</AdminStatusBadge>{row.needsReview && <AdminStatusBadge tone="warning">{x("Cần xem lại", "Needs review")}</AdminStatusBadge>}</td></tr>)}
      </tbody></table></div>}
    </AdminPanel>
    {form && <FormDialog title={x("Tặng gói cho ", "Give a plan to ") + name} onClose={() => setForm(null)} onSubmit={() => void grant()} submitLabel={x("Tặng gói", "Give it")} disabled={locked} command={command} error={error} x={x}>
      <p className="admin-editor-help">{type === "company" ? x("Gói kinh doanh tặng cho công ty: mọi người trong công ty cùng dùng.", "A business plan belongs to the company: everyone in it uses it.") : x("Gói cá nhân chỉ dùng cho phần tài chính cá nhân. Muốn tặng gói kinh doanh thì tặng vào công ty của họ.", "A personal plan covers only personal finance. For a business plan, give it to their company.")} {x("Số ngày tặng nối sau những gì đang có.", "The days follow what is already held.")}</p>
      <div className="admin-form-grid">
        <Field label={x("Gói", "Plan")}><select className="admin-search" data-initial-focus value={form.planId} onChange={(e) => set({ planId: e.target.value })}>
          <option value="">{sale.length ? x("Chọn gói", "Choose a plan") : x("Chưa có gói đang bán", "No plan on sale")}</option>{sale.map((plan) => <option key={plan.id} value={plan.id}>{english ? plan.nameEn : plan.nameVi}</option>)}</select></Field>
        <Field label={x("Số ngày (1–366)", "Days (1–366)")} help={grantDays.map((days) => <button key={days} type="button" className="admin-text-button" onClick={() => set({ days: String(days) })}>{x(`${days} ngày`, `${days} days`)}</button>)}>
          <input className="admin-search" inputMode="numeric" value={form.days} onChange={(e) => set({ days: e.target.value })} /></Field>
      </div>
      <Field label={x("Lý do (lưu trong lịch sử)", "Reason (kept in the history)")}><textarea className="admin-search" rows={2} maxLength={500} value={form.reason} onChange={(e) => set({ reason: e.target.value })} /></Field>
    </FormDialog>}
    {revoking && <AdminReasonDialog danger title={x("Thu hồi gói đã tặng?", "Take this gift back?")} busy={command.busy} error={command.state.status === "error" ? command.state.message : ""} value={revoking.reason}
      onChange={(reason) => setRevoking((old) => ({ ...old, reason }))} confirmLabel={x("Thu hồi", "Take back")} onCancel={() => setRevoking(null)} onConfirm={() => void revoke()}>
      <p><strong>{revoking.row.planName}</strong>, {name}. {x("Gói dừng ngay. Gói khách đã mua chờ phía sau được đẩy lên sớm hơn, không mất ngày nào.", "It ends now. Anything bought that was waiting behind it starts earlier, with no day lost.")}</p>
    </AdminReasonDialog>}
  </>;
}
