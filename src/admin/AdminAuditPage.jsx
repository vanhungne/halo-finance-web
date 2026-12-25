import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { getAdminAuditApi, getAdminCommandAuditApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminListState, AdminPagination, AdminPanel, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { buildAdminAuditFilters } from "./adminAuditFilters";
import { adminActionOptions, adminLabel, adminTone } from "./adminLabels";
import { adminQueryKey } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { totalPagesOf, useAdminText, writeFilters } from "./useAdminText";

/** Who changed what and when. Account status changes are kept in their own log, so they have their own tab. */
export default function AdminAuditPage() {
  const { x, locale, dateTime } = useAdminText();
  const { actorId, canRead } = useAdminAccess();
  const enabled = canRead("admin.audit.read");
  const [params, setParams] = useSearchParams();
  const tab = params.get("log") === "accounts" ? "accounts" : "changes";
  const filters = useMemo(() => buildAdminAuditFilters(params), [params]);
  const pageKey = tab === "accounts" ? "page" : "commandPage";
  const set = (changes) => writeFilters(setParams, { page: "", commandPage: "", ...changes });
  const query = tab === "accounts" ? filters.lifecycle : filters.commands;
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", tab === "accounts" ? "audit" : "command-audit", query),
    queryFn: ({ signal }) => (tab === "accounts" ? getAdminAuditApi : getAdminCommandAuditApi)(query, { signal }), enabled: Boolean(actorId && enabled && filters.valid) });
  const items = list.data?.items ?? [];
  const pages = totalPagesOf(list.data, query.PageSize);
  const outcome = (code) => <AdminStatusBadge tone={adminTone("outcome", code)}>{adminLabel("outcome", code, locale)}</AdminStatusBadge>;
  return <div className="admin-content">
    <AdminPageHeader title={x("Lịch sử thao tác", "Change history")} description={x("Mọi thay đổi do quản trị viên thực hiện. Bản ghi không sửa và không xoá được.", "Every change made by administrators. Entries cannot be edited or deleted.")} />
    {!enabled ? <AdminNoAccess /> : <>
      <div className="admin-tabs" role="tablist" aria-label={x("Lịch sử", "History")}>{[["changes", x("Thay đổi", "Changes")], ["accounts", x("Trạng thái tài khoản", "Account status")]].map(([key, label]) => <button key={key} type="button" role="tab" id={`audit-tab-${key}`} aria-controls="audit-panel" aria-selected={tab === key} onClick={() => setParams(key === "accounts" ? { log: key } : {})}>{label}</button>)}</div>
      <div id="audit-panel" role="tabpanel" aria-labelledby={`audit-tab-${tab}`}><AdminPanel>
        <div className="admin-toolbar">
          {tab === "changes" && <AdminSelectFilter label={x("Loại thay đổi", "Change")} value={filters.fields.action} onChange={(action) => set({ action })} options={[["", x("Tất cả", "All")], ...adminActionOptions(locale)]} />}
          <AdminSelectFilter label={x("Kết quả", "Result")} value={filters.fields.outcome} onChange={(value) => set({ outcome: value })} options={[["", x("Tất cả", "All")], ...["APPLIED", "NO_CHANGE", "STALE_VERSION", "SELF_TARGET_FORBIDDEN"].map((code) => [code, adminLabel("outcome", code, locale)])]} />
          <label className="admin-search-label admin-id-filter"><span>{x("ID người thực hiện", "Administrator's ID")}</span><input className="admin-search" value={filters.fields.actor} onChange={(event) => set({ actor: event.target.value })} /></label>
          <label className="admin-search-label admin-id-filter"><span>{x("ID đối tượng", "ID of what was changed")}</span><input className="admin-search" value={filters.fields.target} onChange={(event) => set({ target: event.target.value })} /></label>
        </div>
        {!filters.valid ? <AdminState tone="warning" title={x("ID chưa đúng", "The ID is not valid")}>{x("Dán đủ ID, ví dụ 3b121f9b-4180-4f51-9ee5-6b26fb0d6059.", "Paste the whole ID, for example 3b121f9b-4180-4f51-9ee5-6b26fb0d6059.")}</AdminState> : <>
          <AdminListState query={list} count={items.length} emptyTitle={x("Chưa có thay đổi nào", "No changes")} emptyHelp={Object.values(filters.fields).some(Boolean) ? x("Thử đổi bộ lọc.", "Try other filters.") : undefined} />
          {items.length > 0 && tab === "changes" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Thay đổi", "Change")}</th><th>{x("Đối tượng", "What")}</th><th>{x("Người thực hiện", "By")}</th><th>{x("Kết quả", "Result")}</th><th>{x("Thời gian", "When")}</th></tr></thead><tbody>
            {items.map((entry) => <tr key={entry.id}><td data-label={x("Thay đổi", "Change")}><strong>{adminLabel("action", entry.action, locale)}</strong></td><td data-label={x("Đối tượng", "What")}>{adminLabel("target", entry.targetType, locale)}<span className="admin-freshness">{entry.targetId ?? ""}</span></td>
              <td data-label={x("Thực hiện", "By")}><span className="admin-mono">{entry.actorUserId === actorId ? x("Bạn", "You") : entry.actorUserId ?? "—"}</span></td><td data-label={x("Kết quả", "Result")}>{outcome(entry.resultCode)}</td><td data-label={x("Thời gian", "When")} className="admin-nowrap">{dateTime(entry.recordedAt)}</td></tr>)}
          </tbody></table></div>}
          {items.length > 0 && tab === "accounts" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Tài khoản", "Account")}</th><th>{x("Từ", "From")}</th><th>{x("Sang", "To")}</th><th>{x("Người thực hiện", "By")}</th><th>{x("Kết quả", "Result")}</th><th>{x("Thời gian", "When")}</th></tr></thead><tbody>
            {items.map((entry) => <tr key={entry.id}><td data-label={x("Tài khoản", "Account")}><span className="admin-mono">{entry.targetUserId}</span></td><td data-label={x("Từ", "From")}>{adminLabel("account", entry.fromState, locale)}</td><td data-label={x("Sang", "To")}>{adminLabel("account", entry.toState, locale)}</td>
              <td data-label={x("Thực hiện", "By")}><span className="admin-mono">{entry.actorUserId === actorId ? x("Bạn", "You") : entry.actorUserId ?? "—"}</span></td><td data-label={x("Kết quả", "Result")}>{outcome(entry.outcomeCode)}</td><td data-label={x("Thời gian", "When")} className="admin-nowrap">{dateTime(entry.recordedAt)}</td></tr>)}
          </tbody></table></div>}
          {pages > 1 && <AdminPagination page={query.PageIndex} totalPages={pages} onFirst={() => set({})} onPrevious={() => set({ [pageKey]: query.PageIndex - 1 })} onNext={() => set({ [pageKey]: query.PageIndex + 1 })} />}
        </>}
      </AdminPanel></div>
    </>}
  </div>;
}
