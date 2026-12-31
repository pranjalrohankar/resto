import crypto from 'node:crypto';
import { baseBranch, createSeedData, demoBranches } from '../seed.js';
import { getPool, runSchema } from './client.js';

function num(v, fallback = 0) {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapFoodRow(row) {
  const item = {
    id: num(row.id),
    name: row.name,
    price: num(row.price),
    category: row.category,
    station: row.station,
    veg: Boolean(row.veg),
    available: Boolean(row.available),
    description: row.description || '',
    image: row.image_url || '',
  };
  if (row.half_price !== null && row.half_price !== undefined) item.halfPrice = num(row.half_price);
  if (row.full_price !== null && row.full_price !== undefined) item.fullPrice = num(row.full_price);
  if (row.image_storage_path) item.imageStoragePath = row.image_storage_path;
  return item;
}

function mapTableRow(row) {
  return {
    id: num(row.id),
    seats: num(row.seats, 4),
    status: row.status,
    waiter: row.waiter,
    floor: row.floor,
  };
}

function mapOrderRow(row, items = []) {
  const order = {
    id: num(row.id),
    table: num(row.table_no),
    items: items.map((it) => {
      const mapped = {
        food: it.food_snapshot,
        qty: num(it.qty, 1),
        note: it.note || '',
      };
      if (it.prep) mapped.prep = it.prep;
      return mapped;
    }),
    status: row.status,
    paid: num(row.paid),
    time: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
  if (num(row.discount) > 0) order.discount = num(row.discount);
  if (row.payment_method) order.paymentMethod = row.payment_method;
  if (row.visit) order.visit = row.visit;
  return order;
}

async function writeBranchSlice(client, branchName, slice, isDefault = false) {
  await client.query(
    `INSERT INTO branches (name, is_default)
     VALUES ($1, $2)
     ON CONFLICT (name) DO UPDATE SET is_default = EXCLUDED.is_default OR branches.is_default`,
    [branchName, isDefault]
  );

  // Replace menu items for branch
  await client.query('DELETE FROM menu_items WHERE branch_name = $1', [branchName]);
  const foods = Array.isArray(slice.foods) ? slice.foods : [];
  for (let i = 0; i < foods.length; i += 1) {
    const f = foods[i];
    const foodId = num(f.id, i + 1);
    // Avoid primary key collisions across branches by scoping non-default branch IDs if duplicated
    const scopedId = isDefault ? foodId : foodId >= 100000 ? foodId : foodId + (branchName.length * 100000);
    await client.query(
      `INSERT INTO menu_items
        (id, branch_name, name, price, half_price, full_price, category, station, veg, available, description, image_url, image_storage_path)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (id) DO UPDATE SET
         branch_name = EXCLUDED.branch_name,
         name = EXCLUDED.name,
         price = EXCLUDED.price,
         half_price = EXCLUDED.half_price,
         full_price = EXCLUDED.full_price,
         category = EXCLUDED.category,
         station = EXCLUDED.station,
         veg = EXCLUDED.veg,
         available = EXCLUDED.available,
         description = EXCLUDED.description,
         image_url = EXCLUDED.image_url,
         image_storage_path = EXCLUDED.image_storage_path,
         updated_at = NOW()`,
      [
        scopedId,
        branchName,
        String(f.name || 'Unnamed Dish'),
        num(f.price, 0),
        f.halfPrice !== undefined ? num(f.halfPrice) : null,
        f.fullPrice !== undefined ? num(f.fullPrice) : null,
        String(f.category || 'Main Course'),
        String(f.station || 'Main Kitchen'),
        f.veg !== undefined ? Boolean(f.veg) : true,
        f.available !== undefined ? Boolean(f.available) : true,
        String(f.description || ''),
        String(f.image || ''),
        f.imageStoragePath ? String(f.imageStoragePath) : null,
      ]
    );
  }

  // Replace tables for branch
  await client.query('DELETE FROM restaurant_tables WHERE branch_name = $1', [branchName]);
  for (const t of Array.isArray(slice.tables) ? slice.tables : []) {
    await client.query(
      `INSERT INTO restaurant_tables (branch_name, id, seats, status, waiter, floor)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [branchName, num(t.id), Math.max(1, num(t.seats, 4)), String(t.status || 'Available'), String(t.waiter || 'Unassigned'), String(t.floor || 'Ground Floor')]
    );
  }

  // Replace orders & order_items for branch
  await client.query('DELETE FROM orders WHERE branch_name = $1', [branchName]);
  for (const o of Array.isArray(slice.orders) ? slice.orders : []) {
    const orderId = num(o.id);
    const createdAt = o.time ? new Date(o.time) : new Date();
    await client.query(
      `INSERT INTO orders (id, branch_name, table_no, status, paid, discount, payment_method, visit, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW())
       ON CONFLICT (id) DO UPDATE SET
         branch_name = EXCLUDED.branch_name,
         table_no = EXCLUDED.table_no,
         status = EXCLUDED.status,
         paid = EXCLUDED.paid,
         discount = EXCLUDED.discount,
         payment_method = EXCLUDED.payment_method,
         visit = EXCLUDED.visit,
         updated_at = NOW()`,
      [
        orderId,
        branchName,
        num(o.table),
        String(o.status || 'New'),
        num(o.paid, 0),
        num(o.discount, 0),
        o.paymentMethod ? String(o.paymentMethod) : null,
        o.visit ? String(o.visit) : null,
        Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
      ]
    );

    const items = Array.isArray(o.items) ? o.items : [];
    for (let idx = 0; idx < items.length; idx += 1) {
      const it = items[idx];
      await client.query(
        `INSERT INTO order_items (order_id, item_index, food_id, food_snapshot, qty, note, prep)
         VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7)`,
        [
          orderId,
          idx,
          it.food?.id !== undefined ? num(it.food.id) : null,
          JSON.stringify(it.food || {}),
          Math.max(1, num(it.qty, 1)),
          String(it.note || ''),
          it.prep ? String(it.prep) : null,
        ]
      );
    }
  }

  // Replace service requests for branch
  await client.query('DELETE FROM service_requests WHERE branch_name = $1', [branchName]);
  for (const r of Array.isArray(slice.requests) ? slice.requests : []) {
    await client.query(
      `INSERT INTO service_requests (id, branch_name, table_no, type, status, waiter, visit)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (id) DO UPDATE SET
         status = EXCLUDED.status,
         waiter = EXCLUDED.waiter,
         updated_at = NOW()`,
      [num(r.id), branchName, num(r.table), String(r.type || 'Assistance'), String(r.status || 'New'), String(r.waiter || 'Unassigned'), r.visit ? String(r.visit) : null]
    );
  }

  // Replace staff for branch
  await client.query('DELETE FROM staff WHERE branch_name = $1', [branchName]);
  for (const s of Array.isArray(slice.staff) ? slice.staff : []) {
    await client.query(
      `INSERT INTO staff (id, branch_name, name, email, role, status)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (id) DO UPDATE SET
         branch_name = EXCLUDED.branch_name,
         name = EXCLUDED.name,
         email = EXCLUDED.email,
         role = EXCLUDED.role,
         status = EXCLUDED.status`,
      [num(s.id), branchName, String(s.name || ''), String(s.email || ''), String(s.role || 'Waiter'), String(s.status || 'Active')]
    );
  }

  // Replace feedback for branch
  await client.query('DELETE FROM feedback WHERE branch_name = $1', [branchName]);
  for (const fb of Array.isArray(slice.feedback) ? slice.feedback : []) {
    await client.query(
      `INSERT INTO feedback (branch_name, rating, comment, date_label)
       VALUES ($1,$2,$3,$4)`,
      [branchName, Math.min(5, Math.max(1, num(fb.rating, 5))), String(fb.comment || ''), String(fb.date || new Date().toLocaleDateString())]
    );
  }

  // Replace branch settings
  await client.query('DELETE FROM branch_settings WHERE branch_name = $1', [branchName]);
  const settings = slice.settings && typeof slice.settings === 'object' ? slice.settings : {};
  for (const [k, v] of Object.entries(settings)) {
    await client.query(
      `INSERT INTO branch_settings (branch_name, key, value) VALUES ($1,$2,$3)`,
      [branchName, String(k), String(v ?? '')]
    );
  }
}

export async function writeDbToPostgres(state) {
  const pool = getPool();
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Write default branch
    await writeBranchSlice(client, baseBranch, state, true);

    // Write extra/other branches
    const branchData = state.branchData && typeof state.branchData === 'object' ? state.branchData : {};
    const keepBranches = new Set([baseBranch, ...Object.keys(branchData)]);

    for (const [bName, bSlice] of Object.entries(branchData)) {
      if (bName === baseBranch) continue;
      await writeBranchSlice(client, bName, bSlice || {}, false);
    }

    // Remove deleted branches if any
    const existingBranches = await client.query('SELECT name FROM branches');
    for (const row of existingBranches.rows) {
      if (!keepBranches.has(row.name)) {
        await client.query('DELETE FROM branches WHERE name = $1', [row.name]);
      }
    }

    // KV state
    for (const kvKey of ['permissions', 'grants', 'assignments']) {
      await client.query(
        `INSERT INTO app_kv (key, value, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [kvKey, JSON.stringify(state[kvKey] || {})]
      );
    }

    // Audit logs (keep latest 500)
    await client.query('DELETE FROM audit_logs');
    const audits = Array.isArray(state.audit) ? state.audit.slice(0, 500) : [];
    for (const a of audits) {
      await client.query(
        `INSERT INTO audit_logs (id, at, actor, roles, action, target)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          String(a.id || crypto.randomUUID()),
          a.at ? new Date(a.at) : new Date(),
          String(a.actor || 'System'),
          JSON.stringify(Array.isArray(a.roles) ? a.roles : []),
          String(a.action || ''),
          String(a.target || ''),
        ]
      );
    }

    await client.query('COMMIT');
    return state;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function readDbFromPostgres() {
  const pool = getPool();
  if (!pool) throw new Error('DATABASE_URL is not configured.');

  const [
    branchesRes,
    foodsRes,
    tablesRes,
    ordersRes,
    orderItemsRes,
    reqRes,
    staffRes,
    fbRes,
    settingsRes,
    kvRes,
    auditRes,
  ] = await Promise.all([
    pool.query('SELECT name, is_default FROM branches ORDER BY is_default DESC, created_at ASC'),
    pool.query('SELECT * FROM menu_items ORDER BY id ASC'),
    pool.query('SELECT * FROM restaurant_tables ORDER BY branch_name ASC, id ASC'),
    pool.query('SELECT * FROM orders ORDER BY id ASC'),
    pool.query('SELECT * FROM order_items ORDER BY order_id ASC, item_index ASC'),
    pool.query('SELECT * FROM service_requests ORDER BY id ASC'),
    pool.query('SELECT * FROM staff ORDER BY id ASC'),
    pool.query('SELECT * FROM feedback ORDER BY id DESC'),
    pool.query('SELECT * FROM branch_settings'),
    pool.query('SELECT key, value FROM app_kv'),
    pool.query('SELECT * FROM audit_logs ORDER BY at DESC LIMIT 500'),
  ]);

  const itemsByOrder = new Map();
  for (const it of orderItemsRes.rows) {
    const key = String(it.order_id);
    if (!itemsByOrder.has(key)) itemsByOrder.set(key, []);
    itemsByOrder.get(key).push(it);
  }

  const sliceFor = (branchName) => {
    const settings = {};
    for (const s of settingsRes.rows) {
      if (s.branch_name === branchName) settings[s.key] = s.value;
    }
    return {
      foods: foodsRes.rows.filter((r) => r.branch_name === branchName).map(mapFoodRow),
      tables: tablesRes.rows.filter((r) => r.branch_name === branchName).map(mapTableRow),
      orders: ordersRes.rows
        .filter((r) => r.branch_name === branchName)
        .map((r) => mapOrderRow(r, itemsByOrder.get(String(r.id)) || [])),
      requests: reqRes.rows
        .filter((r) => r.branch_name === branchName)
        .map((r) => ({
          id: num(r.id),
          table: num(r.table_no),
          type: r.type,
          status: r.status,
          waiter: r.waiter,
          ...(r.visit ? { visit: r.visit } : {}),
        })),
      staff: staffRes.rows
        .filter((r) => r.branch_name === branchName)
        .map((r) => ({
          id: num(r.id),
          name: r.name,
          email: r.email,
          role: r.role,
          status: r.status,
        })),
      feedback: fbRes.rows
        .filter((r) => r.branch_name === branchName)
        .map((r) => ({
          rating: num(r.rating, 5),
          comment: r.comment || '',
          date: r.date_label || new Date(r.created_at).toLocaleDateString(),
        })),
      settings,
    };
  };

  const base = sliceFor(baseBranch);
  const branchNames = branchesRes.rows.map((r) => r.name);
  const branchData = {};
  for (const name of branchNames) {
    if (name === baseBranch) continue;
    branchData[name] = sliceFor(name);
  }
  for (const name of demoBranches.slice(1)) {
    if (!branchData[name] && branchNames.includes(name)) {
      branchData[name] = sliceFor(name);
    }
  }

  const kv = {};
  for (const row of kvRes.rows) {
    kv[row.key] = row.value || {};
  }

  return {
    ...base,
    permissions: kv.permissions || {},
    grants: kv.grants || {},
    assignments: kv.assignments || {},
    audit: auditRes.rows.map((a) => ({
      id: a.id,
      at: a.at instanceof Date ? a.at.toISOString() : String(a.at),
      actor: a.actor,
      roles: Array.isArray(a.roles) ? a.roles : [],
      action: a.action,
      target: a.target,
    })),
    branchData,
  };
}

export async function ensurePostgresInitialized(seedOverride = null) {
  const pool = getPool();
  if (!pool) return false;
  await runSchema(pool);
  const countRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM branches');
  if ((countRes.rows[0]?.cnt || 0) === 0) {
    const initial = seedOverride || createSeedData();
    await writeDbToPostgres(initial);
    return 'seeded';
  }
  return 'ready';
}

export async function recordMediaFile({
  id = crypto.randomUUID(),
  bucket = 'local-uploads',
  storagePath,
  publicUrl,
  mimeType,
  sizeBytes,
  originalName = '',
  entityType = null,
  entityId = null,
}) {
  const pool = getPool();
  if (!pool) {
    return {
      id,
      bucket,
      storagePath,
      publicUrl,
      mimeType,
      sizeBytes,
      originalName,
      entityType,
      entityId,
      createdAt: new Date().toISOString(),
    };
  }
  const res = await pool.query(
    `INSERT INTO media_files
       (id, bucket, storage_path, public_url, mime_type, size_bytes, original_name, entity_type, entity_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [id, bucket, storagePath, publicUrl, mimeType, sizeBytes, originalName, entityType, entityId ? String(entityId) : null]
  );
  return res.rows[0];
}

export async function listMediaFiles(entityType = null, entityId = null) {
  const pool = getPool();
  if (!pool) return [];
  if (entityType && entityId) {
    const res = await pool.query(
      'SELECT * FROM media_files WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC',
      [entityType, String(entityId)]
    );
    return res.rows;
  }
  if (entityType) {
    const res = await pool.query(
      'SELECT * FROM media_files WHERE entity_type = $1 ORDER BY created_at DESC LIMIT 200',
      [entityType]
    );
    return res.rows;
  }
  const res = await pool.query('SELECT * FROM media_files ORDER BY created_at DESC LIMIT 200');
  return res.rows;
}
