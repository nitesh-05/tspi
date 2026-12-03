// import * as XLSX from 'xlsx';

// export default function DataTable({
//   columns,
//   rows,
//   showExport=false,
//   empty = 'Nothing to show yet.',
//   fileName = 'Default'
// }) {
//   const exportExcel = () => {
//     // Convert table rows into Excel-friendly data
//     const excelData = rows.map((row) => {
//       const excelRow = {};

//       columns.forEach((col) => {
//         const value = col.exportValue
//           ? col.exportValue(row)
//           : row[col.key];

//         excelRow[col.label] =
//           value === null || value === undefined ? '' : value;
//       });

//       return excelRow;
//     });

//     const worksheet = XLSX.utils.json_to_sheet(excelData);
//     const workbook = XLSX.utils.book_new();

//     XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');

//     XLSX.writeFile(workbook, `${fileName}.xlsx`);
//   };

//   return (
//     <div className="datatable-container">
// {showExport &&
//       <div className="datatable-toolbar">
//         <button
//           className="export-excel-btn"
//           onClick={exportExcel}
//           disabled={rows.length === 0}
//         >
//           <span>↓</span> Export Excel
//         </button>
//       </div>
// }
//       <div className="datatable-wrapper">
//         <table className="datatable">
//           <thead>
//             <tr>
//               {columns.map((c) => (
//                 <th
//                   key={c.key}
//                   className={c.align === 'right' ? 'r' : ''}
//                 >
//                   {c.label}
//                 </th>
//               ))}
//             </tr>
//           </thead>

//           <tbody>
//             {rows.length === 0 && (
//               <tr>
//                 <td className="mu" colSpan={columns.length}>
//                   {empty}
//                 </td>
//               </tr>
//             )}

//             {rows.map((row, i) => (
//               <tr key={row.id ?? row.key ?? i}>
//                 {columns.map((c) => (
//                   <td
//                     key={c.key}
//                     className={`${c.align === 'right' ? 'r' : ''} ${c.cls?.(row) ?? ''}`}
//                   >
//                     {c.render ? c.render(row) : row[c.key]}
//                   </td>
//                 ))}
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>

//     </div>
//   );
// }



import { useState } from 'react';
import * as XLSX from 'xlsx';

export default function DataTable({
  columns,
  rows,
  showExport = false,
  empty = 'Nothing to show yet.',
  fileName = 'Default',

  // Editing options
  editable = false,
  editableKeys = [],
  onSaveRow,
  getRowIndex = (_, index) => index,
}) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const exportExcel = () => {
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

  const startEdit = (row, index) => {
    const initialValues = {};

    editableKeys.forEach((key) => {
      initialValues[key] = row[key] ?? '';
    });

    setDraft(initialValues);
    setEditingIndex(index);
    setEditError('');
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setDraft({});
    setEditError('');
  };

  const handleChange = (key, value) => {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const saveEdit = async (row, displayIndex) => {
    if (!onSaveRow) return;

    try {
      setSaving(true);
      setEditError('');

      await onSaveRow(
        getRowIndex(row, displayIndex),
        draft
      );

      setEditingIndex(null);
      setDraft({});
    } catch (error) {
      setEditError(error.message || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="datatable-container">
      {showExport && (
        <div className="datatable-toolbar">
          <button
            className="export-excel-btn"
            onClick={exportExcel}
            disabled={rows.length === 0}
          >
            <span>↓</span> Export Excel
          </button>
        </div>
      )}

      {editError && (
        <div className="datatable-error">
          {editError}
        </div>
      )}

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

              {editable && <th>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  className="mu"
                  colSpan={columns.length + (editable ? 1 : 0)}
                >
                  {empty}
                </td>
              </tr>
            )}

            {rows.map((row, i) => {
              const isEditing = editingIndex === i;

              return (
                <tr key={row.id ?? row.key ?? i}>
                  {columns.map((c) => {
                    const canEditCell =
                      editable &&
                      editableKeys.includes(c.key);

                    return (
                      <td
                        key={c.key}
                        className={`${c.align === 'right' ? 'r' : ''} ${c.cls?.(row) ?? ''}`}
                      >
                        {isEditing && canEditCell ? (
                          <input
                            className="datatable-edit-input"
                            type={c.inputType || 'text'}
                            value={draft[c.key] ?? ''}
                            onChange={(e) =>
                              handleChange(c.key, e.target.value)
                            }
                          />
                        ) : (
                          c.render ? c.render(row) : row[c.key]
                        )}
                      </td>
                    );
                  })}

                  {editable && (
                    <td className="datatable-actions">
                      {isEditing ? (
                        <>
                          <button
                            className="btn-save"
                            onClick={() => saveEdit(row, i)}
                            disabled={saving}
                          >
                            {saving ? 'Saving...' : 'Save'}
                          </button>

                          <button
                            className="btn-cancel"
                            onClick={cancelEdit}
                            disabled={saving}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn-edit"
                          onClick={() => startEdit(row, i)}
                          disabled={editingIndex !== null}
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
