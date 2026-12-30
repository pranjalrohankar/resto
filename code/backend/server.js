import crypto from 'node:crypto';
import os from 'node:os';
import cors from 'cors';
import express from 'express';
import { baseBranch } from './seed.js';
import {
  appendAudit,
  findBranchForTable,
  getBranch,
  getBranchNames,
  readDb,
  resetDb,
  setBranch,
  writeDb,
} from './store.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'djcafe247-backend',
    timestamp: new Date().toISOString(),
  });
});

// Network info so generated QR codes work when scanned from a real phone on the same Wi-Fi
app.get('/api/network-info', (_req, res) => {
  const nets = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({ interface: name, ip: net.address, url: `http://${net.address}:5173` });
      }
    }
  }
  return res.json({
    localUrl: 'http://localhost:5173',
    lanUrl: addresses[0]?.url || 'http://localhost:5173',
    addresses,
  });
});

// Full state read/write (keeps the React app synced with the persistent backend DB)
app.get('/api/state', (_req, res) => {
  res.json(readDb());
});

app.put('/api/state', (req, res) => {
  if (!req.body || typeof req.body !== 'object' || !Array.isArray(req.body.foods) || !Array.isArray(req.body.tables)) {
    return res.status(400).json({ error: 'Invalid state payload' });
  }
  const saved = writeDb(req.body);
  return res.json({ ok: true, savedAt: new Date().toISOString(), tables: saved.tables.length, orders: saved.orders.length });
});

app.post('/api/reset', (_req, res) => {
  const fresh = resetDb();
  res.json(fresh);
});

// Branches
app.get('/api/branches', (_req, res) => {
  const db = readDb();
  const names = getBranchNames(db);
  res.json(
    names.map((name) => {
      const b = getBranch(db, name);
      return {
        name,
        tableCount: b.tables.length,
        orderCount: b.orders.length,
        activeOrders: b.orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length,
      };
    })
  );
});

app.post('/api/branches', (req, res) => {
  const { name } = req.body || {};
  const trimmed = String(name || '').trim();
  if (!trimmed) return res.status(400).json({ error: 'Branch name is required' });

  let db = readDb();
  const existing = getBranchNames(db);
  if (existing.includes(trimmed)) {
    return res.status(409).json({ error: 'Branch already exists' });
  }
  const extras = (db.settings?.['extra-Branch management'] || '').split('|').filter(Boolean);
  db.settings = {
    ...(db.settings || {}),
    'extra-Branch management': [...extras, trimmed].join('|'),
  };
  db = setBranch(db, trimmed, {
    foods: db.foods || [],
    tables: [],
    orders: [],
    requests: [],
    staff: [],
    feedback: [],
    settings: { ...(db.settings || {}), Address: `${trimmed}, Bengaluru` },
  });
  db = appendAudit(db, { action: 'Added branch', target: trimmed });
  writeDb(db);
  return res.status(201).json({ ok: true, name: trimmed });
});

// Tables & QR Scanner API
app.get('/api/tables', (req, res) => {
  const db = readDb();
  const requestedBranch = req.query.branch ? String(req.query.branch) : null;
  if (requestedBranch) {
    const branch = getBranch(db, requestedBranch);
    return res.json(branch.tables.map((t) => ({ ...t, branch: requestedBranch })));
  }
  const all = getBranchNames(db).flatMap((name) =>
    getBranch(db, name).tables.map((t) => ({ ...t, branch: name }))
  );
  return res.json(all);
});

