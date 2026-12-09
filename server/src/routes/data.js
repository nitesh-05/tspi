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


// ==========================================
// POSTGRESQL ROUTES
// ==========================================

// ---- Materials (every signed-in user) ----

r.get('/sheets', async (_req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM sheets');

    const out = {};

    result.rows.forEach((s) => {
      out[s.name] = {
        heads: s.heads,
        rows: s.rows,
      };
    });

    res.json(out);
  } catch (err) {
    next(err);
  }
});


// ---- Import workbook (Admin only) ----

r.put('/sheets', requireRole('admin'), async (req, res, next) => {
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

  const processedSheets = calculateAllSheets(sheets);
  const now = Date.now();

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM sheets');

    for (const n of names) {
      const sheet = processedSheets[n];

      await client.query(
        `INSERT INTO sheets(name, heads, rows, updated_at)
         VALUES($1, $2::jsonb, $3::jsonb, $4)`,
        [
          n,
          JSON.stringify(sheet.heads),
          JSON.stringify(sheet.rows),
          now,
        ]
      );
    }

    await client.query('COMMIT');

    res.json({
      ok: true,
      sheets: names.length,
      calculationsApplied: true,
      calculatedColumns: AUTO_COLUMNS,
    });

  } catch (err) {
    await client.query('ROLLBACK');
    next(err);

  } finally {
    client.release();
  }
});


// ==========================================
// EDIT ONE ROW
// ==========================================

const CAN_EDIT_SHEETS = [
  'admin',
  'manager',
  'hod',
  'store',
  'purchase',
];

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
  async (req, res, next) => {
    try {
      const sheetName = req.params.name;
      const rowIndex = Number(req.params.rowIndex);
      const changes = req.body?.changes;

      if (!Number.isInteger(rowIndex) || rowIndex < 0) {
        return res.status(400).json({
          error: 'Invalid row number.',
        });
      }

      if (
        !changes ||
        typeof changes !== 'object' ||
        Array.isArray(changes)
      ) {
        return res.status(400).json({
          error: 'Invalid row changes.',
        });
      }

      const result = await db.query(
        'SELECT * FROM sheets WHERE name = $1',
        [sheetName]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          error: 'Sheet not found.',
        });
      }

      const record = result.rows[0];

      const sheet = {
        heads: record.heads,
        rows: record.rows,
      };

      if (rowIndex >= sheet.rows.length) {
        return res.status(404).json({
          error: 'Row not found.',
        });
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

      // Recalculate formulas after editing.
      const processedSheet = calculateSheet(sheet);

      await db.query(
        `UPDATE sheets
         SET heads = $1::jsonb,
             rows = $2::jsonb,
             updated_at = $3
         WHERE name = $4`,
        [
          JSON.stringify(processedSheet.heads),
          JSON.stringify(processedSheet.rows),
          Date.now(),
          sheetName,
        ]
      );

      res.json({
        ok: true,
        message: 'Row updated successfully.',
        row: processedSheet.rows[rowIndex],
      });

    } catch (err) {
      next(err);
    }
  }
);


// ==========================================
// STOCK, SCRAP AND FINISHED GOODS
// ==========================================

// ---- Get movements ----


r.get('/moves', NOT_VIEWER, async (_req, res, next) => {
  try {
    const result = await db.query(
      `SELECT
         id,
         item,
         type,
         qty,
         note,
         by_name AS "by",
         at
       FROM moves
       ORDER BY at DESC`
    );

    // Convert PostgreSQL BIGINT timestamp to JavaScript number
    const movements = result.rows.map((m) => ({
      ...m,
      at: Number(m.at),
    }));

    res.json(movements);

  } catch (err) {
    next(err);
  }
});



// ---- Record movement ----

r.post('/moves', requireRole(...CAN_RECORD), async (req, res, next) => {
  try {
    const { item, type, note = '' } = req.body || {};
    const qty = Number(req.body?.qty);

    if (
      typeof item !== 'string' ||
      !MOVE_TYPES.includes(type) ||
      !(qty > 0) ||
      !Number.isFinite(qty)
    ) {
      return res.status(400).json({
        error: 'Invalid movement.',
      });
    }

    await db.query(
      `INSERT INTO moves(item, type, qty, note, by_name, at)
       VALUES($1, $2, $3, $4, $5, $6)`,
      [
        item.slice(0, 200),
        type,
        qty,
        String(note).slice(0, 120),
        req.user.name,
        Date.now(),
      ]
    );

    res.status(201).json({
      ok: true,
    });

  } catch (err) {
    next(err);
  }
});


// ---- Delete movement (Admin only) ----

r.delete('/moves/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: 'Invalid movement ID.',
      });
    }

    const result = await db.query(
      'DELETE FROM moves WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: 'Movement not found.',
      });
    }

    res.json({
      ok: true,
      message: 'Movement deleted successfully.',
    });

  } catch (err) {
    next(err);
  }
});


// ==========================================
// ALERT SETTINGS
// ==========================================

// ---- Get settings ----

r.get('/settings', NOT_VIEWER, async (_req, res, next) => {
  try {
    const result = await db.query(
      "SELECT value FROM settings WHERE key = 'tol'"
    );

    res.json({
      tol: result.rowCount
        ? Number(result.rows[0].value)
        : 10,
    });

  } catch (err) {
    next(err);
  }
});


// ---- Update settings (Admin only) ----

r.put('/settings', requireRole('admin'), async (req, res, next) => {
  try {
    const tol = Number(req.body?.tol);

    if (!(tol >= 0 && tol <= 1000)) {
      return res.status(400).json({
        error: 'Tolerance must be between 0 and 1000.',
      });
    }

    await db.query(
      `INSERT INTO settings(key, value)
       VALUES('tol', $1)
       ON CONFLICT(key)
       DO UPDATE SET value = EXCLUDED.value`,
      [String(tol)]
    );

    res.json({
      ok: true,
    });

  } catch (err) {
    next(err);
  }
});

export default r;
