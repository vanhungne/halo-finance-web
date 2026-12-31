import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { createAdminConfigurationApi, deleteAdminConfigurationApi, getAdminConfigurationApi, updateAdminConfigurationApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminCommandResult, AdminListState, AdminModal, AdminPagination, AdminPanel, AdminReasonDialog, AdminSearchBox, AdminSelectFilter } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { adminQueryKey, parseAdminLimit } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { totalPagesOf, useAdminText, writeFilters } from "./useAdminText";

/** System parameters. The server never sends a stored value back, so a change is always the whole new value. */
export default function AdminConfigurationPage() {
  const { x, number, dateTime } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.configuration.read");
  const allow = (action) => can("admin.configuration.mutate", action);
  const [params, setParams] = useSearchParams();
  const set = (changes) => writeFilters(setParams, changes);
  const page = /^[1-9]\d{0,4}$/.test(params.get("page") ?? "") ? Number(params.get("page")) : 1;
  const filters = { Keyword: params.get("keyword") ?? "", PageIndex: page, PageSize: parseAdminLimit(params.get("size"), 20) };
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "configuration", filters), queryFn: ({ signal }) => getAdminConfigurationApi(filters, { signal }), enabled: Boolean(actorId && enabled) });
  const command = useAdminCommand(actorId);
  const [editor, setEditor] = useState(null);
  const [removing, setRemoving] = useState(null);
  const items = list.data?.items ?? [];
  const locked = command.busy || command.blocked;
  const failed = command.state.status === "error" ? command.state.message : "";
  const types = [["string", x("Chữ", "Text")], ["bool", x("Bật/tắt (true/false)", "On/off (true/false)")], ["int", x("Số nguyên", "Whole number")], ["decimal", x("Số thập phân", "Decimal")], ["datetime", x("Ngày giờ", "Date and time")], ["json", "JSON"]];
  const typeName = (code) => types.find(([key]) => key === code)?.[1] ?? code ?? "—";
  const change = (changes) => setEditor((value) => ({ ...value, form: { ...value.form, ...changes } }));
  const open = (item) => { command.reset(); setEditor({ item, form: { Key: item?.key ?? "", Value: "", ValueType: item?.valueType ?? "string", Category: item?.category ?? "General", Description: item?.description ?? "" } }); };
  const save = async () => {
    const { item, form } = editor;
    if (await command.run(item ? { action: "SYSTEM_CONFIG_UPDATE", targetId: item.id, version: item.lastUpdatedTime, send: (c) => updateAdminConfigurationApi(item.id, { ...form, ExpectedLastUpdatedAt: item.lastUpdatedTime }, c) }
      : { action: "SYSTEM_CONFIG_CREATE", send: (c) => createAdminConfigurationApi(form, c) })) setEditor(null);
  };
  const remove = async () => {
    const { item, reason } = removing;
    if (await command.run({ action: "SYSTEM_CONFIG_DELETE", targetId: item.id, version: item.lastUpdatedTime, send: (c) => deleteAdminConfigurationApi(item.id, { ExpectedLastUpdatedAt: item.lastUpdatedTime, Reason: reason.trim() }, c) })) setRemoving(null);
  };
  return <div className="admin-content">
    <AdminPageHeader title={x("Cấu hình", "Settings")} description={x("Tham số hệ thống. Giá trị đang lưu không hiện ra ở đây; muốn đổi thì nhập lại toàn bộ giá trị mới.", "System parameters. Stored values are never shown here; to change one, enter the whole new value.")}
      actions={enabled && allow("create") && <button type="button" className="admin-primary-button" disabled={locked} onClick={() => open(null)}><Plus size={16} aria-hidden="true" />{x("Thêm tham số", "Add a setting")}</button>} />
    {!enabled ? <AdminNoAccess /> : <>
      {!editor && !removing && <AdminCommandResult state={command.state} />}
      <AdminPanel>
        <div className="admin-toolbar"><AdminSearchBox label={x("Tìm tham số", "Find a setting")} value={filters.Keyword} onChange={(keyword) => set({ keyword, page: "" })} placeholder={x("Tên, nhóm hoặc mô tả", "Name, group or description")} /></div>
        <AdminListState query={list} count={items.length} emptyTitle={x("Không có tham số nào", "No settings")} emptyHelp={filters.Keyword ? x("Thử từ khoá khác.", "Try another word.") : undefined} />
        {items.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Tên", "Name")}</th><th>{x("Nhóm", "Group")}</th><th>{x("Kiểu", "Type")}</th><th>{x("Giá trị", "Value")}</th><th>{x("Cập nhật", "Updated")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
          {items.map((item) => {
            const isMaintenance = item.key === "SystemMaintenanceMode";
            const isManagedSecret = item.category === "AI_GATEWAY" || item.valueType === "secret";
            return <tr key={item.id}><td data-label={x("Tên", "Name")}><strong>{item.key}</strong>{item.description && <span className="admin-freshness">{item.description}</span>}</td><td data-label={x("Nhóm", "Group")}>{item.category || "—"}</td><td data-label={x("Kiểu", "Type")}>{typeName(item.valueType)}</td>
              <td data-label={x("Giá trị", "Value")}><span className="admin-mono">{x(`Đã ẩn, ${number(item.valueLength)} ký tự`, `Hidden, ${number(item.valueLength)} characters`)}</span></td><td data-label={x("Cập nhật", "Updated")} className="admin-nowrap">{dateTime(item.lastUpdatedTime)}</td>
              <td className="admin-actions"><div className="admin-row-actions">{isMaintenance ? <span className="admin-freshness">{x("Đổi tại Bảo trì", "Manage in Operations")}</span> : isManagedSecret ? <span className="admin-freshness">{x("Đổi tại AI quét hoá đơn", "Manage in Receipt AI")}</span> : <>{allow("update") && <button type="button" className="admin-text-button" disabled={locked} onClick={() => open(item)}>{x("Đổi giá trị", "Change")}</button>}{allow("delete") && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => { command.reset(); setRemoving({ item, reason: "" }); }}>{x("Xoá", "Delete")}</button>}</>}</div></td></tr>;
          })}
        </tbody></table></div>}
        {totalPagesOf(list.data, filters.PageSize) > 1 && <AdminPagination page={page} totalPages={totalPagesOf(list.data, filters.PageSize)} onFirst={() => set({ page: "" })} onPrevious={() => set({ page: page - 1 })} onNext={() => set({ page: page + 1 })} />}
      </AdminPanel>
    </>}
    {editor && <AdminModal open busy={command.busy} onClose={() => setEditor(null)} className="admin-dialog" labelledBy="admin-configuration-title"><form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <h2 id="admin-configuration-title">{editor.item ? x("Đổi giá trị: ", "Change: ") + editor.item.key : x("Thêm tham số", "Add a setting")}</h2>
      <fieldset className="admin-editor-fields" disabled={command.busy}><div className="admin-form-grid">
        {!editor.item && <label className="admin-search-label admin-form-wide"><span>{x("Tên", "Name")}</span><input data-initial-focus className="admin-search" maxLength={128} required value={editor.form.Key} onChange={(event) => change({ Key: event.target.value })} /></label>}
        <label className="admin-search-label admin-form-wide"><span>{x("Giá trị mới", "New value")}</span><textarea className="admin-search" rows={4} maxLength={16384} required value={editor.form.Value} onChange={(event) => change({ Value: event.target.value })} /></label>
        <AdminSelectFilter label={x("Kiểu", "Type")} value={editor.form.ValueType} onChange={(ValueType) => change({ ValueType })} options={types} />
        <label className="admin-search-label"><span>{x("Nhóm", "Group")}</span><input className="admin-search" maxLength={64} required value={editor.form.Category} onChange={(event) => change({ Category: event.target.value })} /></label>
        <label className="admin-search-label admin-form-wide"><span>{x("Mô tả", "Description")}</span><textarea className="admin-search" rows={2} maxLength={1000} value={editor.form.Description} onChange={(event) => change({ Description: event.target.value })} /></label>
      </div></fieldset>
      {failed && <AdminState tone="danger" title={x("Chưa lưu được", "Not saved")}>{failed}</AdminState>}
      <div className="admin-dialog-actions"><button type="button" className="admin-secondary-button" disabled={command.busy} onClick={() => setEditor(null)}>{x("Huỷ", "Cancel")}</button><button type="submit" className="admin-primary-button" disabled={locked || !editor.form.Value.trim()}>{command.busy ? x("Đang lưu…", "Saving…") : x("Lưu", "Save")}</button></div>
    </form></AdminModal>}
    {removing && <AdminReasonDialog danger title={x("Xoá tham số này?", "Delete this setting?")} busy={command.busy} error={failed} value={removing.reason} onChange={(reason) => setRemoving((value) => ({ ...value, reason }))} confirmLabel={x("Xoá", "Delete")} onCancel={() => setRemoving(null)} onConfirm={() => void remove()}><strong>{removing.item.key}</strong>. {x("Phần của hệ thống đang dùng tham số này sẽ quay về giá trị mặc định.", "Whatever uses it falls back to its default.")}</AdminReasonDialog>}
  </div>;
}
