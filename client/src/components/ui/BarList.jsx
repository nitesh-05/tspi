import { fmt } from '../../utils/format.js';
/** Horizontal bar chart from { label: value }. */
export default function BarList({ data, limit = 8 }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  if (!entries.length) return <p className="mu">No data.</p>;
  return entries.map(([k, v]) => (
    <div className="hb" key={k}>
      <span>{k}</span>
      <div className="tr"><i style={{ width: `${(v / max) * 100}%` }} /></div>
      <span className="r">{fmt(v)}</span>
    </div>
  ));
}
