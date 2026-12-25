import { useQuery } from "@tanstack/react-query";
import { Banknote, Megaphone, Newspaper, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { getAdminDashboardStatisticApi, getAdminReportStatisticApi } from "../services/admin";
import { adminBillingApi } from "../services/admin/billing";
import AdminNoAccess from "./AdminNoAccess";
import { AdminListState, AdminMetrics, AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import AdminRevenueChart from "./AdminRevenueChart";
import { AdminPageHeader } from "./AdminState";
import { adminLabel, adminTone } from "./adminLabels";
import { adminQueryKey } from "./adminQueryClient";
import { revenueRange } from "./revenueView";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText } from "./useAdminText";

/** What needs a hand today, then this month's figures. */
export default function AdminOverviewPage() {
  const { x, english, locale, number, money, date } = useAdminText();
  const { actorId, canRead } = useAdminAccess();
  const enabled = canRead("admin.dashboard.read");
  const sales = canRead("admin.billing.read");
  const reports = canRead("admin.reports.read");
  const options = { headers: { "Accept-Language": english ? "en-US" : "vi-VN" } };
  const ask = (resource, load, on, filters = {}) => ({ queryKey: adminQueryKey(actorId ?? "anonymous", resource, { locale, ...filters }), queryFn: ({ signal }) => load({ signal, ...options }), enabled: Boolean(actorId && enabled && on) });
  const month = revenueRange("month");
  const last30 = revenueRange("30");
  const stats = useQuery(ask("dashboard-statistics", getAdminDashboardStatisticApi, true));
  const revenue = useQuery(ask("billing-revenue", (o) => adminBillingApi.revenue(month, o), sales, month));
  const trend = useQuery(ask("billing-revenue", (o) => adminBillingApi.revenue(last30, o), sales, last30));
  const review = useQuery(ask("billing-orders", (o) => adminBillingApi.orders("review", o), sales, { status: "review" }));
  const support = useQuery(ask("report-statistics", getAdminReportStatisticApi, reports));
  const todo = [
    reports && { to: "/admin/reports?status=PENDING", label: x("Báo cáo chờ xử lý", "Reports waiting"), count: support.data?.unresolvedReports },
    sales && { to: "/admin/billing?tab=orders&status=review", label: x("Đơn hàng cần xem lại", "Orders to review"), count: review.data?.length },
  ].filter(Boolean);
  const recent = stats.data?.recentReports ?? [];
  return <div className="admin-content">
    <AdminPageHeader title={x("Tổng quan", "Overview")} description={x("Việc cần xử lý và số liệu tháng này.", "What needs a hand, and this month's figures.")} />
    {!enabled ? <AdminNoAccess /> : <>
      {stats.data ? <AdminMetrics items={[
        sales && { label: x("Doanh thu tháng này", "Sales this month"), icon: Banknote, value: revenue.data ? money(revenue.data.revenue) : "—", help: revenue.data ? x(`${number(revenue.data.paidOrders)} đơn đã thanh toán`, `${number(revenue.data.paidOrders)} paid orders`) : undefined },
        { label: x("Người dùng mới tháng này", "New users this month"), icon: Users, value: number(stats.data.totalNewUsersInMonth) },
        { label: x("Quảng cáo đang chạy", "Campaigns running"), icon: Megaphone, value: number(stats.data.totalActiveAdvertise) },
        { label: x("Bài viết đã đăng", "Posts published"), icon: Newspaper, value: number(stats.data.totalPublishedBlogs) },
      ].filter(Boolean)} /> : <AdminPanel><AdminListState query={stats} /></AdminPanel>}
      <div className="admin-columns">
        {sales && <AdminPanel title={x("Doanh thu 30 ngày qua", "Sales, last 30 days")} actions={<Link className="admin-text-button" to="/admin/revenue">{x("Xem chi tiết", "See details")}</Link>}>
          {trend.data ? <AdminRevenueChart data={trend.data} /> : <AdminListState query={trend} />}</AdminPanel>}
        <AdminPanel title={x("Cần xử lý", "To do")}><div className="admin-table-wrap"><table className="admin-table"><tbody>
          {todo.map(({ to, label, count }) => <tr key={to}><td><Link className="admin-link-button" to={to}>{label}</Link></td><td className="admin-number"><AdminStatusBadge tone={count > 0 ? "warning" : "neutral"}>{number(count)}</AdminStatusBadge></td></tr>)}
        </tbody></table></div></AdminPanel>
      </div>
      {stats.data && reports && <AdminPanel title={x("Báo cáo gần đây", "Recent reports")} actions={<Link className="admin-text-button" to="/admin/reports">{x("Xem tất cả", "See all")}</Link>}>
        <AdminListState query={stats} count={recent.length} emptyTitle={x("Chưa có báo cáo nào", "No reports yet")} />
        {recent.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Tiêu đề", "Title")}</th><th>{x("Người gửi", "From")}</th><th>{x("Loại", "Type")}</th><th>{x("Ngày gửi", "Sent")}</th><th>{x("Trạng thái", "Status")}</th></tr></thead><tbody>
          {recent.map((row) => <tr key={row.id}><td data-label={x("Tiêu đề", "Title")}><Link className="admin-link-button" to={`/admin/reports?reportId=${row.id}`}>{row.title}</Link></td><td data-label={x("Người gửi", "From")}>{row.fullName || "—"}</td><td data-label={x("Loại", "Type")}>{row.reportType || "—"}</td>
            <td data-label={x("Ngày gửi", "Sent")} className="admin-nowrap">{date(row.reportDate)}</td><td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={adminTone("report", row.status)}>{adminLabel("report", row.status, locale)}</AdminStatusBadge></td></tr>)}
        </tbody></table></div>}</AdminPanel>}
    </>}
  </div>;
}
