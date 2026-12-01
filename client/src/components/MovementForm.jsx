import { useState } from 'react';
import Card from './ui/Card.jsx';
import Button from './ui/Button.jsx';
import StatusMessage from './ui/StatusMessage.jsx';
import { useData } from '../context/DataContext.jsx';

export const MOVE_TYPES = { IN: ['Raw received (kg)', 'ok'], OUT: ['Raw issued (kg)', 'bad'], SCRAP: ['Scrap generated (kg)', 'wa'], FG: ['Finished produced (pcs)', 'ok'] };

export default function MovementForm() {
  const { items, sheets, addMove } = useData();
  const [f, setF] = useState({ item: '', type: 'IN', qty: '', note: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    const qty = parseFloat(f.qty), item = f.item || items[0]?.key;
    if (!item || !(qty > 0)) return setMsg('Choose an item and enter a quantity above zero.');
    await addMove({ item, type: f.type, qty, note: f.note.slice(0, 120) });
    setF({ ...f, qty: '', note: '' }); setMsg('Movement recorded.');
  };
  return (
    <Card title="Record stock movement">
      <div className="row">
        <select value={f.item} onChange={set('item')}>
          {Object.keys(sheets).map((s) => (
            <optgroup key={s} label={s}>{items.filter((x) => x.sheet === s).map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}</optgroup>
          ))}
        </select>
        <select value={f.type} onChange={set('type')}>{Object.entries(MOVE_TYPES).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
        <input type="number" min="0" step="any" placeholder="Quantity" value={f.qty} onChange={set('qty')} style={{ width: 110 }} />
        <input placeholder="Note / challan" value={f.note} onChange={set('note')} />
        <Button onClick={save}>Save movement</Button>
      </div>
      <StatusMessage message={msg} />
    </Card>
  );
}
