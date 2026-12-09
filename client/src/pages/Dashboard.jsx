import { HERO, HOME } from '../config/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import KpiCard, { KPI_COLORS as C } from '../components/ui/KpiCard.jsx';
import * as W from '../components/widgets.jsx';
import { fmt } from '../utils/format.js';

const REGISTRY = { alerts: W.AlertsList, cover: W.CoverageDonut, thk: W.ThicknessChart, proc: W.ProcessChart, sheets: W.SheetSummary,
  risk: W.RiskList, nd: W.NoDataList, recent: W.RecentMoves, prod: W.ProductionTable, form: W.MovementForm };

export default function Dashboard() {
  const { user } = useAuth();
  const { items, stats } = useData();
  const k = {
    items: <KpiCard key="a" icon="🧱" color={C.orange} value={items.length} label="Materials tracked" />,
    req: <KpiCard key="b" icon="⚖️" color={C.blue} value={`${fmt(stats.req)} kg`} label="Total required" />,
    have: <KpiCard key="c" icon="📦" color={C.green} value={`${fmt(stats.have)} kg`} label="Covered by stock" />,
    gap: <KpiCard key="d" icon="🛒" color={C.red} value={`${fmt(stats.gap)} kg`} label="Gap to procure" />,
    scrap: <KpiCard key="e" icon="♻️" color={C.purple} value={`${fmt(stats.totalScrap)} kg`} label="Expected scrap" />,
    risk: <KpiCard key="f" icon="🚨" color={C.amber} value={stats.short.length + stats.nd.length} label="Shortages + ND items" />,
  };
  const kpis = { store: [k.have, k.gap, k.risk], hod: [k.items, k.scrap, k.risk] }[user.role] || Object.values(k);
  const [title, sub] = HERO[user.role];
  return (
    <>
      <PageHero title={title} subtitle={sub} />
      <div className="grid">{kpis}</div>
      <div className="two">{HOME[user.role].map((w) => { const Widget = REGISTRY[w]; return <Widget key={w} />; })}</div>
    </>
  );
}
