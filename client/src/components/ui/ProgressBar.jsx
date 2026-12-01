export default function ProgressBar({ pct = 0 }) {
  return <div className="tr"><i style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></div>;
}
