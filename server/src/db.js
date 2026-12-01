import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { DB_FILE } from './config.js';

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
export const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, role TEXT NOT NULL, pw_hash TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sheets(name TEXT PRIMARY KEY, heads TEXT NOT NULL, rows TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS moves(id INTEGER PRIMARY KEY AUTOINCREMENT, item TEXT NOT NULL, type TEXT NOT NULL, qty REAL NOT NULL, note TEXT, by_name TEXT, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);

if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
  const email = process.env.ADMIN_EMAIL || 'admin@steel.local';
  const pw = process.env.ADMIN_PASSWORD || 'admin123';
  db.prepare('INSERT INTO users(name,email,role,pw_hash,created_at) VALUES(?,?,?,?,?)').run('Administrator', email, 'admin', bcrypt.hashSync(pw, 10), Date.now());
  console.log(`Created first admin: ${email}${process.env.ADMIN_PASSWORD ? '' : ' / admin123  (change this password now)'}`);
}
