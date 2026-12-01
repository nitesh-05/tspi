export const ROLES = { admin: 'Admin', ceo: 'CEO', manager: 'Manager', hod: 'HOD', store: 'Storekeeper', purchase: 'Purchase', viewer: 'Viewer' };
export const CAN_RECORD = ['admin', 'store', 'hod', 'manager'];
export const NAV = { home: ['🏠', 'Dashboard'], alerts: ['🔔', 'Alerts'], prod: ['🏭', 'Scrap & finished'], materials: ['📋', 'Materials'], stock: ['📦', 'Stock ledger'], buy: ['🛒', 'Procurement'], admin: ['⚙️', 'Admin'] };
export const TABS = {
  admin: ['home', 'alerts', 'prod', 'materials', 'stock', 'buy', 'admin'],
  ceo: ['home', 'alerts', 'prod', 'materials', 'stock', 'buy'],
  manager: ['home', 'alerts', 'prod', 'materials', 'stock', 'buy'],
  hod: ['home', 'prod', 'materials', 'stock', 'buy'],
  store: ['home', 'prod', 'materials', 'stock'],
  purchase: ['home', 'materials', 'stock', 'buy'],
  viewer: ['materials'],
};
// Widgets each role sees on its home dashboard (registry lives in pages/Dashboard.jsx)
export const HOME = {
  admin: ['alerts', 'cover', 'thk', 'sheets'], ceo: ['alerts', 'cover', 'thk', 'risk'],
  manager: ['alerts', 'prod', 'risk', 'cover'], hod: ['proc', 'prod', 'nd', 'risk'],
  store: ['form', 'risk', 'recent'], purchase: ['risk', 'thk', 'nd'], viewer: [],
};
export const HERO = {
  admin: ['Control room', 'Everything at a glance'], ceo: ['Executive overview', 'Stock health, spend drivers and risks in one view'],
  manager: ['Plant overview', 'Alerts, output and scrap across the plant'], hod: ['Department view', 'Process load, grades and data gaps'],
  store: ['Store floor', 'Receive, issue and watch what is running low'], purchase: ['Procurement desk', 'What to order next and how much'],
  viewer: ['Material catalogue', ''],
};

// URL for each tab, and the first page a role lands on
export const PATHS = { home: '/dashboard', alerts: '/alerts', prod: '/production', materials: '/materials', stock: '/stock', buy: '/procurement', admin: '/admin' };
export const firstPath = (role) => PATHS[TABS[role][0]];
