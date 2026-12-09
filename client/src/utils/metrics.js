const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
const norm = (v) => (v ? String(v).toUpperCase().replace(/[-\s]/g, '').replace('PLAZMA', 'PLASMA') : '');
export const nameOf = (r) => r.PART ?? r.PIPE ?? Object.values(r).find((v) => typeof v === 'string') ?? '';
export const onHand = (b, k) => (b[k] ? b[k].i - b[k].o : 0);
export const itemName = (sheets, key) => { const [s, i] = key.split('#'); const r = sheets[s]?.rows[+i]; return r ? nameOf(r) : key; };


export function buildItems(sheets) {
  return Object.entries(sheets).flatMap(([sheet, sh]) =>
    sh.rows.map((r, i) => {
      // Original/manual fields
      const part = r.PART ?? r.ITEM ?? r.name;
      const thk = num(r.THK);
      const grade = norm(r.GRADE);
      const po = num(r.PURCHASE_ORDER);

      // Automatically calculated fields (from backend)
      const plateWeight = num(r.PLATE_WEIGHT);
      const weightRecovery = num(r.WEIGHT_RECOVERY_PER_PLATE_KG);
      const plateRequired = num(r.PLATE_REQUIRED);
      const scrapPerPlate = num(r.SCRAP_PER_PLATE);
      const plateWeightRequired = num(r.PLATE_WEIGHT_REQUIRED);

      // Total scrap for the entire PO
      const totalScrap =
        scrapPerPlate !== null && plateRequired !== null
          ? scrapPerPlate * plateRequired
          : null;

      return {
        key: `${sheet}#${i}`,
        sheet,
        name: nameOf(r),

        // Original fields
        thk,
        grade,
        po,
        short: num(r.SHORT),
        proc: norm(r.PROCESS1),

        // New automatic calculations
        plateWeight,
        weightRecovery,
        plateRequired,
        scrapPerPlate,
        plateWeightRequired,
        totalScrap,

        // Maintain compatibility with existing UI
        req: plateWeightRequired,
        scrap: scrapPerPlate,
        procWt: weightRecovery ?? num(r['WT/SHEET']),

        nd: Object.values(r).some(
          (value) => String(value).trim().toUpperCase() === 'ND'
        ),

        hasReq: plateWeightRequired !== null,
      };
    })
  );
}


// export function buildItems(sheets) {
//   return Object.entries(sheets).flatMap(([sheet, sh]) => sh.rows.map((r, i) => {
//     const req = num(r['PLT/WT_2']) ?? num(r['RM/REQ']);
//     return {
//       key: `${sheet}#${i}`, sheet, name: nameOf(r), thk: num(r.THK), req, po: num(r.PO), short: num(r.SHORT),
//       scrap: num(r.TOTAL_SCRAP), grade: norm(r.GRADE), proc: norm(r.PROCESS1), procWt: req ?? num(r['WT/SHEET']),
//       nd: Object.values(r).includes('ND'), hasReq: sh.heads.includes('PLT/WT_2') || sh.heads.includes('RM/REQ'),
//     };
//   }));
// }


export function balances(moves) {
  const b = {};
  moves.forEach((m) => {
    const x = (b[m.item] = b[m.item] || { i: 0, o: 0, s: 0, f: 0 });
    ({ IN: () => (x.i += m.qty), OUT: () => (x.o += m.qty), SCRAP: () => (x.s += m.qty), FG: () => (x.f += m.qty) })[m.type]?.();
  });
  return b;
}
export function summarize(items, b) {
  console.log("iiiii", items)
  let req = 0, have = 0, scrap = 0, totalScrap = 0;
  items.forEach((x) => { req += x.req || 0; scrap += x.scrap || 0; totalScrap += x.totalScrap || 0; if (x.req) have += Math.min(Math.max(0, onHand(b, x.key)), x.req); });
  return { req, have, scrap, totalScrap, gap: req - have, pct: req ? (have / req) * 100 : 0,
    short: items.filter((x) => x.short > 0), nd: items.filter((x) => x.nd || (x.hasReq && x.req == null)) };
}
export function sumBy(items, key, val) {
  const m = {}; items.forEach((x) => { if (x[key] && x[val]) m[x[key]] = (m[x[key]] || 0) + x[val]; }); return m;
}
export function buildAlerts(items, b, tol = 10) {
  const a = [];
  items.forEach((x) => {
    const v = b[x.key] || { i: 0, o: 0, s: 0, f: 0 }, h = v.i - v.o;
    if (x.req && h < x.req) a.push({ lv: h <= 0 ? 2 : 1, title: 'PO exceeds stock', name: x.name, detail: `Needs ${x.req.toFixed(1)} kg, on hand ${h.toFixed(1)} kg` });
    if (x.short > 0) a.push({ lv: 2, title: 'Short vs PO', name: x.name, detail: `PO ${x.po}, short by ${x.short}` });
    if (x.scrap && v.s > x.scrap * (1 + tol / 100)) a.push({ lv: 1, title: 'Scrap above plan', name: x.name, detail: `Actual ${v.s} kg vs plan ${x.scrap.toFixed(1)} kg` });
    if (x.po && v.f > x.po) a.push({ lv: 1, title: 'Finished above PO', name: x.name, detail: `Finished ${v.f} vs PO ${x.po} pcs` });
  });
  return a.sort((p, q) => q.lv - p.lv);
}
