-- ============================================================================
-- Thực Dưỡng Hiện Đại PHÚC THỌ — Homepage Media Schema & Seed (Cloudflare D1 + R2)
-- Database: thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
-- Worker: thucduongphuctho-haravan-main
-- R2 Bucket: thucduongphuctho-haravanbackup-r2
-- ============================================================================

CREATE TABLE IF NOT EXISTS site_media (
  slot TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  section TEXT NOT NULL,
  target_handle TEXT,
  target_link TEXT,
  r2_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  fallback_src TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_site_media_active_sort
  ON site_media(is_active, sort_order);

INSERT OR REPLACE INTO site_media (
  slot, title, section, target_handle, target_link, r2_key, public_url, fallback_src, alt_text, sort_order, is_active
) VALUES
  (
    'hero_slide_1',
    'Thực dưỡng PHÚC THỌ - Ăn Lành, Hưởng Phúc, Sống Thọ',
    'hero',
    NULL,
    '/collections/gao-sach-huu-co',
    'homepage/hero-slide-01.webp',
    '/media/homepage/hero-slide-01.webp',
    'https://theme.hstatic.net/200000945025/1001313985/14/slideshow_1.jpg?v=254',
    'Thực dưỡng PHÚC THỌ - Ăn Lành, Hưởng Phúc, Sống Thọ',
    1,
    1
  ),
  (
    'home_banner_1',
    'Gia Vị Tự Nhiên',
    'category_banner',
    'gia-vi-tu-nhien',
    '/collections/gia-vi-tu-nhien',
    'homepage/banner-01-gia-vi-tu-nhien.webp',
    '/media/homepage/banner-01-gia-vi-tu-nhien.webp',
    'https://theme.hstatic.net/200000945025/1001313985/14/home_category_1_banner.jpg?v=254',
    'Gia Vị Tự Nhiên - Thực Dưỡng Phúc Thọ',
    2,
    1
  ),
  (
    'home_banner_2',
    'Gạo Sạch Hữu Cơ',
    'category_banner',
    'gao-sach-huu-co',
    '/collections/gao-sach-huu-co',
    'homepage/banner-02-gao-sach-huu-co.webp',
    '/media/homepage/banner-02-gao-sach-huu-co.webp',
    'https://theme.hstatic.net/200000945025/1001313985/14/home_category_2_banner.jpg?v=254',
    'Gạo Sạch Hữu Cơ - Thực Dưỡng Phúc Thọ',
    3,
    1
  ),
  (
    'home_banner_3',
    'Thức Uống Dưỡng Sinh',
    'category_banner',
    'thuc-uong-duong-sinh',
    '/collections/thuc-uong-duong-sinh',
    'homepage/banner-03-thuc-uong-duong-sinh.webp',
    '/media/homepage/banner-03-thuc-uong-duong-sinh.webp',
    'https://theme.hstatic.net/200000945025/1001313985/14/home_category_3_banner.jpg?v=254',
    'Thức Uống Dưỡng Sinh - Thực Dưỡng Phúc Thọ',
    4,
    1
  ),
  (
    'home_about_image',
    'Về chúng tôi',
    'about',
    've-chung-toi',
    '/pages/ve-chung-toi',
    'homepage/about-ve-chung-toi.webp',
    '/media/homepage/about-ve-chung-toi.webp',
    'https://theme.hstatic.net/200000945025/1001313985/14/home_about_image.jpg?v=254',
    'Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ',
    5,
    1
  );

-- Also keep featured collection banner URLs synced in collections table
UPDATE collections SET banner_url = '/media/homepage/banner-01-gia-vi-tu-nhien.webp' WHERE handle = 'gia-vi-tu-nhien';
UPDATE collections SET banner_url = '/media/homepage/banner-02-gao-sach-huu-co.webp' WHERE handle = 'gao-sach-huu-co';
UPDATE collections SET banner_url = '/media/homepage/banner-03-thuc-uong-duong-sinh.webp' WHERE handle = 'thuc-uong-duong-sinh';
