import { useId } from "react";
import { formatDate } from "../utils/date";

const W = 640;
const H = 240;
const PAD_X = 48;
const PAD_Y = 28;

// points: [{ date: Date | null, value: number }] in chronological order
function ProgressChart({ points, unit = "" }) {
  const gradientId = "grad" + useId().replace(/[^a-zA-Z0-9]/g, "");

  if (points.length === 0) {
    return (
      <div className="chart-empty">
        أضف قياسات لهذا المتدرب لعرض منحنى التقدم.
      </div>
    );
  }

  const values = points.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = (max - min) * 0.15;
  min -= pad;
  max += pad;

  const x = (i) =>
    points.length === 1 ? W / 2 : PAD_X + (i * (W - PAD_X * 2)) / (points.length - 1);
  const y = (v) => PAD_Y + ((max - v) * (H - PAD_Y * 2)) / (max - min);

  const line = points
    .map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`)
    .join(" ");
  const area = `${line} L${x(points.length - 1)},${H - PAD_Y} L${x(0)},${H - PAD_Y} Z`;
  const ticks = [max, (max + min) / 2, min];
  const labelIdx = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H + 20}`} className="chart" role="img">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD_X} x2={W - PAD_X} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={PAD_X - 10} y={y(t) + 4} textAnchor="end" className="chart-label">
              {t.toFixed(1)}
            </text>
          </g>
        ))}

        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} className="chart-line" />

        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.value)} r="5" className="chart-dot">
            <title>{`${p.value} ${unit} — ${formatDate(p.date)}`}</title>
          </circle>
        ))}

        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={H + 12} textAnchor="middle" className="chart-label">
            {formatDate(points[i].date)}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default ProgressChart;
