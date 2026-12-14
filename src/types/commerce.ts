export interface ProductVariant {
  id: number;
  product_id: number;
  title: string;
  sku: string;
  barcode?: string;
  price: number;
  compare_at_price: number | null;
  cost_price?: number;
  weight_grams: number;
  volume_ml: number;
  option1_label: string;
  option1_value: string;
  inventory_quantity: number;
  low_stock_threshold?: number;
  inventory_policy: 'deny' | 'continue';
  position: number;
  haravan_variant_id?: string;
  unit_spec?: string;
  nearest_expiry_date?: string | null;
}

export interface ProductImage {
  id: number;
  product_id: number;
  variant_id: number | null;
  src: string;
  r2_key?: string | null;
  fallback_src?: string | null;
  alt: string;
  position: number;
}

export interface ProductCombo {
  id?: number;
  product_id: number;
  companion_product_id: number;
  companion_product?: Product;
  bundle_discount_percent: number;
  bundle_label: string;
  sort_order: number;
}

export interface ProductReview {
  id: number;
  product_id: number;
  product_title?: string;
  product_handle?: string;
  author_name: string;
  author_phone?: string | null;
  rating: number;
  title?: string | null;
  content: string;
  review_type: 'REVIEW' | 'QA';
  is_verified_buyer: number;
  is_approved: number;
  is_pinned: number;
  source?: string;
  order_code?: string | null;
  author_location?: string | null;
  admin_reply?: string | null;
  replied_at?: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  vendor: string;
  product_type: string;
  tags: string; // CSV tags
  health_needs_tags?: string; // CSV: nguoi-moi,duong-huyet-tim-mach,thanh-loc-duong-sinh,gia-vi-tu-nhien
  macrobiotic_properties_html?: string;
  cooking_guide_html?: string;
  origin_certification_html?: string;
  badge_labels_json?: string;
  cost_price?: number;
  rating_avg?: number;
  rating_count?: number;
  has_gift_promo: number; // 0 or 1
  gift_min_quantity?: number;
  gift_description?: string;
  is_new: number; // 0 or 1
  is_best_seller: number; // 0 or 1
  status: 'active' | 'draft' | 'archived';
  sku?: string;
  haravan_product_id?: string;
  haravan_handle?: string;
  show_contact_price?: number; // 0 or 1
  is_public?: number; // 0 or 1
  unit_spec?: string;
  seo_title?: string;
  seo_description?: string;
  created_at: string;
  updated_at: string;
  variants: ProductVariant[];
  images: ProductImage[];
  collection_handles: string[];
  companions?: ProductCombo[];
  reviews?: ProductReview[];
}

export interface Collection {
  id: number;
  title: string;
  handle: string;
  description: string;
  banner_url: string;
  fallback_banner_url?: string;
  parent_id: number | null;
  sort_order: number;
  is_featured_banner: number; // 0 or 1
  allowed_filters_json?: string; // JSON array: ["vendor","price","weight","health_need","volume"]
  is_active?: number; // 0 or 1
  is_public?: number; // 0 or 1
}

export interface CustomerAddress {
  id?: number;
  customer_id?: number;
  recipient_name: string;
  phone: string;
  province_code: string;
  province_name: string;
  /** Chỉ có ở đơn trước nâng cấp địa chỉ 2 cấp (01/07/2025 bỏ cấp Quận/Huyện). */
  district_code?: string;
  district_name?: string;
  ward_code: string;
  ward_name: string;
  street_address: string;
  /** 2 = địa chỉ hành chính mới (Tỉnh → Phường/Xã). Không có = đơn cũ 3 cấp. */
  address_version?: 2;
  /** Địa chỉ cũ khách quen dùng, chỉ để in kèm cho shipper. */
  legacy_address?: {
    text: string;
    province_code?: string;
    district_code?: string;
    ward_code?: string;
  };
  is_default?: number;
}

