import { Router } from 'express';
import { db } from '../db.js';
import { CAN_RECORD, MOVE_TYPES } from '../config.js';
import { auth, requireRole } from '../middleware.js';

const r = Router();
r.use(auth);

const NOT_VIEWER = requireRole(
  'admin',
  'ceo',
  'manager',
  'hod',
  'store',
  'purchase'
);

// ==========================================
// STEEL MATERIAL CALCULATION ENGINE
// ==========================================

const STEEL_FACTOR = 0.00000785;

const AUTO_COLUMNS = [
  'PLATE_WEIGHT',
  'WEIGHT_RECOVERY_PER_PLATE_KG',
  'PLATE_REQUIRED',
  'SCRAP_PER_PLATE',
  'PLATE_WEIGHT_REQUIRED',
];

function normalizeHeader(header) {
  return String(header ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
}

function getNumericValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === '' ||
    String(value).trim().toUpperCase() === 'ND'
  ) {
    return null;
  }

  const num = Number(value);

  return Number.isFinite(num) ? num : null;
}

function roundValue(value, decimals = 4) {
  if (value === null || !Number.isFinite(value)) {
    return '';
  }

  return Number(value.toFixed(decimals));
}

function calculateSteelRow(row, columnMap) {
  const thk = getNumericValue(row[columnMap.THK]);
  const width = getNumericValue(row[columnMap.W]);
  const length = getNumericValue(row[columnMap.L]);

  const recovery = getNumericValue(
    row[columnMap.ITEM_RECOVERY_PER_PLATE]
  );

  const itemWeight = getNumericValue(
    row[columnMap.WEIGHT_OF_EACHITEM]
  );

  const purchaseOrder = getNumericValue(
    row[columnMap.PURCHASE_ORDER]
  );

  // 1. PLATE_WEIGHT
  const plateWeight =
    thk !== null && width !== null && length !== null
      ? thk * width * length * STEEL_FACTOR
      : null;

  // 2. WEIGHT_RECOVERY_PER_PLATE_KG
  const weightRecoveryPerPlate =
    recovery !== null && itemWeight !== null
      ? recovery * itemWeight
      : null;

  // 3. PLATE_REQUIRED
  const plateRequired =
    purchaseOrder !== null &&
    recovery !== null &&
    recovery > 0
      ? purchaseOrder / recovery
      : null;

  // 4. SCRAP_PER_PLATE
  const scrapPerPlate =
    plateWeight !== null &&
    weightRecoveryPerPlate !== null
      ? plateWeight - weightRecoveryPerPlate
      : null;

  // 5. PLATE_WEIGHT_REQUIRED
  const plateWeightRequired =
    plateWeight !== null &&
    plateRequired !== null
      ? plateWeight * plateRequired
      : null;

  return {
    PLATE_WEIGHT: roundValue(plateWeight),
    WEIGHT_RECOVERY_PER_PLATE_KG: roundValue(
      weightRecoveryPerPlate
    ),
    PLATE_REQUIRED: roundValue(plateRequired),
    SCRAP_PER_PLATE: roundValue(scrapPerPlate),
    PLATE_WEIGHT_REQUIRED: roundValue(plateWeightRequired),
  };
}