app.get('/api/tables/lookup/:tableNo', (req, res) => {
  const tableNo = Number(req.params.tableNo);
  if (!Number.isInteger(tableNo) || tableNo <= 0) {
    return res.status(400).json({ error: 'Invalid table number' });
  }
  const db = readDb();
  const branchName = findBranchForTable(db, tableNo);
  if (!branchName) {
    return res.status(404).json({ found: false, tableNo, message: `Table ${tableNo} not found` });
  }
  const branch = getBranch(db, branchName);
  const table = branch.tables.find((t) => Number(t.id) === tableNo);
  const activeOrders = branch.orders.filter(
    (o) => Number(o.table) === tableNo && !['Completed', 'Cancelled'].includes(o.status)
  );
  return res.json({
    found: true,
    table,
    branch: branchName,
    activeOrders: activeOrders.length,
    guestPath: `/guest/menu?table=${tableNo}`,
  });
});

// Scan a table QR code or table number (validates and logs scan event)
app.post('/api/scan', (req, res) => {
  const rawCode = String(req.body?.code ?? req.body?.tableNo ?? '').trim();
  const source = String(req.body?.source || 'manual');
  const preferredBranch = req.body?.branch ? String(req.body.branch) : baseBranch;

  // Parse table number from either plain number ("12"), "Table 12", or full QR URL (".../guest?table=12")
  let parsedTableNo = NaN;
  let parsedBranch = preferredBranch;

  if (/^https?:\/\//i.test(rawCode) || rawCode.includes('table=')) {
    try {
      const normalized = rawCode.startsWith('http') ? rawCode : `http://local${rawCode.startsWith('/') ? '' : '/'}${rawCode}`;
      const u = new URL(normalized);
      const tParam = u.searchParams.get('table') || u.searchParams.get('tableno') || u.searchParams.get('tableNo');
      const bParam = u.searchParams.get('branch');
      if (tParam) parsedTableNo = Number(tParam);
      if (bParam) parsedBranch = bParam;
    } catch {
      // Fall through to regex extraction
    }
  }
  if (!Number.isFinite(parsedTableNo)) {
    const match = rawCode.match(/(\d+)/);
    if (match) parsedTableNo = Number(match[1]);
  }

  if (!Number.isInteger(parsedTableNo) || parsedTableNo <= 0) {
    return res.status(400).json({ error: 'Could not find a valid table number in the scanned code.' });
  }

  let db = readDb();
  const matchedBranch = findBranchForTable(db, parsedTableNo);
  if (!matchedBranch) {
    db = appendAudit(db, {
      action: 'Scanned unknown table',
      target: `Table ${parsedTableNo} · ${source}`,
    });
    writeDb(db);
    return res.json({
      found: false,
      tableNo: parsedTableNo,
      branch: parsedBranch,
      source,
      message: `Table ${parsedTableNo} is not registered yet. You can add it now.`,
    });
  }

  const branch = getBranch(db, matchedBranch);
  const table = branch.tables.find((t) => Number(t.id) === parsedTableNo);
  const activeOrders = branch.orders.filter(
    (o) => Number(o.table) === parsedTableNo && !['Completed', 'Cancelled'].includes(o.status)
  );

  db = appendAudit(db, {
    action: 'Scanned table QR',
    target: `${matchedBranch} · Table ${parsedTableNo} · ${source}`,
  });
  writeDb(db);

  return res.json({
    found: true,
    tableNo: parsedTableNo,
    table,
    branch: matchedBranch,
    source,
    activeOrders: activeOrders.length,
    guestPath: `/guest/menu?table=${parsedTableNo}`,
  });
});

