import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { createAdminReportTypeApi, deleteAdminReportTypeApi, getAdminReportTypesApi, updateAdminReportTypeApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminCommandResult, AdminDangerConfirmation, AdminListState, AdminModal, AdminPagination, AdminPanel, AdminSearchBox, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { adminQueryKey } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { useAdminText, writeFilters } from "./useAdminText";

/** The kinds of report people choose from in the app. A kind that reports use cannot be deleted. */
export default function AdminReportTypesPanel() {
  const { x } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.report-types.read");
  const [params, setParams] = useSearchParams();
  const filters = { Keyword: params.get("typeKeyword") || undefined, IncludeDeleted: params.get("typeArchived") === "true", Cursor: params.get("typeCursor") || undefined, Limit: 25 };
  const set = (changes) => writeFilters(setParams, changes);
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "report-types", filters), queryFn: ({ signal }) => getAdminReportTypesApi(filters, { signal }), enabled: Boolean(actorId && enabled) });
  const command = useAdminCommand(actorId);
  const [draft, setDraft] = useState(null);
  const [removing, setRemoving] = useState(null);
  const types = list.data?.items ?? [];
  const locked = command.busy || command.blocked;
  const open = (type) => { command.reset(); setDraft({ type, name: type?.name ?? "", description: type?.description ?? "" }); };
  const save = async () => {
    const { type } = draft;
    const payload = { name: draft.name.trim(), description: draft.description.trim() || null };
    if (await command.run(type ? { action: "REPORT_TYPE_UPDATE", targetId: type.id, version: type.version, send: (c) => updateAdminReportTypeApi(type.id, payload, c) }
      : { action: "REPORT_TYPE_CREATE", send: (c) => createAdminReportTypeApi(payload, c) })) setDraft(null);
  };
  const remove = async () => {
    const type = removing; setRemoving(null);
    await command.run({ action: "REPORT_TYPE_DELETE", targetId: type.id, version: type.version, send: (c) => deleteAdminReportTypeApi(type.id, c) });
  };
  if (!enabled) return <AdminNoAccess />;
  return <>
    {!draft && <AdminCommandResult state={command.state} />}
    <AdminPanel>
      <div className="admin-toolbar">
        <AdminSearchBox label={x("Tìm loại báo cáo", "Find a type")} value={filters.Keyword ?? ""} onChange={(typeKeyword) => set({ typeKeyword, typeCursor: "" })} placeholder={x("Tên loại", "Type name")} />
        <label className="admin-subscription-toggle"><input type="checkbox" checked={filters.IncludeDeleted} onChange={(event) => set({ typeArchived: event.target.checked ? "true" : "", typeCursor: "" })} />{x("Gồm loại đã xoá", "Include deleted")}</label>
        {can("admin.report-types.crud", "create") && <button type="button" className="admin-primary-button" disabled={locked} onClick={() => open(null)}><Plus size={16} aria-hidden="true" />{x("Thêm loại", "Add a type")}</button>}
      </div>
      <AdminListState query={list} count={types.length} onFirst={filters.Cursor ? () => set({ typeCursor: "" }) : undefined} emptyTitle={x("Không có loại báo cáo nào", "No report types")} />
      {types.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Tên", "Name")}</th><th>{x("Mô tả", "Description")}</th><th>{x("Trạng thái", "Status")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
        {types.map((type) => <tr key={type.id}><td data-label={x("Tên", "Name")}><strong>{type.name}</strong></td><td data-label={x("Mô tả", "Description")}>{type.description || "—"}</td>
          <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={type.isDeleted ? "neutral" : "success"}>{type.isDeleted ? x("Đã xoá", "Deleted") : x("Đang dùng", "In use")}</AdminStatusBadge>{type.hasReports && <span className="admin-freshness">{x("Đã có báo cáo dùng", "Reports use it")}</span>}</td>
          <td className="admin-actions"><div className="admin-row-actions">{!type.isDeleted && can("admin.report-types.crud", "update") && <button type="button" className="admin-text-button" disabled={locked} onClick={() => open(type)}>{x("Sửa", "Edit")}</button>}
            {!type.isDeleted && !type.hasReports && can("admin.report-types.crud", "delete") && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => { command.reset(); setRemoving(type); }}>{x("Xoá", "Delete")}</button>}</div></td></tr>)}
      </tbody></table></div>}
      {list.data && <AdminPagination hasMore={list.data.hasMore} hasFirst={Boolean(filters.Cursor)} onFirst={() => set({ typeCursor: "" })} onNext={() => set({ typeCursor: list.data.nextCursor })} />}
    </AdminPanel>
    {draft && <AdminModal open busy={command.busy} onClose={() => setDraft(null)} className="admin-dialog" labelledBy="admin-type-title"><form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <h2 id="admin-type-title">{draft.type ? x("Sửa loại báo cáo", "Edit report type") : x("Thêm loại báo cáo", "Add a report type")}</h2>
      <fieldset className="admin-editor-fields" disabled={command.busy}><div className="admin-form-grid">
        <label className="admin-search-label admin-form-wide"><span>{x("Tên", "Name")}</span><input data-initial-focus className="admin-search" required maxLength={255} value={draft.name} onChange={(event) => setDraft((value) => ({ ...value, name: event.target.value }))} /></label>
        <label className="admin-search-label admin-form-wide"><span>{x("Mô tả (không bắt buộc)", "Description (optional)")}</span><textarea className="admin-search" rows={3} maxLength={500} value={draft.description} onChange={(event) => setDraft((value) => ({ ...value, description: event.target.value }))} /></label>
      </div></fieldset>
      {command.state.status === "error" && <AdminState tone="danger" title={x("Chưa lưu được", "Not saved")}>{command.state.message}</AdminState>}
      <div className="admin-dialog-actions"><button type="button" className="admin-secondary-button" disabled={command.busy} onClick={() => setDraft(null)}>{x("Huỷ", "Cancel")}</button><button type="submit" className="admin-primary-button" disabled={locked || !draft.name.trim()}>{command.busy ? x("Đang lưu…", "Saving…") : x("Lưu", "Save")}</button></div>
    </form></AdminModal>}
    <AdminDangerConfirmation open={Boolean(removing)} title={x(`Xoá loại “${removing?.name}”?`, `Delete “${removing?.name}”?`)} confirmLabel={x("Xoá", "Delete")} onCancel={() => setRemoving(null)} onConfirm={() => void remove()}
      description={x("Người dùng sẽ không chọn được loại này nữa.", "People will no longer be able to choose it.")} />
  </>;
}
