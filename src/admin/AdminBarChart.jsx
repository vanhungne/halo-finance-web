import { useEffect, useRef, useState } from "react";
import { axisTicks } from "./revenueView";

const HEIGHT = 240;
const PAD = { top: 12, right: 4, bottom: 26, left: 52 };

/** One series of bars from zero. bars: [{ key, label, value, title }]; value places the bar, title is read out and shown on hover. */
export default function AdminBarChart({ bars, label, formatTick }) {
  const box = useRef(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const ticks = axisTicks(bars.map((bar) => bar.value));
  const top = ticks.at(-1) || 1;
  const plot = { width: width - PAD.left - PAD.right, height: HEIGHT - PAD.top - PAD.bottom };
  const slot = plot.width / Math.max(1, bars.length);
  const every = Math.ceil(bars.length / Math.max(1, Math.floor(plot.width / 56)));
  const y = (value) => PAD.top + plot.height * (1 - value / top);
  return <div className="admin-chart" ref={box}><svg viewBox={`0 0 ${width} ${HEIGHT}`} style={{ height: HEIGHT }} role="group" aria-label={label}>
    {ticks.map((tick) => <g key={tick} aria-hidden="true"><line className="admin-chart-grid" x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} /><text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end">{formatTick(tick)}</text></g>)}
    {bars.map((bar, index) => { const x = PAD.left + slot * index; const thick = Math.min(28, slot * 0.68); return <g key={bar.key} tabIndex={Number(bar.value) > 0 ? 0 : undefined} role="img" aria-label={bar.title}><title>{bar.title}</title>
      <rect className="admin-chart-hit" x={x} y={PAD.top} width={slot} height={plot.height} />
      {Number(bar.value) > 0 && <rect className="admin-chart-bar" x={x + (slot - thick) / 2} y={y(Number(bar.value))} width={thick} height={PAD.top + plot.height - y(Number(bar.value))} rx={Math.min(3, thick / 3)} />}
      {index % every === 0 && <text x={x + slot / 2} y={HEIGHT - 6} textAnchor="middle" aria-hidden="true">{bar.label}</text>}</g>; })}
  </svg></div>;
}
