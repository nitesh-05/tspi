import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { PATHS, TABS, firstPath } from './config/roles.js';
import { useAuth } from './context/AuthContext.jsx';
import { DataProvider } from './context/DataContext.jsx';
import Layout from './components/layout/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Materials from './pages/Materials.jsx';
import Stock from './pages/Stock.jsx';
import Production from './pages/Production.jsx';
import Alerts from './pages/Alerts.jsx';
import Procurement from './pages/Procurement.jsx';
import Admin from './pages/Admin.jsx';

const PAGES = { home: Dashboard, materials: Materials, stock: Stock, prod: Production, alerts: Alerts, buy: Procurement, admin: Admin };

/** Signed-out visitors go to /login and come back to the page they asked for. */
function RequireAuth() {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <DataProvider><Layout tabs={TABS[user.role]}><Outlet /></Layout></DataProvider>;
}

/** Role gate: opening a URL your role does not include sends you to your own first page. */
function RoleRoute({ tab }) {
  const { user } = useAuth();
  if (!TABS[user.role].includes(tab)) return <Navigate to={firstPath(user.role)} replace />;
  const Page = PAGES[tab];
  return <Page />;
}

function Landing() { const { user } = useAuth(); return <Navigate to={firstPath(user.role)} replace />; }

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route index element={<Landing />} />
        {Object.entries(PATHS).map(([tab, path]) => <Route key={tab} path={path} element={<RoleRoute tab={tab} />} />)}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
