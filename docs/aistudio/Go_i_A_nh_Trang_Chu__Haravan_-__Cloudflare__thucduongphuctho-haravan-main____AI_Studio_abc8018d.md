# Gói Ảnh Trang Chủ Haravan -> Cloudflare (`thucduongphuctho-haravan-main`) & AI Studio

- **Nguồn:** [Thực Dưỡng Phúc Thọ (Haravan)](https://phuctho.myharavan.com/)
- **Frontend đích:** [phucthoharavan.duyvo.win](https://phucthoharavan.duyvo.win/)
- **Cloudflare Worker đích:** `thucduongphuctho-haravan-main`
- **Tổng số ảnh:** 5 ảnh trang chủ (kèm cả bản WebP tối ưu `510 KB` để nạp R2 và bản `.jpg` gốc `3522 KB`).

## Danh sách 5 ảnh trong gói

| Vị trí trên trang | Slot D1 | Đường dẫn R2 (`r2-assets/`) | Đường dẫn hiển thị trên web |
| :--- | :--- | :--- | :--- |
| Slide đầu trang | `hero_slide_1` | `homepage/hero-slide-01.webp` | `/media/homepage/hero-slide-01.webp` |
| Banner 1 dưới slide (Gia Vị Tự Nhiên) | `home_banner_1` | `homepage/banner-01-gia-vi-tu-nhien.webp` | `/media/homepage/banner-01-gia-vi-tu-nhien.webp` |
| Banner 2 dưới slide (Gạo Sạch Hữu Cơ) | `home_banner_2` | `homepage/banner-02-gao-sach-huu-co.webp` | `/media/homepage/banner-02-gao-sach-huu-co.webp` |
| Banner 3 dưới slide (Thức Uống Dưỡng Sinh) | `home_banner_3` | `homepage/banner-03-thuc-uong-duong-sinh.webp` | `/media/homepage/banner-03-thuc-uong-duong-sinh.webp` |
| Ảnh phần "Về chúng tôi" gần chân trang | `home_about_image` | `homepage/about-ve-chung-toi.webp` | `/media/homepage/about-ve-chung-toi.webp` |

## Bước 1: Kiểm tra Binding trên Worker `thucduongphuctho-haravan-main`

Trong Cloudflare Dashboard (`thucduongphuctho-haravan-main` -> **Settings** -> **Bindings**), đảm bảo đã gắn:
- **D1 Database** với biến `DB`
- **R2 Bucket** với biến `R2`

## Bước 2: Upload 5 ảnh lên R2 và nạp bảng `site_media` vào D1

Giải nén file ZIP trên macOS và chạy trong Terminal:

```bash
chmod +x scripts/upload-homepage-r2.sh
./scripts/upload-homepage-r2.sh <TEN_R2_BUCKET_CUA_BAN>

npx wrangler d1 execute <TEN_D1_DATABASE_CUA_BAN> --remote --file=./d1/0003_homepage_media_schema_and_seed.sql
```

## Bước 3: Cập nhật frontend trong Google AI Studio

Đính kèm `worker/homepage-media-snippet.ts` và `data/homepage-media.json` vào Google AI Studio và dán câu lệnh:

> Tích hợp `worker/homepage-media-snippet.ts` vào Worker `thucduongphuctho-haravan-main` để phục vụ ảnh R2 qua `GET /media/*` và cấu hình ảnh trang chủ từ D1 qua `GET /api/homepage-media`. Trên frontend `phucthoharavan.duyvo.win`, thay thế ảnh giả lập/SVG ở 3 khu vực: (1) Hero slide đầu trang dùng `/media/homepage/hero-slide-01.webp`, (2) 3 banner danh mục bên dưới slide (Gia Vị Tự Nhiên, Gạo Sạch Hữu Cơ, Thức Uống Dưỡng Sinh) dùng `/media/homepage/banner-01-gia-vi-tu-nhien.webp`, `/media/homepage/banner-02-gao-sach-huu-co.webp`, `/media/homepage/banner-03-thuc-uong-duong-sinh.webp`, và (3) ảnh phần "Về chúng tôi" gần chân trang dùng `/media/homepage/about-ve-chung-toi.webp` (ưu tiên đọc từ `GET /api/homepage-media`, fallback dùng `data/homepage-media.json`). Giữ nguyên bố cục giao diện, không dùng API Node.js.
