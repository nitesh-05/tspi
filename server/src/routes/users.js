import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { ROLES } from '../config.js';
import { auth, requireRole } from '../middleware.js';

const r = Router();
r.use(auth, requireRole('admin'));
const adminCount = () => db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin'").get().n;
const validPw = (p) => typeof p === 'string' && p.length >= 6 && p.length <= 100;

r.get('/', (_req, res) => res.json(db.prepare('SELECT id,name,email,role FROM users ORDER BY id').all()));

r.post('/', (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || !validPw(password) || !ROLES.includes(role))
    return res.status(400).json({ error: 'Provide a name, valid email, role and a password of 6+ characters.' });
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email.trim())) return res.status(409).json({ error: 'That email is already in use.' });
  db.prepare('INSERT INTO users(name,email,role,pw_hash,created_at) VALUES(?,?,?,?,?)').run(name.trim().slice(0, 80), email.trim(), role, bcrypt.hashSync(password, 10), Date.now());
  res.status(201).json({ ok: true });
});

r.patch('/:id', (req, res) => {
  const id = +req.params.id, u = db.prepare('SELECT * FROM users WHERE id=?').get(id);
  if (!u) return res.status(404).json({ error: 'User not found.' });
  const { name, role, password } = req.body || {};
  if (role !== undefined) {
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Unknown role.' });
    if (u.role === 'admin' && role !== 'admin' && adminCount() <= 1) return res.status(400).json({ error: 'There must be at least one Admin.' });
  }
  if (password !== undefined && !validPw(password)) return res.status(400).json({ error: 'Password must be 6+ characters.' });
  db.prepare('UPDATE users SET name=?, role=?, pw_hash=? WHERE id=?').run(
    name?.trim() ? name.trim().slice(0, 80) : u.name, role ?? u.role, password ? bcrypt.hashSync(password, 10) : u.pw_hash, id);
  res.json({ ok: true });
});

r.delete('/:id', (req, res) => {
  const id = +req.params.id;
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot remove your own account.' });
  db.prepare('DELETE FROM users WHERE id=?').run(id);
  res.json({ ok: true });
});
export default r;
