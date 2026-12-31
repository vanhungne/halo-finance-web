import { useQuery } from "@tanstack/react-query";
import { BadgePercent, Banknote, Gift, ReceiptText } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { adminBillingApi } from "../services/admin/billing";
import AdminNoAccess from "./AdminNoAccess";
import { AdminListState, AdminMetrics, AdminPanel, AdminSelectFilter } from "./AdminPrimitives";
import AdminRevenueChart from "./AdminRevenueChart";
import { AdminPageHeader, AdminState } from "./AdminState";
import { adminQueryKey } from "./adminQueryClient";
import { changePercent, rangeProblem, revenueRange, showDay, vietnamToday } from "./revenueView";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText, writeFilters } from "./useAdminText";

/** Sales of plans on the website. Money is what orders were sold for; what the bank reported sits beside it. */
export default function AdminRevenuePage() {
  const { x, english, money, number } = useAdminText();
  const { actorId, canRead } = useAdminAccess();
  const enabled = canRead("admin.billing.read");
  const [params, setParams] = useSearchParams();
  const preset = ["month", "last-month", "30", "90", "year", "custom"].includes(params.get("period")) ? params.get("period") : "month";
  const range = preset === "custom" ? { from: params.get("from") ?? "", to: params.get("to") ?? "" } : revenueRange(preset);
  const problem = rangeProblem(range.from, range.to);
  const language = english ? "en-US" : "vi-VN";
  const query = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "billing-revenue", { ...range, language }),
    queryFn: ({ signal }) => adminBillingApi.revenue(range, { signal, headers: { "Accept-Language": language } }), enabled: Boolean(actorId && enabled && !problem) });
  const data = query.data;
  const change = data ? changePercent(data.revenue, data.previousRevenue) : null;
  const set = (changes) => writeFilters(setParams, changes);
  return <div className="admin-content">
    <AdminPageHeader title={x("Doanh thu", "Sales")} description={x("Tiền bán gói trên website, tính theo ngày Việt Nam lúc đơn được thanh toán. Đơn 0 đ không tính vào doanh thu.", "Plans sold on the website, on the Vietnam day each order was paid. Orders for 0 VND are not counted as sales.")}
      actions={<Link className="admin-secondary-button" to="/admin/billing?tab=orders"><ReceiptText size={16} aria-hidden="true" />{x("Xem đơn hàng", "See orders")}</Link>} />
    {!enabled ? <AdminNoAccess /> : <>
      <AdminPanel><div className="admin-toolbar">
        <AdminSelectFilter label={x("Thời gian", "Period")} value={preset} onChange={(value) => set({ period: value === "month" ? "" : value, from: value === "custom" ? range.from : "", to: value === "custom" ? range.to : "" })}
          options={[["month", x("Tháng này", "This month")], ["last-month", x("Tháng trước", "Last month")], ["30", x("30 ngày qua", "Last 30 days")], ["90", x("90 ngày qua", "Last 90 days")], ["year", x("Năm nay", "This year")], ["custom", x("Tự chọn", "Custom")]]} />
        {preset === "custom" && <><label className="admin-search-label"><span>{x("Từ ngày", "From")}</span><input type="date" className="admin-search" max={vietnamToday()} value={range.from} onChange={(event) => set({ from: event.target.value })} /></label>
          <label className="admin-search-label"><span>{x("Đến ngày", "To")}</span><input type="date" className="admin-search" value={range.to} onChange={(event) => set({ to: event.target.value })} /></label></>}
        {!problem && <p className="admin-editor-help">{showDay(range.from)} – {showDay(range.to)}</p>}
      </div></AdminPanel>
      {problem && <AdminState tone="warning" title={{ incomplete: x("Chọn đủ hai ngày", "Choose both dates"), order: x("Ngày đầu phải trước ngày cuối", "The first day must not be after the last"), long: x("Khoảng thời gian tối đa 366 ngày", "At most 366 days") }[problem]} />}
      {!problem && !data && <AdminPanel><AdminListState query={query} /></AdminPanel>}
      {!problem && data && <>
        <AdminMetrics items={[
          { label: x("Doanh thu", "Sales"), icon: Banknote, value: money(data.revenue), help: change === null ? x("Kỳ trước chưa có doanh thu", "No sales in the period before") : x(`${change >= 0 ? "Tăng" : "Giảm"} ${number(Math.abs(change))}% so với kỳ trước`, `${change >= 0 ? "Up" : "Down"} ${number(Math.abs(change))}% on the period before`) },
          { label: x("Đơn đã thanh toán", "Paid orders"), icon: ReceiptText, value: number(data.paidOrders), help: x(`Kỳ trước: ${number(data.previousPaidOrders)}`, `Period before: ${number(data.previousPaidOrders)}`) },
          { label: x("Tiền ngân hàng báo về", "Reported by the bank"), icon: BadgePercent, value: money(data.received), help: data.received === data.revenue ? x("Khớp với doanh thu", "Matches the sales") : x("Lệch do đơn xác nhận tay hoặc chuyển thừa", "Differs by orders confirmed by hand or overpaid") },
          { label: x("Giảm giá đã áp", "Discounts given"), icon: Gift, value: money(data.discount), help: x(`${number(data.freeOrders)} đơn 0 đ bằng voucher`, `${number(data.freeOrders)} orders for 0 đ by voucher`) },
        ]} />
        <div className="admin-columns">
          <AdminPanel title={x("Theo thời gian", "Over time")}><AdminRevenueChart data={data} /></AdminPanel>
          <AdminPanel title={x("Theo gói", "By plan")}>{data.plans.length === 0 ? <AdminState kind="empty" title={x("Chưa có đơn nào trong khoảng này", "No orders in this period")} />
            : <div className="admin-share">{data.plans.map((plan) => { const totalRev = BigInt(data.revenue || 0); const share = totalRev > 0n ? Number(BigInt(plan.revenue || 0) * 1000n / totalRev) / 10 : 0; return <div key={plan.planId}><div><strong>{plan.planName}</strong><strong>{money(plan.revenue)}</strong></div>
              <span className="admin-freshness">{x(`${number(plan.orders)} đơn, ${number(share)}% doanh thu`, `${number(plan.orders)} orders, ${number(share)}% of sales`)}</span><div className="admin-share-track" aria-hidden="true"><div style={{ width: `${share}%` }} /></div></div>; })}</div>}</AdminPanel>
        </div>
      </>}
    </>}
  </div>;
}
