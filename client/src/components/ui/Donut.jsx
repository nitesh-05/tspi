import { fmt } from '../../utils/format.js';
export default function Donut({ pct = 0, caption }) {
  return (
    <>
      <div className="donut" style={{ background: `conic-gradient(var(--ac) ${pct}%, var(--bd) 0)` }}><div>{fmt(pct)}%</div></div>
      {caption && <p className="mu center">{caption}</p>}
    </>
  );
}
