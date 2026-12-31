import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeedData } from '../seed.js';
import { checkDbConnection, closePool, getPool, isDatabaseConfigured, runSchema } from './client.js';
import { ensurePostgresInitialized, writeDbToPostgres } from './postgresStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localDbJson = path.join(__dirname, '..', 'data', 'db.json');

const args = process.argv.slice(2);
const forceSeed = args.includes('--seed');
const statusOnly = args.includes('--status');

async function main() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL is not configured in backend/.env (or still contains [YOUR-DATABASE-PASSWORD]).');
    console.error('Paste your Supabase database password into backend/.env and re-run: npm run db:migrate');
    process.exit(1);
  }

  const health = await checkDbConnection();
  if (!health.connected) {
    console.error('Failed to connect to Supabase PostgreSQL:', health.error);
    process.exit(1);
  }
  console.log(`Connected to database "${health.database}" at ${health.serverTime}`);

  if (statusOnly) {
    const pool = getPool();
    const tables = await pool.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
    );
    console.log('Tables in public schema:', tables.rows.map((r) => r.tablename).join(', ') || '(none)');
    await closePool();
    return;
  }

  console.log('Applying schema (db/schema.sql)...');
  await runSchema();

  let seedData;
  if (fs.existsSync(localDbJson)) {
    try {
      seedData = JSON.parse(fs.readFileSync(localDbJson, 'utf8'));
      console.log('Loaded existing data from backend/data/db.json for initial import.');
    } catch {
      seedData = createSeedData();
    }
  } else {
    seedData = createSeedData();
  }

  if (forceSeed) {
    console.log('Force-importing data into Supabase PostgreSQL...');
    await writeDbToPostgres(seedData);
    console.log('Import complete.');
  } else {
    const result = await ensurePostgresInitialized(seedData);
    console.log(`Migration complete (${result}).`);
  }

  await closePool();
}

main().catch(async (err) => {
  console.error('Migration failed:', err);
  await closePool();
  process.exit(1);
});
