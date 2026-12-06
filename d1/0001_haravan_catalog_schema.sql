-- ============================================================================
-- Cloudflare D1 Catalog Schema (5 Core Tables + R2 Media Keys)
-- Database: thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,
  description TEXT,
  banner_url TEXT,
  parent_id INTEGER REFERENCES collections(id) ON DELETE SET NULL,
  sort_order INTEGER DEFAULT 0,
  is_featured_banner INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,
  body_html TEXT,
  vendor TEXT,
  product_type TEXT,
  tags TEXT,
  has_gift_promo INTEGER DEFAULT 0,
  gift_min_quantity INTEGER DEFAULT 2,
  gift_description TEXT,
  is_new INTEGER DEFAULT 0,
  is_best_seller INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  seo_title TEXT,
  seo_description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'Mặc định',
  sku TEXT UNIQUE,
  barcode TEXT,
  price INTEGER NOT NULL,
  compare_at_price INTEGER,
  weight_grams INTEGER DEFAULT 0,
  volume_ml INTEGER DEFAULT 0,
  option1_label TEXT,
  option1_value TEXT,
  inventory_quantity INTEGER DEFAULT 0,
  inventory_policy TEXT DEFAULT 'deny',
  position INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  src TEXT NOT NULL,
  r2_key TEXT,
  fallback_src TEXT,
  alt TEXT,
  position INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS product_collections (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  position INTEGER DEFAULT 0,
  PRIMARY KEY (product_id, collection_id)
);

CREATE INDEX IF NOT EXISTS idx_products_handle ON products(handle);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_images_product_id ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_collections_handle ON collections(handle);
