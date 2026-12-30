# Cloudflare Deployment Blueprint — Thực Dưỡng Hiện Đại PHÚC THỌ

Tài liệu cấu hình và triển khai hệ thống **Phúc Thọ Multi-module Commerce Core** lên hạ tầng Cloudflare đã được khởi tạo cho dự án `./thucduongphuctho_phuctho_main`.

---

## 1. Thông Số Hạ Tầng Đã Khởi Tạo (Provisioned Resources)

| Dịch vụ Cloudflare | Tên tài nguyên | Binding | ID / Bucket Name | Vai trò trong kiến trúc Phúc Thọ |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare D1** | `thucduongphuctho-db` | `DB` | `41721ef3-7398-4204-9ada-43ee8e3bc049` | Lưu trữ toàn bộ 13 bảng dữ liệu quan hệ (14 sản phẩm, biến thể, 6 danh mục, đơn hàng 3 cấp VN, khuyến mãi, bài viết, chính sách, cấu hình & leads) |
| **Cloudflare KV** | `thucduongphuctho-phucthobackup-kv` | `KV` | `3e7553792d064b7ea305ba7991d91cfd` | Lưu phiên đăng nhập Bearer token quản trị (`admin_session:*`), khách hàng (`customer_session:*`) và Edge Cache trang chủ (`cache:storefront:home`) |
| **Cloudflare R2** | `thucduongphuctho-r2` | `R2` | `thucduongphuctho-r2` | Lưu trữ hình ảnh sản phẩm, ảnh banner danh mục và tài nguyên media tĩnh (`/api/r2/assets/*`, `/r2/*`) |

---

## 2. Cấu Trúc Thư Mục Triển Khai

```text
./thucduongphuctho_phuctho_main/
├── wrangler.toml                              # Đã gắn sẵn D1 ID, KV ID, R2 Bucket và SPA routing
├── worker.ts                                  # Cloudflare Worker đầy đủ Storefront + Auth + Admin + D1/KV/R2
├── migrations/
│   ├── 0001_initial_phuctho_schema.sql        # Schema 13 bảng chuẩn Phúc Thọ cho D1 SQLite
│   ├── 0002_seed_phuctho_data.sql             # Seed 14 sản phẩm thật, 6 danh mục, 6 trang, khuyến mãi
│   └── 0003_seed_settings_and_articles.sql    # Seed biến thể mở rộng, 3 bài viết Cẩm nang và cấu hình cửa hàng
├── src/                                       # Mã nguồn React + TypeScript + Tailwind CSS Storefront & Admin
└── server.ts                                  # Máy chủ Express + Vite chạy trực tiếp trong Google AI Studio
```

---

## 3. Các Lệnh Triển Khai (Wrangler CLI)

Thực thi lần lượt các lệnh sau tại thư mục dự án `./thucduongphuctho_phuctho_main`:

```bash
# Bước 1: Áp dụng cấu trúc 13 bảng Phúc Thọ và nạp dữ liệu mẫu vào D1 Local
npm run cf:migrate:local

# Bước 2: Áp dụng schema & seed data lên D1 Production (ID: 41721ef3-7398-4204-9ada-43ee8e3bc049)
npm run cf:migrate:remote

# Bước 3: Thiết lập mật khẩu quản trị trên Cloudflare Secret
npx wrangler secret put ADMIN_PASSCODE

# Bước 4: Build & Deploy toàn bộ ứng dụng lên Cloudflare Workers
npm run cf:deploy
```

---

## 4. Kiến Trúc Cache Đa Tầng & Tối Ưu D1 (`rows_read`)

Worker triển khai mô hình bộ nhớ đệm **3 tầng + bộ nhớ Isolate** (`src/utils/workerEdgeCache.ts`) nhằm giảm trên 90% số dòng đọc D1:

