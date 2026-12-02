
import { useState } from 'react';
import Card from './ui/Card.jsx';
import Donut from './ui/Donut.jsx';
import BarList from './ui/BarList.jsx';
import DataTable from './ui/DataTable.jsx';
import ProgressBar from './ui/ProgressBar.jsx';
import MovementForm, { MOVE_TYPES } from './MovementForm.jsx';
import { useData } from '../context/DataContext.jsx';
import { fmt } from '../utils/format.js';
import { itemName, onHand, sumBy } from '../utils/metrics.js';

export function AlertsList({ limit = 7 }) {
  const { alerts } = useData();
  return (
    <Card title={`🔔 Alerts (${alerts.length})`} scroll>
      <DataTable empty="No alerts ✅" rows={alerts.slice(0, limit)} columns={[
        { key: 'title', label: 'Alert', cls: (r) => (r.lv > 1 ? 'bad' : 'wa') },
        { key: 'name', label: 'Item' }, { key: 'detail', label: 'Detail', cls: () => 'mu' }]} />
    </Card>
  );
}
export function CoverageDonut() {
  const { stats } = useData();
  return <Card title="Requirement covered by stock"><Donut pct={stats.pct} caption={`${fmt(stats.have)} of ${fmt(stats.req)} kg`} /></Card>;
}
export const ThicknessChart = () => { const { items } = useData(); const m = sumBy(items, 'thk', 'req'); return <Card title="Required kg by thickness (mm)"><BarList data={Object.fromEntries(Object.entries(m).map(([k, v]) => [`${k} mm`, v]))} /></Card>; };
export const ProcessChart = () => { const { items } = useData(); return <Card title="Weight by cutting process"><BarList data={sumBy(items, 'proc', 'procWt')} /></Card>; };
export function SheetSummary() {
  const { items, sheets } = useData();
  const rows = Object.keys(sheets).map((s) => { const x = items.filter((i) => i.sheet === s); return { id: s, sheet: s, n: x.length, req: x.reduce((a, i) => a + (i.req || 0), 0), scrap: x.reduce((a, i) => a + (i.scrap || 0), 0), nd: x.filter((i) => i.nd).length }; });
  return <Card title="By sheet" scroll><DataTable rows={rows} columns={[{ key: 'sheet', label: 'Sheet' }, { key: 'n', label: 'Items', align: 'right' }, { key: 'req', label: 'Required kg', align: 'right', render: (r) => fmt(r.req) }, { key: 'scrap', label: 'Scrap kg', align: 'right', render: (r) => fmt(r.scrap) }, { key: 'nd', label: 'ND', align: 'right' }]} /></Card>;
}
export function RiskList() {
  const { items, bal } = useData();
  const rows = items.filter((x) => x.req && onHand(bal, x.key) < x.req).map((x) => ({ ...x, gap: x.req - onHand(bal, x.key) })).sort((a, b) => b.gap - a.gap).slice(0, 7);
  return <Card title="🔥 Biggest uncovered requirements" scroll><DataTable empty="All covered 🎉" rows={rows} columns={[{ key: 'name', label: 'Item' }, { key: 'c', label: 'Cover', render: (r) => <ProgressBar pct={(Math.max(0, onHand(bal, r.key)) / r.req) * 100} /> }, { key: 'gap', label: 'Gap kg', align: 'right', cls: () => 'bad', render: (r) => fmt(r.gap) }]} /></Card>;
}
export const NoDataList = () => { const { stats } = useData(); return <Card title="⚠️ Items with no data (ND)" scroll><DataTable empty="None" rows={stats.nd.slice(0, 10)} columns={[{ key: 'name', label: 'Item' }, { key: 'sheet', label: 'Sheet', cls: () => 'mu' }]} /></Card>; };

// export function RecentMoves({ limit = 10 }) {
//   const { moves, sheets, user, deleteMove } = useData();

//   const handleDelete = async (move) => {
//     const confirmed = window.confirm(
//       `Are you sure you want to delete this movement?\n\nItem: ${itemName(sheets, move.item)}\nQuantity: ${fmt(move.qty)}`
//     );

//     if (!confirmed) return;

//     try {
//       await deleteMove(move.id);
//       window.alert('Movement deleted successfully.');
//     } catch (error) {
//       window.alert(error.message || 'Unable to delete movement.');
//     }
//   };

//   const rows = [...moves]
//     .sort((a, b) => b.at - a.at)
//     .slice(0, limit);

