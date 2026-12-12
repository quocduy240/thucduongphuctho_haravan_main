-- Migration 0024: Real D1 Reviews Verification & Order Rewards Snapshot
-- Note: Numbered 0024 because 0023_seed_articles_batch3_part1.sql already exists.
-- Additive only — preserves 100% of existing production D1 rows.

ALTER TABLE product_reviews ADD COLUMN source TEXT NOT NULL DEFAULT 'website';
ALTER TABLE product_reviews ADD COLUMN order_code TEXT;
ALTER TABLE product_reviews ADD COLUMN author_location TEXT;
CREATE INDEX IF NOT EXISTS idx_product_reviews_approved ON product_reviews(is_approved, product_id, id);

ALTER TABLE orders ADD COLUMN rewards_json TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
