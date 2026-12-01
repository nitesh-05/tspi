
import { useState } from 'react';
import Card from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { MovementForm, RecentMoves } from '../components/widgets.jsx';
import { CAN_RECORD } from '../config/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { fmt } from '../utils/format.js';

export default function Stock() {
  const [currentPage, setCurrentPage] = useState(1);
  const { user } = useAuth();
  const { items, bal } = useData();
  const rows = items.filter((x) => x.req || bal[x.key]).map((x) => { const v = bal[x.key] || { i: 0, o: 0 }; return { ...x, i: v.i, o: v.o, bl: v.i - v.o, c: x.req ? ((v.i - v.o) / x.req) * 100 : null }; });
  const pageSize = 5;
  const totalPages = Math.ceil(rows.length / pageSize);

  const paginatedRows = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <>
      {CAN_RECORD.includes(user.role) && <MovementForm />}

      <Card title="Stock vs requirement" scroll>
        <DataTable rows={paginatedRows} columns={[
          { key: 'name', label: 'Item' },
          { key: 'sheet', label: 'Sheet', cls: () => 'mu' },
          { key: 'req', label: 'Required', align: 'right', render: (r) => fmt(r.req) },
          { key: 'i', label: 'In', align: 'right', render: (r) => fmt(r.i) },
          { key: 'o', label: 'Out', align: 'right', render: (r) => fmt(r.o) },
          { key: 'bl', label: 'Balance', align: 'right', render: (r) => fmt(r.bl) },
          { key: 'bar', label: 'Cover', render: (r) => (r.c == null ? '—' : <ProgressBar pct={r.c} />) },
          {
            key: 'c',
            label: '',
            align: 'right',
            cls: (r) => (r.c == null ? '' : r.c >= 100 ? 'ok' : r.c >= 50 ? 'wa' : 'bad'),
            render: (r) => (r.c == null ? '' : `${fmt(r.c)}%`)
          }
        ]} />

        <div className="pagination">
          <span>
            Showing {rows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            –{Math.min(currentPage * pageSize, rows.length)} of {rows.length}
          </span>

          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
          >
            Previous
          </button>

          <span>Page {currentPage} of {Math.max(1, totalPages)}</span>

          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      </Card>

      <RecentMoves limit={2} />
    </>
  );
}
