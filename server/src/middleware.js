import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './config.js';
import { db } from './db.js';

export const sign = (u) =>
  jwt.sign({ sub: u.id }, JWT_SECRET, { expiresIn: '12h' });

export const publicUser = ({ id, name, email, role }) => ({
  id,
  name,
  email,
  role
});

// Handles asynchronous route errors
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Verifies token and loads the current user
export const auth = wrap(async (req, res, next) => {
  const token = (req.headers.authorization || '')
    .replace(/^Bearer /, '');

  let payload;

  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({
      error: 'Please sign in again.'
    });
  }

  const result = await db.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [Number(payload.sub)]
  );

  const user = result.rows[0];

  if (!user) {
    return res.status(401).json({
      error: 'Please sign in again.'
    });
  }

  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({
        error: 'Your role is not allowed to do this.'
      });
