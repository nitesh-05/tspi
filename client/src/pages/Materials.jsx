import { useState } from 'react';
import Card from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { useData } from '../context/DataContext.jsx';
import { fmt } from '../utils/format.js';

export default function Materials() {
  const { sheets } = useData();
  const names = Object.keys(sheets);
  const [sel, setSel] = useState('');
  const [q, setQ] = useState('');
  if (!names.length) return <Card>No data yet. The Admin needs to upload the procurement workbook.</Card>;
  const name = sheets[sel] ? sel : names[0], sh = sheets[name];
  const rows = sh.rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const columns = sh.heads.map((h) => ({ key: h, label: h, align: typeof rows[0]?.[h] === 'number' ? 'right' : 'left', render: (r) => (typeof r[h] === 'number' ? fmt(r[h]) : r[h]) }));
  return (
    <>
      <div className="row">
        <select value={name} onChange={(e) => setSel(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>
        <input placeholder="Search part, grade…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="mu">{rows.length} rows</span>
      </div>
      <Card scroll><DataTable rows={rows} columns={columns} fileName="Inventory-Report" showExport="true" /></Card>
    </>
  );
}