| Tầng | Cơ chế lưu trữ | TTL mặc định | Vai trò |
| :--- | :--- | :--- | :--- |
| **L0 (In-Isolate)** | Bộ nhớ RAM nội bộ Worker + Single-Flight deduplication | 10–15 giây | Gom nhóm yêu cầu đồng thời cho dữ liệu danh mục, cài đặt, media & cache epoch (0 lần đọc KV/D1) |
| **L1 (Edge Cache)** | Cloudflare Cache API (`caches.default`) theo từng PoP | 60–1800 giây (`s-maxage`) | Phục vụ tức thì các tuyến public GET/HEAD (`/api/storefront/*`, `/api/products`, `/api/v2/*`, `/api/articles/*`, `/sitemap.xml`, `/llms.txt`, Edge SEO HTML), hỗ trợ `ETag` / `304 Not Modified` và tự động lọc tham số tracking (`utm_*`, `fbclid`, `gclid`) |
| **L2 (Global KV)** | Cloudflare KV (`env.CACHE_KV ?? env.KV`) | 180–3600 giây | Đồng bộ cache toàn cầu giữa các PoP lạnh hoặc khi Worker khởi tạo isolate mới |
| **L3 (Origin D1)** | Cloudflare D1 (`thucduongphuctho-db`) + `[placement] mode = "smart"` | Truy vấn có chỉ mục | Chỉ chạy khi cả L0/L1/L2 đều miss; các truy vấn đơn hàng theo ID/mã đơn dùng `WHERE id = ? LIMIT 1` thay vì quét toàn bảng |

### Vô hiệu hóa Cache tức thì (Cache Epoch)
- Mọi thao tác ghi từ Admin, tạo đơn hàng, duyệt đánh giá hoặc gọi `POST /api/admin/cache/purge` đều kích hoạt `invalidateStorefrontCaches(env)`.
- Hệ thống tự động xóa L0 và tăng biến **Cache Epoch** (`cache:epoch:storefront`), giúp vô hiệu hóa tức thì toàn bộ URL có tham số truy vấn và trên tất cả tên miền Cross-Account.
- Quản trị viên SuperAdmin/Chủ cửa hàng có thể kiểm tra trạng thái qua `GET /api/admin/cache/status` và làm mới thủ công qua `POST /api/admin/cache/purge`.

---

## 5. Cấu Hình Cross-Account Domain Routing (Tài Khoản A → Worker Tài Khoản B)

Module `src/utils/crossAccountRouting.ts` hỗ trợ trỏ tên miền ở **Cloudflare Account A** về Worker chạy trên **Cloudflare Account B** an toàn:

1. **Cấu hình tại Account B (`wrangler.toml`)**:
   - Đã khai báo `[vars]`: `CANONICAL_ORIGIN`, `ALLOWED_PUBLIC_HOSTS`, và `ENFORCE_CANONICAL_HOST`.
   - Chỉ chấp nhận `X-Forwarded-Host` / `X-Original-Host` / `Origin` nằm trong danh sách tên miền cho phép (`ALLOWED_PUBLIC_HOSTS` + canonical host), chống giả mạo header và đầu độc cache.
   - Tự động nhận diện HTTPS qua `X-Forwarded-Proto` và `CF-Visitor` để giữ cờ `Secure` cho cookie phiên quản trị.
2. **Cấu hình tại Account A (DNS & Proxy)**:
   - **Cách 1 (Khuyến nghị — Cloudflare for SaaS / Custom Hostnames)**: Tạo bản ghi CNAME tên miền chính trỏ về fallback origin của Account B và xác thực Custom Hostname.
   - **Cách 2 (CNAME Proxied / Worker Proxy tại Account A)**: Tạo bản ghi CNAME (Orange Cloud) trỏ về `thucduongphuctho-commerce.<subdomain>.workers.dev` kèm Rule truyền `X-Forwarded-Host` và `X-Forwarded-Proto: https`.
   - Bật `SSL/TLS Mode: Full (Strict)` tại Account A để bảo toàn kết nối mã hóa đầu-cuối.

