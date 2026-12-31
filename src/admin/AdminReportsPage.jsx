import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleDashed, FileText } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { getAdminReportListApi, getAdminReportStatisticApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminListState, AdminMetrics, AdminPagination, AdminPanel, AdminSearchBox, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import AdminReportDossier from "./AdminReportDossier";
import AdminReportTypesPanel from "./AdminReportTypesPanel";
import { AdminPageHeader } from "./AdminState";
import { adminLabel, adminTone } from "./adminLabels";
import { adminQueryKey, parseAdminLimit } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText, writeFilters } from "./useAdminText";

export default function AdminReportsPage() {
  const { x, locale, number, date } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.reports.read");
  const [params, setParams] = useSearchParams();
  const tab = params.get("catalog") === "types" ? "types" : "queue";
  const selected = params.get("reportId") || "";
  const status = ["PENDING", "APPROVED", "REJECTED"].includes(params.get("status")) ? params.get("status") : "";
  const filters = { Keyword: params.get("keyword") ?? "", Status: status || undefined, Cursor: params.get("cursor") || undefined, Limit: parseAdminLimit(params.get("size"), 20) };
  const set = (changes) => writeFilters(setParams, changes);
  const on = Boolean(actorId && enabled);
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "reports", filters), queryFn: ({ signal }) => getAdminReportListApi(filters, { signal }), enabled: on && tab === "queue" });
  const stats = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "report-statistics"), queryFn: ({ signal }) => getAdminReportStatisticApi({ signal }), enabled: on, staleTime: 60_000 });
  const reports = list.data?.items ?? [];
  return <div className="admin-content">
    <AdminPageHeader title={x("Báo cáo & hỗ trợ", "Reports & support")} description={x("Đọc báo cáo người dùng gửi từ ứng dụng và trả lời họ.", "Read what people send from the app and answer them.")} />
    {!enabled ? <AdminNoAccess /> : <>
      <div className="admin-tabs" role="tablist" aria-label={x("Báo cáo", "Reports")}>{[["queue", x("Báo cáo", "Reports")], ["types", x("Loại báo cáo", "Report types")]].map(([key, label]) =>
        <button key={key} type="button" role="tab" id={`reports-tab-${key}`} aria-controls="reports-panel" aria-selected={tab === key} onClick={() => setParams(key === "types" ? { catalog: "types" } : {})}>{label}</button>)}</div>
      <div id="reports-panel" role="tabpanel" aria-labelledby={`reports-tab-${tab}`} className="admin-report-types">
        {tab === "types" ? <AdminReportTypesPanel /> : <>
          {stats.data && <AdminMetrics items={[{ label: x("Tổng báo cáo", "All reports"), icon: FileText, value: number(stats.data.totalReports) }, { label: x("Chưa xử lý", "Open"), icon: CircleDashed, value: number(stats.data.unresolvedReports) },
            { label: x("Đã xử lý", "Resolved"), icon: CheckCircle2, value: number(stats.data.resolvedReports) }]} />}
          {selected && <AdminReportDossier key={selected} actorId={actorId} reportId={selected} mayReply={can("admin.reports.reply", "reply")} onClose={() => set({ reportId: "" })} />}
          <AdminPanel>
            <div className="admin-toolbar">
              <AdminSearchBox label={x("Tìm báo cáo", "Find a report")} value={filters.Keyword} onChange={(keyword) => set({ keyword, cursor: "" })} placeholder={x("Tiêu đề báo cáo", "Report title")} />
              <AdminSelectFilter label={x("Trạng thái", "Status")} value={status} onChange={(value) => set({ status: value, cursor: "" })} options={[["", x("Tất cả", "All")], ...["PENDING", "APPROVED", "REJECTED"].map((code) => [code, adminLabel("report", code, locale)])]} />
            </div>
            <AdminListState query={list} count={reports.length} onFirst={filters.Cursor ? () => set({ cursor: "" }) : undefined} emptyTitle={x("Không có báo cáo nào", "No reports")} emptyHelp={filters.Keyword || status ? x("Thử đổi từ khoá hoặc trạng thái.", "Try another title or status.") : undefined} />
            {reports.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Tiêu đề", "Title")}</th><th>{x("Người gửi", "From")}</th><th>{x("Loại", "Type")}</th><th>{x("Ngày gửi", "Sent")}</th><th>{x("Trạng thái", "Status")}</th></tr></thead><tbody>
              {reports.map((report) => <tr key={report.id} aria-current={report.id === selected || undefined}><td data-label={x("Tiêu đề", "Title")}><button className="admin-link-button" type="button" onClick={() => set({ reportId: report.id })}>{report.title || "—"}</button></td>
                <td data-label={x("Người gửi", "From")}>{report.reporterName || "—"}</td><td data-label={x("Loại", "Type")}>{report.reportTypeName || "—"}</td><td data-label={x("Ngày gửi", "Sent")} className="admin-nowrap">{date(report.createdAt)}</td>
                <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={adminTone("report", report.status)}>{adminLabel("report", report.status, locale)}</AdminStatusBadge></td></tr>)}
            </tbody></table></div>}
            {list.data && <AdminPagination hasMore={list.data.hasMore} hasFirst={Boolean(filters.Cursor)} onFirst={() => set({ cursor: "" })} onNext={() => set({ cursor: list.data.nextCursor })} />}
          </AdminPanel>
        </>}
      </div>
    </>}
  </div>;
}
