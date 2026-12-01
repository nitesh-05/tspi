import Card from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import KpiCard, { KPI_COLORS as C } from '../components/ui/KpiCard.jsx';
import { useData } from '../context/DataContext.jsx';
import { fmt } from '../utils/format.js';
import { onHand } from '../utils/metrics.js';

export default function Procurement() {
  const { items, bal, stats } = useData();
  const rows = items.filter((x) => (x.req && onHand(bal, x.key) < x.req) || x.short > 0)
    .map((x) => ({ ...x, order: Math.max(0, (x.req || 0) - onHand(bal, x.key)) })).sort((a, b) => b.order - a.order);
  return (
    <>
      <div className="grid">
        <KpiCard icon="🛒" color={C.red} value={`${fmt(stats.gap)} kg`} label="Total to procure" />
        <KpiCard icon="📄" color={C.blue} value={rows.length} label="Lines to order" />
      </div>
      <Card title="Procurement list" scroll>
        <DataTable rows={rows} columns={[
          { key: 'name', label: 'Item' }, { key: 'sheet', label: 'Sheet', cls: () => 'mu' }, { key: 'grade', label: 'Grade' },
          { key: 'thk', label: 'THK', align: 'right', render: (r) => fmt(r.thk) },
          { key: 'short', label: 'Short vs PO', align: 'right', cls: (r) => (r.short > 0 ? 'bad' : ''), render: (r) => fmt(r.short) },
          { key: 'order', label: 'Order kg', align: 'right', cls: () => 'bad', render: (r) => fmt(r.order) }]} />
      </Card>
    </>
  );
}
