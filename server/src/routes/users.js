
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { ROLES } from '../config.js';
import { auth, requireRole, wrap } from '../middleware.js';

const r = Router();

r.use(auth, requireRole('admin'));

const validPw = (p) =>
  typeof p === 'string' && p.length >= 6 && p.length <= 100;

const adminCount = async () => {
  const result = await db.query(
    "SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'"
  );
  return result.rows[0].n;
};

r.get('/', wrap(async (_req, res) => {
  const result = await db.query(
    'SELECT id, name, email, role FROM users ORDER BY id'
  );

  res.json(result.rows);
}));

r.post('/', wrap(async (req, res) => {
  const { name, email, password, role } = req.body || {};

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !/^\S+@\S+\.\S+$/.test(email.trim()) ||
    !validPw(password) ||
    !ROLES.includes(role)
  ) {
    return res.status(400).json({
      error: 'Provide a name, valid email, role and a password of 6+ characters.'
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.query(
    'SELECT 1 FROM users WHERE LOWER(email) = $1',
    [normalizedEmail]
  );

  if (existing.rowCount) {
    return res.status(409).json({
      error: 'That email is already in use.'
    });
  }

  await db.query(
    `INSERT INTO users
     (name, email, role, pw_hash, created_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      name.trim().slice(0, 80),
      normalizedEmail,
      role,
      await bcrypt.hash(password, 10),
      Date.now()
    ]
  );

  res.status(201).json({ ok: true });
}));

r.patch('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }

  const result = await db.query(
    'SELECT * FROM users WHERE id = $1',
    [id]
  );

  const u = result.rows[0];

  if (!u) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const { name, role, password } = req.body || {};

  if (role !== undefined) {
    if (!ROLES.includes(role)) {
      return res.status(400).json({ error: 'Unknown role.' });
    }

    if (
      u.role === 'admin' &&
      role !== 'admin' &&
      await adminCount() <= 1
    ) {
      return res.status(400).json({
        error: 'There must be at least one Admin.'
      });
    }
  }

  if (password !== undefined && !validPw(password)) {
    return res.status(400).json({
      error: 'Password must be 6+ characters.'
    });
  }

  const updatedName =
    typeof name === 'string' && name.trim()
      ? name.trim().slice(0, 80)
      : u.name;

  const passwordHash = password
    ? await bcrypt.hash(password, 10)
    : u.pw_hash;

  await db.query(
    `UPDATE users
     SET name = $1, role = $2, pw_hash = $3
     WHERE id = $4`,
    [updatedName, role ?? u.role, passwordHash, id]
  );

  res.json({ ok: true });
}));

r.delete('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }

  if (id === req.user.id) {
    return res.status(400).json({
      error: 'You cannot remove your own account.'
    });
  }

  const result = await db.query(
    'SELECT id, role FROM users WHERE id = $1',
    [id]
  );

  const user = result.rows[0];

  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  if (user.role === 'admin' && await adminCount() <= 1) {
    return res.status(400).json({
      error: 'There must be at least one Admin.'
    });
  }

  await db.query('DELETE FROM users WHERE id = $1', [id]);

  res.json({ ok: true });
}));

export default r;
