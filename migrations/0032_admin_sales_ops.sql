-- migrations/0032_admin_sales_ops.sql

-- 1) Gọi xác nhận đơn + liên kết giỏ hàng + nguồn truy cập
ALTER TABLE orders ADD COLUMN confirm_status TEXT;            -- NULL | pending_call | confirmed | no_answer | cancel_requested | skipped
ALTER TABLE orders ADD COLUMN confirm_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN confirmed_at TEXT;
ALTER TABLE orders ADD COLUMN confirmed_by TEXT;
ALTER TABLE orders ADD COLUMN confirm_note TEXT;
ALTER TABLE orders ADD COLUMN cart_session_id TEXT;
ALTER TABLE orders ADD COLUMN utm_json TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_confirm_status ON orders(confirm_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- 2) Kênh thông báo (bí mật để ở cột secret, KHÔNG để trong store_settings)
CREATE TABLE IF NOT EXISTS notification_channels (
  channel TEXT PRIMARY KEY,                 -- telegram | email | zalo_oa
  is_enabled INTEGER NOT NULL DEFAULT 0,
  config_json TEXT NOT NULL DEFAULT '{}',   -- chat_ids / recipients / user_ids, from_address
  secret TEXT,                              -- chỉ Telegram dùng (bot token)
  events_json TEXT NOT NULL DEFAULT '["order_created","daily_summary"]',
  last_test_at TEXT,
  last_status TEXT,
  last_error TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO notification_channels (channel) VALUES ('telegram'), ('email'), ('zalo_oa');

CREATE TABLE IF NOT EXISTS notification_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,                      -- order_created | daily_summary | test
  channel TEXT NOT NULL,
  ref_id TEXT NOT NULL,                     -- mã đơn, hoặc ngày YYYY-MM-DD, hoặc test-<timestamp>
  status TEXT NOT NULL,                     -- pending | sent | failed | skipped
  attempts INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  payload_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (event, channel, ref_id)
);
CREATE INDEX IF NOT EXISTS idx_notification_log_status ON notification_log(status, created_at);

-- 3) Giỏ hàng bỏ dở (chỉ lưu khi khách tích đồng ý)
CREATE TABLE IF NOT EXISTS cart_sessions (
  id TEXT PRIMARY KEY,                      -- UUID do trình duyệt tạo
  customer_name TEXT,
  customer_phone TEXT NOT NULL,
  items_json TEXT NOT NULL,                 -- ảnh chụp do SERVER dựng từ DB (tên, phân loại, giá, SL)
  item_count INTEGER NOT NULL DEFAULT 0,
  subtotal INTEGER NOT NULL DEFAULT 0,
  province_code TEXT,
  utm_json TEXT,
  consent_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',      -- open | contacted | recovered | converted | dismissed
  contact_attempts INTEGER NOT NULL DEFAULT 0,
  last_contacted_at TEXT,
  contacted_by TEXT,
  admin_note TEXT,
  order_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cart_sessions_status ON cart_sessions(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_cart_sessions_phone ON cart_sessions(customer_phone);

-- 4) Mã khuyến mãi tạo từ admin cũ bị viết cứng hạn 31/12/2026 và 500 lượt.
--    Khi Việc 6 bắt đầu kiểm tra ngày, các mã này sẽ chết ngày 01/01/2027 → bỏ hạn viết cứng.
UPDATE promotions
   SET ends_at = NULL, usage_limit = NULL
 WHERE ends_at = '2026-12-31T23:59:59Z' AND usage_limit = 500;

-- 5) Chính sách bảo mật: thêm mục giỏ hàng chưa hoàn tất (nối vào cuối, chạy lại không bị nhân đôi)
UPDATE pages
   SET body_html = COALESCE(body_html, '') || '<h3>Lưu giỏ hàng chưa hoàn tất</h3><p>Khi Quý khách tự tích chọn "Lưu giỏ hàng để Phúc Thọ gọi hỗ trợ" ở trang thanh toán, chúng tôi lưu họ tên, số điện thoại, tỉnh/thành và danh sách sản phẩm trong giỏ để nhân viên liên hệ hỗ trợ đặt hàng. Thông tin này chỉ dùng cho mục đích trên, không chia sẻ cho bên thứ ba và tự xóa sau 30 ngày. Quý khách có thể bỏ tích bất cứ lúc nào để xóa ngay, hoặc gọi hotline để yêu cầu xóa.</p>'
 WHERE handle = 'chinh-sach-bao-mat'
   AND COALESCE(body_html, '') NOT LIKE '%Lưu giỏ hàng chưa hoàn tất%';
