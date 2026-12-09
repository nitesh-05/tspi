
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { db } from '../db.js';
import { auth, publicUser, sign } from '../middleware.js';

const r = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  message: {
    error: 'Too many attempts. Try again in a few minutes.'
  }
});

const DUMMY = bcrypt.hashSync('not-a-real-password', 10);

r.post('/login', limiter, async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body || {};

    const normalizedEmail = String(email).trim().toLowerCase();

    const result = await db.query(
      'SELECT * FROM users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    const u = result.rows[0];

    const ok = await bcrypt.compare(
      String(password),
      u ? u.pw_hash : DUMMY
    );

    if (!u || !ok) {
      return res.status(401).json({
        error: 'Wrong email or password.'
      });
    }

    res.json({
      token: sign(u),
      user: publicUser(u)
    });
  } catch (err) {
    next(err);
  }
});

r.get('/me', auth, (req, res) => {
  res.json({
    user: publicUser(req.user)
  });
});

export default r;