// Add a new table (including from the Table Scanner!)
app.post('/api/tables', (req, res) => {
  const tableNo = Number(req.body?.tableNo ?? req.body?.id);
  const seats = Math.max(1, Number(req.body?.seats || 4));
  const floor = String(req.body?.floor || 'Ground Floor').trim() || 'Ground Floor';
  const waiter = String(req.body?.waiter || 'Unassigned').trim() || 'Unassigned';
  const branchName = String(req.body?.branch || baseBranch).trim() || baseBranch;

  if (!Number.isInteger(tableNo) || tableNo <= 0) {
    return res.status(400).json({ error: 'Table number must be a positive whole number.' });
  }

  let db = readDb();
  const existingBranch = findBranchForTable(db, tableNo);
  if (existingBranch) {
    return res.status(409).json({
      error: `Table ${tableNo} already exists in ${existingBranch}.`,
      branch: existingBranch,
    });
  }

  const branch = getBranch(db, branchName);
  const newTable = {
    id: tableNo,
    seats,
    status: 'Available',
    waiter,
    floor,
  };
  const nextTables = [...branch.tables, newTable].sort((a, b) => a.id - b.id);
  db = setBranch(db, branchName, { ...branch, tables: nextTables });
  db = appendAudit(db, {
    action: 'Added table',
    target: `${branchName} · Table ${tableNo} (${seats} seats, ${floor})`,
  });
  writeDb(db);

  return res.status(201).json({
    ok: true,
    table: newTable,
    branch: branchName,
    guestPath: `/guest/menu?table=${tableNo}`,
  });
});

app.patch('/api/tables/:tableNo', (req, res) => {
  const tableNo = Number(req.params.tableNo);
  let db = readDb();
  const branchName = req.body?.branch ? String(req.body.branch) : findBranchForTable(db, tableNo);
  if (!branchName) return res.status(404).json({ error: 'Table not found' });

  const branch = getBranch(db, branchName);
  const idx = branch.tables.findIndex((t) => Number(t.id) === tableNo);
  if (idx === -1) return res.status(404).json({ error: 'Table not found' });

  const updated = {
    ...branch.tables[idx],
    ...(req.body.seats !== undefined ? { seats: Math.max(1, Number(req.body.seats)) } : {}),
    ...(req.body.status !== undefined ? { status: String(req.body.status) } : {}),
    ...(req.body.waiter !== undefined ? { waiter: String(req.body.waiter) } : {}),
    ...(req.body.floor !== undefined ? { floor: String(req.body.floor) } : {}),
  };
  const nextTables = [...branch.tables];
  nextTables[idx] = updated;
  db = setBranch(db, branchName, { ...branch, tables: nextTables });
  db = appendAudit(db, { action: 'Updated table', target: `${branchName} · Table ${tableNo}` });
  writeDb(db);

  return res.json({ ok: true, table: updated, branch: branchName });
});

app.delete('/api/tables/:tableNo', (req, res) => {
  const tableNo = Number(req.params.tableNo);
  let db = readDb();
  const branchName = req.query.branch ? String(req.query.branch) : findBranchForTable(db, tableNo);
  if (!branchName) return res.status(404).json({ error: 'Table not found' });

  const branch = getBranch(db, branchName);
  const nextTables = branch.tables.filter((t) => Number(t.id) !== tableNo);
  if (nextTables.length === branch.tables.length) {
    return res.status(404).json({ error: 'Table not found' });
  }
  db = setBranch(db, branchName, { ...branch, tables: nextTables });
  db = appendAudit(db, { action: 'Deleted table', target: `${branchName} · Table ${tableNo}` });
  writeDb(db);

  return res.json({ ok: true, deleted: tableNo, branch: branchName });
});

// Menu API
app.get('/api/menu', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  res.json(getBranch(db, branchName).foods);
});

app.post('/api/menu', (req, res) => {
  const branchName = String(req.body?.branch || baseBranch);
  const { name, price, category, station, image, available = true } = req.body || {};
  if (!name || !Number.isFinite(Number(price))) {
    return res.status(400).json({ error: 'Dish name and valid price are required.' });
  }
  let db = readDb();
  const branch = getBranch(db, branchName);
  const food = {
    id: Date.now(),
    name: String(name).trim(),
    price: Number(price),
    category: String(category || 'Main Course'),
    station: String(station || 'Main Kitchen'),
    image: String(image || db.foods?.[0]?.image || ''),
    available: Boolean(available),
  };
  db = setBranch(db, branchName, { ...branch, foods: [...branch.foods, food] });
  db = appendAudit(db, { action: 'Added menu item', target: `${branchName} · ${food.name}` });
  writeDb(db);
  return res.status(201).json(food);
});

