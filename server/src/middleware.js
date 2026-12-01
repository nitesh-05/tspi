import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './config.js';
import { db } from './db.js';

export const sign = (u) => jwt.sign({ sub: u.id }, JWT_SECRET, { expiresIn: '12h' });
export const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

/** Verifies the bearer token and loads the CURRENT user row, so role changes and removals apply immediately. */
export function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const { sub } = jwt.verify(token, JWT_SECRET);
    const u = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(sub);
    if (!u) throw new Error('gone');
    req.user = u; next();
  } catch { res.status(401).json({ error: 'Please sign in again.' }); }
}
export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Your role is not allowed to do this.' });
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
