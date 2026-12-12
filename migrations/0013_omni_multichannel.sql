CREATE TABLE IF NOT EXISTS omni_channel_configs (
  channel TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  connection_mode TEXT NOT NULL DEFAULT 'direct',
  is_enabled INTEGER NOT NULL DEFAULT 0,
  webhook_secret TEXT NOT NULL,
  config_json TEXT NOT NULL DEFAULT '{}',
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TEXT,
  last_webhook_at TEXT,
  last_sync_status TEXT DEFAULT 'not_configured',
  last_error TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS omni_threads (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL,
  thread_type TEXT NOT NULL DEFAULT 'comment',
  external_thread_id TEXT NOT NULL,
  external_post_id TEXT,
  product_id TEXT,
  product_sku TEXT,
  product_title TEXT,
  customer_name TEXT NOT NULL DEFAULT 'Khách hàng',
  customer_external_id TEXT,
  customer_avatar TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  unread_count INTEGER NOT NULL DEFAULT 1,
  last_message_preview TEXT,
  last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(channel, external_thread_id)
);

CREATE TABLE IF NOT EXISTS omni_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES omni_threads(id) ON DELETE CASCADE,
  direction TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  external_msg_id TEXT,
  body TEXT NOT NULL,
  media_r2_key TEXT,
  is_public_approved INTEGER NOT NULL DEFAULT 0,
  delivery_status TEXT NOT NULL DEFAULT 'received',
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(thread_id, external_msg_id)
);

CREATE TABLE IF NOT EXISTS omni_webhook_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  event_type TEXT,
  http_status INTEGER NOT NULL,
  payload_preview TEXT,
  error_detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_omni_threads_channel_time ON omni_threads(channel, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_omni_threads_status_time ON omni_threads(status, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_omni_threads_sku ON omni_threads(product_sku);
CREATE INDEX IF NOT EXISTS idx_omni_messages_thread_time ON omni_messages(thread_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_omni_messages_public ON omni_messages(is_public_approved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_omni_logs_time ON omni_webhook_logs(created_at DESC);

INSERT OR IGNORE INTO omni_channel_configs (channel, display_name, connection_mode, is_enabled, webhook_secret, config_json) VALUES
  ('zalo_personal', 'Zalo Cá nhân (Kết bạn ngay)', 'direct', 1, 'zalo_personal_static', '{"phone":"0767518592","secondary_phone":"0858816070","label":"Kết bạn Zalo tư vấn ngay"}'),
  ('zalo_oa', 'Zalo Official Account (OA)', 'direct', 0, 'pt_zalo_verify_change_me', '{"oa_id":"","app_id":"","welcome_message":"Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn sản phẩm và cách dùng!"}'),
  ('facebook', 'Facebook Page & Messenger', 'direct', 0, 'pt_fb_verify_change_me', '{"page_id":"","page_username":"","app_id":""}'),
  ('pancake_bridge', 'Cổng trung gian Pancake (Shopee/Lazada/TikTok/FB/Zalo)', 'bridge', 0, 'pt_bridge_secret_change_me', '{"api_base_url":"https://pages.fm/api/public_api/v1","shop_ids":""}'),
  ('shopee', 'Shopee Open Platform (Trực tiếp)', 'direct', 0, 'pt_shopee_secret_change_me', '{"partner_id":"","shop_id":"","env":"live"}'),
  ('lazada', 'Lazada Open Platform (LazOP 2.0)', 'direct', 0, 'pt_lazada_secret_change_me', '{"app_key":"","seller_id":"","region":"vn"}'),
  ('tiktok', 'TikTok Shop Customer Service API', 'direct', 0, 'pt_tiktok_secret_change_me', '{"app_key":"","shop_cipher":""}');
