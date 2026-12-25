import { useState } from "react";
import { adminBillingApi } from "../services/admin/billing";
import { formatMoney } from "../services/billing/checkoutFormat.mjs";
import { AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { Check, CommandNote, Field, FormDialog, QueryState } from "./AdminBillingParts";
import { campaignPayload, emptyCampaign, isUuid, vietnamDateTime } from "./billingAdmin";

/** Voucher campaigns and their codes. New codes are shown once: the server keeps only their hashes. */
export default function AdminBillingVouchers({ query, plans, command, canWrite, english, x }) {
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState(null);
  const [copied, setCopied] = useState("");
  const locked = !canWrite || command.busy || command.blocked;
  const set = (changes) => setEditor((current) => ({ ...current, form: { ...current.form, ...changes } }));
  const open = (next) => { command.reset(); setError(""); setEditor(next); };
  const planName = (id) => { const plan = plans.find((row) => row.id === id); return plan ? english ? plan.nameEn : plan.nameVi : "—"; };
  const value = (row) => row.kind === "percent" ? x(`Giảm ${row.percent}%`, `${row.percent}% off`) : row.kind === "amount" ? x(`Giảm ${formatMoney(row.amountOff)}`, `${formatMoney(row.amountOff, true)} off`)
    : x(`Tặng ${row.grantDays} ngày ${planName(row.planId)}`, `${row.grantDays} days of ${planName(row.planId)}`);
  const problem = { name: x("Nhập tên chương trình.", "Enter a name."), reason: x("Nhập lý do.", "Enter a reason."), percent: x("Phần trăm từ 1 đến 50.", "The percentage is 1 to 50."),
    amountOff: x("Số tiền giảm là số tròn nghìn.", "The amount off is in whole thousands."), grantDays: x("Số ngày tặng từ 1 đến 366.", "The days given are 1 to 366."), planId: x("Chọn gói.", "Choose a plan."),
    periodDays: x("Kỳ hạn từ 1 đến 1095 ngày.", "The period is 1 to 1095 days."), maxRedemptions: x("Tổng lượt từ 1 đến 1000000, hoặc để trống.", "Total uses are 1 to 1000000, or empty."),
    maxPerBuyer: x("Lượt mỗi người từ 1 đến 100.", "Uses per buyer are 1 to 100."), endsAt: x("Ngày kết thúc phải sau ngày bắt đầu.", "The end must be after the start.") };

  const create = async () => {
    const result = campaignPayload(editor.form);
    if (result.error) { setError(problem[result.error]); return; }
    setError("");
    if (await command.run({ action: "BILLING_CAMPAIGN_CREATE", send: (c) => adminBillingApi.createCampaign(result.payload, c) })) setEditor(null);
  };
  const codes = async () => {
    const { campaign, form } = editor;
    const person = form.userId.trim();
    if (person ? !isUuid(person) : !/^\d{1,4}$/.test(form.count) || Number(form.count) < 1 || Number(form.count) > 1000) {
      setError(x("Số mã từ 1 đến 1000; mã người dùng phải đúng định dạng.", "Make 1 to 1000 codes; the user id must be valid.")); return;
    }
    setError("");
    const answer = await command.run({ action: "BILLING_CODES_CREATE", targetId: campaign.id,
      send: (c) => adminBillingApi.createCodes(campaign.id, { count: person ? 1 : Number(form.count), assignedUserId: person || null }, c) });
    if (answer) { setEditor(null); setCopied(""); setFresh({ name: campaign.name, codes: answer.codes ?? [] }); }
  };
  const pause = (row) => { command.reset(); void command.run({ action: "BILLING_CAMPAIGN_PAUSE", targetId: row.id, version: row.version, send: (c) => adminBillingApi.pauseCampaign(row.id, !row.paused, c) }); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(fresh.codes.join("\n")); setCopied(x("Đã sao chép", "Copied")); }
    catch { setCopied(x("Không sao chép được. Hãy chọn và sao chép tay.", "Could not copy. Select and copy by hand.")); }
  };
  const sellable = (kind) => plans.filter((plan) => plan.kind === kind && !plan.isDefault && !plan.retiredAt);

  return <AdminPanel title={x("Chương trình voucher", "Voucher campaigns")}>
    <div className="admin-toolbar"><p className="admin-editor-help">{x("Khách nhập mã ở trang thanh toán trên website. Mã tặng ngày (0 đ) kích hoạt ngay và chỉ phát dạng dùng một lần hoặc gán cho một người.",
      "Buyers type the code on the website checkout. Day vouchers (0 VND) activate at once and only come as single-use or assigned codes.")}</p>
      <button type="button" className="admin-primary-button" disabled={locked} onClick={() => open({ mode: "campaign", form: emptyCampaign() })}>{x("Tạo chương trình", "New campaign")}</button></div>
    {!editor && <CommandNote state={command.state} x={x} />}
    {fresh && <AdminState tone="success" title={x("Mã mới của ", "New codes of ") + fresh.name}
      action={<div className="admin-row-actions"><button type="button" className="admin-text-button" onClick={() => void copy()}>{x("Sao chép tất cả", "Copy all")}</button><button type="button" className="admin-text-button" onClick={() => setFresh(null)}>{x("Tôi đã lưu, đóng", "I saved them, close")}</button><span role="status">{copied}</span></div>}>
      <p>{x("Mã chỉ hiện một lần này, đóng là không xem lại được.", "The codes are shown only this once.")}</p>
      <textarea className="admin-search admin-mono" readOnly rows={Math.min(8, Math.max(2, fresh.codes.length))} value={fresh.codes.join("\n")} aria-label={x("Mã voucher mới", "New voucher codes")} /></AdminState>}
    <QueryState query={query} x={x} empty={x("Chưa có chương trình nào", "No campaigns yet")} />
    {query.data?.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Chương trình", "Campaign")}</th><th>{x("Ưu đãi", "Offer")}</th><th>{x("Thời gian (giờ Việt Nam)", "Time (Vietnam)")}</th><th>{x("Lượt dùng", "Uses")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
      {query.data.map((row) => <tr key={row.id}>
        <td data-label={x("Chương trình", "Campaign")}><strong>{row.name}</strong><div className="admin-freshness">{row.reason}</div>{row.paused ? <AdminStatusBadge tone="warning">{x("Đang dừng", "Paused")}</AdminStatusBadge> : <AdminStatusBadge tone="success">{x("Đang chạy", "Running")}</AdminStatusBadge>}</td>
        <td data-label={x("Ưu đãi", "Offer")}>{value(row)}<div className="admin-freshness">{row.planKind === "business" ? x("Gói kinh doanh", "Business plans") : x("Gói cá nhân", "Personal plans")}{row.kind !== "days" && row.planId ? ` · ${planName(row.planId)}` : ""}{row.periodDays ? x(` · kỳ ${row.periodDays} ngày`, ` · ${row.periodDays} days`) : ""}{row.newCustomersOnly ? x(" · khách mới", " · new customers") : ""}</div></td>
        <td data-label={x("Thời gian", "Time")}>{vietnamDateTime(row.startsAt, english)}<br />{row.endsAt ? vietnamDateTime(row.endsAt, english) : x("Không hết hạn", "No end")}</td>
        <td data-label={x("Lượt dùng", "Uses")}>{row.used}{row.maxRedemptions ? ` / ${row.maxRedemptions}` : ""}<div className="admin-freshness">{x(`${row.reserved} đang giữ chỗ · ${row.codes} mã`, `${row.reserved} reserved · ${row.codes} codes`)}</div></td>
        <td className="admin-actions"><div className="admin-row-actions"><button type="button" className="admin-text-button" disabled={locked} onClick={() => open({ mode: "codes", campaign: row, form: { count: "1", userId: "" } })}>{x("Sinh mã", "Make codes")}</button>
          <button type="button" className="admin-text-button" disabled={locked} onClick={() => pause(row)}>{row.paused ? x("Chạy lại", "Resume") : x("Dừng", "Pause")}</button></div></td>
      </tr>)}
    </tbody></table></div>}

    {editor?.mode === "campaign" && <FormDialog title={x("Tạo chương trình", "New campaign")} onClose={() => setEditor(null)} onSubmit={create} submitLabel={x("Tạo", "Create")} disabled={!canWrite} command={command} error={error} x={x}>
      <div className="admin-form-grid">
        <Field label={x("Tên", "Name")}><input className="admin-search" required maxLength={100} value={editor.form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label={x("Loại ưu đãi", "Offer")}><select className="admin-search" value={editor.form.kind} onChange={(e) => set({ kind: e.target.value })}>
          <option value="percent">{x("Giảm phần trăm", "Percentage off")}</option><option value="amount">{x("Giảm số tiền", "Amount off")}</option><option value="days">{x("Tặng ngày dùng (0 đ)", "Free days (0 VND)")}</option></select></Field>
        {editor.form.kind === "percent" && <Field label={x("Phần trăm (1–50)", "Percentage (1–50)")}><input className="admin-search" inputMode="numeric" value={editor.form.percent} onChange={(e) => set({ percent: e.target.value })} /></Field>}
        {editor.form.kind === "amount" && <Field label={x("Số tiền giảm (đồng)", "Amount off (VND)")} help={x("Không bao giờ giảm quá nửa giá.", "Never more than half the price.")}><input className="admin-search" inputMode="numeric" value={editor.form.amountOff} onChange={(e) => set({ amountOff: e.target.value })} /></Field>}
        {editor.form.kind === "days" && <Field label={x("Số ngày tặng", "Days given")}><input className="admin-search" inputMode="numeric" value={editor.form.grantDays} onChange={(e) => set({ grantDays: e.target.value })} /></Field>}
        <Field label={x("Loại gói", "Kind of plan")}><select className="admin-search" value={editor.form.planKind} onChange={(e) => set({ planKind: e.target.value, planId: "" })}><option value="business">{x("Kinh doanh", "Business")}</option><option value="personal">{x("Cá nhân", "Personal")}</option></select></Field>
        <Field label={x("Gói", "Plan")}><select className="admin-search" value={editor.form.planId} onChange={(e) => set({ planId: e.target.value })}><option value="">{editor.form.kind === "days" ? x("Chọn gói", "Choose a plan") : x("Mọi gói", "Any plan")}</option>{sellable(editor.form.planKind).map((plan) => <option key={plan.id} value={plan.id}>{planName(plan.id)}</option>)}</select></Field>
        {editor.form.kind !== "days" && <Field label={x("Chỉ cho kỳ hạn (ngày, để trống là mọi kỳ)", "Only this period (days, empty for any)")}><input className="admin-search" inputMode="numeric" value={editor.form.periodDays} onChange={(e) => set({ periodDays: e.target.value })} /></Field>}
        <Field label={x("Bắt đầu (giờ Việt Nam, để trống là ngay)", "Starts (Vietnam time, empty for now)")}><input className="admin-search" type="datetime-local" value={editor.form.startsAt} onChange={(e) => set({ startsAt: e.target.value })} /></Field>
        <Field label={x("Kết thúc (để trống là không hết hạn)", "Ends (empty for no end)")}><input className="admin-search" type="datetime-local" value={editor.form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} /></Field>
        <Field label={x("Tổng lượt (để trống là không giới hạn)", "Total uses (empty for no limit)")}><input className="admin-search" inputMode="numeric" value={editor.form.maxRedemptions} onChange={(e) => set({ maxRedemptions: e.target.value })} /></Field>
        <Field label={x("Lượt mỗi người", "Uses per buyer")}><input className="admin-search" inputMode="numeric" value={editor.form.maxPerBuyer} onChange={(e) => set({ maxPerBuyer: e.target.value })} /></Field>
        {editor.form.kind !== "days" && <Field label={x("Mã dùng chung (không bắt buộc)", "Shared code (optional)")} help={x("4 đến 32 chữ cái không dấu hoặc số.", "4 to 32 letters or digits.")}><input className="admin-search" autoComplete="off" value={editor.form.sharedCode} onChange={(e) => set({ sharedCode: e.target.value })} /></Field>}
        <Field label={x("Lý do", "Reason")}><textarea className="admin-search" required rows={2} maxLength={500} value={editor.form.reason} onChange={(e) => set({ reason: e.target.value })} /></Field>
      </div>
      <Check label={x("Chỉ khách mới", "New customers only")} checked={editor.form.newCustomersOnly} onChange={(newCustomersOnly) => set({ newCustomersOnly })} />
    </FormDialog>}

    {editor?.mode === "codes" && <FormDialog title={x("Sinh mã: ", "Make codes: ") + editor.campaign.name} onClose={() => setEditor(null)} onSubmit={codes} submitLabel={x("Sinh mã", "Make codes")} disabled={!canWrite} command={command} error={error} x={x}>
      <p className="admin-editor-help">{x("Mỗi mã dùng một lần. Mã hiện một lần ngay sau khi sinh, máy chủ không lưu mã gốc.", "Each code works once. The codes are shown once right after; the server does not keep them.")}</p>
      <div className="admin-form-grid"><Field label={x("Số mã (1–1000)", "How many (1–1000)")}><input className="admin-search" inputMode="numeric" disabled={Boolean(editor.form.userId.trim())} value={editor.form.userId.trim() ? "1" : editor.form.count} onChange={(e) => set({ count: e.target.value })} /></Field>
        <Field label={x("Gán cho người dùng (ID, không bắt buộc)", "Only for user (ID, optional)")}><input className="admin-search admin-mono" value={editor.form.userId} onChange={(e) => set({ userId: e.target.value })} /></Field></div>
    </FormDialog>}
  </AdminPanel>;
}
