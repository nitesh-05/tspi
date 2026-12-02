// /** columns: [{ key, label, align?, render?(row) }] */
// export default function DataTable({ columns, rows, empty = 'Nothing to show yet.' }) {
//   return (
//     <table>
//       <thead><tr>{columns.map((c) => <th key={c.key} className={c.align === 'right' ? 'r' : ''}>{c.label}</th>)}</tr></thead>
//       <tbody>
//         {rows.length === 0 && <tr><td className="mu" colSpan={columns.length}>{empty}</td></tr>}
//         {rows.map((row, i) => (
//           <tr key={row.id ?? row.key ?? i}>
//             {columns.map((c) => (
//               <td key={c.key} className={`${c.align === 'right' ? 'r' : ''} ${c.cls?.(row) ?? ''}`}>{c.render ? c.render(row) : row[c.key]}</td>
//             ))}
//           </tr>
//         ))}
//       </tbody>
//     </table>
//   );
// }

/** columns: [{ key, label, align?, render?(row) }] */

// export default function DataTable({ columns, rows, empty = 'Nothing to show yet.' }) {
//   return (
//     <div className="datatable-wrapper">
//       <table className="datatable">
//         <thead>
//           <tr>
//             {columns.map((c) => (
//               <th
//                 key={c.key}
//                 className={c.align === 'right' ? 'r' : ''}
//               >
//                 {c.label}
//               </th>
//             ))}
//           </tr>
//         </thead>

//         <tbody>
//           {rows.length === 0 && (
//             <tr>
//               <td className="mu" colSpan={columns.length}>
//                 {empty}
//               </td>
//             </tr>
//           )}

//           {rows.map((row, i) => (
//             <tr key={row.id ?? row.key ?? i}>
//               {columns.map((c) => (
//                 <td
//                   key={c.key}
//                   className={`${c.align === 'right' ? 'r' : ''} ${c.cls?.(row) ?? ''}`}
//                 >
//                   {c.render ? c.render(row) : row[c.key]}
//                 </td>
//               ))}
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   );
// }


import * as XLSX from 'xlsx';

export default function DataTable({
  columns,
  rows,
  showExport=false,
  empty = 'Nothing to show yet.',
  fileName = 'Default'
}) {
  const exportExcel = () => {
    // Convert table rows into Excel-friendly data
    const excelData = rows.map((row) => {
      const excelRow = {};

      columns.forEach((col) => {
        const value = col.exportValue
          ? col.exportValue(row)
          : row[col.key];

        excelRow[col.label] =
          value === null || value === undefined ? '' : value;
      });

      return excelRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');

    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  };

  return (
    <div className="datatable-container">
{showExport &&
      <div className="datatable-toolbar">
        <button
          className="export-excel-btn"
          onClick={exportExcel}
          disabled={rows.length === 0}
        >
          <span>↓</span> Export Excel
        </button>
      </div>
}
      <div className="datatable-wrapper">
        <table className="datatable">
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={c.align === 'right' ? 'r' : ''}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 && (
              <tr>
                <td className="mu" colSpan={columns.length}>
                  {empty}
                </td>
              </tr>
            )}

            {rows.map((row, i) => (
              <tr key={row.id ?? row.key ?? i}>
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`${c.align === 'right' ? 'r' : ''} ${c.cls?.(row) ?? ''}`}
                  >
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}

