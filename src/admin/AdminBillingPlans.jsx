import { useState } from "react";
import { adminBillingApi } from "../services/admin/billing";
import { formatMoney, periodLabel } from "../services/billing/checkoutFormat.mjs";
import { AdminDangerConfirmation, AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import { Check, CommandNote, Field, FormDialog, QueryState } from "./AdminBillingParts";
import { BILLING_FEATURES, draftForm, draftPayload } from "./billingAdmin";

const find = (plan, status) => plan.versions.find((row) => row.status === status);

/** Plans: names, a draft of limits and prices, publishing it, and taking a plan off sale. What customers already hold never changes. */
export default function AdminBillingPlans({ query, command, canWrite, english, x }) {
  const [editor, setEditor] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [error, setError] = useState("");
  const plans = query.data ?? [];
  const locked = !canWrite || command.busy || command.blocked;
  const open = (next) => { command.reset(); setError(""); setEditor(next); };
  const set = (changes) => setEditor((current) => ({ ...current, form: { ...current.form, ...changes } }));
  const setPrice = (index, changes) => set({ prices: editor.form.prices.map((row, i) => i === index ? { ...row, ...changes } : row) });
  const money = (value) => formatMoney(value, english);

  const text = (plan) => open({ mode: "text", plan, form: plan ? { nameVi: plan.nameVi, nameEn: plan.nameEn, descriptionVi: plan.descriptionVi, descriptionEn: plan.descriptionEn, sortOrder: String(plan.sortOrder) }
    : { kind: "business", code: "", isDefault: false, nameVi: "", nameEn: "", descriptionVi: "", descriptionEn: "", sortOrder: "50" } });

  const submitText = async () => {
    const { plan, form } = editor;
    if (!/^\d{1,4}$/.test(form.sortOrder.trim())) { setError(x("Thứ tự là số từ 0 đến 9999.", "The order is a number from 0 to 9999.")); return; }
    setError("");
    const names = { nameVi: form.nameVi, nameEn: form.nameEn, descriptionVi: form.descriptionVi || null, descriptionEn: form.descriptionEn || null, sortOrder: Number(form.sortOrder) };
    const saved = await command.run(plan
      ? { action: "BILLING_PLAN_UPDATE", targetId: plan.id, version: plan.version, send: (c) => adminBillingApi.updatePlan(plan.id, names, c) }
      : { action: "BILLING_PLAN_CREATE", send: (c) => adminBillingApi.createPlan({ kind: form.kind, code: form.code.trim(), isDefault: form.isDefault, ...names }, c) });
    if (saved) setEditor(null);
  };
  const submitDraft = async () => {
    const { plan, form } = editor;
    const result = draftPayload(plan, form);
    if (result.error) {
      setError(result.error === "prices"
        ? x("Gói bán cần 1 đến 4 mức giá, mỗi kỳ hạn một mức, giá là số tròn nghìn từ 1000.", "A plan on sale needs 1 to 4 prices, one per period, in whole thousands from 1000.")
        : x("Giới hạn là số từ 0 đến 1000000, hoặc để trống nếu không giới hạn.", "A limit is a number from 0 to 1000000, or empty for unlimited."));
      return;
    }
    setError("");
    const saved = await command.run({ action: "BILLING_DRAFT_SAVE", targetId: plan.id, version: find(plan, "draft")?.version ?? 0,
      send: (c) => adminBillingApi.saveDraft(plan.id, result.payload, c) });
    if (saved) setEditor(null);
  };
  const confirm = async () => {
    const { kind, plan } = confirming;
    setConfirming(null);
    const draft = find(plan, "draft");
    if (kind === "publish") await command.run({ action: "BILLING_PLAN_PUBLISH", targetId: plan.id, version: draft.version, send: (c) => adminBillingApi.publish(plan.id, c) });
    else if (kind === "discard") await command.run({ action: "BILLING_DRAFT_DISCARD", targetId: plan.id, version: draft.version, send: (c) => adminBillingApi.discardDraft(plan.id, c) });
    else await command.run({ action: "BILLING_PLAN_RETIRE", targetId: plan.id, version: plan.version, send: (c) => adminBillingApi.retire(plan.id, c) });
  };
  const ask = (kind, plan) => { command.reset(); setConfirming({ kind, plan }); };
  const summary = (version) => <>
    {version.prices.length === 0 ? <div>{x("Miễn phí", "Free")}</div> : version.prices.map((price) => <div key={price.periodDays}>{periodLabel(price.periodDays, english)}: <strong>{money(price.amount)}</strong></div>)}
    <details><summary className="admin-text-button">{x("Quyền lợi", "Entitlements")}</summary>
      {version.features.map((feature) => <div key={feature.key}>{feature.name}: {feature.type === "flag" ? feature.enabled ? x("có", "yes") : x("không", "no") : feature.limit ?? x("không giới hạn", "unlimited")}</div>)}
    </details>
  </>;

  return <AdminPanel title={x("Các gói", "Plans")}>
    <div className="admin-toolbar"><p className="admin-editor-help">{x("Sửa giới hạn hoặc giá là tạo bản nháp; khách chỉ thấy sau khi phát hành. Ai đang dùng gói thì giữ nguyên quyền lợi đã mua.",
      "Changing limits or prices makes a draft; customers see it only once published. Whoever holds a plan keeps what they bought.")}</p>
      <button type="button" className="admin-primary-button" disabled={locked} onClick={() => text(null)}>{x("Tạo gói", "New plan")}</button></div>
    {!editor && <CommandNote state={command.state} x={x} />}
    <QueryState query={query} x={x} empty={x("Chưa có gói nào", "No plans yet")} />
    {plans.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Gói", "Plan")}</th><th>{x("Đang bán", "On sale")}</th><th>{x("Bản nháp", "Draft")}</th><th className="admin-number">{x("Đang dùng", "In use")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
      {plans.map((plan) => { const live = find(plan, "published"); const draft = find(plan, "draft"); return <tr key={plan.id}>
        <td data-label={x("Gói", "Plan")}><strong>{english ? plan.nameEn : plan.nameVi}</strong><div className="admin-freshness">{plan.code} · {plan.kind === "business" ? x("kinh doanh", "business") : x("cá nhân", "personal")}</div>
          {plan.isDefault && <AdminStatusBadge>{x("Mặc định", "Default")}</AdminStatusBadge>}{plan.retiredAt && <AdminStatusBadge tone="warning">{x("Đã ngừng bán", "Off sale")}</AdminStatusBadge>}</td>
        <td data-label={x("Đang bán", "On sale")}>{live ? <>{summary(live)}<div className="admin-freshness">{x("Phiên bản", "Version")} {live.number}</div></> : "—"}</td>
        <td data-label={x("Bản nháp", "Draft")}>{draft ? summary(draft) : "—"}</td>
        <td data-label={x("Đang dùng", "In use")} className="admin-number">{plan.currentPeriods}</td>
        <td className="admin-actions"><div className="admin-row-actions">
          <button type="button" className="admin-text-button" disabled={locked} onClick={() => text(plan)}>{x("Tên & mô tả", "Name & text")}</button>
          {!plan.retiredAt && <button type="button" className="admin-text-button" disabled={locked} onClick={() => open({ mode: "draft", plan, form: draftForm(plan) })}>{draft ? x("Sửa nháp", "Edit draft") : x("Tạo nháp", "New draft")}</button>}
          {draft && <button type="button" className="admin-text-button" disabled={locked} onClick={() => ask("publish", plan)}>{x("Phát hành", "Publish")}</button>}
          {draft && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => ask("discard", plan)}>{x("Bỏ nháp", "Discard draft")}</button>}
          {live && !plan.isDefault && !plan.retiredAt && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => ask("retire", plan)}>{x("Ngừng bán", "Take off sale")}</button>}
        </div></td></tr>; })}
    </tbody></table></div>}

    {editor?.mode === "text" && <FormDialog title={editor.plan ? x("Sửa tên và mô tả", "Edit name and text") : x("Tạo gói", "New plan")} onClose={() => setEditor(null)} onSubmit={submitText}
      submitLabel={x("Lưu", "Save")} disabled={!canWrite} command={command} error={error} x={x}>
      {!editor.plan && <><div className="admin-form-grid">
        <Field label={x("Loại gói", "Kind")}><select className="admin-search" value={editor.form.kind} onChange={(e) => set({ kind: e.target.value })}><option value="business">{x("Kinh doanh", "Business")}</option><option value="personal">{x("Cá nhân", "Personal")}</option></select></Field>
        <Field label={x("Mã gói (không đổi được)", "Code (permanent)")}><input className="admin-search" required pattern="[a-z][a-z0-9._\-]{1,47}" placeholder="biz.plus" value={editor.form.code} onChange={(e) => set({ code: e.target.value })} /></Field>
      </div><Check label={x("Gói mặc định: miễn phí, không bán (mỗi loại một gói)", "Default plan: free, never sold (one per kind)")} checked={editor.form.isDefault} onChange={(isDefault) => set({ isDefault })} /></>}
      <div className="admin-form-grid">
        <Field label={x("Tên tiếng Việt", "Vietnamese name")}><input className="admin-search" required maxLength={100} value={editor.form.nameVi} onChange={(e) => set({ nameVi: e.target.value })} /></Field>
        <Field label={x("Tên tiếng Anh", "English name")}><input className="admin-search" required maxLength={100} value={editor.form.nameEn} onChange={(e) => set({ nameEn: e.target.value })} /></Field>
        <Field label={x("Mô tả tiếng Việt", "Vietnamese description")}><textarea className="admin-search" rows={2} maxLength={500} value={editor.form.descriptionVi} onChange={(e) => set({ descriptionVi: e.target.value })} /></Field>
        <Field label={x("Mô tả tiếng Anh", "English description")}><textarea className="admin-search" rows={2} maxLength={500} value={editor.form.descriptionEn} onChange={(e) => set({ descriptionEn: e.target.value })} /></Field>
        <Field label={x("Thứ tự (gói cao hơn có số lớn hơn)", "Order (a higher plan has a larger number)")}><input className="admin-search" inputMode="numeric" required value={editor.form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} /></Field>
      </div>
    </FormDialog>}

    {editor?.mode === "draft" && <FormDialog title={x("Bản nháp: ", "Draft: ") + (english ? editor.plan.nameEn : editor.plan.nameVi)} onClose={() => setEditor(null)} onSubmit={submitDraft}
      submitLabel={x("Lưu nháp", "Save draft")} disabled={!canWrite} command={command} error={error} x={x}>
      <div className="admin-form-grid">{BILLING_FEATURES[editor.plan.kind].filter((f) => f.type === "limit").map((f) => <Field key={f.key} label={x(f.vi, f.en)}>
        <input className="admin-search" inputMode="numeric" placeholder={x("Không giới hạn", "Unlimited")} value={editor.form.values[f.key]} onChange={(e) => set({ values: { ...editor.form.values, [f.key]: e.target.value } })} /></Field>)}</div>
      {BILLING_FEATURES[editor.plan.kind].filter((f) => f.type === "flag").map((f) => <Check key={f.key} label={x(f.vi, f.en)} checked={editor.form.values[f.key]} onChange={(on) => set({ values: { ...editor.form.values, [f.key]: on } })} />)}
      {editor.plan.isDefault ? <p className="admin-editor-help">{x("Gói mặc định miễn phí nên không có giá.", "The default plan is free, so it has no price.")}</p> : <>
        <h3 className="admin-editor-heading">{x("Giá", "Prices")}</h3>
        {editor.form.prices.map((row, index) => <div className="admin-form-grid" key={index}>
          <Field label={x("Số ngày", "Days")}><input className="admin-search" inputMode="numeric" value={row.periodDays} onChange={(e) => setPrice(index, { periodDays: e.target.value })} /></Field>
          <Field label={x("Giá (đồng)", "Price (VND)")}><input className="admin-search" inputMode="numeric" value={row.amount} onChange={(e) => setPrice(index, { amount: e.target.value })} /></Field>
          <div><strong>{money(row.amount)}</strong> <button type="button" className="admin-text-button admin-text-button-danger" onClick={() => set({ prices: editor.form.prices.filter((_, i) => i !== index) })}>{x("Bỏ mức này", "Remove")}</button></div>
        </div>)}
        {editor.form.prices.length < 4 && <button type="button" className="admin-text-button" onClick={() => set({ prices: [...editor.form.prices, { periodDays: "", amount: "" }] })}>{x("Thêm mức giá", "Add a price")}</button>}
      </>}
    </FormDialog>}

    <AdminDangerConfirmation open={Boolean(confirming)} onCancel={() => setConfirming(null)} onConfirm={() => void confirm()}
      title={confirming?.kind === "publish" ? x("Phát hành bản nháp?", "Publish the draft?") : confirming?.kind === "discard" ? x("Bỏ bản nháp?", "Discard the draft?") : x("Ngừng bán gói này?", "Take this plan off sale?")}
      confirmLabel={confirming?.kind === "publish" ? x("Phát hành", "Publish") : confirming?.kind === "discard" ? x("Bỏ nháp", "Discard") : x("Ngừng bán", "Take off sale")}
      description={confirming && <><strong>{english ? confirming.plan.nameEn : confirming.plan.nameVi}</strong>. {confirming.kind === "publish"
        ? confirming.plan.isDefault ? x("Gói mặc định áp dụng ngay cho mọi người đang dùng miễn phí. Ai vượt giới hạn mới có 7 ngày trước khi chỉ xem được.", "A default plan applies at once to everyone on the free plan. Whoever is over the new limits has 7 days before becoming view-only.")
          : x("Người mua mới theo giới hạn và giá mới. Người đang dùng không đổi.", "New buyers get the new limits and prices. Current holders do not change.")
        : confirming.kind === "discard" ? x("Các thay đổi trong bản nháp sẽ mất.", "The changes in the draft are lost.")
          : x("Không ai mua hay gia hạn được nữa. Người đang dùng vẫn dùng đến hết kỳ.", "Nobody can buy or renew it any more. Current holders keep it until their period ends.")}</>} />
  </AdminPanel>;
}
