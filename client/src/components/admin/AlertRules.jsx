import { useState } from 'react';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import { useData } from '../../context/DataContext.jsx';

export default function AlertRules() {
  const { settings, saveSettings } = useData();
  const [tol, setTol] = useState(settings.tol);
  return (
    <Card title="Alert rules">
      <div className="row">
        <span>Alert when actual scrap exceeds plan by</span>
        <input type="number" min="0" value={tol} onChange={(e) => setTol(e.target.value)} style={{ width: 80 }} /><span>%</span>
        <Button onClick={() => saveSettings({ ...settings, tol: parseFloat(tol) || 0 })}>Save rule</Button>
      </div>
    </Card>
  );
}
