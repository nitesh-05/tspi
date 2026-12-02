import { useState } from 'react';
import Card from '../ui/Card.jsx';
import StatusMessage from '../ui/StatusMessage.jsx';
import { useData } from '../../context/DataContext.jsx';
import { parseWorkbook } from '../../utils/excel.js';

export default function UploadCard() {
  const { saveSheets, sheets } = useData();
  const [msg, setMsg] = useState('');
  const onFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setMsg(`Reading ${file.name}…`);
    try { const p = await parseWorkbook(file); await saveSheets(p); setMsg(`Imported ${Object.keys(p).length} sheets from ${file.name}.`); }
    catch (err) { setMsg(`Upload failed: ${err.message}`); }
  };
  return (
    <Card title="Upload procurement workbook">
      <p className="mu">Every sheet with a header row is imported and replaces earlier data. Stock movements are kept.
        {Object.keys(sheets).length > 0 && ` Currently loaded: ${Object.keys(sheets).join(', ')}.`}</p>
      <input type="file" accept=".xlsx,.xls" onChange={onFile} className="excel-upload" />
      <StatusMessage message={msg} />
    </Card>
  );
}
