-- =============================================================================
-- DJ Cafe 24/7 — Supabase PostgreSQL Schema
-- Covers all CRUD data: branches, menu items, images/media, tables, orders,
-- order items, service requests, staff, feedback, settings, and audit logs.
-- =============================================================================

CREATE TABLE IF NOT EXISTS branches (
  name TEXT PRIMARY KEY,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id BIGINT PRIMARY KEY,
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  half_price NUMERIC(10, 2),
  full_price NUMERIC(10, 2),
  category TEXT NOT NULL DEFAULT 'Main Course',
  station TEXT NOT NULL DEFAULT 'Main Kitchen',
  veg BOOLEAN NOT NULL DEFAULT TRUE,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  image_storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_menu_items_branch ON menu_items(branch_name);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(branch_name, category);

CREATE TABLE IF NOT EXISTS restaurant_tables (
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  id INTEGER NOT NULL,
  seats INTEGER NOT NULL DEFAULT 4 CHECK (seats >= 1),
  status TEXT NOT NULL DEFAULT 'Available',
  waiter TEXT NOT NULL DEFAULT 'Unassigned',
  floor TEXT NOT NULL DEFAULT 'Ground Floor',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (branch_name, id)
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT PRIMARY KEY,
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  table_no INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'New',
  paid NUMERIC(10, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_method TEXT,
  visit TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_orders_branch ON orders(branch_name);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(branch_name, status);
CREATE INDEX IF NOT EXISTS idx_orders_table ON orders(branch_name, table_no);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_index INTEGER NOT NULL,
  food_id BIGINT,
  food_snapshot JSONB NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1 CHECK (qty >= 1),
  note TEXT NOT NULL DEFAULT '',
  prep TEXT
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS service_requests (
  id BIGINT PRIMARY KEY,
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  table_no INTEGER NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New',
  waiter TEXT NOT NULL DEFAULT 'Unassigned',
  visit TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_service_requests_branch ON service_requests(branch_name);

CREATE TABLE IF NOT EXISTS staff (
  id BIGINT PRIMARY KEY,
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Waiter',
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_staff_branch ON staff(branch_name);

CREATE TABLE IF NOT EXISTS feedback (
  id BIGSERIAL PRIMARY KEY,
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_feedback_branch ON feedback(branch_name);

CREATE TABLE IF NOT EXISTS branch_settings (
  branch_name TEXT NOT NULL REFERENCES branches(name) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (branch_name, key)
);

CREATE TABLE IF NOT EXISTS app_kv (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor TEXT NOT NULL DEFAULT 'System',
  roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_at ON audit_logs(at DESC);

CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  bucket TEXT NOT NULL DEFAULT 'local-uploads',
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  original_name TEXT NOT NULL DEFAULT '',
  entity_type TEXT,
  entity_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_media_entity ON media_files(entity_type, entity_id);
