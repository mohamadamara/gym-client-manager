function StatCard({ icon, label, value, unit, hint, tone }) {
  return (
    <div className={`stat-card${tone ? ` stat-card--${tone}` : ""}`}>
      <span className="stat-icon">{icon}</span>
      <div className="stat-value">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      <div className="stat-label">{label}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function Delta({ value, unit = "" }) {
  if (value == null) return <span className="delta delta--flat">--</span>;
  const tone = value < 0 ? "down" : value > 0 ? "up" : "flat";
  const arrow = value < 0 ? "▼" : value > 0 ? "▲" : "•";
  return (
    <span className={`delta delta--${tone}`}>
      {arrow} {Math.abs(value)} {unit}
    </span>
  );
}

export default StatCard;
