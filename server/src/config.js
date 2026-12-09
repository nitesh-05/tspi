import crypto from 'node:crypto';

export const PORT = process.env.PORT || 4000;

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured in production.');
}

export const JWT_SECRET =
  process.env.JWT_SECRET ||
  (console.warn('Using development JWT secret. Set JWT_SECRET in .env.'),
   crypto.randomBytes(32).toString('hex'));

export const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not configured.');
}

export const CORS_ORIGIN =
  process.env.CORS_ORIGIN || 'http://localhost:5173';

export const ROLES = [
  'admin',
  'ceo',
  'manager',
  'hod',
  'store',
  'purchase',
  'viewer'
];

export const CAN_RECORD = ['admin', 'store', 'hod', 'manager'];

export const MOVE_TYPES = ['IN', 'OUT', 'SCRAP', 'FG'];

