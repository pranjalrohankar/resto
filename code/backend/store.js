import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDbConnection, isDatabaseConfigured } from './db/client.js';
import {
  ensurePostgresInitialized,
  readDbFromPostgres,
  writeDbToPostgres,
} from './db/postgresStore.js';
import { baseBranch, createSeedData, demoBranches } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'db.json');

let activeMode = 'json-fallback'; // 'supabase-postgres' | 'json-fallback'

function ensureJsonDb() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dbFile)) {
    const seed = createSeedData();
    fs.writeFileSync(dbFile, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(dbFile, 'utf8');
    return JSON.parse(raw);
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(dbFile, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

export function getDbMode() {
  return activeMode;
}

export async function initStore() {
  if (!isDatabaseConfigured()) {
    activeMode = 'json-fallback';
    ensureJsonDb();
    console.log('[store] DATABASE_URL not set (or still has placeholder password). Using local JSON fallback: backend/data/db.json');
    return { mode: activeMode };
  }

  try {
    const seedCandidate = fs.existsSync(dbFile) ? ensureJsonDb() : createSeedData();
    const state = await ensurePostgresInitialized(seedCandidate);
    activeMode = 'supabase-postgres';
    console.log(`[store] Connected to Supabase PostgreSQL (${state}).`);
    return { mode: activeMode, state };
  } catch (err) {
    activeMode = 'json-fallback';
    ensureJsonDb();
    console.error('[store] Failed to connect to Supabase PostgreSQL; falling back to local JSON:', err instanceof Error ? err.message : err);
    return { mode: activeMode, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function getDbHealth() {
  const status = await checkDbConnection();
  return {
    ...status,
    activeMode,
  };
}

export async function readDb() {
  if (activeMode === 'supabase-postgres') {
    return readDbFromPostgres();
  }
  return ensureJsonDb();
}

export async function writeDb(next) {
  if (activeMode === 'supabase-postgres') {
    return writeDbToPostgres(next);
  }
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const tmpFile = `${dbFile}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpFile, dbFile);
  return next;
}

export async function resetDb() {
  const seed = createSeedData();
  return writeDb(seed);
}

export function getBranchNames(db) {
  const extras = (db.settings?.['extra-Branch management'] || '').split('|').filter(Boolean);
  return [...new Set([...demoBranches, ...extras])];
}

export function getBranch(db, name = baseBranch) {
  if (name === baseBranch) {
    return {
      foods: db.foods || [],
      tables: db.tables || [],
      orders: db.orders || [],
      requests: db.requests || [],
      staff: db.staff || [],
      feedback: db.feedback || [],
      settings: db.settings || {},
    };
  }
  return (
    db.branchData?.[name] || {
      foods: db.foods || [],
      tables: [],
      orders: [],
      requests: [],
      staff: [],
      feedback: [],
      settings: { Address: `${name}, Bengaluru` },
    }
  );
}

export function setBranch(db, name, slice) {
  if (name === baseBranch) {
    return { ...db, ...slice };
  }
  return {
    ...db,
    branchData: {
      ...(db.branchData || {}),
      [name]: slice,
    },
  };
}

export function findBranchForTable(db, tableNo) {
  const num = Number(tableNo);
  for (const name of getBranchNames(db)) {
    const branch = getBranch(db, name);
    if (branch.tables.some((t) => Number(t.id) === num)) {
      return name;
    }
  }
  return null;
}

export function appendAudit(db, { actor = 'System', roles = [], action, target }) {
  const event = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    actor,
    roles,
    action,
    target,
  };
  return { ...db, audit: [event, ...(db.audit || [])].slice(0, 500) };
}
