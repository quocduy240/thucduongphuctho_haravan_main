-- ============================================================================
-- Migration 0001: Haravan Relational Commerce Schema for Cloudflare D1 (SQLite)
-- Database: thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- ============================================================================

PRAGMA foreign_keys = ON;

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
  alt TEXT,
  position INTEGER DEFAULT 1
);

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

CREATE TABLE IF NOT EXISTS product_collections (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  position INTEGER DEFAULT 0,
  PRIMARY KEY (product_id, collection_id)
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  phone TEXT,
  full_name TEXT NOT NULL,
  password_hash TEXT,
  accepts_marketing INTEGER DEFAULT 0,
  orders_count INTEGER DEFAULT 0,
  total_spent INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  district_code TEXT NOT NULL,
  district_name TEXT NOT NULL,
  ward_code TEXT NOT NULL,
  ward_name TEXT NOT NULL,
  street_address TEXT NOT NULL,
  is_default INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT UNIQUE NOT NULL,
  customer_id INTEGER REFERENCES customers(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  shipping_address_json TEXT NOT NULL,
  subtotal_price INTEGER NOT NULL,
  discount_amount INTEGER DEFAULT 0,
  shipping_fee INTEGER DEFAULT 0,
  total_price INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  financial_status TEXT DEFAULT 'pending',
  fulfillment_status TEXT DEFAULT 'unfulfilled',
  shipping_carrier TEXT,
  tracking_code TEXT,
  promo_code TEXT,
  customer_note TEXT,
  admin_note TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  variant_id INTEGER,
  title_snapshot TEXT NOT NULL,
  variant_title_snapshot TEXT,
  sku_snapshot TEXT,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  is_gift INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  promo_type TEXT NOT NULL,
  min_order_amount INTEGER DEFAULT 0,
  min_quantity INTEGER DEFAULT 1,
  discount_value INTEGER DEFAULT 0,
  gift_variant_id INTEGER REFERENCES product_variants(id),
  starts_at DATETIME,
  ends_at DATETIME,
  usage_limit INTEGER,
  usage_count INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  blog_handle TEXT NOT NULL,
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,
  excerpt TEXT,
  body_html TEXT,
  cover_image TEXT,
  published_at DATETIME,
  is_published INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  handle TEXT UNIQUE NOT NULL,
  body_html TEXT,
  is_published INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_type TEXT NOT NULL,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  message TEXT,
  interests_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_handle ON products(handle);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_collections_handle ON collections(handle);
CREATE INDEX IF NOT EXISTS idx_orders_order_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_promotions_code ON promotions(code);
