-- ============================================================================
-- Migration 0008: Upgrade Plan v2 — Health Goals, Diet Tags, 5-No, Prep Steps
-- & 21–30 Day Retention Reorder Schedules (Cloudflare D1 / SQLite)
-- ============================================================================

-- 1. Health Goals taxonomy table (6 standardized macrobiotic goals)
CREATE TABLE IF NOT EXISTS health_goals (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  description TEXT NOT NULL,
  reorder_cycle_days INTEGER NOT NULL DEFAULT 21,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO health_goals (slug, name, short_name, description, reorder_cycle_days, sort_order) VALUES
  ('kiem-soat-duong-huyet', 'Kiểm soát đường huyết & Kiêng đường', 'Kiểm soát đường huyết', 'Gạo lứt chỉ số GI thấp, bột ngũ cốc 100% không thêm đường và hạt nguyên cám giúp ổn định đường huyết tự nhiên.', 21, 1),
  ('thanh-loc-duong-sinh', 'Thanh lọc & Cân bằng Âm – Dương', 'Thanh lọc Âm – Dương', 'Canh dưỡng sinh 5 loại rau củ, trà lá sen, bột sắn dây và xích tiểu đậu giúp kiềm hóa cơ thể.', 21, 2),
  ('ho-tro-tieu-hoa', 'Phục hồi tiêu hóa & Dễ hấp thu', 'Phục hồi tiêu hóa', 'Hạt nảy mầm giàu enzyme, bột sắn dây nguyên chất, hạt kê nếp và giấm táo hữu cơ êm dịu dạ dày.', 25, 3),
  ('bua-sang-nhanh-3-phut', 'Bữa sáng lành mạnh 3 phút', 'Bữa sáng 3 phút', 'Cháo gạo lứt rong biển, cháo yến mạch, bún gạo lứt ăn liền và ngũ cốc pha nhanh đủ chất.', 20, 4),
  ('thuan-chay-dam-thuc-vat', 'Thuần chay & Đạm thực vật', 'Thuần chay & Đạm hạt', 'Đậu lăng đỏ, đậu hà lan, hạt diêm mạch quinoa, mè đen và phở lứt nguyên cám giàu đạm thực vật.', 30, 5),
  ('bep-sach-khong-phu-gia', 'Bếp sạch & Gia vị tự nhiên', 'Bếp sạch 5 Không', 'Nước tương đậu đen ủ tự nhiên, bột nêm ngưu báng, tảo biển, muối hồng Himalaya và dầu dừa ép lạnh.', 30, 6);

-- 2. Many-to-many Product <-> Health Goal mapping (supports is_primary DESC sorting)
CREATE TABLE IF NOT EXISTS product_health_goals (
  product_id INTEGER NOT NULL,
  health_goal_slug TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, health_goal_slug),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (health_goal_slug) REFERENCES health_goals(slug) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_phg_goal_primary
  ON product_health_goals (health_goal_slug, is_primary DESC);

-- 3. Add v2 structured metadata columns to products table
ALTER TABLE products ADD COLUMN diet_tags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN yin_yang_nature TEXT NOT NULL DEFAULT 'Cân bằng';
ALTER TABLE products ADD COLUMN prep_minutes INTEGER NOT NULL DEFAULT 15;
ALTER TABLE products ADD COLUMN five_no_flags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN prep_steps TEXT NOT NULL DEFAULT '[]';

-- 4. Order Retention Reorder Schedule table (21-30 day Zalo OA / Email reminder)
CREATE TABLE IF NOT EXISTS order_retention_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE,
  order_code TEXT NOT NULL,
  reorder_cycle_days INTEGER NOT NULL DEFAULT 21,
  next_reorder_date TEXT NOT NULL,
  reorder_token TEXT NOT NULL UNIQUE,
  reminder_status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- 5. Data Cleanup (Chặng 1) on live D1 rows
-- Fix Bột Ngũ Cốc TAMI Không Đường 900G (ensure strictly zero sugar in description)
UPDATE products
SET
  body_html = '<p><strong>Bột Ngũ Cốc TAMI Không Đường 900G</strong> từ 9 loại đậu, hạt và ngũ cốc nguyên cám nảy mầm (gạo lứt, đậu đỏ, đậu gà, đậu đen xanh lòng, hạt bí, đậu lăng, yến mạch, óc chó, hạnh nhân). Công thức 100% không thêm đường, không chất tạo ngọt, phù hợp cho người kiểm soát đường huyết và người lớn tuổi.</p>',
  diet_tags = '["Không đường","Nảy mầm","Thuần chay"]',
  yin_yang_nature = 'Cân bằng',
  prep_minutes = 2
WHERE handle = 'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi';

-- Fix Canh rong biển 1,2,3 Ngon 55g mismatched 100gr variant -> 55g
UPDATE product_variants
SET
  title = '55g',
  option1_value = '55g',
  weight_grams = 55
WHERE product_id IN (SELECT id FROM products WHERE handle = '1071825815');

-- Rename expired 30/04/2026 promotion to evergreen v2 promo
UPDATE promotions
SET
  name = 'Ưu Đãi Thực Dưỡng Phúc Thọ — Giảm 10% Đơn Từ 300K',
  code = 'PHUCTHO10',
  ends_at = '2027-12-31T23:59:59Z'
WHERE code = 'PHUCTHO304' OR name LIKE '%30/04/2026%';
