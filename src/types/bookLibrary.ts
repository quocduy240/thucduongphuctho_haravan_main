export interface LibraryBookVersion {
  id: string;
  book_id: string;
  drive_file_id: string;
  file_name: string;
  version_label: string;
  version_rank: number;
  release_notes: string;
  file_size_bytes: number;
  mime_type: string;
  md5_checksum: string;
  drive_modified_time: string;
  drive_version: string;
  web_view_link: string;
  web_content_link: string;
  preview_url: string;
  download_url: string;
  is_latest: boolean;
  is_active: boolean;
  download_count: number;
  created_at: string;
  updated_at: string;
}

export interface LibraryBook {
  id: string;
  book_number: number;
  folder_code: string;
  drive_folder_id: string;
  drive_folder_name: string;
  slug: string;
  title: string;
  author: string;
  category: string;
  description: string;
  cover_drive_file_id: string;
  cover_url: string;
  pinned_version_id: string;
  latest_version_id: string;
  latest_version_label: string;
  latest_file_size_bytes: number;
  latest_modified_time: string;
  version_count: number;
  download_count: number;
  is_published: boolean;
  is_active: boolean;
  versions: LibraryBookVersion[];
  created_at: string;
  updated_at: string;
}

export interface LibrarySyncLog {
  id: string;
  trigger_source: string;
  status: 'success' | 'error';
  root_folder_id: string;
  books_found: number;
  books_added: number;
  books_updated: number;
  versions_found: number;
  versions_added: number;
  versions_updated: number;
  error_message: string;
  synced_by: string;
  duration_ms: number;
  created_at: string;
}

export interface LibraryConfigSummary {
  root_folder_id: string;
  root_folder_url: string;
  last_synced_at: string | null;
  auto_sync_interval_minutes: number;
  is_auto_sync_enabled: boolean;
  server_api_key_configured: boolean;
  last_sync_error?: string | null;
  total_books: number;
  total_versions: number;
  total_downloads: number;
}

export interface LibraryBooksResponse {
  books: LibraryBook[];
  categories: string[];
  config: LibraryConfigSummary;
  stale: boolean;
}

export interface LibrarySyncSummary {
  folders_scanned?: number;
  books_found: number;
  books_added: number;
  books_updated: number;
  versions_found: number;
  versions_added: number;
  versions_updated: number;
  duration_ms: number;
}

export interface LibrarySyncResponse {
  success: boolean;
  root_folder_id: string;
  last_synced_at: string;
  summary: LibrarySyncSummary;
  books: LibraryBook[];
}

export interface AdminLibraryOverviewResponse {
  books: LibraryBook[];
  logs: LibrarySyncLog[];
  config: LibraryConfigSummary;
}
