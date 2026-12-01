import { useState } from 'react';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import DataTable from '../ui/DataTable.jsx';
import StatusMessage from '../ui/StatusMessage.jsx';
import { ROLES } from '../../config/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';

const EMPTY = { name: '', email: '', password: '', role: 'store' };

export default function UserManager() {
  const { user: me } = useAuth();
  const { users, addUser, updateUser, removeUser } = useData();
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState({ text: '', error: false });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // Runs an action and shows the server's error message instead of failing silently
  const run = async (fn, ok) => { try { await fn(); setMsg({ text: ok, error: false }); return true; } catch (e) { setMsg({ text: e.message, error: true }); return false; } };

  const add = async () => {
    if (!f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email) || f.password.length < 6) return setMsg({ text: 'Enter a name, a valid email and a password of 6+ characters.', error: true });
    if (await run(() => addUser({ ...f, name: f.name.trim() }), `Added ${f.name} as ${ROLES[f.role]}.`)) setF(EMPTY);
  };
  const resetPw = (u) => { const p = window.prompt(`New password for ${u.name} (6+ characters):`); if (p) run(() => updateUser(u.id, { password: p }), `Password changed for ${u.name}.`); };

  return (
    <Card title="Add and manage users">
      <div className="row">
        <input placeholder="Full name" value={f.name} onChange={set('name')} />
        <input type="email" placeholder="Email (login)" value={f.email} onChange={set('email')} />
        <input type="password" placeholder="Password" value={f.password} onChange={set('password')} />
        <select value={f.role} onChange={set('role')}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <Button onClick={add}>Add user</Button>
      </div>
      <StatusMessage message={msg.text} error={msg.error} />
      <div className="sc">
        <DataTable rows={users} columns={[
          { key: 'name', label: 'Name' }, { key: 'email', label: 'Email', cls: () => 'mu' },
          { key: 'role', label: 'Role', render: (u) => (
            <select value={u.role} disabled={u.id === me.id} onChange={(e) => run(() => updateUser(u.id, { role: e.target.value }), `${u.name} is now ${ROLES[e.target.value]}.`)}>
              {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>) },
          { key: 'x', label: '', render: (u) => (
            <>
              <Button small variant="ghost" onClick={() => resetPw(u)}>Reset password</Button>{' '}
              {u.id !== me.id && <Button small variant="ghost" onClick={() => window.confirm(`Remove ${u.name}?`) && run(() => removeUser(u.id), `Removed ${u.name}.`)}>Remove</Button>}
            </>) }]} />
      </div>
    </Card>
  );
}
