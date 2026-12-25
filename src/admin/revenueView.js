// Pure helpers of the sales figures. Days are Vietnam calendar days written "yyyy-MM-dd"; money stays digits, numbers only place the bars.
const DAY = 86_400_000;
const text = (at) => new Date(at).toISOString().slice(0, 10);
const at = (day) => Date.parse(`${day}T00:00:00Z`);

export const vietnamToday = (now = Date.now()) => text(now + 7 * 3_600_000);

export function revenueRange(preset, today = vietnamToday()) {
  const [year, month] = today.split("-").map(Number);
  if (preset === "last-month") return { from: text(Date.UTC(year, month - 2, 1)), to: text(Date.UTC(year, month - 1, 0)) };
  if (preset === "30") return { from: text(at(today) - 29 * DAY), to: today };
  if (preset === "90") return { from: text(at(today) - 89 * DAY), to: today };
  if (preset === "year") return { from: `${year}-01-01`, to: today };
  return { from: `${today.slice(0, 8)}01`, to: today };
}

/** null when the pair can be asked for: whole dates, in order, at most 366 days (the server's limit). */
export function rangeProblem(from, to) {
  if (![from, to].every((day) => /^\d{4}-\d{2}-\d{2}$/.test(day ?? "") && !Number.isNaN(at(day)))) return "incomplete";
  if (from > to) return "order";
  return (at(to) - at(from)) / DAY + 1 > 366 ? "long" : null;
}

/** One bar per day, or per month once a range is too long to read day by day. */
export function revenueBars(days) {
  if (days.length <= 62) return days.map((day) => ({ key: day.date, revenue: day.revenue, orders: day.orders }));
  const months = new Map();
  for (const day of days) {
    const key = day.date.slice(0, 7);
    const sum = months.get(key) ?? { revenue: 0n, orders: 0 };
    months.set(key, { revenue: sum.revenue + BigInt(day.revenue), orders: sum.orders + day.orders });
  }
  return [...months].map(([key, sum]) => ({ key, revenue: sum.revenue.toString(), orders: sum.orders }));
}

/** Round values for the axis, from 0 to at least the highest bar. */
export function axisTicks(values, count = 4) {
  const top = Math.max(0, ...values.map(Number));
  if (top === 0) return [0];
  const rough = top / count;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((times) => times * unit).find((value) => value >= rough);
  return Array.from({ length: Math.ceil(top / step) + 1 }, (_, index) => index * step);
}

/** Change against the period before in whole percent; null when there was nothing to compare with. */
export function changePercent(current, previous) {
  const before = BigInt(previous);
  return before === 0n ? null : Number((BigInt(current) - before) * 1000n / before) / 10;
}

/** "2026-12-25" as 25/12/2026, "2026-12" as 12/2026. */
export const showDay = (key) => key.split("-").reverse().join("/");

/** Axis labels only: the figures themselves are always shown in full. */
export function shortMoney(value, english = false) {
  const [size, unit] = value >= 1e9 ? [1e9, english ? "B" : " tỷ"] : value >= 1e6 ? [1e6, english ? "M" : " tr"] : value >= 1e3 ? [1e3, "K"] : [1, ""];
  const amount = String(Math.round(value / size * 100) / 100);
  return (english ? amount : amount.replace(".", ",")) + unit;
}
