export interface ProductVariant {
  id: number;
  product_id: number;
  title: string;
  sku: string;
  barcode?: string;
  price: number;
  compare_at_price: number | null;
  weight_grams: number;
  volume_ml: number;
  option1_label: string;
  option1_value: string;
  inventory_quantity: number;
  inventory_policy: 'deny' | 'continue';
  position: number;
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

export interface Product {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  vendor: string;
  product_type: string;
  tags: string; // CSV tags
  has_gift_promo: number; // 0 or 1
  gift_min_quantity?: number;
  gift_description?: string;
  is_new: number; // 0 or 1
  is_best_seller: number; // 0 or 1
  status: 'active' | 'draft' | 'archived';
  seo_title?: string;
  seo_description?: string;
  created_at: string;
  updated_at: string;
  variants: ProductVariant[];
  images: ProductImage[];
  collection_handles: string[];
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
}

export interface CustomerAddress {
  id?: number;
  customer_id?: number;
  recipient_name: string;
  phone: string;
  province_code: string;
  province_name: string;
  district_code: string;
  district_name: string;
  ward_code: string;
  ward_name: string;
  street_address: string;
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

export type PaymentMethod = 'COD' | 'BANK_TRANSFER_VIETQR' | 'MOMO' | 'VNPAY';
export type FinancialStatus = 'pending' | 'paid' | 'refunded' | 'cancelled';
export type FulfillmentStatus = 'unfulfilled' | 'packing' | 'shipping' | 'delivered' | 'returned';
export type ShippingCarrier = 'GHN' | 'GHTK' | 'VIETTEL_POST' | 'AHAMOVE' | 'SELF_DELIVERY';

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
  created_at: string;
  items: OrderItem[];
  vietqr_info?: {
    bank_id: string;
    bank_name: string;
    account_no: string;
    account_name: string;
    amount: number;
    transfer_content: string;
    qr_svg_data_uri: string;
  };
}

export type PromoType = 'PERCENT' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'BUY_X_GET_Y';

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
  starts_at: string;
  ends_at: string;
  usage_limit: number | null;
  usage_count: number;
  is_active: number;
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
}

export interface StaticPage {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  is_published: number;
}

export interface Lead {
  id: number;
  lead_type: 'NEWSLETTER' | 'CONTACT_MESSAGE';
  full_name: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  interests_json: string | null;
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

export type AdminRole = 'superadmin' | 'admin';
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
}