export interface Customer {
  id: number;
  email: string;
  phone: string;
  full_name: string;
  accepts_marketing: number;
  orders_count: number;
  total_spent: number;
  debt_balance?: number;
  customer_group?: 'retail' | 'wholesale' | 'vip' | string;
  kiotviet_customer_id?: string | null;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  variant_id: number;
  title_snapshot: string;
  variant_title_snapshot: string;
  sku_snapshot: string;
  unit_price: number;
  quantity: number;
  is_gift: number;
  image_src?: string;
}

export type PaymentMethod =
  | 'COD'
  | 'BANK_TRANSFER_VIETQR'
  | 'MOMO'
  | 'VNPAY'
  | 'CASH'
  | 'DEBT'
  | 'SPLIT';
export type FinancialStatus = 'pending' | 'partial' | 'paid' | 'refunded' | 'cancelled';
export type FulfillmentStatus = 'unfulfilled' | 'packing' | 'shipping' | 'delivered' | 'returned';
export type OrderConfirmStatus =
  | 'pending_call'
  | 'confirmed'
  | 'no_answer'
  | 'cancel_requested'
  | 'skipped';
export type ShippingCarrier = 'GHN' | 'GHTK' | 'VIETTEL_POST' | 'VNPOST' | 'AHAMOVE' | 'SELF_DELIVERY';

export interface VietQrInfo {
  bank_id: string;
  bank_bin?: string;
  bank_name: string;
  account_no: string;
  account_name: string;
  amount: number;
  transfer_content: string;
  qr_image_url: string;
  qr_svg_data_uri: string;
}

export interface Order {
  id: number;
  order_code: string;
  customer_id: number | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address_json: string;
  shipping_address?: CustomerAddress;
  subtotal_price: number;
  discount_amount: number;
  shipping_fee: number;
  total_price: number;
  payment_method: PaymentMethod;
  financial_status: FinancialStatus;
  fulfillment_status: FulfillmentStatus;
  shipping_carrier: ShippingCarrier | null;
  tracking_code: string | null;
  promo_code: string | null;
  customer_note: string | null;
  admin_note: string | null;
  cancelled_reason?: string | null;
  restocked_at?: string | null;
  payment_verified_at?: string | null;
  channel?: 'web' | 'pos' | 'kiotviet' | string;
  warehouse_id?: number | null;
  external_code?: string | null;
  paid_amount?: number;
  debt_amount?: number;
  kiotviet_order_id?: string | null;
  kiotviet_invoice_id?: string | null;
  sync_source?: string | null;
  rewards_json?: string | null;
  confirm_status?: OrderConfirmStatus | null;
  confirm_attempts?: number;
  confirmed_at?: string | null;
  confirmed_by?: string | null;
  confirm_note?: string | null;
  cart_session_id?: string | null;
  utm_json?: string | null;
  created_at: string;
  items: OrderItem[];
  vietqr_info?: VietQrInfo;
}

export type PromoType = 'PERCENT' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'BUY_X_GET_Y';
export type PromoComputedStatus = 'active' | 'scheduled' | 'expired' | 'exhausted' | 'disabled';

export interface Promotion {
  id: number;
  name: string;
  code: string | null;
  promo_type: PromoType;
  min_order_amount: number;
  min_quantity: number;
  discount_value: number;
  gift_variant_id: number | null;
  gift_title?: string;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  usage_count: number;
  is_active: number;
  status?: PromoComputedStatus;
  stats?: {
    orders_count: number;
    revenue: number;
  };
}

export interface Article {
  id: number;
  blog_handle: string;
  title: string;
  handle: string;
  excerpt: string;
  body_html: string;
  cover_image: string;
  published_at: string;
  is_published: number;
  author?: string;
  read_time?: string;
  seo_title?: string;
  seo_description?: string;
}

