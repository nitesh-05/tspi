import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { db } from '../db.js';
import { auth, publicUser, sign } from '../middleware.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, message: { error: 'Too many attempts. Try again in a few minutes.' } });
const DUMMY = bcrypt.hashSync('not-a-real-password', 10);

r.post('/login', limiter, (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(email).trim());
  const ok = bcrypt.compareSync(String(password), u ? u.pw_hash : DUMMY);   // same work whether or not the user exists
  if (!u || !ok) return res.status(401).json({ error: 'Wrong email or password.' });
  res.json({ token: sign(u), user: publicUser(u) });
});
r.get('/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));
export default r;
