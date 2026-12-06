-- ============================================================================
-- Migration 0007: Add Admin dunglnt68@gmail.com + D1 admin_sessions fallback
-- Database: thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- Worker: thucduongphuctho-haravan-main
-- ============================================================================

INSERT OR IGNORE INTO admin_users (
  id, full_name, role, role_label, email, phone, auth_method, password_hash, is_active
) VALUES (
  4,
  'Admin Dung',
  'admin',
  'Admin (Quản lý cửa hàng)',
  'dunglnt68@gmail.com',
  NULL,
  'google',
  NULL,
  1
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token TEXT PRIMARY KEY,
  user_json TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
