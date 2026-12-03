// import { useState } from 'react';
// import Card from '../components/ui/Card.jsx';
// import DataTable from '../components/ui/DataTable.jsx';
// import { useData } from '../context/DataContext.jsx';
// import { fmt } from '../utils/format.js';

// export default function Materials() {
//   const { sheets, users } = useData();
//   const names = Object.keys(sheets);
//   const [sel, setSel] = useState('');
//   const [q, setQ] = useState('');
//   if (!names.length) return <Card>No data yet. The Admin needs to upload the procurement workbook.</Card>;
//   const name = sheets[sel] ? sel : names[0], sh = sheets[name];
//   const rows = sh.rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
//   const columns = sh.heads.map((h) => ({ key: h, label: h, align: typeof rows[0]?.[h] === 'number' ? 'right' : 'left', render: (r) => (typeof r[h] === 'number' ? fmt(r[h]) : r[h]) }));
//   return (
//     <>
//       <div className="row">
//         <select value={name} onChange={(e) => setSel(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>
//         <input placeholder="Search part, grade…" value={q} onChange={(e) => setQ(e.target.value)} />
//         <span className="mu">{rows.length} rows</span>
//       </div>
//       <Card scroll>
        
//         <DataTable rows={rows} columns={columns} fileName="Inventory-Report" showExport="true" />

//         </Card>
//     </>
//   );
// }



import { useState } from 'react';
import Card from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { useData } from '../context/DataContext.jsx';
import { fmt } from '../utils/format.js';
import { api } from '../services/api.js';

const EDITABLE_COLUMNS = [
  'PART',
  'GRADE',
  'THK',
  'W',
  'L',
  'ITEM_RECOVERY_PER_PLATE',
  'WEIGHT_OF_EACHITEM',
  'PERIMETER',
  'PURCHASE_ORDER',
];

const normalizeHeader = (header) =>
  String(header ?? '').trim().toUpperCase().replace(/\s+/g, '_');

export default function Materials() {
  const { sheets, users } = useData();

  const names = Object.keys(sheets || []);

  const [sel, setSel] = useState('');
  const [q, setQ] = useState('');

  if (!names.length) {
    return (
      <Card>
        No data yet. The Admin needs to upload the procurement workbook.
      </Card>
    );
  }

  const name = sheets[sel] ? sel : names[0];
  const sh = sheets[name];

  const rows = sh.rows.filter(
    (r) =>
      !q ||
      JSON.stringify(r).toLowerCase().includes(q.toLowerCase())
  );

  // Only use columns that actually exist in this Excel sheet.
  const columns = sh.heads.map((h) => ({
    key: h,
    label: h,
    align: typeof rows[0]?.[h] === 'number' ? 'right' : 'left',
    render: (r) =>
      typeof r[h] === 'number' ? fmt(r[h]) : r[h],
  }));

  // Only allow editing fields available in this sheet.
  const editableKeys = sh.heads.filter((header) =>
    EDITABLE_COLUMNS.includes(normalizeHeader(header))
  );

  const canEdit = [
    'admin',
    'manager',
    'hod',
    'store',
    'purchase',
  ].includes(users?.[0]?.role);

  return (
    <>
      <div className="row">
        <select
          value={name}
          onChange={(e) => {
            setSel(e.target.value);
            setQ('');
          }}
        >
          {names.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        <input
          placeholder="Search part, grade…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <span className="mu">{rows.length} rows</span>
      </div>

      <Card scroll>
        <DataTable
          columns={columns}
          rows={rows}
          fileName="Inventory-Report"
          showExport
          editable={canEdit}
          editableKeys={editableKeys}
          onSaveRow={async (rowIndex, changes) => {
            await api.updateSheetRow(name, rowIndex, changes);

            // Temporary refresh until we connect your DataContext reload function.
            window.location.reload();
          }}
        />
      </Card>
    </>
  );
}
