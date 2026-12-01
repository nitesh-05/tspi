
import { Router } from 'express';
import { db } from '../db.js';
import { CAN_RECORD, MOVE_TYPES } from '../config.js';
import { auth, requireRole } from '../middleware.js';

const r = Router();
r.use(auth);
const NOT_VIEWER = requireRole('admin', 'ceo', 'manager', 'hod', 'store', 'purchase');

// ---- Materials (every signed-in user) ----
r.get('/sheets', (_req, res) => {
  const out = {};
  db.prepare('SELECT * FROM sheets').all().forEach((s) => (out[s.name] = { heads: JSON.parse(s.heads), rows: JSON.parse(s.rows) }));
  res.json(out);
});
r.put('/sheets', requireRole('admin'), (req, res) => {
  const sheets = req.body?.sheets, names = sheets && typeof sheets === 'object' ? Object.keys(sheets) : [];
  if (!names.length || names.length > 50) return res.status(400).json({ error: 'No sheets to import.' });
  for (const n of names) if (!Array.isArray(sheets[n]?.heads) || !Array.isArray(sheets[n]?.rows)) return res.status(400).json({ error: `Sheet "${n}" is malformed.` });
  const now = Date.now(), ins = db.prepare('INSERT INTO sheets(name,heads,rows,updated_at) VALUES(?,?,?,?)');
  db.transaction(() => { db.prepare('DELETE FROM sheets').run(); names.forEach((n) => ins.run(n, JSON.stringify(sheets[n].heads), JSON.stringify(sheets[n].rows), now)); })();
  res.json({ ok: true, sheets: names.length });
});

// ---- Stock, scrap and finished goods (everyone except Viewer) ----
r.get('/moves', NOT_VIEWER, (_req, res) =>
  res.json(db.prepare('SELECT id,item,type,qty,note,by_name AS by,at FROM moves ORDER BY at').all()));
r.post('/moves', requireRole(...CAN_RECORD), (req, res) => {
  const { item, type, note = '' } = req.body || {}, qty = Number(req.body?.qty);
  if (typeof item !== 'string' || !MOVE_TYPES.includes(type) || !(qty > 0) || !isFinite(qty)) return res.status(400).json({ error: 'Invalid movement.' });
  db.prepare('INSERT INTO moves(item,type,qty,note,by_name,at) VALUES(?,?,?,?,?,?)').run(item.slice(0, 200), type, qty, String(note).slice(0, 120), req.user.name, Date.now());
  res.status(201).json({ ok: true });
});

// ---- Alert rules ----
r.get('/settings', NOT_VIEWER, (_req, res) => {
  const row = db.prepare("SELECT value FROM settings WHERE key='tol'").get();
  res.json({ tol: row ? +row.value : 10 });
});
r.put('/settings', requireRole('admin'), (req, res) => {
  const tol = Number(req.body?.tol);
  if (!(tol >= 0 && tol <= 1000)) return res.status(400).json({ error: 'Tolerance must be between 0 and 1000.' });
  db.prepare("INSERT INTO settings(key,value) VALUES('tol',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(tol));
  res.json({ ok: true });
});
export default r;




