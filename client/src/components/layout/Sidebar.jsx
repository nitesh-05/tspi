import { NavLink } from 'react-router-dom';
import { NAV, PATHS, ROLES } from '../../config/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';

export default function Sidebar({ tabs }) {
  const { user, logout } = useAuth();
  const { alerts } = useData();
  return (
    <aside>
      <div className="brand">
        <img src="/favicon.png" alt="TSPI Logo" className="brand-logo" />
        STEEL<b>DESK</b></div>
      {tabs.map((t) => (
        <NavLink key={t} to={PATHS[t]} className={({ isActive }) => (isActive ? 'on' : '')}>
          {NAV[t][0]} {NAV[t][1]} {t === 'alerts' && <span className="pill">{alerts.length}</span>}
        </NavLink>
      ))}
      <button onClick={logout}>⎋ Sign out</button>
      <div className="me"><b>{user.name}</b><span className="pill">{ROLES[user.role]}</span></div>
    </aside>
  );
}