// --- POS, WMS FEFO, Shipping/COD & KiotViet 2-Way Sync Types ---

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  address?: string | null;
  is_default: number;
  kiotviet_branch_id?: number | null;
  is_active: number;
  created_at: string;
}

export type InventoryBatchStatus = 'active' | 'expired' | 'blocked';

export interface InventoryBatch {
  id: number;
  warehouse_id: number;
  warehouse_name?: string;
  variant_id: number;
  product_id?: number;
  product_title?: string;
  variant_title?: string;
  sku?: string;
  barcode?: string;
  price?: number;
  batch_code: string;
  manufacture_date?: string | null;
  expiry_date?: string | null;
  unit_cost: number;
  on_hand_qty: number;
  reserved_qty: number;
  available_qty?: number;
  days_to_expiry?: number | null;
  status: InventoryBatchStatus;
  created_at: string;
  updated_at: string;
}

export type StockDocumentType = 'purchase_in' | 'sale_out' | 'return_in' | 'damage_out' | 'transfer' | 'stocktake';
export type StockDocumentStatus = 'draft' | 'approved' | 'cancelled';

export interface StockDocumentItem {
  id?: number;
  document_id?: number;
  variant_id: number;
  sku?: string;
  product_title?: string;
  variant_title?: string;
  batch_id?: number | null;
  batch_code?: string | null;
  expiry_date?: string | null;
  quantity: number;
  unit_cost: number;
  line_total: number;
}

export interface StockDocument {
  id: number;
  doc_code: string;
  doc_type: StockDocumentType;
  status: StockDocumentStatus;
  source_warehouse_id?: number | null;
  target_warehouse_id?: number | null;
  supplier_name?: string | null;
  reference_order_code?: string | null;
  total_qty: number;
  total_value: number;
  note?: string | null;
  created_by?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  created_at: string;
  items: StockDocumentItem[];
}

export interface PosCartItemPayload {
  product_id: number;
  variant_id: number;
  title: string;
  variant_title: string;
  sku: string;
  barcode?: string;
  unit_price: number;
  discount_amount?: number;
  quantity: number;
  batch_id?: number | null;
  batch_code?: string | null;
  expiry_date?: string | null;
  image_src?: string;
}

