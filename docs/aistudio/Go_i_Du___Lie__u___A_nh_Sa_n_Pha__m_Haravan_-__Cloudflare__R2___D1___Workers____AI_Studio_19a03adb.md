# Gói Dữ Liệu & Ảnh Sản Phẩm Haravan -> Cloudflare (R2 + D1 + Workers) & AI Studio

- **Nguồn dữ liệu:** [Thực Dưỡng Phúc Thọ (Haravan)](https://phuctho.myharavan.com/)
- **Frontend đích:** [phucthoharavan.duyvo.win](https://phucthoharavan.duyvo.win/)
- **Cloudflare Worker đích:** `thucduongphuctho-haravanbackup`
- **Thống kê gói:** **54 sản phẩm**, **153 ảnh WebP tối ưu** (12.50 MB, giảm từ 56.94 MB gốc), **11 danh mục có sản phẩm**.
- **Lưu ý dữ liệu gốc:** Duy nhất 1 sản phẩm trên Haravan hiện chưa có ảnh (`hat-lanh-vang-huu-co-c-lavie-200g` — *Hạt Lanh Vàng Hữu Cơ C'Lavie 200g*).

## Cấu trúc thư mục trong gói

- `r2-assets/products/<handle>/01.webp` … `NN.webp`: Toàn bộ 153 ảnh sản phẩm đã chuyển chuẩn WebP (cạnh dài tối đa 1400px, quality 85, tự xoay đúng EXIF), phân thư mục theo đúng `handle` từng sản phẩm (`01.webp` luôn là ảnh đại diện chính).
- `d1/0001_haravan_catalog_schema.sql`: Schema 5 bảng (`collections`, `products`, `product_variants`, `product_images`, `product_collections`) và các index chuẩn Cloudflare D1.
- `d1/0002_seed_products_and_images.sql`: Dữ liệu nạp sẵn 54 sản phẩm, biến thể, danh mục và 153 đường dẫn ảnh `/media/products/<handle>/01.webp` tương ứng với `r2_key`.
- `data/products-catalog.json`: Toàn bộ 54 sản phẩm dạng JSON khớp cấu trúc hiện tại của `phucthoharavan.duyvo.win`.
- `data/image-manifest.json`: Bảng ánh xạ chi tiết 153 ảnh (`handle`, `r2_key`, `public_path`, `width`, `height`, `bytes`, `sha256`, `haravan_src`).
- `scripts/upload-r2.sh`: Script bash cho macOS upload song song 153 ảnh lên Cloudflare R2 bằng Wrangler CLI.
- `worker/media-route-snippet.ts`: Đoạn code Worker phục vụ ảnh trực tiếp từ R2 (`GET /media/*`) và trả danh mục từ D1 (`GET /api/products`).

## Bước 1: Gắn Binding D1 và R2 cho Worker `thucduongphuctho-haravanbackup`

Trong Cloudflare Dashboard (`thucduongphuctho-haravanbackup` -> **Settings** -> **Bindings**) hoặc trong `wrangler.toml` / `wrangler.jsonc`:
- Gắn **D1 Database** với tên biến binding `DB`.
- Gắn **R2 Bucket** với tên biến binding `R2` (ví dụ bucket `phuctho-media`).

## Bước 2: Upload 153 ảnh lên Cloudflare R2 (từ macOS Terminal)

Giải nén file ZIP, mở Terminal tại thư mục vừa giải nén và chạy:

```bash
chmod +x scripts/upload-r2.sh
./scripts/upload-r2.sh <TEN_R2_BUCKET_CUA_BAN> 8
```

## Bước 3: Khởi tạo bảng và nạp dữ liệu vào Cloudflare D1

```bash
npx wrangler d1 execute <TEN_D1_DATABASE_CUA_BAN> --remote --file=./d1/0001_haravan_catalog_schema.sql
npx wrangler d1 execute <TEN_D1_DATABASE_CUA_BAN> --remote --file=./d1/0002_seed_products_and_images.sql
```

## Bước 4: Cập nhật webapp trong Google AI Studio

Mở dự án trong **Google AI Studio**, đính kèm (hoặc dán nội dung) hai tệp `worker/media-route-snippet.ts` và `data/products-catalog.json`, rồi gửi câu lệnh sau:

> Tích hợp `worker/media-route-snippet.ts` vào Cloudflare Worker của dự án (`thucduongphuctho-haravanbackup`) để phục vụ ảnh từ R2 qua route `GET /media/*` và trả danh sách sản phẩm từ D1 qua `GET /api/products`. Trên frontend `phucthoharavan.duyvo.win`, thay thế toàn bộ danh sách sản phẩm mẫu và ảnh SVG giả lập hiện tại bằng dữ liệu gọi từ `GET /api/products` (fallback dùng `data/products-catalog.json` khi chạy preview cục bộ), hiển thị ảnh thật qua `product.images[0].src` (hoặc `/media/<r2_key>`) và gallery đầy đủ tất cả ảnh của từng sản phẩm trong trang chi tiết. Giữ nguyên giao diện hiện tại, không dùng API Node.js (`fs`, `path`), đảm bảo tương thích 100% Cloudflare Workers.
