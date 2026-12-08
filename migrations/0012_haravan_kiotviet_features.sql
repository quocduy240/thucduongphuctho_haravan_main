ALTER TABLE products ADD COLUMN sku TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN haravan_product_id TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN haravan_handle TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN show_contact_price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN unit_spec TEXT NOT NULL DEFAULT '';

ALTER TABLE product_variants ADD COLUMN haravan_variant_id TEXT NOT NULL DEFAULT '';
ALTER TABLE product_variants ADD COLUMN unit_spec TEXT NOT NULL DEFAULT '';

ALTER TABLE collections ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL,
  source_url TEXT NOT NULL,
  code_key TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'image/webp',
  byte_size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_haravan_runs (
  id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL,
  hidden_product_ids_json TEXT,
  hidden_category_ids_json TEXT,
  matched_count INTEGER DEFAULT 0,
  created_count INTEGER DEFAULT 0,
  images_synced_count INTEGER DEFAULT 0,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS haravan_kiotviet_map (
  haravan_product_id TEXT PRIMARY KEY,
  haravan_slug TEXT NOT NULL,
  d1_product_id TEXT NOT NULL,
  sku TEXT NOT NULL,
  match_method TEXT NOT NULL,
  confidence REAL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_haravan_handle ON products(haravan_handle);
CREATE INDEX IF NOT EXISTS idx_products_is_public ON products(is_public);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_media_source_url ON media(source_url);
CREATE INDEX IF NOT EXISTS idx_media_code_key ON media(code_key);
CREATE INDEX IF NOT EXISTS idx_haravan_kv_map_slug ON haravan_kiotviet_map(haravan_slug);
CREATE INDEX IF NOT EXISTS idx_haravan_kv_map_sku ON haravan_kiotviet_map(sku);
