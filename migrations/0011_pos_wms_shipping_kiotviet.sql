-- Migration 0011: POS, WMS FEFO, Shipping/COD & 2-Way KiotViet Sync
-- 100% Deterministic D1-compatible schema

CREATE TABLE IF NOT EXISTS warehouses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  address TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  kiotviet_branch_id INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO warehouses (id, code, name, address, is_default, is_active)
VALUES (
  1,
  'WH-MAIN',
  'Kho Chính Thực Dưỡng Phúc Thọ',
  'Số 123 Đường Cách Mạng Tháng 8, Quận 3, TP. Hồ Chí Minh',
  1,
  1
);

CREATE TABLE IF NOT EXISTS inventory_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warehouse_id INTEGER NOT NULL DEFAULT 1,
  variant_id INTEGER NOT NULL,
  batch_code TEXT NOT NULL,
  manufacture_date TEXT,
  expiry_date TEXT,
  unit_cost REAL NOT NULL DEFAULT 0,
  on_hand_qty INTEGER NOT NULL DEFAULT 0,
  reserved_qty INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (warehouse_id, variant_id, batch_code)
);

CREATE INDEX IF NOT EXISTS idx_inv_batches_fefo
  ON inventory_batches (warehouse_id, variant_id, status, expiry_date);

CREATE TABLE IF NOT EXISTS stock_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_code TEXT NOT NULL UNIQUE,
  doc_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  source_warehouse_id INTEGER,
  target_warehouse_id INTEGER,
  supplier_name TEXT,
  reference_order_code TEXT,
  total_qty INTEGER NOT NULL DEFAULT 0,
  total_value REAL NOT NULL DEFAULT 0,
  note TEXT,
  created_by TEXT,
  approved_by TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stock_documents_type_status
  ON stock_documents (doc_type, status, created_at);

CREATE TABLE IF NOT EXISTS stock_document_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_id INTEGER NOT NULL,
  variant_id INTEGER NOT NULL,
  batch_id INTEGER,
  batch_code TEXT,
  expiry_date TEXT,
  quantity INTEGER NOT NULL,
  unit_cost REAL NOT NULL DEFAULT 0,
  line_total REAL NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_stock_doc_items_doc
  ON stock_document_items (document_id);

CREATE TABLE IF NOT EXISTS pos_held_carts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cart_label TEXT NOT NULL,
  cashier_email TEXT NOT NULL,
  customer_id INTEGER,
  customer_name TEXT,
  customer_phone TEXT,
  items_json TEXT NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_debt_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  entry_type TEXT NOT NULL,
  amount REAL NOT NULL,
  balance_before REAL NOT NULL DEFAULT 0,
  balance_after REAL NOT NULL DEFAULT 0,
  reference_code TEXT,
  payment_method TEXT,
  note TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_debt_ledger_customer
  ON customer_debt_ledger (customer_id, created_at);

CREATE TABLE IF NOT EXISTS shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  order_code TEXT NOT NULL,
  carrier TEXT NOT NULL,
  tracking_code TEXT NOT NULL UNIQUE,
  service_name TEXT,
  weight_grams INTEGER NOT NULL DEFAULT 500,
  cod_amount REAL NOT NULL DEFAULT 0,
  shipping_fee REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'created',
  carrier_payload_json TEXT,
  restocked_on_return INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_shipments_order
  ON shipments (order_id, status);

CREATE TABLE IF NOT EXISTS cod_reconciliation_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_code TEXT NOT NULL,
  shipment_id INTEGER NOT NULL,
  order_code TEXT NOT NULL,
  tracking_code TEXT NOT NULL,
  carrier TEXT NOT NULL,
  expected_cod REAL NOT NULL DEFAULT 0,
  received_cod REAL NOT NULL DEFAULT 0,
  carrier_fee REAL NOT NULL DEFAULT 0,
  discrepancy_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT,
  reconciled_by TEXT,
  reconciled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cod_recon_batch
  ON cod_reconciliation_items (batch_code, status);

CREATE TABLE IF NOT EXISTS kv_sync_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  is_enabled INTEGER NOT NULL DEFAULT 0,
  retailer TEXT NOT NULL DEFAULT '',
  default_branch_id INTEGER,
  sync_products INTEGER NOT NULL DEFAULT 1,
  sync_inventory INTEGER NOT NULL DEFAULT 1,
  sync_orders INTEGER NOT NULL DEFAULT 1,
  sync_invoices INTEGER NOT NULL DEFAULT 1,
  sync_customers INTEGER NOT NULL DEFAULT 1,
  inventory_source TEXT NOT NULL DEFAULT 'system',
  polling_interval_minutes INTEGER NOT NULL DEFAULT 15,
  last_synced_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO kv_sync_config (
  id, is_enabled, retailer, sync_products, sync_inventory, sync_orders, sync_invoices, sync_customers, inventory_source, polling_interval_minutes
) VALUES (1, 0, '', 1, 1, 1, 1, 1, 'system', 15);

CREATE TABLE IF NOT EXISTS kv_entity_mappings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  local_id TEXT NOT NULL,
  kiotviet_id TEXT NOT NULL,
  kiotviet_code TEXT,
  last_hash TEXT,
  last_synced_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (entity_type, local_id),
  UNIQUE (entity_type, kiotviet_id)
);

CREATE TABLE IF NOT EXISTS kv_sync_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  idempotency_key TEXT NOT NULL UNIQUE,
  direction TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 5,
  next_retry_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_kv_jobs_status_retry
  ON kv_sync_jobs (status, next_retry_at);

CREATE TABLE IF NOT EXISTS kv_webhook_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_key TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  signature_valid INTEGER NOT NULL DEFAULT 0,
  processed_status TEXT NOT NULL DEFAULT 'received',
  error_message TEXT,
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT
);

ALTER TABLE orders ADD COLUMN channel TEXT NOT NULL DEFAULT 'web';
ALTER TABLE orders ADD COLUMN warehouse_id INTEGER DEFAULT 1;
ALTER TABLE orders ADD COLUMN external_code TEXT;
ALTER TABLE orders ADD COLUMN paid_amount REAL NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN debt_amount REAL NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN kiotviet_order_id TEXT;
ALTER TABLE orders ADD COLUMN kiotviet_invoice_id TEXT;
ALTER TABLE orders ADD COLUMN sync_source TEXT DEFAULT 'system';

ALTER TABLE customers ADD COLUMN debt_balance REAL NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN customer_group TEXT NOT NULL DEFAULT 'retail';
ALTER TABLE customers ADD COLUMN kiotviet_customer_id TEXT;
