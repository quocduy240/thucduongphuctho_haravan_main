-- Migration 0033: Cloudflare D1 composite performance indexes for hot Storefront, Checkout, OMS & Admin queries
-- Safe additive-only migration (IF NOT EXISTS). Never modifies existing migrations 0001..0032.

CREATE INDEX IF NOT EXISTS idx_products_status_public_flags
  ON products(status, is_public, is_best_seller, is_new);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_pos
  ON product_variants(product_id, position, id);

CREATE INDEX IF NOT EXISTS idx_product_images_product_pos
  ON product_images(product_id, position, id);

CREATE INDEX IF NOT EXISTS idx_product_collections_col_pos
  ON product_collections(collection_id, position, product_id);

CREATE INDEX IF NOT EXISTS idx_collections_featured_sort
  ON collections(is_featured_banner, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON orders(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_phone_created
  ON orders(customer_phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customers_email_lower
  ON customers(LOWER(email));

CREATE INDEX IF NOT EXISTS idx_customers_phone
  ON customers(phone);

CREATE INDEX IF NOT EXISTS idx_promotions_active_code
  ON promotions(is_active, code);

CREATE INDEX IF NOT EXISTS idx_articles_published_date
  ON articles(is_published, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_pages_published_handle
  ON pages(is_published, handle);

CREATE INDEX IF NOT EXISTS idx_site_media_active_sort
  ON site_media(is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_shipments_order_status
  ON shipments(order_id, status);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_token_expires
  ON admin_sessions(token, expires_at);
