import KpiCard, { KPI_COLORS as C } from '../components/ui/KpiCard.jsx';
import { MovementForm, ProductionTable } from '../components/widgets.jsx';
import { CAN_RECORD } from '../config/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { fmt } from '../utils/format.js';

export default function Production() {
  const { user } = useAuth();
  const { bal, items } = useData();
  const v = Object.values(bal);
  const fg = v.reduce((a, x) => a + x.f, 0), sc = v.reduce((a, x) => a + x.s, 0), pl = items.reduce((a, x) => a + (x.totalScrap || 0), 0);
  return (
    <>
      <div className="grid">
        <KpiCard icon="✅" color={C.green} value={`${fmt(fg)} pcs`} label="Finished produced" />
        <KpiCard icon="♻️" color={C.amber} value={`${fmt(sc)} kg`} label="Scrap recorded" />
        <KpiCard icon="📐" color={C.blue} value={`${fmt(pl)} kg`} label="Planned scrap" />
      </div>
      {CAN_RECORD.includes(user.role) && <MovementForm />}
      <ProductionTable limit={999} />
    </>
  );
}