//   const columns = [
//     {
//       key: 'at',
//       label: 'When',
//       render: (r) => new Date(r.at).toLocaleDateString(),
//     },
//     {
//       key: 'item',
//       label: 'Item',
//       render: (r) => itemName(sheets, r.item),
//     },
//     {
//       key: 'type',
//       label: 'Type',
//       cls: (r) => MOVE_TYPES[r.type]?.[1],
//       render: (r) => MOVE_TYPES[r.type]?.[0],
//     },
//     {
//       key: 'qty',
//       label: 'Qty',
//       align: 'right',
//       render: (r) => fmt(r.qty),
//     },
//   ];

//   if (user?.role === 'admin') {
//     columns.push({
//       key: 'action',
//       label: 'Action',
//       render: (r) => (
//         <button
//           className="danger"
//           onClick={() => handleDelete(r)}
//         >
//           Delete
//         </button>
//       ),
//     });
//   }

//   return (
//     <Card title="Recent movements" scroll>
//       <DataTable
//         empty="No movements yet"
//         rows={rows}
//         columns={columns}
//       />
//     </Card>
//   );
// }



export function RecentMoves({ limit = 5 }) {
  const { moves, sheets, user, deleteMove } = useData();
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = limit;
  const sortedMoves = [...moves].sort((a, b) => b.at - a.at);
  const totalPages = Math.ceil(sortedMoves.length / pageSize);

  // Keep current page valid when movements are deleted
  const safePage = Math.min(currentPage, Math.max(1, totalPages));

  const rows = sortedMoves.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleDelete = async (move) => {
    const confirmed = window.confirm(
      `Delete this movement?\n\nItem: ${itemName(sheets, move.item)}\nQuantity: ${fmt(move.qty)}`
    );

    if (!confirmed) return;

    try {
      await deleteMove(move.id);
      window.alert('Movement deleted successfully.');
    } catch (error) {
      window.alert(error.message || 'Unable to delete movement.');
    }
  };

  const columns = [
    {
      key: 'at',
      label: 'When',
      render: (r) => new Date(r.at).toLocaleDateString(),
    },
    {
      key: 'item',
      label: 'Item',
      render: (r) => itemName(sheets, r.item),
    },
    {
      key: 'type',
      label: 'Type',
      cls: (r) => MOVE_TYPES[r.type]?.[1],
      render: (r) => MOVE_TYPES[r.type]?.[0],
    },
    {
      key: 'qty',
      label: 'Qty',
      align: 'right',
      render: (r) => fmt(r.qty),
    },
  ];

  if (user?.role === 'admin') {
    columns.push({
      key: 'action',
      label: 'Action',
      render: (r) => (
        <button className="btn-danger" onClick={() => handleDelete(r)}>
          Delete
        </button>
      ),
    });
  }

  return (
    <Card title="Recent movements" scroll>
      <DataTable
        empty="No movements yet"
        rows={rows}
        columns={columns}
      />

      {totalPages > 1 && (
        <div className="pagination">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sortedMoves.length)}
            {' '}of {sortedMoves.length}
          </span>

          <button
            className="btn"
            disabled={safePage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          >
            Previous
          </button>

          <span>Page {safePage} of {totalPages}</span>

          <button
            className="btn-pagination btn-next"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </Card>
  );
}


export function ProductionTable({ limit = 8 }) {
  const { items, bal, settings } = useData();
  const rows = items.filter((x) => x.po || x.scrap || bal[x.key]?.s || bal[x.key]?.f).slice(0, limit);
  const v = (x) => bal[x.key] || { s: 0, f: 0 };
  return <Card title="🏭 Finished vs PO and scrap" scroll><DataTable rows={rows} columns={[
    { key: 'name', label: 'Item' }, { key: 'po', label: 'PO pcs', align: 'right', render: (x) => fmt(x.po) },
    { key: 'f', label: 'Finished', align: 'right', render: (x) => fmt(v(x).f) },
    { key: 'p', label: 'Progress', render: (x) => <ProgressBar pct={x.po ? (v(x).f / x.po) * 100 : 0} /> },
    { key: 's1', label: 'Scrap plan kg', align: 'right', render: (x) => fmt(x.scrap) },
    { key: 's2', label: 'Scrap actual kg', align: 'right', cls: (x) => (x.scrap && v(x).s > x.scrap * (1 + settings.tol / 100) ? 'bad' : ''), render: (x) => fmt(v(x).s) }]} /></Card>;
}
export { MovementForm };
