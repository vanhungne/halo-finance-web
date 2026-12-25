import AdminBarChart from "./AdminBarChart";
import { revenueBars, shortMoney, showDay } from "./revenueView";
import { useAdminText } from "./useAdminText";

/** Sales per day, or per month for a long range. data: the server's revenue answer. */
export default function AdminRevenueChart({ data }) {
  const { x, english, money } = useAdminText();
  const orders = (count) => x(`${count} đơn`, `${count} ${count === 1 ? "order" : "orders"}`);
  return <AdminBarChart label={x("Doanh thu theo thời gian", "Sales over time")} formatTick={(tick) => shortMoney(tick, english)}
    bars={revenueBars(data.days).map((bar) => ({ key: bar.key, value: bar.revenue, label: bar.key.length === 7 ? showDay(bar.key) : showDay(bar.key).slice(0, 5), title: `${showDay(bar.key)}: ${money(bar.revenue)}, ${orders(bar.orders)}` }))} />;
}