app.patch('/api/menu/:id', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.body?.branch || baseBranch);
  let db = readDb();
  const branch = getBranch(db, branchName);
  const idx = branch.foods.findIndex((f) => Number(f.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Menu item not found' });

  const updated = { ...branch.foods[idx], ...req.body };
  delete updated.branch;
  const foods = [...branch.foods];
  foods[idx] = updated;
  db = setBranch(db, branchName, { ...branch, foods });
  writeDb(db);
  return res.json(updated);
});

app.delete('/api/menu/:id', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.query.branch || baseBranch);
  let db = readDb();
  const branch = getBranch(db, branchName);
  db = setBranch(db, branchName, { ...branch, foods: branch.foods.filter((f) => Number(f.id) !== id) });
  writeDb(db);
  return res.json({ ok: true });
});

// Orders API
app.get('/api/orders', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  res.json(getBranch(db, branchName).orders);
});

app.post('/api/orders', (req, res) => {
  const { table, items, visit, branch: requestedBranch } = req.body || {};
  const tableNo = Number(table);
  if (!Number.isInteger(tableNo) || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Valid table number and at least one item are required.' });
  }
  let db = readDb();
  const branchName = requestedBranch || findBranchForTable(db, tableNo) || baseBranch;
  const branch = getBranch(db, branchName);
  const nextId = Math.max(1049, ...branch.orders.map((o) => Number(o.id) || 0)) + 1;
  const order = {
    id: nextId,
    table: tableNo,
    items,
    status: 'New',
    paid: 0,
    time: new Date().toISOString(),
    ...(visit ? { visit } : {}),
  };
  const tables = branch.tables.map((t) => (Number(t.id) === tableNo ? { ...t, status: 'Ordering' } : t));
  db = setBranch(db, branchName, { ...branch, orders: [...branch.orders, order], tables });
  db = appendAudit(db, { action: 'Placed order', target: `${branchName} · Order #${order.id} · Table ${tableNo}` });
  writeDb(db);
  return res.status(201).json(order);
});

app.patch('/api/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.body?.branch || baseBranch);
  let db = readDb();
  const branch = getBranch(db, branchName);
  const idx = branch.orders.findIndex((o) => Number(o.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  const updated = { ...branch.orders[idx], ...req.body };
  delete updated.branch;
  const orders = [...branch.orders];
  orders[idx] = updated;
  db = setBranch(db, branchName, { ...branch, orders });
  writeDb(db);
  return res.json(updated);
});

// Service Requests API
app.get('/api/requests', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  res.json(getBranch(db, branchName).requests);
});

app.post('/api/requests', (req, res) => {
  const { table, type, waiter = 'Arjun Patel', visit, branch: requestedBranch } = req.body || {};
  const tableNo = Number(table);
  if (!Number.isInteger(tableNo) || !type) {
    return res.status(400).json({ error: 'Table number and request type are required.' });
  }
  let db = readDb();
  const branchName = requestedBranch || findBranchForTable(db, tableNo) || baseBranch;
  const branch = getBranch(db, branchName);
  const request = {
    id: Date.now(),
    table: tableNo,
    type: String(type),
    status: 'New',
    waiter: String(waiter),
    ...(visit ? { visit } : {}),
  };
  const tables =
    type === 'Bill'
      ? branch.tables.map((t) => (Number(t.id) === tableNo ? { ...t, status: 'Bill requested' } : t))
      : branch.tables;
  db = setBranch(db, branchName, { ...branch, requests: [...branch.requests, request], tables });
  writeDb(db);
  return res.status(201).json(request);
});

// Feedback API
app.get('/api/feedback', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  res.json(getBranch(db, branchName).feedback);
});

