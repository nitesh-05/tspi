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
export default function DataTable({ columns, rows, empty = 'Nothing to show yet.' }) {
  return (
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
  );
}
