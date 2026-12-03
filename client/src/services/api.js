/**
 * Data layer: every call the UI makes to the Express backend lives here.
 * Set VITE_API_URL (e.g. https://api.example.com/api) if the API is on another domain; default is same-origin /api.
 */
// const BASE =
//   import.meta.env.API_URL ||
//   'https://tspi.onrender.com/api';
// const TOKEN = 'steeldesk:token';

const BASE = import.meta.env.DEV
  ? 'http://localhost:4000/api'
  : 'https://tspi.onrender.com/api';

const TOKEN = 'steeldesk:token';

async function req(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem(TOKEN);
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { localStorage.removeItem(TOKEN); window.dispatchEvent(new Event('auth:expired')); }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  async login(email, password) { const d = await req('/auth/login', { method: 'POST', body: { email, password } }); localStorage.setItem(TOKEN, d.token); return d.user; },
  logout() { localStorage.removeItem(TOKEN); },
  async me() { if (!localStorage.getItem(TOKEN)) return null; try { return (await req('/auth/me')).user; } catch { return null; } },

  getUsers: () => req('/users'),
  addUser: (u) => req('/users', { method: 'POST', body: u }),
  updateUser: (id, patch) => req(`/users/${id}`, { method: 'PATCH', body: patch }),
  removeUser: (id) => req(`/users/${id}`, { method: 'DELETE' }),

  getSheets: () => req('/sheets'),
  saveSheets: (sheets) => req('/sheets', { method: 'PUT', body: { sheets } }),
  getMoves: () => req('/moves'),
  addMove: (m) => req('/moves', { method: 'POST', body: m }),
  deleteMove: (id) => req(`/moves/${id}`, { method: 'DELETE' }),

  getSettings: () => req('/settings'),
  saveSettings: (s) => req('/settings', { method: 'PUT', body: s }),

  updateSheetRow: (sheetName, rowIndex, changes) =>
  req(
    `/sheets/${encodeURIComponent(sheetName)}/rows/${rowIndex}`,
    {
      method: 'PATCH',
      body: { changes },
    }
  ),
};