app.post('/api/feedback', (req, res) => {
  const { rating, comment = '', branch: branchName = baseBranch } = req.body || {};
  let db = readDb();
  const branch = getBranch(db, branchName);
  const entry = {
    rating: Math.min(5, Math.max(1, Number(rating || 5))),
    comment: String(comment),
    date: new Date().toLocaleDateString(),
  };
  db = setBranch(db, branchName, { ...branch, feedback: [entry, ...branch.feedback] });
  writeDb(db);
  return res.status(201).json(entry);
});

// Staff API
app.get('/api/staff', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  res.json(getBranch(db, branchName).staff);
});

// Audit API
app.get('/api/audit', (_req, res) => {
  const db = readDb();
  res.json(db.audit || []);
});

// ========================
// KITCHEN PANEL API
// ========================
const PREP_STEPS = ['New', 'Accepted', 'Preparing', 'Ready'];
const ORDER_STEPS = ['New', 'Accepted', 'Preparing', 'Ready', 'Served', 'Completed', 'Cancelled'];

const orderSubtotal = (o) => (o.items || []).reduce((s, i) => s + Number(i.food?.price || 0) * Number(i.qty || 1), 0);
const orderTotal = (o) => Math.max(0, Math.round(orderSubtotal(o) * 1.05) - Number(o.discount || 0));

app.get('/api/kitchen/tickets', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  const stationFilter = req.query.station ? String(req.query.station) : 'All';
  const branch = getBranch(db, branchName);

  const active = branch.orders
    .filter((o) => !['Completed', 'Cancelled'].includes(o.status))
    .map((o) => ({
      ...o,
      items: (o.items || []).map((item, idx) => ({
        ...item,
        index: idx,
        prep: item.prep || (PREP_STEPS.includes(o.status) ? o.status : 'Ready'),
      })),
    }))
    .filter((o) =>
      stationFilter === 'All'
        ? true
        : o.items.some((i) => i.food?.station === stationFilter)
    );

  const stationCounts = {};
  for (const o of branch.orders.filter((ord) => !['Completed', 'Cancelled'].includes(ord.status))) {
    for (const item of o.items || []) {
      const st = item.food?.station || 'Hot Kitchen';
      stationCounts[st] = (stationCounts[st] || 0) + 1;
    }
  }

  return res.json({
    branch: branchName,
    stationCounts,
    counts: {
      total: active.length,
      new: active.filter((o) => o.status === 'New').length,
      preparing: active.filter((o) => ['Accepted', 'Preparing'].includes(o.status)).length,
      ready: active.filter((o) => o.status === 'Ready').length,
      served: active.filter((o) => o.status === 'Served').length,
    },
    tickets: active,
  });
});