function calculateSheet(sheet) {
  if (!Array.isArray(sheet?.heads) || !Array.isArray(sheet?.rows)) {
    return sheet;
  }

  const heads = [...sheet.heads];
  const rows = sheet.rows.map((row) =>
    Array.isArray(row) ? [...row] : { ...row }
  );

  const headerMap = {};

  heads.forEach((header, index) => {
    headerMap[normalizeHeader(header)] = index;
  });

  const requiredInputs = [
    'THK',
    'W',
    'L',
    'ITEM_RECOVERY_PER_PLATE',
    'WEIGHT_OF_EACHITEM',
    'PURCHASE_ORDER',
  ];

  const missingInputs = requiredInputs.filter(
    (header) => headerMap[header] === undefined
  );

  if (missingInputs.length > 0) {
    console.warn('Steel calculation skipped. Missing columns:', missingInputs);
    return sheet;
  }

  // Add calculated columns if not already present
  AUTO_COLUMNS.forEach((header) => {
    if (headerMap[header] === undefined) {
      headerMap[header] = heads.length;
      heads.push(header);
    }
  });

  const inputIndexes = {
    THK: headerMap.THK,
    W: headerMap.W,
    L: headerMap.L,
    ITEM_RECOVERY_PER_PLATE: headerMap.ITEM_RECOVERY_PER_PLATE,
    WEIGHT_OF_EACHITEM: headerMap.WEIGHT_OF_EACHITEM,
    PURCHASE_ORDER: headerMap.PURCHASE_ORDER,
  };

  const outputIndexes = {};
  AUTO_COLUMNS.forEach((header) => {
    outputIndexes[header] = headerMap[header];
  });

  const calculatedRows = rows.map((row, rowIndex) => {
    const isArrayRow = Array.isArray(row);

    // Get values from either array or object
    const getValue = (header) => {
      const index = inputIndexes[header];

      if (isArrayRow) {
        return row[index];
      }

      const actualHeader = heads[index];
      return row[actualHeader];
    };

    const input = {
      THK: getValue('THK'),
      W: getValue('W'),
      L: getValue('L'),
      ITEM_RECOVERY_PER_PLATE: getValue('ITEM_RECOVERY_PER_PLATE'),
      WEIGHT_OF_EACHITEM: getValue('WEIGHT_OF_EACHITEM'),
      PURCHASE_ORDER: getValue('PURCHASE_ORDER'),
    };

    const calculated = calculateSteelRow(input, {
      THK: 'THK',
      W: 'W',
      L: 'L',
      ITEM_RECOVERY_PER_PLATE: 'ITEM_RECOVERY_PER_PLATE',
      WEIGHT_OF_EACHITEM: 'WEIGHT_OF_EACHITEM',
      PURCHASE_ORDER: 'PURCHASE_ORDER',
    });

    if (isArrayRow) {
      while (row.length < heads.length) {
        row.push('');
      }

      AUTO_COLUMNS.forEach((header) => {
        row[outputIndexes[header]] = calculated[header];
      });
    } else {
      AUTO_COLUMNS.forEach((header) => {
        row[header] = calculated[header];
      });
    }

    return row;
  });

  console.log('Steel calculation completed:', {
    rows: calculatedRows.length,
    columns: AUTO_COLUMNS,
  });

  return {
    ...sheet,
    heads,
    rows: calculatedRows,
  };
}


function calculateAllSheets(sheets) {
  const result = {};

  Object.entries(sheets).forEach(([name, sheet]) => {
    result[name] = calculateSheet(sheet);
  });

  return result;
}

// ---- Materials (every signed-in user) ----

r.get('/sheets', (_req, res) => {
  const out = {};

  db.prepare('SELECT * FROM sheets').all().forEach((s) => {
    out[s.name] = {
      heads: JSON.parse(s.heads),
      rows: JSON.parse(s.rows),
    };
  });

  res.json(out);
});

r.put('/sheets', requireRole('admin'), (req, res) => {
  const sheets = req.body?.sheets;
  const names =
    sheets && typeof sheets === 'object'
      ? Object.keys(sheets)
      : [];

  if (!names.length || names.length > 50) {
    return res.status(400).json({
      error: 'No sheets to import.',
    });
  }

  for (const n of names) {
    if (
      !Array.isArray(sheets[n]?.heads) ||
      !Array.isArray(sheets[n]?.rows)
    ) {
      return res.status(400).json({
        error: `Sheet "${n}" is malformed.`,
      });
    }
  }

  // AUTOMATIC CALCULATIONS HERE
  const processedSheets = calculateAllSheets(sheets);

  const now = Date.now();

  const ins = db.prepare(
    'INSERT INTO sheets(name,heads,rows,updated_at) VALUES(?,?,?,?)'
  );

  db.transaction(() => {
    db.prepare('DELETE FROM sheets').run();

    names.forEach((n) => {
      const sheet = processedSheets[n];

      ins.run(
        n,
        JSON.stringify(sheet.heads),
        JSON.stringify(sheet.rows),
        now
      );
    });
  })();

  res.json({
    ok: true,
    sheets: names.length,
    calculationsApplied: true,
    calculatedColumns: AUTO_COLUMNS,
  });
});

// ---- Edit one row in an uploaded sheet ----
const CAN_EDIT_SHEETS = [
  'admin',
  'manager',
  'hod',
  'store',
  'purchase',
];

// Only original/input columns can be edited.
// Calculated columns are deliberately excluded.
const EDITABLE_COLUMNS = [
  'PART',
  'GRADE',
  'THK',
  'W',
  'L',
  'ITEM_RECOVERY_PER_PLATE',
  'WEIGHT_OF_EACHITEM',
  'PERIMETER',
  'PURCHASE_ORDER',
];

