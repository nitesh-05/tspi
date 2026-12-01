import * as XLSX from 'xlsx';
import { nameOf } from './metrics.js';

/** Parse every sheet that has a header row into { sheetName: { heads, rows } }. */
export async function parseWorkbook(file) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const out = {};
  wb.SheetNames.forEach((name) => {
    const a = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: null, raw: true });
    const h = a.findIndex((r) => r.filter((x) => typeof x === 'string').length >= 4);
    if (h < 0) return;
    const seen = {};
    let heads = a[h].map((x, i) => {
      const k = String(x ?? 'COL' + (i + 1)).trim();
      seen[k] = (seen[k] || 0) + 1;
      return seen[k] > 1 ? `${k}_${seen[k]}` : k; // duplicate headers become PLT/WT, PLT/WT_2 ...
    });
    const rows = a.slice(h + 1)
      .filter((r) => r.filter((v) => v != null).length >= 2 && String(r[0]).trim() !== String(a[h][0]))
      .map((r) => Object.fromEntries(heads.flatMap((k, i) => (r[i] != null ? [[k, r[i]]] : []))))
      .filter((o) => nameOf(o));
    heads = heads.filter((k) => rows.some((o) => k in o));
    if (rows.length) out[name] = { heads, rows };
  });
  if (!Object.keys(out).length) throw new Error('No tables with a header row were found.');
  return out;
}
