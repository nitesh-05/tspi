import pg from 'pg';
import bcrypt from 'bcryptjs';
import { DATABASE_URL } from './config.js';

const { Pool } = pg;

export const db = new Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.PGSSL === 'true'
    ? { rejectUnauthorized: false }
    : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});


export async function initDb() {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Prevent simultaneous first-admin initialization.
    await client.query(
      'SELECT pg_advisory_xact_lock($1)',
      [7852026]
    );

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT NOT NULL,
        pw_hash TEXT NOT NULL,
        created_at BIGINT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx
      ON users (LOWER(email));

      CREATE TABLE IF NOT EXISTS sheets (
        name TEXT PRIMARY KEY,
        heads JSONB NOT NULL,
        rows JSONB NOT NULL,
        updated_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS moves (
        id SERIAL PRIMARY KEY,
        item TEXT NOT NULL,
        type TEXT NOT NULL,
        qty DOUBLE PRECISION NOT NULL,
        note TEXT,
        by_name TEXT,
        at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    const result = await client.query(
      'SELECT id FROM users LIMIT 1'
    );

    if (result.rowCount === 0) {
      const email = (
        process.env.ADMIN_EMAIL || 'admin@steel.local'
      ).trim().toLowerCase();

      const password =
        process.env.ADMIN_PASSWORD || 'admin123';

      await client.query(
        `INSERT INTO users
         (name, email, role, pw_hash, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          'Administrator',
          email,
          'admin',
          await bcrypt.hash(password, 10),
          Date.now()
        ]
      );

      console.log(`Created first admin: ${email}`);
    }

    await client.query('COMMIT');

    console.log(
      'PostgreSQL database initialized successfully.'
    );

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Database initialization failed:', err);
    throw err;

  } finally {
    client.release();
  }
}