r.patch(
  '/sheets/:name/rows/:rowIndex',
  requireRole(...CAN_EDIT_SHEETS),
  (req, res) => {
    const sheetName = req.params.name;
    const rowIndex = Number(req.params.rowIndex);
    const changes = req.body?.changes;

    if (!Number.isInteger(rowIndex) || rowIndex < 0) {
      return res.status(400).json({ error: 'Invalid row number.' });
    }

    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
      return res.status(400).json({ error: 'Invalid row changes.' });
    }

    const record = db
      .prepare('SELECT * FROM sheets WHERE name = ?')
      .get(sheetName);

    if (!record) {
      return res.status(404).json({ error: 'Sheet not found.' });
    }

    const sheet = {
      heads: JSON.parse(record.heads),
      rows: JSON.parse(record.rows),
    };

    if (rowIndex >= sheet.rows.length) {
      return res.status(404).json({ error: 'Row not found.' });
    }

    const headerIndexes = {};
    sheet.heads.forEach((header, index) => {
      headerIndexes[normalizeHeader(header)] = index;
    });

    const row = sheet.rows[rowIndex];
    const isArrayRow = Array.isArray(row);

    for (const [field, value] of Object.entries(changes)) {
      const normalizedField = normalizeHeader(field);

      if (!EDITABLE_COLUMNS.includes(normalizedField)) {
        return res.status(400).json({
          error: `Editing ${field} is not allowed.`,
        });
      }

      const columnIndex = headerIndexes[normalizedField];

      if (columnIndex === undefined) {
        return res.status(400).json({
          error: `Column ${field} does not exist in this sheet.`,
        });
      }

      if (
        value !== null &&
        !['string', 'number'].includes(typeof value)
      ) {
        return res.status(400).json({
          error: `Invalid value for ${field}.`,
        });
      }

      if (typeof value === 'string' && value.length > 200) {
        return res.status(400).json({
          error: `Value for ${field} is too long.`,
        });
      }

      if (isArrayRow) {
        row[columnIndex] = value ?? '';
      } else {
        row[sheet.heads[columnIndex]] = value ?? '';
      }
    }

    // Recalculate all formula columns after editing the row.
    const processedSheet = calculateSheet(sheet);

    db.prepare(
      'UPDATE sheets SET heads = ?, rows = ?, updated_at = ? WHERE name = ?'
    ).run(
      JSON.stringify(processedSheet.heads),
      JSON.stringify(processedSheet.rows),
      Date.now(),
      sheetName
    );

    res.json({
      ok: true,
      message: 'Row updated successfully.',
      row: processedSheet.rows[rowIndex],
    });
  }
);

// ---- Stock, scrap and finished goods (everyone except Viewer) ----

r.get('/moves', NOT_VIEWER, (_req, res) =>
  res.json(
    db
      .prepare(
        'SELECT id,item,type,qty,note,by_name AS by,at FROM moves ORDER BY at'
      )
      .all()
  )
);

r.post('/moves', requireRole(...CAN_RECORD), (req, res) => {
  const { item, type, note = '' } = req.body || {};
  const qty = Number(req.body?.qty);

  if (
    typeof item !== 'string' ||
    !MOVE_TYPES.includes(type) ||
    !(qty > 0) ||
    !isFinite(qty)
  ) {
    return res.status(400).json({
      error: 'Invalid movement.',
    });
  }

  db.prepare(
    'INSERT INTO moves(item,type,qty,note,by_name,at) VALUES(?,?,?,?,?,?)'
  ).run(
    item.slice(0, 200),
    type,
    qty,
    String(note).slice(0, 120),
    req.user.name,
    Date.now()
  );

  res.status(201).json({ ok: true });
});



// ---- Delete a movement (Admin only) ----
r.delete('/moves/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid movement ID.' });
  }

  const result = db.prepare('DELETE FROM moves WHERE id = ?').run(id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Movement not found.' });
  }

  res.json({ ok: true, message: 'Movement deleted successfully.' });
});


// ---- Alert rules ----

r.get('/settings', NOT_VIEWER, (_req, res) => {
  const row = db
    .prepare("SELECT value FROM settings WHERE key='tol'")
    .get();

  res.json({
    tol: row ? +row.value : 10,
  });
});

r.put('/settings', requireRole('admin'), (req, res) => {
  const tol = Number(req.body?.tol);

  if (!(tol >= 0 && tol <= 1000)) {
    return res.status(400).json({
      error: 'Tolerance must be between 0 and 1000.',
    });
  }

  db.prepare(
    "INSERT INTO settings(key,value) VALUES('tol',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
  ).run(String(tol));

  res.json({ ok: true });
});

export default r;