export interface PosHeldCart {
  id: number;
  cart_label: string;
  cashier_email: string;
  customer_id?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  items_json: string;
  items?: PosCartItemPayload[];
  discount_amount: number;
  note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerDebtEntry {
  id: number;
  customer_id: number;
  entry_type: 'order_debt' | 'payment_in' | 'adjustment';
  amount: number;
  balance_before: number;
  balance_after: number;
  reference_code?: string | null;
  payment_method?: string | null;
  note?: string | null;
  created_by?: string | null;
  created_at: string;
}

export type ShipmentCarrierCode = 'ghn' | 'ghtk' | 'viettel_post' | 'vnpost' | 'self_delivery';
export type ShipmentStatus = 'created' | 'picked' | 'in_transit' | 'delivered' | 'returning' | 'returned' | 'cancelled';

export interface Shipment {
  id: number;
  order_id: number;
  order_code: string;
  customer_name?: string;
  customer_phone?: string;
  carrier: ShipmentCarrierCode;
  tracking_code: string;
  service_name?: string | null;
  weight_grams: number;
  cod_amount: number;
  shipping_fee: number;
  status: ShipmentStatus;
  carrier_payload_json?: string | null;
  restocked_on_return: number;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CodReconciliationItem {
  id: number;
  batch_code: string;
  shipment_id: number;
  order_code: string;
  tracking_code: string;
  carrier: string;
  expected_cod: number;
  received_cod: number;
  carrier_fee: number;
  discrepancy_amount: number;
  status: 'pending' | 'matched' | 'discrepancy' | 'resolved';
  note?: string | null;
  reconciled_by?: string | null;
  reconciled_at?: string | null;
  created_at: string;
}

export interface KvSyncConfig {
  id: number;
  is_enabled: number;
  retailer: string;
  default_branch_id?: number | null;
  sync_products: number;
  sync_inventory: number;
  sync_orders: number;
  sync_invoices: number;
  sync_customers: number;
  inventory_source: 'system' | 'kiotviet';
  polling_interval_minutes: number;
  last_synced_at?: string | null;
  updated_at?: string;
  credentials_configured?: boolean;
  webhook_secret_configured?: boolean;
}

export interface KvEntityMapping {
  id: number;
  entity_type: 'product' | 'variant' | 'customer' | 'order' | 'invoice';
  local_id: string;
  kiotviet_id: string;
  kiotviet_code?: string | null;
  last_hash?: string | null;
  last_synced_at: string;
}

export type KvSyncJobStatus = 'pending' | 'processing' | 'success' | 'failed' | 'dead_letter';

export interface KvSyncJob {
  id: number;
  idempotency_key: string;
  direction: 'push' | 'pull';
  entity_type: string;
  entity_id: string;
  action: string;
  payload_json: string;
  status: KvSyncJobStatus;
  retry_count: number;
  max_retries: number;
  next_retry_at?: string | null;
  last_error?: string | null;
  created_at: string;
  updated_at: string;
}

export interface KvWebhookEvent {
  id: number;
  event_key: string;
  event_type: string;
  payload_json: string;
  signature_valid: number;
  processed_status: 'received' | 'processed' | 'ignored' | 'failed';
  error_message?: string | null;
  received_at: string;
  processed_at?: string | null;
}

export interface WmsImportPreviewRow {
  row_number: number;
  sku: string;
  variant_id?: number;
  product_title?: string;
  batch_code: string;
  expiry_date?: string | null;
  quantity: number;
  unit_cost: number;
  warehouse_code?: string;
  valid: boolean;
  errors: string[];
}

// --- Haravan + KiotViet Feature-Only Integration Types (Single Canonical SKU) ---

export type HaravanMatchMethod =
  | 'manual_override'
  | 'saved_map'
  | 'sku_or_slug_exact'
  | 'normalized_name'
  | 'token_jaccard'
  | 'unmatched';

export type HaravanImportMode = 'patch_missing' | 'upsert_all' | 'one_way_cutover';

export interface HaravanParsedVariant {
  haravan_variant_id: string;
  title: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  cost_price: number;
  weight_grams: number;
  inventory_quantity: number;
  unit_spec: string;
}

export interface HaravanParsedProduct {
  haravan_product_id: string;
  handle: string;
  title: string;
  body_html: string;
  vendor: string;
  product_type: string;
  tags: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  cost_price: number;
  weight_grams: number;
  unit_spec: string;
  collection_handles: string[];
  images: string[];
  variants: HaravanParsedVariant[];
  manual_d1_product_id?: number | null;
}

export interface HaravanDryRunMatchRow {
  haravan_product_id: string;
  haravan_handle: string;
  haravan_title: string;
  haravan_sku: string;
  price: number;
  compare_at_price: number | null;
  weight_grams: number;
  images_count: number;
  first_image_url: string;
  matched_d1_product_id: number | null;
  matched_d1_title: string | null;
  inherited_sku: string;
  r2_code_key: string;
  r2_primary_path: string;
  match_method: HaravanMatchMethod;
  confidence: number;
  spec_tokens: string[];
}

export interface SyncHaravanRunRecord {
  id: string;
  started_at: string;
  finished_at?: string | null;
  status: string;
  hidden_product_ids_json?: string | null;
  hidden_category_ids_json?: string | null;
  matched_count: number;
  created_count: number;
  images_synced_count: number;
  notes?: string | null;
}

export interface KiotVietImportPreviewRow {
  row_number: number;
  sku: string;
  title: string;
  item_type: string;
  category_name: string;
  unit_spec: string;
  price: number | null;
  cost_price: number | null;
  stock_qty: number | null;
  status: 'matched_update' | 'new_sku' | 'skipped_service' | 'error';
  match_method: 'sku_exact' | 'normalized_name' | 'none';
  matched_product_id: number | null;
  matched_variant_id: number | null;
  matched_sku: string | null;
  matched_title: string | null;
  current_price: number | null;
  current_cost: number | null;
  current_stock: number | null;
  reason: string;
}

export interface StaticPage {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  is_published: number;
}

export type LeadStatus = 'new' | 'contacted' | 'converted' | 'closed';

export interface Lead {
  id: number;
  lead_type: 'NEWSLETTER' | 'CONTACT_MESSAGE';
  full_name: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  interests_json: string | null;
  status?: LeadStatus;
  admin_note?: string | null;
  created_at: string;
}

export interface HeroSlide {
  id: number;
  title: string;
  subtitle: string;
  cta_text: string;
  cta_link: string;
  image_url: string;
  fallback_image_url?: string;
  badge_text?: string;
  tag?: string;
  secondary_cta_text?: string;
  secondary_cta_link?: string;
  image_alt?: string;
  is_active?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface OrderOpsSettings {
  call_confirm_scope: 'cod' | 'all';
  max_call_attempts: number;
  abandoned_cart_minutes: number;
  abandoned_cart_retention_days: number;
}

export interface BankConfig {
  bank_id: string;
  bank_bin: string;
  bank_name: string;
  account_no: string;
  account_name: string;
  branch?: string;
}

export interface StoreTrackingSettings {
  ga4_id?: string;
  meta_pixel_id?: string;
  tiktok_pixel_id?: string;
  clarity_id?: string;
}

export interface CartReward {
  id: string;
  threshold: number;
  type: 'gift' | 'freeship' | 'discount_amount';
  label: string;
  gift_product_handle?: string;
  gift_value?: number;
  discount_amount?: number;
  is_active: boolean;
}

export interface StoreSettings {
  brand_name: string;
  legal_entity: string;
  business_license: string;
  address: string;
  hotlines: string;
  primary_phone: string;
  secondary_phone: string;
  email: string;
  topbar_text: string;
  slogan: string;
  copyright_text: string;
  zalo_url: string;
  messenger_url: string;
  freeship_threshold?: number;
  delivery_estimate_text?: string;
  tracking?: StoreTrackingSettings;
  cart_rewards?: CartReward[];
  order_ops?: OrderOpsSettings;
  hero_source?: 'code' | 'admin';
  bank_config?: BankConfig;
  hero_slides: HeroSlide[];
  about_heading: string;
  about_paragraphs: string[];
  about_image_url: string;
  about_fallback_image_url?: string;
}

export interface CartItem {
  product_id: number;
  variant_id: number;
  handle: string;
  title: string;
  variant_title: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  quantity: number;
  image_src: string;
  weight_grams: number;
  has_gift_promo: number;
  gift_min_quantity?: number;
  gift_description?: string;
}

export type AdminRole = 'superadmin' | 'owner' | 'manager' | 'admin' | 'editor' | 'staff';
export type AdminAuthMethod = 'google' | 'password';

export interface AdminUser {
  id: number;
  full_name: string;
  role: AdminRole;
  role_label: string;
  email: string;
  phone: string | null;
  auth_method: AdminAuthMethod;
  is_active: number;
  avatar_url?: string | null;
  created_at: string;
  last_login_at?: string | null;
  has_password?: boolean;
}

export type InventoryReason =
  | 'PURCHASE_IN'
  | 'ORDER_DEDUCT'
  | 'ORDER_CANCELLED_RESTOCK'
  | 'MANUAL_ADJUST'
  | 'DAMAGED';

export interface InventoryLog {
  id: number;
  variant_id: number;
  sku?: string;
  product_title?: string;
  variant_title?: string;
  delta_quantity: number;
  quantity_before: number;
  quantity_after: number;
  reason: InventoryReason;
  reference_order_code?: string | null;
  note?: string | null;
  admin_email?: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: number;
  admin_email: string;
  admin_name: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  payload_summary?: string | null;
  created_at: string;
}

export interface SiteMediaRecord {
  slot_key: string;
  title: string;
  r2_key: string;
  public_url: string;
  link_url?: string | null;
  alt_text?: string | null;
  sort_order: number;
  is_active: number;
  updated_at?: string;
}

export interface AdminAnalyticsOverview {
  total_revenue: number;
  paid_revenue: number;
  total_orders: number;
  pending_orders: number;
  new_leads_count: number;
  pending_reviews_count: number;
  low_stock_variants: Array<{
    variant_id: number;
    product_id: number;
    product_title: string;
    variant_title: string;
    sku: string;
    inventory_quantity: number;
    low_stock_threshold: number;
    price: number;
  }>;
  revenue_series_7d: Array<{ date: string; label: string; revenue: number; orders: number }>;
  revenue_series_30d: Array<{ date: string; label: string; revenue: number; orders: number }>;
  top_products: Array<{
    product_id: number;
    title: string;
    units_sold: number;
    revenue: number;
  }>;
  total_inventory_cost_value: number;
  total_inventory_retail_value: number;
}

// ============================================================================
// OMNICHANNEL 2-WAY CONSULTATION & MULTI-PLATFORM COMMENTS TYPES
// ============================================================================

export type OmniConfigChannelKey =
  | 'zalo_personal'
  | 'zalo_oa'
  | 'facebook'
  | 'pancake_bridge'
  | 'shopee'
  | 'lazada'
  | 'tiktok';

export type OmniThreadChannel =
  | 'web'
  | 'zalo_oa'
  | 'facebook'
  | 'shopee'
  | 'lazada'
  | 'tiktok';

export type OmniThreadType = 'comment' | 'chat' | 'review';
export type OmniThreadStatus = 'open' | 'replied' | 'resolved';
export type OmniSyncStatus = 'not_configured' | 'connected' | 'error';

export interface OmniChannelConfig {
  channel: OmniConfigChannelKey;
  display_name: string;
  connection_mode: 'direct' | 'bridge';
  is_enabled: number;
  webhook_secret: string;
  config_json: string;
  config_parsed?: Record<string, string>;
  has_access_token?: boolean;
  access_token_masked?: string;
  has_refresh_token?: boolean;
  refresh_token_masked?: string;
  token_expires_at?: string | null;
  last_webhook_at?: string | null;
  last_sync_status: OmniSyncStatus;
  last_error?: string | null;
  updated_at: string;
}

export interface OmniPublicConfig {
  zalo_personal_enabled: boolean;
  zalo_personal_phone: string;
  zalo_secondary_phone: string;
  zalo_personal_label: string;
  zalo_oa_enabled: boolean;
  zalo_oa_id: string;
  welcome_message: string;
  messenger_enabled: boolean;
  messenger_url: string;
  hotline_phone: string;
}

export interface OmniThread {
  id: string;
  channel: OmniThreadChannel;
  thread_type: OmniThreadType;
  external_thread_id: string;
  external_post_id?: string | null;
  product_id?: string | null;
  product_sku?: string | null;
  product_title?: string | null;
  customer_name: string;
  customer_external_id?: string | null;
  customer_avatar?: string | null;
  status: OmniThreadStatus;
  unread_count: number;
  last_message_preview?: string | null;
  last_message_at: string;
  created_at: string;
}

export interface OmniMessage {
  id: string;
  thread_id: string;
  direction: 'in' | 'out';
  sender_name: string;
  external_msg_id?: string | null;
  body: string;
  media_r2_key?: string | null;
  is_public_approved: number;
  delivery_status: 'received' | 'sent' | 'failed';
  error_message?: string | null;
  created_at: string;
}

export interface OmniPublicCommentItem {
  thread_id: string;
  channel: OmniThreadChannel;
  product_id?: string | null;
  product_title?: string | null;
  customer_name: string;
  created_at: string;
  messages: Array<{
    id: string;
    direction: 'in' | 'out';
    sender_name: string;
    body: string;
    created_at: string;
  }>;
}

export interface OmniWebhookLog {
  id: number;
  channel: string;
  event_type?: string | null;
  http_status: number;
  payload_preview?: string | null;
  error_detail?: string | null;
  created_at: string;
}

// ============================================================================
// ADMIN SALES OPS v5 TYPES (NOTIFICATIONS, CART SESSIONS, TODAY OVERVIEW)
// ============================================================================

export type NotificationChannelKey = 'telegram' | 'email' | 'zalo_oa';
export type NotificationEventKey = 'order_created' | 'daily_summary' | 'test';
export type NotificationDeliveryStatus = 'pending' | 'sent' | 'failed' | 'skipped';

export interface NotificationChannelConfig {
  channel: NotificationChannelKey;
  is_enabled: number;
  config: {
    chat_ids?: string[];
    recipients?: string[];
    from_address?: string;
    user_ids?: string[];
  };
  secret_masked?: string | null;
  has_secret?: boolean;
  zalo_token_ok?: boolean;
  events: NotificationEventKey[];
  last_test_at?: string | null;
  last_status?: string | null;
  last_error?: string | null;
  updated_at?: string;
}

export interface NotificationLogEntry {
  id: number;
  event: NotificationEventKey | string;
  channel: NotificationChannelKey | string;
  ref_id: string;
  status: NotificationDeliveryStatus;
  attempts: number;
  error?: string | null;
  payload_text: string;
  created_at: string;
  updated_at: string;
}

export type CartSessionStatus = 'open' | 'contacted' | 'recovered' | 'converted' | 'dismissed';

export interface CartSessionSnapshotItem {
  product_id: number;
  variant_id: number;
  title: string;
  variant_title: string;
  sku: string;
  unit_price: number;
  quantity: number;
  image_src?: string;
}

export interface CartSessionRecord {
  id: string;
  customer_name: string | null;
  customer_phone: string;
  items_json: string;
  items?: CartSessionSnapshotItem[];
  item_count: number;
  subtotal: number;
  province_code: string | null;
  utm_json: string | null;
  consent_at: string;
  status: CartSessionStatus;
  contact_attempts: number;
  last_contacted_at: string | null;
  contacted_by: string | null;
  admin_note: string | null;
  order_id: number | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export type AdminOrderQueueKey =
  | 'all'
  | 'need_call'
  | 'no_answer'
  | 'cancel_requested'
  | 'to_pack'
  | 'awaiting_transfer'
  | 'shipping_late'
  | 'abandoned';

export interface AdminTodaySummary {
  generated_at: string;
  notify_channels_enabled: number;
  kpi: {
    today: { revenue: number; orders: number; aov: number };
    yesterday_same_time: { revenue: number; orders: number; aov: number };
  };
  queues: {
    need_call: number;
    no_answer: number;
    cancel_requested: number;
    to_pack: number;
    awaiting_transfer: number;
    shipping_late: number;
    abandoned_open: number;
    reviews_pending: number;
    leads_new: number;
  };
  stock: {
    low_stock: Array<{
      variant_id: number;
      product_id: number;
      product_title: string;
      variant_title: string;
      sku: string;
      inventory_quantity: number;
      low_stock_threshold: number;
    }>;
    expiring_lots: Array<{
      batch_id: number;
      batch_code: string;
      variant_id: number;
      product_id: number | null;
      product_title: string;
      variant_title: string;
      on_hand_qty: number;
      expiry_date: string;
      days_left: number;
    }>;
  };
  channels_today: Array<{ channel: string; orders: number; revenue: number }>;
}


