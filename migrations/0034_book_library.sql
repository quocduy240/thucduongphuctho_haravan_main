-- Thư Viện Sách Thực Dưỡng Phúc Thọ (Google Drive Auto-Sync & Version Management)

CREATE TABLE IF NOT EXISTS library_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  root_folder_id TEXT NOT NULL DEFAULT '1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1',
  auto_sync_interval_minutes INTEGER NOT NULL DEFAULT 15,
  is_auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
  last_synced_at TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO library_settings (
  id,
  root_folder_id,
  auto_sync_interval_minutes,
  is_auto_sync_enabled
) VALUES (
  1,
  '1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1',
  15,
  1
);

CREATE TABLE IF NOT EXISTS library_books (
  id TEXT PRIMARY KEY,
  book_number INTEGER NOT NULL DEFAULT 9999,
  folder_code TEXT DEFAULT '',
  drive_folder_id TEXT UNIQUE NOT NULL,
  drive_folder_name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT DEFAULT 'Thực Dưỡng Phúc Thọ',
  category TEXT DEFAULT 'Thực Dưỡng Căn Bản',
  description TEXT DEFAULT '',
  cover_drive_file_id TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  pinned_version_id TEXT DEFAULT '',
  latest_version_id TEXT DEFAULT '',
  latest_version_label TEXT DEFAULT '',
  latest_file_size_bytes INTEGER DEFAULT 0,
  latest_modified_time TEXT DEFAULT '',
  version_count INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  is_published INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_library_books_order
  ON library_books (is_active, is_published, book_number, slug);

CREATE INDEX IF NOT EXISTS idx_library_books_drive_folder
  ON library_books (drive_folder_id);

CREATE TABLE IF NOT EXISTS library_book_versions (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL,
  drive_file_id TEXT UNIQUE NOT NULL,
  file_name TEXT NOT NULL,
  version_label TEXT NOT NULL,
  version_rank INTEGER NOT NULL DEFAULT 0,
  release_notes TEXT DEFAULT '',
  file_size_bytes INTEGER DEFAULT 0,
  mime_type TEXT DEFAULT 'application/pdf',
  md5_checksum TEXT DEFAULT '',
  drive_modified_time TEXT DEFAULT '',
  drive_version TEXT DEFAULT '1',
  web_view_link TEXT DEFAULT '',
  web_content_link TEXT DEFAULT '',
  is_latest INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  download_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES library_books(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_library_versions_book
  ON library_book_versions (book_id, is_active, is_latest DESC, version_rank DESC);

CREATE INDEX IF NOT EXISTS idx_library_versions_drive_file
  ON library_book_versions (drive_file_id);

CREATE TABLE IF NOT EXISTS library_sync_logs (
  id TEXT PRIMARY KEY,
  trigger_source TEXT NOT NULL DEFAULT 'manual_oauth',
  status TEXT NOT NULL DEFAULT 'success',
  root_folder_id TEXT NOT NULL,
  books_found INTEGER DEFAULT 0,
  books_added INTEGER DEFAULT 0,
  books_updated INTEGER DEFAULT 0,
  versions_found INTEGER DEFAULT 0,
  versions_added INTEGER DEFAULT 0,
  versions_updated INTEGER DEFAULT 0,
  error_message TEXT DEFAULT '',
  synced_by TEXT DEFAULT '',
  duration_ms INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_library_sync_logs_created
  ON library_sync_logs (created_at DESC);
