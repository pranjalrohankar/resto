import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, 'schema.sql');

export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL || '';
  if (!url) return false;
  if (url.includes('[YOUR-DATABASE-PASSWORD]')) return false;
  return /^postgres(ql)?:\/\//i.test(url);
}

let poolInstance = null;

export function getPool() {
  if (!isDatabaseConfigured()) return null;
  if (!poolInstance) {
    const sslMode = process.env.PGSSLMODE || 'require';
    poolInstance = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: sslMode === 'disable' ? false : { rejectUnauthorized: false },
      max: Number(process.env.PG_POOL_MAX || 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    poolInstance.on('error', (err) => {
      console.error('[postgres] Unexpected idle client error:', err.message);
    });
  }
  return poolInstance;
}

export async function runSchema(clientOrPool) {
  const pool = clientOrPool || getPool();
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
}

export async function checkDbConnection() {
  const pool = getPool();
  if (!pool) {
    return { configured: false, connected: false, mode: 'json-fallback' };
  }
  try {
    const res = await pool.query('SELECT current_database() AS db, NOW() AS server_time');
    return {
      configured: true,
      connected: true,
      mode: 'supabase-postgres',
      database: res.rows[0]?.db,
      serverTime: res.rows[0]?.server_time,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      mode: 'error',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function closePool() {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
