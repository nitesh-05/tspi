export default function KpiCard({ icon, color, value, label }) {
  return (
    <div className="card kpi">
      <div className="ic" style={{ background: color }}>{icon}</div>
      <div><div className="k">{value}</div><div className="l">{label}</div></div>
    </div>
  );
}
export const KPI_COLORS = {
  orange: 'linear-gradient(135deg,#f97316,#ef4444)', blue: 'linear-gradient(135deg,#6366f1,#3b82f6)',
  green: 'linear-gradient(135deg,#10b981,#059669)', red: 'linear-gradient(135deg,#ef4444,#be123c)',
  purple: 'linear-gradient(135deg,#8b5cf6,#6d28d9)', amber: 'linear-gradient(135deg,#f59e0b,#d97706)',
};
