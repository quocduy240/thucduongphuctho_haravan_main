# Cloudflare Deployment Blueprint — Thực Dưỡng Hiện Đại PHÚC THỌ

Tài liệu cấu hình và triển khai hệ thống **Haravan Multi-module Commerce Core** lên hạ tầng Cloudflare đã được khởi tạo cho dự án `./thucduongphuctho_haravan_main`.

---

## 1. Thông Số Hạ Tầng Đã Khởi Tạo (Provisioned Resources)

| Dịch vụ Cloudflare | Tên tài nguyên | Binding | ID / Bucket Name | Vai trò trong kiến trúc Haravan |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare D1** | `thucduongphuctho-haravanbackup-db` | `DB` | `41721ef3-7398-4204-9ada-43ee8e3bc049` | Lưu trữ toàn bộ 13 bảng dữ liệu quan hệ (14 sản phẩm, biến thể, 6 danh mục, đơn hàng 3 cấp VN, khuyến mãi, bài viết, chính sách, cấu hình & leads) |
| **Cloudflare KV** | `thucduongphuctho-haravanbackup-kv` | `KV` | `3e7553792d064b7ea305ba7991d91cfd` | Lưu phiên đăng nhập Bearer token quản trị (`admin_session:*`), khách hàng (`customer_session:*`) và Edge Cache trang chủ (`cache:storefront:home`) |
| **Cloudflare R2** | `thucduongphuctho-haravanbackup-r2` | `R2` | `thucduongphuctho-haravanbackup-r2` | Lưu trữ hình ảnh sản phẩm, ảnh banner danh mục và tài nguyên media tĩnh (`/api/r2/assets/*`, `/r2/*`) |

---

## 2. Cấu Trúc Thư Mục Triển Khai

```text
./thucduongphuctho_haravan_main/
├── wrangler.toml                              # Đã gắn sẵn D1 ID, KV ID, R2 Bucket và SPA routing
├── worker.ts                                  # Cloudflare Worker đầy đủ Storefront + Auth + Admin + D1/KV/R2
├── migrations/
│   ├── 0001_initial_haravan_schema.sql        # Schema 13 bảng chuẩn Haravan cho D1 SQLite
│   ├── 0002_seed_phuctho_data.sql             # Seed 14 sản phẩm thật, 6 danh mục, 6 trang, khuyến mãi
│   └── 0003_seed_settings_and_articles.sql    # Seed biến thể mở rộng, 3 bài viết Cẩm nang và cấu hình cửa hàng
├── src/                                       # Mã nguồn React + TypeScript + Tailwind CSS Storefront & Admin
└── server.ts                                  # Máy chủ Express + Vite chạy trực tiếp trong Google AI Studio
```

---

## 3. Các Lệnh Triển Khai (Wrangler CLI)

Thực thi lần lượt các lệnh sau tại thư mục dự án `./thucduongphuctho_haravan_main`:

```bash
# Bước 1: Áp dụng cấu trúc 13 bảng Haravan và nạp dữ liệu mẫu vào D1 Local
npm run cf:migrate:local

# Bước 2: Áp dụng schema & seed data lên D1 Production (ID: 41721ef3-7398-4204-9ada-43ee8e3bc049)
npm run cf:migrate:remote

# Bước 3: Thiết lập mật khẩu quản trị trên Cloudflare Secret
npx wrangler secret put ADMIN_PASSCODE

# Bước 4: Build & Deploy toàn bộ ứng dụng lên Cloudflare Workers
npm run cf:deploy
```
