-- ============================================================================
-- Thực Dưỡng Hiện Đại PHÚC THỌ — Admin Users & RBAC Schema + Seed (Cloudflare D1)
-- Database: thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- Worker: thucduongphuctho-haravan-main
-- ============================================================================

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin')),
  role_label TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT UNIQUE,
  auth_method TEXT NOT NULL CHECK (auth_method IN ('google', 'password')),
  password_hash TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  avatar_url TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_phone ON admin_users(phone);

-- Passwords are stored strictly as salted PBKDF2-SHA256 (100,000 iterations) hashes.
INSERT OR REPLACE INTO admin_users (
  id, full_name, role, role_label, email, phone, auth_method, password_hash, is_active
) VALUES
  (
    1,
    'SuperAdmin',
    'superadmin',
    'SuperAdmin (Toàn quyền hệ thống)',
    'duyweb5@gmail.com',
    NULL,
    'google',
    NULL,
    1
  ),
  (
    2,
    'Mrs.Tran',
    'admin',
    'Admin (Quản lý cửa hàng)',
    'cherry05tran@gmail.com',
    '0767518592',
    'password',
    'pbkdf2:32e73a6c544890a598bbb74ac5a2790b:151bfda0920975da0adc112fbeb6147c6686243f159a9d9ebba986be78f5127f',
    1
  ),
  (
    3,
    'Mrs.Dung',
    'admin',
    'Admin (Quản lý cửa hàng)',
    'thucduonghiendaiphuctho@gmail.com',
    '0858816070',
    'password',
    'pbkdf2:16d0465b7e93e1c9a263f9a53abf69d6:76ace42f8b2aaa8429db2d2a9ded91b38f9e879e4768e2c46a10fd0d11e44511',
    1
  );
