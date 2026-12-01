import crypto from 'node:crypto';
export const PORT = process.env.PORT || 4000;
export const JWT_SECRET = process.env.JWT_SECRET || (console.warn('! JWT_SECRET is not set: using a random one, so everyone is signed out when the server restarts.'), crypto.randomBytes(32).toString('hex'));
export const DB_FILE = process.env.DB_FILE || './data/steeldesk.db';
export const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
export const ROLES = ['admin', 'ceo', 'manager', 'hod', 'store', 'purchase', 'viewer'];
export const CAN_RECORD = ['admin', 'store', 'hod', 'manager'];   // may record stock, scrap and finished goods
export const MOVE_TYPES = ['IN', 'OUT', 'SCRAP', 'FG'];
