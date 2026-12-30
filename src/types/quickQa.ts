export type QuickQaSource = 'google_sheet' | 'core' | 'admin';

export interface QuickQaItem {
  id: string;
  topic: string;
  question: string;
  aliases: string[];
  short_answer: string;
  answer: string;
  caution?: string;
  image_url?: string;
  image_alt?: string;
  product_handles: string[];
  article_slugs: string[];
  book_slugs: string[];
  follow_ups: string[];
  priority: number;
  source: QuickQaSource;
  source_sheet_name?: string;
  hit_count: number;
  updated_at: string;
  is_active: boolean;
}

export interface QuickQaUnansweredItem {
  id: string;
  original_query: string;
  corrected_query: string;
  normalized_key: string;
  hit_count: number;
  matched_topic: string;
  best_score: number;
  status: 'pending' | 'answered' | 'dismissed';
  first_asked_at: string;
  last_asked_at: string;
}

export interface QuickQaMediaAsset {
  file_name: string;
  normalized_name: string;
  drive_file_id?: string;
  url: string;
  r2_key?: string;
  mime_type?: string;
  modified_time?: string;
}

export interface QuickQaSyncLog {
  id: string;
  trigger_source: 'manual' | 'auto' | 'cron';
  status: 'success' | 'error';
  sheets_scanned: number;
  items_synced: number;
  media_indexed: number;
  r2_mirrored: number;
  error_message?: string | null;
  started_at: string;
  finished_at: string;
}

export interface QuickQaConfigSummary {
  sheets_folder_id: string;
  sheets_folder_url: string;
  media_folder_id: string;
  media_folder_url: string;
  auto_sync_interval_minutes: number;
  is_auto_sync_enabled: boolean;
  last_synced_at: string | null;
  last_sync_error: string | null;
  server_api_key_configured: boolean;
  r2_configured: boolean;
  kv_cached: boolean;
  total_items: number;
  sheet_items: number;
  core_items: number;
  admin_items: number;
  total_sheets_scanned: number;
  total_media_indexed: number;
  total_unanswered: number;
  coverage_percent: number;
}

export interface QuickQaPublicResponse {
  items: QuickQaItem[];
  topics: Array<{ name: string; count: number }>;
  config: QuickQaConfigSummary;
}

export interface QuickQaAdminOverviewResponse {
  items: QuickQaItem[];
  unanswered: QuickQaUnansweredItem[];
  logs: QuickQaSyncLog[];
  media: QuickQaMediaAsset[];
  config: QuickQaConfigSummary;
}

export interface QuickQaSyncResponse {
  ok: boolean;
  summary: {
    sheets_scanned: number;
    items_synced: number;
    media_indexed: number;
    r2_mirrored: number;
    synced_at: string;
  };
  config: QuickQaConfigSummary;
}
