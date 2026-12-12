-- Migration 0029: UI v3 Data Fixes (Việc 9)
-- Audit toàn bộ 54 sản phẩm (products-catalog.json):
--   1. Handle toàn số duy nhất: id=50, handle='1071825815' ("Canh rong biển 1,2,3 Ngon 55g")
--      -> Đổi sang 'canh-rong-bien-1-2-3-ngon-55g' (giữ nguyên đường dẫn ảnh R2/media để không gãy hình).
--   2. Biến thể duy nhất có compare_at_price >= 2 * price: id=50 (price=46000, compare_at_price=140000)
--      -> Xóa tạm compare_at_price = NULL, chờ chủ shop xác nhận lại giá gốc thực tế (xem CHANGELOG.md).
--
-- Lưu ý sau khi chạy migration trên Cloudflare D1:
--   Purge KV keys: `seo:product:1071825815`, `seo:/products/1071825815`, `cache:sitemap:v1`

-- 1. Xóa giá gốc compare_at_price nghi sai lệch (140.000₫ vs giá bán 46.000₫) chờ chủ shop xác nhận
UPDATE product_variants
SET compare_at_price = NULL
WHERE product_id IN (
  SELECT id FROM products WHERE handle IN ('1071825815', 'canh-rong-bien-1-2-3-ngon-55g')
)
AND compare_at_price = 140000;

-- 2. Đổi handle sản phẩm toàn số '1071825815' -> 'canh-rong-bien-1-2-3-ngon-55g'
UPDATE products
SET handle = 'canh-rong-bien-1-2-3-ngon-55g',
    updated_at = CURRENT_TIMESTAMP
WHERE handle = '1071825815'
  AND NOT EXISTS (SELECT 1 FROM products WHERE handle = 'canh-rong-bien-1-2-3-ngon-55g');

-- 3. Đồng bộ bảng ánh xạ bài viết -> sản phẩm (article_products)
UPDATE article_products
SET product_handle = 'canh-rong-bien-1-2-3-ngon-55g'
WHERE product_handle = '1071825815';

-- 4. Đồng bộ các đường dẫn & shortcode nhúng sản phẩm trong nội dung bài viết (health_articles)
UPDATE health_articles
SET content_markdown = REPLACE(
  REPLACE(
    REPLACE(
      content_markdown,
      '/products/1071825815',
      '/products/canh-rong-bien-1-2-3-ngon-55g'
    ),
    '[[PRODUCT_EMBED:1071825815',
    '[[PRODUCT_EMBED:canh-rong-bien-1-2-3-ngon-55g'
  ),
  ',1071825815,',
  ',canh-rong-bien-1-2-3-ngon-55g,'
)
WHERE content_markdown LIKE '%1071825815%';
