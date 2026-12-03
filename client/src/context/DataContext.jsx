import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { balances, buildAlerts, buildItems, summarize } from '../utils/metrics.js';

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);
const safe = (p, fallback) => p.catch(() => fallback);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const role = user.role;
  const [sheets, setSheets] = useState({});
  const [moves, setMoves] = useState([]);
  const [users, setUsers] = useState([]);
  const [settings, setSettings] = useState({ tol: 10 });

  // Only ask for what the role may read; the server enforces this too.
  const reload = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      safe(api.getSheets(), {}),
      role === 'viewer' ? [] : safe(api.getMoves(), []),
      role === 'admin' ? safe(api.getUsers(), []) : [],
      role === 'viewer' ? { tol: 10 } : safe(api.getSettings(), { tol: 10 }),
    ]);
    setSheets(a); setMoves(b); setUsers(c); setSettings(d);
  }, [role]);
  useEffect(() => { reload(); const t = setInterval(reload, 30000); return () => clearInterval(t); }, [reload]); // refresh so teammates' entries appear

  const items = useMemo(() => buildItems(sheets), [sheets]);
  const bal = useMemo(() => balances(moves), [moves]);
  const stats = useMemo(() => summarize(items, bal), [items, bal]);

  // console.log("items", items, stats)
  const alerts = useMemo(() => buildAlerts(items, bal, settings.tol), [items, bal, settings.tol]);
  const act = (fn) => async (...a) => { await fn(...a); await reload(); };

  // const value = { sheets, moves, users, settings, items, bal, stats, alerts,
  //   saveSheets: act(api.saveSheets), addMove: act(api.addMove), addUser: act(api.addUser),
  //   updateUser: act(api.updateUser), removeUser: act(api.removeUser), saveSettings: act(api.saveSettings) };


const value = {
  user,
  sheets,
  moves,
  users,
  settings,
  items,
  bal,
  stats,
  alerts,
  // Refresh inventory sheets without reloading the browser
  refreshSheets: reload,
  saveSheets: act(api.saveSheets),
  addMove: act(api.addMove),
  deleteMove: act(api.deleteMove),
  addUser: act(api.addUser),
  updateUser: act(api.updateUser),
  removeUser: act(api.removeUser),
  saveSettings: act(api.saveSettings),
};

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