app.patch('/api/kitchen/orders/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.body?.branch || baseBranch);
  const status = String(req.body?.status || '');
  if (!ORDER_STEPS.includes(status)) {
    return res.status(400).json({ error: `Invalid order status: ${status}` });
  }
  let db = readDb();
  const branch = getBranch(db, branchName);
  const idx = branch.orders.findIndex((o) => Number(o.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  const prev = branch.orders[idx];
  const nextItems = PREP_STEPS.includes(status)
    ? (prev.items || []).map((i) => ({ ...i, prep: status }))
    : prev.items;
  const updated = { ...prev, status, items: nextItems };
  const orders = [...branch.orders];
  orders[idx] = updated;

  const tables =
    status === 'Completed' || status === 'Cancelled'
      ? branch.tables.map((t) =>
          Number(t.id) === Number(updated.table) &&
          !orders.some((o) => Number(o.table) === Number(updated.table) && !['Completed', 'Cancelled'].includes(o.status))
            ? { ...t, status: 'Available' }
            : t
        )
      : branch.tables;

  db = setBranch(db, branchName, { ...branch, orders, tables });
  db = appendAudit(db, {
    actor: req.body?.actor || 'Kitchen Staff',
    roles: ['Kitchen Staff'],
    action: 'Kitchen updated order status',
    target: `${branchName} · Order #${id} · ${prev.status} → ${status}`,
  });
  writeDb(db);
  return res.json({ ok: true, order: updated });
});

app.patch('/api/kitchen/orders/:id/items/:itemIndex', (req, res) => {
  const id = Number(req.params.id);
  const itemIndex = Number(req.params.itemIndex);
  const branchName = String(req.body?.branch || baseBranch);
  const prep = String(req.body?.prep || '');
  if (!PREP_STEPS.includes(prep)) {
    return res.status(400).json({ error: `Invalid prep status: ${prep}` });
  }
  let db = readDb();
  const branch = getBranch(db, branchName);
  const idx = branch.orders.findIndex((o) => Number(o.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  const prev = branch.orders[idx];
  if (!prev.items?.[itemIndex]) return res.status(404).json({ error: 'Order item not found' });

  const items = prev.items.map((item, n) => ({
    ...item,
    prep: n === itemIndex ? prep : item.prep || (PREP_STEPS.includes(prev.status) ? prev.status : 'Ready'),
  }));
  const minStep = Math.min(...items.map((i) => Math.max(0, PREP_STEPS.indexOf(i.prep))));
  const nextStatus = PREP_STEPS[minStep] || prev.status;
  const updated = { ...prev, items, status: nextStatus };

  const orders = [...branch.orders];
  orders[idx] = updated;
  db = setBranch(db, branchName, { ...branch, orders });
  db = appendAudit(db, {
    actor: req.body?.actor || 'Kitchen Staff',
    roles: ['Kitchen Staff'],
    action: 'Updated kitchen item',
    target: `${branchName} · Order #${id} · ${items[itemIndex].food?.name} → ${prep}`,
  });
  writeDb(db);
  return res.json({ ok: true, order: updated });
});

// ========================
// ADMIN PANEL API
// ========================
app.get('/api/admin/overview', (req, res) => {
  const db = readDb();
  const branchName = String(req.query.branch || baseBranch);
  const branch = getBranch(db, branchName);

  const validOrders = branch.orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = validOrders.reduce((s, o) => s + orderTotal(o), 0);
  const collected = validOrders.reduce((s, o) => s + Number(o.paid || 0), 0);
  const outstanding = Math.max(0, totalRevenue - collected);
  const avgRating = branch.feedback.length
    ? Number((branch.feedback.reduce((s, f) => s + Number(f.rating || 0), 0) / branch.feedback.length).toFixed(1))
    : 0;

  return res.json({
    branch: branchName,
    brand: branch.settings?.['Restaurant name'] || 'DJ Cafe 24/7',
    kpis: {
      totalRevenue,
      collected,
      outstanding,
      totalOrders: branch.orders.length,
      activeOrders: branch.orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length,
      completedOrders: branch.orders.filter((o) => o.status === 'Completed').length,
      cancelledOrders: branch.orders.filter((o) => o.status === 'Cancelled').length,
      totalTables: branch.tables.length,
      occupiedTables: branch.tables.filter((t) => t.status !== 'Available').length,
      menuItems: branch.foods.length,
      availableItems: branch.foods.filter((f) => f.available).length,
      staffCount: branch.staff.length,
      openRequests: branch.requests.filter((r) => r.status !== 'Completed').length,
      avgRating,
      reviewCount: branch.feedback.length,
    },
    orders: branch.orders.slice().reverse(),
    foods: branch.foods,
    tables: branch.tables,
    staff: branch.staff,
    requests: branch.requests,
    settings: branch.settings,
    audit: (db.audit || []).slice(0, 20),
  });
});

app.post('/api/orders/:id/payment', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.body?.branch || baseBranch);
  const method = String(req.body?.method || 'UPI');
  let db = readDb();
  const branch = getBranch(db, branchName);
  const idx = branch.orders.findIndex((o) => Number(o.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  const prev = branch.orders[idx];
  const due = Math.max(0, orderTotal(prev) - Number(prev.paid || 0));
  const payAmount = req.body?.amount !== undefined ? Number(req.body.amount) : due;
  if (!Number.isFinite(payAmount) || payAmount <= 0 || payAmount > due) {
    return res.status(400).json({ error: `Payment amount must be between ₹1 and ₹${due}` });
  }
  const newPaid = Number(prev.paid || 0) + payAmount;
  const fullyPaid = newPaid >= orderTotal(prev);
  const updated = {
    ...prev,
    paid: newPaid,
    paymentMethod: method,
    status: fullyPaid ? 'Completed' : prev.status,
  };
  const orders = [...branch.orders];
  orders[idx] = updated;
  const tables = fullyPaid
    ? branch.tables.map((t) => (Number(t.id) === Number(prev.table) ? { ...t, status: 'Available' } : t))
    : branch.tables;

  db = setBranch(db, branchName, { ...branch, orders, tables });
  db = appendAudit(db, {
    actor: req.body?.actor || 'Admin',
    roles: ['Owner'],
    action: 'Recorded payment',
    target: `${branchName} · Order #${id} · ₹${payAmount} · ${method}`,
  });
  writeDb(db);
  return res.json({ ok: true, order: updated, fullyPaid });
});

app.patch('/api/admin/requests/:id', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.body?.branch || baseBranch);
  const status = String(req.body?.status || 'Completed');
  let db = readDb();
  const branch = getBranch(db, branchName);
  const idx = branch.requests.findIndex((r) => Number(r.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Service request not found' });

  const requests = [...branch.requests];
  requests[idx] = { ...requests[idx], status };
  db = setBranch(db, branchName, { ...branch, requests });
  db = appendAudit(db, {
    actor: 'Admin',
    roles: ['Owner'],
    action: 'Updated service request',
    target: `${branchName} · Table ${requests[idx].table} · ${requests[idx].type} → ${status}`,
  });
  writeDb(db);
  return res.json({ ok: true, request: requests[idx] });
});

app.post('/api/admin/staff', (req, res) => {
  const branchName = String(req.body?.branch || baseBranch);
  const { name, email, role = 'Waiter', status = 'Active' } = req.body || {};
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required.' });
  let db = readDb();
  const branch = getBranch(db, branchName);
  const member = {
    id: Date.now(),
    name: String(name).trim(),
    email: String(email).trim(),
    role: String(role),
    status: String(status),
  };
  db = setBranch(db, branchName, { ...branch, staff: [...branch.staff, member] });
  db = appendAudit(db, { actor: 'Admin', roles: ['Owner'], action: 'Added staff', target: `${branchName} · ${member.name} (${member.role})` });
  writeDb(db);
  return res.status(201).json(member);
});

app.delete('/api/admin/staff/:id', (req, res) => {
  const id = Number(req.params.id);
  const branchName = String(req.query.branch || baseBranch);
  let db = readDb();
  const branch = getBranch(db, branchName);
  db = setBranch(db, branchName, { ...branch, staff: branch.staff.filter((s) => Number(s.id) !== id) });
  db = appendAudit(db, { actor: 'Admin', roles: ['Owner'], action: 'Removed staff', target: `${branchName} · Staff #${id}` });
  writeDb(db);
  return res.json({ ok: true });
});

app.patch('/api/admin/settings', (req, res) => {
  const branchName = String(req.body?.branch || baseBranch);
  const nextSettings = req.body?.settings;
  if (!nextSettings || typeof nextSettings !== 'object') {
    return res.status(400).json({ error: 'Settings object required.' });
  }
  let db = readDb();
  const branch = getBranch(db, branchName);
  db = setBranch(db, branchName, {
    ...branch,
    settings: { ...branch.settings, ...nextSettings },
  });
  db = appendAudit(db, { actor: 'Admin', roles: ['Owner'], action: 'Updated settings', target: branchName });
  writeDb(db);
  return res.json({ ok: true, settings: getBranch(db, branchName).settings });
});

app.listen(PORT, () => {
  console.log(`DJ Cafe 24/7 backend running at http://localhost:${PORT}`);
});
