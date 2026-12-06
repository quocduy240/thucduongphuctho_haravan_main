-- ============================================================================
-- Migration 0010: Thực Dưỡng Hiện Đại Phúc Thọ — Enterprise Backend Upgrade
-- Target: Cloudflare D1 (SQLite) — 19-Table Commerce, WMS, CRM, CMS & RBAC Schema
-- Policy: 100% Native Phúc Thọ Commerce (Zero Legacy Third-Party References)
-- ============================================================================

-- 1. Expand products for 4 Macrobiotic Tabs, Health Needs, Badges, Cost & Ratings
ALTER TABLE products ADD COLUMN health_needs_tags TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN macrobiotic_properties_html TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN cooking_guide_html TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN origin_certification_html TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN badge_labels_json TEXT DEFAULT '[]';
ALTER TABLE products ADD COLUMN cost_price INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN rating_avg REAL DEFAULT 5.0;
ALTER TABLE products ADD COLUMN rating_count INTEGER DEFAULT 0;

-- 2. Expand product_variants for WMS Cost Price & Low-Stock Threshold
ALTER TABLE product_variants ADD COLUMN cost_price INTEGER DEFAULT 0;
ALTER TABLE product_variants ADD COLUMN low_stock_threshold INTEGER DEFAULT 10;

-- 3. Expand collections for Dynamic Facet Filters & Active Toggle
ALTER TABLE collections ADD COLUMN allowed_filters_json TEXT DEFAULT '["vendor","price","weight","health_need"]';
ALTER TABLE collections ADD COLUMN is_active INTEGER DEFAULT 1;

-- Clean out expired promotion collection and configure dry vs liquid collection filters
DELETE FROM product_collections WHERE collection_id IN (SELECT id FROM collections WHERE handle = 'khuyen-mai-30-04-2026');
DELETE FROM collections WHERE handle = 'khuyen-mai-30-04-2026';

UPDATE collections
SET allowed_filters_json = '["vendor","price","weight","health_need"]'
WHERE handle IN ('gao-sach-huu-co', 'ngu-coc-dau-hat-sach-huu-co', 'bun-pho-mi-hu-tiu-kho', 'thuc-pham-dinh-duong-an-lien');

UPDATE collections
SET allowed_filters_json = '["vendor","price","weight","volume","health_need"]'
WHERE handle IN ('gia-vi-tu-nhien', 'thuc-uong-duong-sinh');

-- 4. Expand orders for Auto-Restock idempotency & VietQR verification
ALTER TABLE orders ADD COLUMN cancelled_reason TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN restocked_at DATETIME;
ALTER TABLE orders ADD COLUMN payment_verified_at DATETIME;

-- 5. Expand leads for CRM Pipeline Status & Consultation Notes
ALTER TABLE leads ADD COLUMN status TEXT DEFAULT 'new';
ALTER TABLE leads ADD COLUMN admin_note TEXT DEFAULT '';

-- 6. Expand articles for Author, Read Time & SEO Metadata
ALTER TABLE articles ADD COLUMN author TEXT DEFAULT 'Chuyên gia Thực Dưỡng Phúc Thọ';
ALTER TABLE articles ADD COLUMN read_time TEXT DEFAULT '4 phút đọc';
ALTER TABLE articles ADD COLUMN seo_title TEXT DEFAULT '';
ALTER TABLE articles ADD COLUMN seo_description TEXT DEFAULT '';

-- 7. Audit Trail for Admin Actions (RBAC Accountability)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_email TEXT NOT NULL,
  admin_name TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  payload_summary TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8. Smart Bundle / Cross-sell Product Combos
CREATE TABLE IF NOT EXISTS product_combos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  companion_product_id INTEGER NOT NULL,
  bundle_discount_percent INTEGER DEFAULT 8,
  bundle_label TEXT DEFAULT 'Mua kèm tiết kiệm 8%',
  sort_order INTEGER DEFAULT 1,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (companion_product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 9. Verified Product Reviews & Customer Q&A
CREATE TABLE IF NOT EXISTS product_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  author_name TEXT NOT NULL,
  author_phone TEXT,
  rating INTEGER DEFAULT 5,
  title TEXT,
  content TEXT NOT NULL,
  review_type TEXT DEFAULT 'REVIEW',
  is_verified_buyer INTEGER DEFAULT 0,
  is_approved INTEGER DEFAULT 0,
  is_pinned INTEGER DEFAULT 0,
  admin_reply TEXT,
  replied_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 10. Warehouse Inventory Adjustment Ledger (WMS)
CREATE TABLE IF NOT EXISTS inventory_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  variant_id INTEGER NOT NULL,
  delta_quantity INTEGER NOT NULL,
  quantity_before INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_order_code TEXT,
  note TEXT,
  admin_email TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
);

-- 11. Site Media Slots (Hero Carousel & Featured Banners stored in R2)
CREATE TABLE IF NOT EXISTS site_media (
  slot_key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  link_url TEXT,
  alt_text TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 12. Upgrade Admin Users RBAC role labels for store owners
UPDATE admin_users SET role = 'owner', role_label = 'Chủ Cửa Hàng (Owner)' WHERE email IN ('cherry05tran@gmail.com', 'thucduonghiendaiphuctho@gmail.com');

-- 13. Ensure Store Settings has clean Phúc Thọ Copyright, Freeship & BIDV VietQR Config
INSERT OR REPLACE INTO store_settings (setting_key, setting_value, updated_at) VALUES
('copyright_text', 'Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.', CURRENT_TIMESTAMP),
('freeship_threshold', '500000', CURRENT_TIMESTAMP),
('bank_config', '{"bank_id":"BIDV","bank_bin":"970418","bank_name":"Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)","account_no":"8610312888","account_name":"HO KINH DOANH CUA HANG PHUC THO","branch":"Chi nhánh TP. Hồ Chí Minh"}', CURRENT_TIMESTAMP);

-- 14. Ensure Payment Policy Static Page matches BIDV 8610312888
UPDATE pages
SET body_html = '<h3>Các phương thức thanh toán linh hoạt</h3><ol><li><strong>Thanh toán tiền mặt khi nhận hàng (COD):</strong> Quý khách đồng kiểm hàng rồi thanh toán trực tiếp cho nhân viên giao hàng.</li><li><strong>Chuyển khoản ngân hàng qua mã VietQR (BIDV):</strong> Hệ thống tự động tạo mã VietQR chuẩn Napas chứa sẵn số tiền và mã đơn hàng <code>PT2026xxxx</code>.</li></ol><ul><li><strong>Ngân hàng:</strong> BIDV — Ngân hàng TMCP Đầu tư và Phát triển Việt Nam</li><li><strong>Số tài khoản:</strong> <code>8610312888</code></li><li><strong>Chủ tài khoản:</strong> HO KINH DOANH CUA HANG PHUC THO</li></ul>'
WHERE handle = 'chinh-sach-thanh-toan';

-- 15. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_combos_product ON product_combos(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id, is_approved);
CREATE INDEX IF NOT EXISTS idx_inv_logs_variant ON inventory_logs(variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_code_phone ON orders(order_code, customer_phone);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status, created_at DESC);
