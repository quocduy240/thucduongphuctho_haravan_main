# Kế Hoạch Tổng Thể Nâng Cấp Toàn Diện Backend `/admin`, Storefront & Loại Bỏ 100% Từ Khóa Haravan — Dự Án Thực Dưỡng Phúc Thọ (Google AI Studio Master Blueprint)

Tài liệu này là bản đặc tả kỹ thuật toàn diện (Full-Stack Master Specification) dành cho **Google AI Studio** và đội ngũ phát triển để nâng cấp toàn bộ hệ thống **Thực Dưỡng Hiện Đại Phúc Thọ** (`https://thucduongphuctho.net/` và trang quản trị `https://thucduongphuctho.net/admin`) từ bản sao dựa trên cấu trúc Haravan thành nền tảng thương mại điện tử độc lập **Phúc Thọ Commerce Core** vận hành 100% trên **Cloudflare Edge (Workers + D1 + KV + R2)**.

## 1. Định Danh Thương Hiệu, Hạ Tầng Cloudflare & Nguyên Tắc Cốt Lõi

### 1.1. Thông tin pháp lý & thương hiệu chuẩn hóa

| Thuộc tính | Giá trị chuẩn hóa trên toàn hệ thống |
| :--- | :--- |
| **Tên thương hiệu** | Thực Dưỡng Hiện Đại Phúc Thọ (`PHÚC THỌ`) |
| **Pháp nhân** | `HỘ KINH DOANH CỬA HÀNG PHÚC THỌ` |
| **Giấy phép kinh doanh** | `GPKD số 089185004882 cấp ngày 23/10/2025 tại Phòng Kinh Tế Thành phố Hồ Chí Minh` |
| **Địa chỉ cửa hàng** | `Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh` |
| **Hotline & Zalo tư vấn** | `0767.518.592` – `0858.816.070` |
| **Email chính thức** | `thucduonghiendaiphuctho@gmail.com` |
| **Phương châm** | `Ăn Lành – Hưởng Phúc – Sống Thọ` |
| **Bản quyền Footer mới** | `Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.` |
| **Tài khoản ngân hàng VietQR** | Ngân hàng **BIDV** (`BIN: 970418`) · Số TK: `8610312888` · Chủ TK: `HO KINH DOANH CUA HANG PHUC THO` (cho phép cấu hình động từ `/admin`) |
| **Ngưỡng Freeship mặc định** | Miễn phí vận chuyển toàn quốc cho đơn hàng từ `500.000₫` |

### 1.2. Cấu hình hạ tầng Cloudflare Edge (Giữ nguyên ID tài nguyên, chuẩn hóa tên gọi)

| Dịch vụ Cloudflare | Binding | ID / Tài nguyên hiện hành | Tên định danh chuẩn hóa mới | Vai trò trong kiến trúc nâng cấp |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | `ASSETS` | Worker Runtime (Pure Web Standard) | `thucduongphuctho-commerce` | Xử lý 42 REST API endpoints, phục vụ ảnh R2 `/media/*`, SSE Theme Stream và SPA fallback |
| **Cloudflare D1** | `DB` | `41721ef3-7398-4204-9ada-43ee8e3bc049` | `thucduongphuctho-db` | Cơ sở dữ liệu quan hệ SQLite nâng cấp từ **13 bảng lên 19 bảng** |
| **Cloudflare KV** | `KV` | `3e7553792d064b7ea305ba7991d91cfd` | `thucduongphuctho-kv` | Lưu phiên đăng nhập RBAC (`admin_session:*`), phiên khách hàng (`customer_session:*`), cấu hình chủ đề động và Edge Cache |
| **Cloudflare R2** | `R2` | Bucket lưu trữ đối tượng | `thucduongphuctho-r2` | Lưu trữ toàn bộ 153 ảnh sản phẩm WebP, 5 ảnh banner trang chủ, ảnh bài viết và ảnh đánh giá khách hàng qua `/media/*` |

### 1.3. Bốn nguyên tắc kỹ thuật bắt buộc cho Google AI Studio

1. **Zero-Haravan Policy (Xóa sạch 100% dấu vết Haravan & `hstatic`):** Tuyệt đối không còn bất kỳ biến, hàm, tên tệp, khóa `localStorage`, chú thích mã nguồn, dòng bản quyền hay đường dẫn redirect `https://cdn.hstatic.net/` nào mang từ khóa `haravan` hoặc `hstatic`.
2. **100% Pure Web Standard Cloudflare Workers Runtime:** Trong `worker.ts`, tuyệt đối không sử dụng các mô-đun Node.js (`node:fs`, `node:path`, `node:crypto`, `Buffer`). Mọi tác vụ băm mật khẩu (`PBKDF2-SHA256`), tạo token ngẫu nhiên và kiểm tra chuỗi thời gian hằng định đều sử dụng Web Crypto API (`crypto.subtle` và `crypto.getRandomValues`).
3. **Bảo mật Quản trị & Tách biệt Storefront:** Xóa hoàn toàn mọi nút bấm và đường dẫn trỏ tới `/admin` trên giao diện công khai (Topbar, menu Tài khoản khách hàng, cột Liên kết ở Footer). Trang `/admin` chỉ truy cập trực tiếp qua URL và được bảo vệ bằng cơ chế đăng nhập đa tài khoản (Email hoặc Số điện thoại + Mật khẩu) kèm phân quyền vai trò (RBAC).
4. **Clean URL (History API) thay cho Hash URL:** Chuyển toàn bộ điều hướng từ `/#/collections/...`, `/#/products/...`, `/#/admin` sang đường dẫn chuẩn SEO `/collections/...`, `/products/...`, `/admin` bằng History API (`window.history.pushState` và sự kiện `popstate`), kết hợp `not_found_handling = "single-page-application"` đã cấu hình sẵn trong `wrangler.toml`.

## 2. Bản Đồ Loại Bỏ 100% Từ Khóa `Haravan` & `hstatic` (761 Vị Trí Trên 28 Tệp)

Google AI Studio phải thực hiện đổi tên tệp, đổi tên định danh và làm sạch dữ liệu theo đúng bảng ánh xạ dưới đây:

### 2.1. Đổi tên tệp trong dự án

| Đường dẫn tệp cũ | Đường dẫn tệp mới chuẩn hóa | Lý do & Nội dung cập nhật |
| :--- | :--- | :--- |
| `src/types/haravan.ts` | `src/types/commerce.ts` | Chứa toàn bộ interface thương mại điện tử của Phúc Thọ; cập nhật toàn bộ câu lệnh `import ... from '../types/commerce'` trên 14 tệp. |
| `migrations/0001_initial_haravan_schema.sql` | `migrations/0001_initial_phuctho_schema.sql` | Thay toàn bộ chú thích `Haravan Relational Commerce Schema` thành `Phuc Tho Relational Commerce Schema`. |
| `migrations/0004_haravan_54_products_r2_media.sql` | `migrations/0004_phuctho_54_products_r2_media.sql` | Thay toàn bộ đường dẫn `fallback_src` chứa `cdn.hstatic.net` bằng `NULL` (sử dụng trực tiếp ảnh R2 `/media/products/<handle>/01.webp`). |
| `d1/0001_haravan_catalog_schema.sql` | `d1/0001_phuctho_catalog_schema.sql` | Chuẩn hóa tên tệp schema danh mục D1. |

### 2.2. Thay thế định danh, biến, hàm và giao diện trong từng tệp mã nguồn

| Tệp mã nguồn | Nội dung cũ chứa từ khóa `Haravan` / `hstatic` | Nội dung mới thay thế |
| :--- | :--- | :--- |
| `package.json` & `metadata.json` | `"name": "thucduongphuctho_haravan_main"`, mô tả `"Haravan Multi-module Commerce Backend"` | `"name": "thucduongphuctho-commerce"`, mô tả `"Hệ thống Storefront & Quản trị Thương mại Điện tử Thực Dưỡng Hiện Đại Phúc Thọ"` |
| `wrangler.toml` | `name = "thucduongphuctho-haravanbackup"`, chú thích `Haravan Relational Schema` | `name = "thucduongphuctho-commerce"`, chú thích `Phuc Tho Relational Commerce Schema` (giữ nguyên `database_id` và `kv id` thực tế) |
| `src/services/api.ts` | `CART_STORAGE_KEY = 'phuctho_haravan_cart_v1'`, `export const HaravanApi = { ... }` | `CART_STORAGE_KEY = 'phuctho_cart_v1'`, `export const PhucThoApi = { ... }` (kèm logic tự động di chuyển giỏ hàng từ khóa cũ sang khóa mới nếu khách đang lưu giỏ hàng) |
| `src/data/mockDb.ts` & `migrations/0003_seed_settings_and_articles.sql` | `copyright_text: 'Copyright © 2026 PHÚC THỌ. Powered by Haravan'` | `copyright_text: 'Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.'` |
| `src/data/catalog.ts`, `src/data/image-manifest.json`, `src/data/products-catalog.json` | Thuộc tính `haravan_src: "https://cdn.hstatic.net/..."` (153 vị trí trong manifest, 159 vị trí trong catalog) | Xóa bỏ hoàn toàn trường `haravan_src`. Mọi ảnh sản phẩm sử dụng đường dẫn nội bộ `/media/products/<handle>/<NN>.webp`. Bổ sung ảnh `/media/products/hat-lanh-vang-huu-co-c-lavie-200g/01.webp` cho sản phẩm *Hạt Lanh Vàng Hữu Cơ C'Lavie 200g*. |
| `worker.ts` & `server.ts` | Redirect `302` về `manifestEntry.haravan_src` (`https://cdn.hstatic.net/`), chuỗi `service: 'thucduongphuctho-haravanbackup'`, chú thích `Haravan Commerce Core` | Bỏ hoàn toàn lệnh redirect sang `cdn.hstatic.net`; nếu ảnh chưa có trong R2 thì trả về ảnh placeholder SVG thực dưỡng nội bộ `/media/defaults/product-placeholder.svg`; đổi tên service thành `'thucduongphuctho-commerce'`. |
| `src/components/Header.tsx` | Nút `Quản trị` trên Topbar (dòng 169–176) và nút `Mở trang Quản trị Haravan (/admin)` trong dropdown tài khoản khách hàng (dòng 332–342) | **Xóa hoàn toàn** cả 2 nút khỏi giao diện khách hàng. Thay vị trí bên phải Topbar bằng thông điệp `"Miễn phí vận chuyển đơn từ 500.000₫ | Kiểm tra đơn hàng"`. |
| `src/components/Footer.tsx` | Mục `Quản trị Haravan (/admin)` trong cột Liên kết (dòng 223–233) | **Xóa hoàn toàn** liên kết `/admin` khỏi Footer. |
| `src/pages/AdminPage.tsx` | `HARAVAN COMMERCE CORE`, `Haravan Admin Portal — Thực Dưỡng Phúc Thọ`, thông báo `'Đã thêm sản phẩm mới vào hệ thống Haravan!'`, `'12 bảng Haravan'` | Đổi thành `PHÚC THỌ COMMERCE CORE`, `Hệ Thống Quản Trị — Thực Dưỡng Phúc Thọ`, `'Đã thêm sản phẩm mới vào hệ thống Phúc Thọ!'`, `'19 bảng Phúc Thọ Commerce (SQLite)'`. |
| `src/utils/commerceRules.ts` & `src/utils/commerceRules.test.ts` | Chú thích `Haravan weight tags`, `Haravan collection rules`, `Haravan Promotion Engine` | Đổi thành `Phúc Thọ weight tags`, `Phúc Thọ collection rules`, `Phúc Thọ Promotion Engine`. |

## 3. Thiết Kế Cơ Sở Dữ Liệu Cloudflare D1 Nâng Cấp (19 Bảng Quan Hệ)

Tạo tệp migration mới `migrations/0005_phuctho_enterprise_upgrade.sql` để nâng cấp cơ sở dữ liệu D1 từ 13 bảng hiện tại lên **19 bảng hoàn chỉnh**, bổ sung đầy đủ tính năng quản trị đa tài khoản, đa biến thể, nội dung thực dưỡng 4 tab, đánh giá sao, combo liệu trình, thẻ kho và thư viện media R2.

```sql
-- ============================================================================
-- Migration 0005: Phuc Tho Enterprise Commerce Upgrade (19 Relational Tables)
-- Database ID: 41721ef3-7398-4204-9ada-43ee8e3bc049
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Mở rộng bảng products cho trang chi tiết 4 Tab Thực Dưỡng & Lọc theo nhu cầu
ALTER TABLE products ADD COLUMN health_needs_tags TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN macrobiotic_properties_html TEXT;
ALTER TABLE products ADD COLUMN cooking_guide_html TEXT;
ALTER TABLE products ADD COLUMN origin_certification_html TEXT;
ALTER TABLE products ADD COLUMN badge_labels_json TEXT DEFAULT '["Canh tác an toàn","Không chất bảo quản"]';
ALTER TABLE products ADD COLUMN cost_price INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN rating_avg REAL DEFAULT 5.0;
ALTER TABLE products ADD COLUMN rating_count INTEGER DEFAULT 0;

-- 2. Mở rộng bảng product_variants cho quản lý giá vốn và cảnh báo tồn kho
ALTER TABLE product_variants ADD COLUMN cost_price INTEGER DEFAULT 0;
ALTER TABLE product_variants ADD COLUMN low_stock_threshold INTEGER DEFAULT 5;

-- 3. Mở rộng bảng product_images để liên kết trực tiếp R2 key
ALTER TABLE product_images ADD COLUMN r2_key TEXT;

-- 4. Mở rộng bảng collections cho Bộ lọc động (Dynamic Facets)
ALTER TABLE collections ADD COLUMN allowed_filters_json TEXT DEFAULT '["vendor","price_range","weight","volume","health_need"]';
ALTER TABLE collections ADD COLUMN is_active INTEGER DEFAULT 1;

-- Xóa danh mục khuyến mãi cũ đã hết hạn khỏi hệ thống
DELETE FROM collections WHERE handle = 'khuyen-mai-30-04-2026';

-- Cấu hình bộ lọc động chuẩn: ẩn bộ lọc Dung tích (volume) ở các danh mục sản phẩm khô
UPDATE collections
SET allowed_filters_json = '["vendor","price_range","weight","health_need"]'
WHERE handle IN (
  'gao-sach-huu-co',
  'ngu-coc-dau-hat-sach-huu-co',
  'bun-pho-mi-hu-tiu-kho',
  'thuc-pham-dinh-duong-an-lien-chao-sup-bun-an-lien'
);

-- 5. Mở rộng bảng orders & leads cho vận hành thực tế
ALTER TABLE orders ADD COLUMN cancelled_reason TEXT;
ALTER TABLE orders ADD COLUMN restocked_at DATETIME;
ALTER TABLE orders ADD COLUMN payment_verified_at DATETIME;

ALTER TABLE leads ADD COLUMN status TEXT DEFAULT 'NEW';
ALTER TABLE leads ADD COLUMN admin_note TEXT;

ALTER TABLE articles ADD COLUMN author TEXT DEFAULT 'Thực Dưỡng Phúc Thọ';
ALTER TABLE articles ADD COLUMN read_time TEXT DEFAULT '4 phút đọc';
ALTER TABLE articles ADD COLUMN seo_title TEXT;
ALTER TABLE articles ADD COLUMN seo_description TEXT;

-- 6. Bảng mới [14/19]: admin_users (Quản trị đa tài khoản & Phân quyền RBAC)
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'manager', -- 'owner' | 'manager' | 'editor' | 'staff'
  is_active INTEGER DEFAULT 1,
  last_login_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. Bảng mới [15/19]: admin_audit_logs (Nhật ký thao tác quản trị viên)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
  admin_name TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8. Bảng mới [16/19]: product_combos (Combo Liệu Trình & Gợi ý mua kèm Cross-sell)
CREATE TABLE IF NOT EXISTS product_combos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  companion_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  companion_variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  bundle_discount_percent INTEGER DEFAULT 0,
  recommendation_note TEXT DEFAULT 'Thường được nấu kèm để đạt vị quân bình Âm – Dương',
  sort_order INTEGER DEFAULT 0,
  UNIQUE(parent_product_id, companion_product_id)
);

-- 9. Bảng mới [17/19]: product_reviews (Đánh giá sao & Hỏi đáp thực dưỡng Q&A)
CREATE TABLE IF NOT EXISTS product_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  rating INTEGER DEFAULT 5,
  review_type TEXT DEFAULT 'REVIEW', -- 'REVIEW' | 'QA'
  comment TEXT NOT NULL,
  admin_reply TEXT,
  replied_at DATETIME,
  is_verified_purchase INTEGER DEFAULT 1,
  is_featured_home INTEGER DEFAULT 0,
  status TEXT DEFAULT 'approved', -- 'pending' | 'approved' | 'hidden'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 10. Bảng mới [18/19]: inventory_logs (Thẻ kho & Lịch sử xuất nhập tồn)
CREATE TABLE IF NOT EXISTS inventory_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  sku_snapshot TEXT NOT NULL,
  change_qty INTEGER NOT NULL,
  stock_before INTEGER NOT NULL,
  stock_after INTEGER NOT NULL,
  reason TEXT NOT NULL, -- 'ORDER_CREATED' | 'ORDER_CANCELLED_RESTOCK' | 'MANUAL_ADJUST' | 'SUPPLIER_IMPORT'
  reference_code TEXT,
  note TEXT,
  admin_name TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 11. Bảng mới [19/19]: site_media (Quản lý Thư viện R2 DAM & Vị trí ảnh trang chủ)
CREATE TABLE IF NOT EXISTS site_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_key TEXT UNIQUE, -- 'hero_slide_1'..'hero_slide_3', 'home_banner_1'..'home_banner_3', 'home_about_image', 'cert_badge_1'..'cert_badge_3', hoặc NULL cho ảnh thư viện
  r2_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  title TEXT,
  alt_text TEXT,
  mime_type TEXT DEFAULT 'image/webp',
  width INTEGER,
  height INTEGER,
  size_bytes INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_phone ON admin_users(phone);
CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON product_reviews(product_id, status);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_variant ON inventory_logs(variant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_site_media_slot ON site_media(slot_key);
```

## 4. Kiến Trúc Backend `worker.ts` & Đặc Tả 42 REST API Endpoints

### 4.1. Nâng cấp cơ chế Xác thực Đa tài khoản Admin & Phân quyền RBAC

1. **Đăng nhập bằng Email hoặc Số điện thoại (`/api/admin/auth/login`):**
   - Nhận payload `{ identifier: string, password: string }` (hỗ trợ tương thích ngược nếu client gửi `{ password }` khi dùng `ADMIN_PASSCODE`).
   - Chuẩn hóa `identifier`: nếu chứa `@` thì tra cứu `LOWER(email) = ?`, ngược lại chuẩn hóa chữ số điện thoại và tra cứu `phone = ?` trong bảng `admin_users` (kích hoạt sẵn 2 tài khoản quản lý cửa hàng: **Mrs.Tran** — `cherry05tran@gmail.com` / `0767518592` và **Mrs.Dung** — `thucduonghiendaiphuctho@gmail.com` / `0858816070` với mật khẩu được băm bằng `hashPasswordPbkdf2`).
   - Khi xác thực thành công, lưu phiên vào Cloudflare KV với khóa `admin_session:<token>` chứa JSON `{ admin_id, full_name, email, phone, role }` (TTL 12 giờ) và trả về `{ token, admin_user }`.
2. **Phân quyền theo vai trò (RBAC Matrix):**
   - `owner` / `manager` (Quản lý cửa hàng — Mrs.Tran, Mrs.Dung): Toàn quyền trên cả 10 phân hệ, bao gồm quản lý tài khoản nhân viên, cấu hình tài khoản ngân hàng VietQR và xem nhật ký hệ thống.
   - `editor` (Biên tập nội dung): Quyền quản lý Sản phẩm, Danh mục, Cẩm nang sức khỏe, Trang tĩnh, Thư viện R2 và Chủ đề giao diện.
   - `staff` (Nhân viên đơn hàng & kho): Quyền xem và xử lý Đơn hàng, Vận đơn, Nhập/Xuất kho, chăm sóc Leads và trả lời Đánh giá khách hàng.

### 4.2. Sửa triệt để logic Đơn hàng, Tự động hoàn kho & Mã thanh toán VietQR thật

1. **Chuẩn hóa mã VietQR ngân hàng thật (`generateVietQrInfo`):**
   - Thay thế hàm vẽ ma trận SHA-256 giả lập bằng cấu hình ngân hàng đọc từ `store_settings.bank_config` (mặc định: `bank_id: 'BIDV'`, `bank_bin: '970418'`, `account_no: '8610312888'`, `account_name: 'HO KINH DOANH CUA HANG PHUC THO'`).
   - Trả về URL VietQR chuẩn Napas (`https://img.vietqr.io/image/${bank_id}-${account_no}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(account_name)}`) kèm mã QR SVG EMVCo dự phòng để khách hàng quét thanh toán được ngay trên mọi ứng dụng ngân hàng.
2. **Tự động hoàn tồn kho (`Auto-Restock`) và tích lũy chi tiêu khách hàng (`PATCH /api/admin/orders/:id`):**
   - Khi đơn hàng chuyển trạng thái sang `cancelled` (Đã hủy) hoặc `returned` (Hoàn trả) và cột `restocked_at IS NULL`, backend tự động chạy batch D1:
     - Cộng trả `quantity` của từng mặt hàng không phải quà tặng (`is_gift = 0`) vào `product_variants.inventory_quantity`.
     - Ghi bản ghi vào `inventory_logs` với `reason = 'ORDER_CANCELLED_RESTOCK'`.
     - Đánh dấu `restocked_at = CURRENT_TIMESTAMP` trên bảng `orders` để không bao giờ cộng trùng 2 lần.
   - Khi đơn hàng chuyển sang `financial_status = 'paid'` hoặc `fulfillment_status = 'delivered'`, tự động cập nhật `orders_count` và `total_spent` cho khách hàng tương ứng trong bảng `customers` (khớp theo `customer_id`, `customer_phone` hoặc `customer_email`).

### 4.3. Bảng tổng hợp 42 REST API Endpoints trong `worker.ts` & `src/services/api.ts` (`PhucThoApi`)

| Nhóm API | Method & Đường dẫn | Mô tả chức năng & Xử lý D1/KV/R2 |
| :--- | :--- | :--- |
| **Media R2** | `GET /media/*` | Phục vụ ảnh trực tiếp từ Cloudflare R2 kèm `Cache-Control: public, max-age=31536000, immutable`. Tuyệt đối không redirect sang `cdn.hstatic.net`. |
| **Storefront** | `GET /api/products` | Trả danh sách 54+ sản phẩm đã gắn biến thể, ảnh R2, combo mua kèm và đánh giá sao (ưu tiên KV cache `cache:storefront:products:v3`). |
| **Storefront** | `GET /api/storefront/home` | Bootstrap toàn bộ dữ liệu trang chủ: `settings`, `theme_state`, `collections`, `featured_banners`, `new_products`, `best_selling_products`, `combo_products`, `featured_reviews`, `articles`, `pages`. |
| **Storefront** | `GET /api/storefront/collections/:handle` | Lọc sản phẩm theo danh mục, thương hiệu, khoảng giá, khối lượng, dung tích, **nhu cầu sức khỏe (`health_need`)** và trả về `allowed_filters` của danh mục đó. |
| **Storefront** | `GET /api/storefront/products/:handle` | Trả chi tiết sản phẩm gồm 4 tab nội dung thực dưỡng, danh sách biến thể, bộ ảnh R2, **combo gợi ý mua kèm (`companions`)**, **đánh giá & hỏi đáp (`reviews`)** và sản phẩm liên quan. |
| **Storefront** | `GET /api/storefront/search?q=` | Tìm kiếm nhanh theo tên sản phẩm, SKU, công dụng thực dưỡng hoặc thẻ nhu cầu sức khỏe. |
| **Storefront** | `POST /api/storefront/cart/validate-promo` | Kiểm tra điều kiện quà tặng mua đủ số lượng và tính toán mã giảm giá + phí vận chuyển (miễn phí cho đơn từ `500.000₫` hoặc theo cấu hình cửa hàng). |
| **Storefront** | `POST /api/storefront/orders` | Tạo đơn hàng mới, trừ tồn kho nguyên tử (`D1 batch`), ghi thẻ kho `inventory_logs`, tự động đính kèm quà tặng và sinh thông tin VietQR chuẩn Napas. |
| **Storefront** | `GET /api/storefront/orders/lookup` | Khách hàng tra cứu trạng thái đơn hàng và mã vận đơn bằng `order_code` + `phone` tại trang `/kiem-tra-don-hang`. |
| **Storefront** | `POST /api/storefront/reviews` | Khách hàng gửi đánh giá 5 sao hoặc đặt câu hỏi tư vấn thực dưỡng trên trang sản phẩm. |
| **Storefront** | `POST /api/storefront/leads` | Lưu thông tin đăng ký nhận thực đơn thực dưỡng 7 ngày (`NEWSLETTER`) hoặc lời nhắn tư vấn (`CONTACT_MESSAGE`). |
| **Theme Engine** | `GET /api/public/theme-state` | Tính toán xác định (Deterministic) chủ đề đang kích hoạt trong 14 chủ đề (*Tứ Quý – Tứ Đại – Ngũ Hành*), trả về `active_theme`, `next_switch_at` và `allow_user_override`. |
| **Theme Engine** | `GET /api/public/theme-stream` | Luồng Server-Sent Events (SSE) đẩy tín hiệu đổi chủ đề tức thì xuống trình duyệt khi Admin bấm lưu hoặc khi sang khung giờ mới. |
| **Customer Auth** | `POST /api/auth/register`, `/login`, `/forgot-password` | Đăng ký, đăng nhập và khôi phục mật khẩu khách hàng; bổ sung `GET /api/customer/orders` để khách xem lịch sử đơn đã đặt. |
| **Admin Auth** | `GET /api/admin/auth/status`, `POST /api/admin/auth/login`, `POST /api/admin/auth/logout` | Đăng nhập quản trị đa tài khoản bằng Email hoặc SĐT (`Mrs.Tran`, `Mrs.Dung`) hoặc passcode dự phòng; trả về thông tin người dùng và vai trò RBAC. |
| **Admin Dashboard** | `GET /api/admin/analytics/overview` | Thống kê tổng doanh thu, lợi nhuận gộp, số đơn theo trạng thái, doanh thu theo ngày, top sản phẩm bán chạy và danh sách SKU sắp hết hàng (`<= 5`). |
| **Admin PIM** | `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id` | CRUD sản phẩm đầy đủ: tên, handle, thương hiệu, trạng thái, 4 tab nội dung thực dưỡng, thẻ nhu cầu sức khỏe, nhãn chứng nhận, giá vốn và bộ ảnh R2. |
| **Admin Variants** | `POST/PUT/DELETE /api/admin/products/:id/variants` | Thêm/sửa/xóa nhiều biến thể quy cách (`200g`, `500g`, `1kg`, `2kg`, `250ml`, `500ml`) cho cùng một sản phẩm. |
| **Admin Combos** | `PUT /api/admin/products/:id/combos` | Cập nhật danh sách sản phẩm gợi ý mua kèm (Cross-sell) cho sản phẩm. |
| **Admin Collections**| `GET/POST/PUT/DELETE /api/admin/collections` | CRUD danh mục sản phẩm, thứ tự hiển thị, ảnh banner và cấu hình bộ lọc động `allowed_filters_json`. |
| **Admin OMS** | `GET /api/admin/orders`, `PATCH /api/admin/orders/:id`, `POST /api/admin/orders/:id/restock` | Cập nhật trạng thái thanh toán, giao nhận, nhà vận chuyển, mã vận đơn (`tracking_code`), ghi chú nội bộ (`admin_note`) và hoàn tồn kho tự động. |
| **Admin WMS** | `GET /api/admin/inventory`, `POST /api/admin/inventory/adjust` | Xem tồn kho toàn bộ SKU, tạo phiếu nhập kho/kiểm kê kho và truy xuất lịch sử `inventory_logs`. |
| **Admin Promos** | `GET/POST/PUT/DELETE /api/admin/promotions` | Tạo, sửa, bật/tắt và xóa chương trình khuyến mãi, cấu hình biến thể quà tặng đi kèm. |
| **Admin CRM** | `GET/PUT /api/admin/customers`, `GET/PATCH /api/admin/leads/:id`, `GET/PUT/DELETE /api/admin/reviews/:id` | Quản lý hồ sơ khách hàng, cập nhật tiến độ tư vấn Leads và duyệt/trả lời câu hỏi đánh giá sản phẩm. |
| **Admin CMS & R2** | `GET/POST/PUT/DELETE /api/admin/articles`, `/pages`, `POST /api/admin/r2-upload`, `GET/PUT /api/admin/media-slots` | Soạn thảo bài viết Cẩm nang sức khỏe, sửa trang chính sách, tải ảnh WebP lên R2 và gán ảnh cho Hero Slider / Banner trang chủ. |
| **Admin System** | `GET/PUT /api/admin/theme-config`, `GET/PUT /api/admin/settings`, `GET/POST/PUT /api/admin/users`, `GET /api/admin/audit-logs` | Điều khiển bộ lập lịch 14 chủ đề động, cấu hình cửa hàng & tài khoản ngân hàng VietQR, quản lý tài khoản Admin và xem nhật ký thao tác. |

## 5. Đặc Tả 10 Phân Hệ Quản Trị Trên `/admin` (`src/pages/AdminPage.tsx`)

Trang `src/pages/AdminPage.tsx` được thiết kế lại theo bố cục Sidebar trái + Topbar thông tin tài khoản đang đăng nhập (`Xin chào, Mrs.Tran — Quản lý cửa hàng`), gồm 10 phân hệ:

1. **Phân hệ 1 — Tổng Quan & Báo Cáo (`dashboard`):**
   - 4 thẻ KPI lớn đầu trang: *Doanh thu thuần*, *Lợi nhuận gộp ước tính*, *Đơn hàng chờ xử lý*, *Sản phẩm sắp hết kho*.
   - Biểu đồ cột doanh thu 7 ngày / 30 ngày gần nhất và bảng *Cảnh báo nhập hàng* (liệt kê các biến thể có `inventory_quantity <= low_stock_threshold` kèm nút `+ Nhập kho nhanh`).
2. **Phân hệ 2 — Sản Phẩm Thực Dưỡng & Đa Biến Thể (`products`):**
   - Thanh công cụ: Tìm kiếm tức thì theo tên/SKU, lọc theo danh mục, lọc theo trạng thái (`Đang bán`, `Nháp`, `Hết hàng`), nút `+ Thêm sản phẩm mới` và nút `Xuất / Nhập CSV`.
   - Modal/Drawer chỉnh sửa sản phẩm toàn diện chia làm 5 phần:
     - *Thông tin chung:* Tên sản phẩm chuẩn Title Case, đường dẫn `handle`, thương hiệu, danh mục, trạng thái, cờ `Sản phẩm mới`, `Bán chạy`, `Tặng quà khi mua từ 2`.
     - *Thẻ Nhu cầu sức khỏe & Huy hiệu:* Checkbox chọn nhanh 4 nhóm (`Người mới bắt đầu`, `Kiểm soát đường huyết & tim mạch`, `Thanh lọc & dưỡng sinh hằng ngày`, `Gia vị ướp ủ tự nhiên`) và huy hiệu (`Non-GMO`, `Chuẩn BRC Châu Âu`, `Không Gluten`, `Ủ chượp tự nhiên`).
     - *Quản lý Đa biến thể (`Variants Table`):* Thêm/xóa nhiều dòng quy cách (`Túi 500g`, `Túi 1kg`, `Túi 2kg`, `Chai 250ml`, `Chai 500ml`), mỗi dòng có SKU, Giá bán, Giá gốc trước giảm, Giá vốn, Khối lượng (g), Dung tích (ml) và Tồn kho.
     - *Nội dung 4 Tab Thực Dưỡng:* 3 khung soạn thảo cho *Tab 1: Đặc tính Âm – Dương & Công dụng*, *Tab 2: Hướng dẫn ngâm & nấu ngon nhất*, *Tab 3: Nguồn gốc & Chứng nhận an toàn*, cùng tùy chọn chọn sản phẩm mua kèm (*Cross-sell Combo*).
     - *Thư viện ảnh R2:* Nút tải ảnh từ máy tính lên R2 (`POST /api/admin/r2-upload`), tự động hiển thị khung xem trước tỷ lệ `1:1`, cho phép sắp xếp ảnh đại diện chính (`position = 1`) và xóa ảnh lỗi.
3. **Phân hệ 3 — Danh Mục & Bộ Lọc Động (`collections`):**
   - Quản lý danh sách danh mục, sửa tiêu đề, mô tả, ảnh banner R2 và tích chọn các bộ lọc hiển thị trên trang danh mục (`Thương hiệu`, `Khoảng giá`, `Khối lượng (gr/kg)`, `Dung tích (ml)`, `Nhu cầu sức khỏe`).
4. **Phân hệ 4 — Đơn Hàng, Vận Đơn & In Phiếu (`orders`):**
   - Bộ lọc đơn hàng theo trạng thái thanh toán, trạng thái giao hàng, phương thức (`COD` / `VietQR`) và ô tìm theo mã đơn `PT2026...` hoặc số điện thoại khách.
   - Mỗi thẻ đơn hàng mở rộng hiển thị đầy đủ: Danh sách mặt hàng (ảnh, tên, phân loại, SKU, số lượng, đơn giá, nhãn `[Quà tặng]`), địa chỉ giao hàng 3 cấp (Phường/Xã, Quận/Huyện, Tỉnh/Thành), ghi chú của khách.
   - Cụm điều khiển vận đơn: Chọn trạng thái thanh toán, trạng thái giao nhận, đơn vị vận chuyển (`GHN`, `GHTK`, `Viettel Post`, `AhaMove`, `Tự giao`), **ô nhập Mã vận đơn (`tracking_code`)**, **ô nhập Ghi chú nội bộ (`admin_note`)**, nút `Lưu cập nhật` và nút `In phiếu giao hàng A5` (mở cửa sổ in chuẩn thông tin người gửi Thực Dưỡng Phúc Thọ và người nhận).
5. **Phân hệ 5 — Kho Hàng & Thẻ Kho (`inventory`):**
   - Bảng kiểm kê toàn bộ biến thể SKU, giá trị tồn kho theo giá vốn, nút điều chỉnh tồn kho (`Nhập hàng nhà cung cấp`, `Kiểm kê thừa/thiếu`, `Xuất hủy`) kèm bắt buộc nhập lý do để lưu vào `inventory_logs`.
6. **Phân hệ 6 — Khuyến Mãi & Quà Tặng (`promotions`):**
   - Tạo mã giảm giá (`PERCENT`, `FIXED_AMOUNT`, `FREE_SHIPPING`, `BUY_X_GET_Y`), chọn biến thể quà tặng thực tế từ danh sách sản phẩm, giới hạn số lượt dùng và thời hạn hiệu lực.
7. **Phân hệ 7 — Khách Hàng CRM, Leads & Đánh Giá (`crm`):**
   - 3 sub-tab: *(1) Hồ sơ khách hàng* (tổng chi tiêu, số đơn, hạng thành viên), *(2) Leads & Tư vấn* (chuyển trạng thái `Mới` $\rightarrow$ `Đã tư vấn Zalo` $\rightarrow$ `Đã chốt đơn`), *(3) Đánh giá & Hỏi đáp sản phẩm* (duyệt hiển thị, ghim lên trang chủ Khối 8 và nhập câu trả lời tư vấn thực dưỡng từ chuyên gia Phúc Thọ).
8. **Phân hệ 8 — Nội Dung CMS: Cẩm Nang, Chính Sách & Banner (`cms`):**
   - Quản lý bài viết *Cẩm Nang Sức Khỏe* (thêm/sửa tiêu đề, tóm tắt, nội dung HTML, thời gian đọc, ảnh bìa 16:9 tải lên R2).
   - Quản lý 5 trang tĩnh (*Chính sách đổi trả*, *Chính sách bảo mật*, *Chính sách vận chuyển*, *Chính sách kiểm hàng*, *Chính sách thanh toán* — đồng bộ đúng STK `BIDV 8610312888`).
   - Trình quản lý **Hero Carousel 3 Slides** (ảnh nền R2 sạch không chữ + tiêu đề HTML + mô tả + nút CTA) và **Khối Về Phúc Thọ + Ảnh giấy chứng nhận VSATTP**.
9. **Phân hệ 9 — Bộ Lập Lịch 14 Chủ Đề Động (`theme-scheduler`):**
   - Công tắc tổng `Bật / Tắt` tự động xoay vòng chủ đề (khi tắt sẽ cố định ở chủ đề mặc định `wuxing-balance` — *Quân Bình Âm Dương*).
   - Lựa chọn 3 chế độ lập lịch:
     - *Chế độ 1 (Theo chu kỳ Phút / Giờ / Ngày):* Nhập số nguyên và chọn đơn vị (`minutes`, `hours`, `days`), tính toán theo công thức xác định `Math.floor((nowMs - anchorMs) / intervalMs) % rotation_queue.length`.
     - *Chế độ 2 (Theo khung giờ sinh học trong ngày):* Sáng (`05:00–10:59`: Xuân / Hành Mộc), Trưa (`11:00–14:59`: Hạ / Hành Hỏa), Chiều (`15:00–18:59`: Thu / Hành Thổ), Tối (`19:00–04:59`: Đông / Hành Thủy).
     - *Chế độ 3 (Lịch sự kiện / Chiến dịch ưu tiên):* Đặt khoảng ngày-giờ bắt đầu và kết thúc cho dịp lễ/Tết.
   - Bảng 14 thẻ chủ đề trực quan (hiển thị bảng màu mẫu `--bg-page`, `--bg-surface`, `--color-primary`, `--color-accent`), cho phép bật/tắt từng chủ đề trong hàng đợi xoay vòng, bấm nút `Xem trước` hoặc `Áp dụng ngay`.
10. **Phân hệ 10 — Cấu Hình Cửa Hàng, VietQR, Tài Khoản Admin & Hạ Tầng (`settings`):**
    - Cấu hình thông tin thương hiệu, Hotline, Zalo, ngưỡng Freeship (`500.000₫`), thông tin ngân hàng nhận VietQR (`BIDV - 8610312888`).
    - Quản lý danh sách tài khoản quản trị viên (`Mrs.Tran`, `Mrs.Dung`, thêm nhân viên mới, đổi mật khẩu, phân quyền `owner/manager/editor/staff`) và xem bảng `Nhật ký thao tác (Audit Logs)` cùng trạng thái kết nối Cloudflare D1/KV/R2.

## 6. Đồng Bộ Toàn Diện Storefront (`https://thucduongphuctho.net/`), Mobile-First & 14 Chủ Đề Động

### 6.1. Hệ thống 14 Chủ đề Thực dưỡng (CSS Custom Properties trên `<html>`)

Khai báo đầy đủ 14 bộ biến màu trong `src/index.css` với hiệu ứng chuyển cảnh mượt `transition: background-color 1.2s ease-in-out, color 0.6s ease-in-out, border-color 1.2s ease-in-out` và đảm bảo mọi thẻ sản phẩm luôn giữ nền trắng/kem sáng để ảnh thực phẩm trung thực màu sắc:

| Nhóm chủ đề | Mã `data-theme` | Tên hiển thị | `--bg-page` | `--bg-surface` | `--color-primary` | `--color-accent` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tứ Quý** | `season-spring` | Xuân Khởi Sinh | `#F6F9F4` | `#EBF3E8` | `#2D6A4F` | `#D97736` |
| **Tứ Quý** | `season-summer` | Hạ Nắng Ấm | `#FDFBF5` | `#F9F2E2` | `#8C4A27` | `#C85A32` |
| **Tứ Quý** | `season-autumn` | Thu An Hòa | `#FAF6F0` | `#F2E9DC` | `#6B4423` | `#B85D19` |
| **Tứ Quý** | `season-winter` | Đông Ấm Áp | `#F7F5F2` | `#EDE8E1` | `#3B4252` | `#A64B2A` |
| **Tứ Đại** | `element-earth` | Đất Mẹ Vững Chãi | `#F8F5F0` | `#EFE8DC` | `#5C4033` | `#B5651D` |
| **Tứ Đại** | `element-water` | Nước Nguồn Tinh Khiết | `#F4F8FA` | `#E6F0F5` | `#1D4E68` | `#2A7B9B` |
| **Tứ Đại** | `element-wind` | Gió Lành Thư Thái | `#F5F8F7` | `#E9F0EE` | `#3D635B` | `#6B8E4E` |
| **Tứ Đại** | `element-fire` | Lửa Bếp Ấm Nồng | `#FCF7F4` | `#F7EAE2` | `#7A2E1D` | `#C84B31` |
| **Ngũ Hành** | `wuxing-balance` | Quân Bình Âm Dương (Mặc định) | `#F7F4EE` | `#ECE6DA` | `#1E4D3B` | `#C85A32` |
| **Ngũ Hành** | `wuxing-kim` | Hành Kim (Thu Liễm) | `#F8F8F6` | `#EEEEEC` | `#4A5568` | `#B7791F` |
| **Ngũ Hành** | `wuxing-moc` | Hành Mộc (Sinh Trưởng) | `#F4F8F3` | `#E6EFE4` | `#276749` | `#C05621` |
| **Ngũ Hành** | `wuxing-thuy` | Hành Thủy (Tàng Trữ) | `#F3F6F9` | `#E4EBF2` | `#234E70` | `#8C583A` |
| **Ngũ Hành** | `wuxing-hoa` | Hành Hỏa (Ấm Áp) | `#FDF6F4` | `#F8E8E3` | `#822727` | `#DD6B20` |
| **Ngũ Hành** | `wuxing-tho` | Hành Thổ (Dưỡng Tỳ) | `#FAF6EC` | `#F3EBD8` | `#744210` | `#B75E24` |

### 6.2. Cấu trúc 10 khối Trang chủ & Trải nghiệm Mobile-First

1. **Khối 1 — Top Bar & Sticky Header sạch:**
   - Top Bar hiển thị `Tư vấn thực dưỡng miễn phí: 0767.518.592 – 0858.816.070` bên trái; bên phải hiển thị `Miễn phí vận chuyển đơn từ 500.000₫` và nút `Kiểm tra đơn hàng` (`/kiem-tra-don-hang`). Tuyệt đối không có nút `Quản trị`.
   - Menu chính làm sạch hoàn toàn: `Sản Phẩm` (Mega-menu 6 danh mục chuẩn, bỏ mục lặp và bỏ khuyến mãi 30/04/2026) | `Chọn Theo Nhu Cầu` | `Combo Liệu Trình` | `Cẩm Nang Sức Khỏe` | `Về Phúc Thọ` | `Liên Hệ`.
2. **Khối 2 — Hero Carousel 3 Slides (Ảnh R2 sạch, chữ HTML sắc nét trên lớp phủ gradient).**
3. **Khối 3 — Thanh Cam Kết Niềm Tin (Trust Bar 4 cột):** *100% Thuận Tự Nhiên*, *Nguồn Gốc Minh Bạch*, *Tư Vấn Thực Dưỡng 1-1*, *Giao Nhanh & Freeship từ 500.000₫*.
4. **Khối 4 — Chọn Nhanh Theo Nhu Cầu Sức Khỏe (4 thẻ lọc trực tiếp):** *Người Mới Bắt Đầu*, *Kiểm Soát Đường Huyết & Tim Mạch*, *Thanh Lọc & Dưỡng Sinh Hằng Ngày*, *Gia Vị Ướp Ủ Tự Nhiên*.
5. **Khối 5 — Danh Mục Nguyên Liệu Cốt Lõi (3 thẻ lớn):** *Gạo Sạch Hữu Cơ*, *Gia Vị Tự Nhiên*, *Thức Uống Dưỡng Sinh*.
6. **Khối 6 — Sản Phẩm Bán Chạy & Combo Liệu Trình (Chuyển đổi 2 Tab, lưới 4 cột Desktop / 2 cột Mobile, ảnh vuông `1:1`).**
7. **Khối 7 — Về Phúc Thọ & Chứng Nhận Chất Lượng (2 cột cân đối, ảnh cửa hàng thật từ R2 `/media/homepage/about-ve-chung-toi.webp`, văn bản chuẩn mực không viết IN HOA toàn bộ, kèm huy hiệu chứng nhận VSATTP).**
8. **Khối 8 — Khách Hàng Nói Gì Về Phúc Thọ (3 thẻ đánh giá thực tế lấy từ bảng `product_reviews` có `is_featured_home = 1`).**
9. **Khối 9 — Cẩm Nang Sức Khỏe (3 bài viết mới nhất với ảnh `16:9` và thời gian đọc).**
10. **Khối 10 — Đăng Ký Nhận Thực Đơn 7 Ngày, Footer 4 Cột (bỏ icon `G+`, bỏ link `/admin`) & Sticky Bottom Bar trên Mobile (`< 640px`: `Trang chủ` | `Danh mục` | `Tư vấn Zalo` | `Giỏ hàng`, gộp nút nổi thành 1 nút bong bóng gọn ở góc phải dưới không che chữ).**

## 7. Bộ Câu Lệnh Thực Thi Tổng Hợp (Master Prompt Dán Trực Tiếp Vào Google AI Studio)

Sao chép toàn bộ nội dung trong khối dưới đây và gửi vào **Google AI Studio** kèm theo dự án hiện tại để AI Studio tự động nâng cấp toàn diện trong một lần thực thi:

```text
Hãy thực hiện nâng cấp toàn diện dự án "Thực Dưỡng Hiện Đại Phúc Thọ" (cả Backend Cloudflare Worker `worker.ts`, dev server `server.ts`, cơ sở dữ liệu D1 `migrations/`, và toàn bộ Frontend React `src/`) theo đúng 6 hạng mục bắt buộc sau:

1. XÓA SẠCH 100% TỪ KHÓA HARAVAN & HSTATIC TRÊN TOÀN BỘ DỰ ÁN:
- Đổi tên `src/types/haravan.ts` thành `src/types/commerce.ts` và cập nhật toàn bộ câu lệnh import trên tất cả các file.
- Trong `src/services/api.ts`, đổi tên `HaravanApi` thành `PhucThoApi` và đổi khóa `CART_STORAGE_KEY` thành `'phuctho_cart_v1'` (tự động migrate dữ liệu từ khóa cũ nếu có).
- Xóa trường `haravan_src` trong `src/data/catalog.ts`, `src/data/image-manifest.json`, `src/data/products-catalog.json` và xóa lệnh redirect 302 sang `https://cdn.hstatic.net/` trong `worker.ts` và `server.ts`. Toàn bộ ảnh sử dụng đường dẫn R2 `/media/*` (nếu thiếu ảnh thì trả về SVG placeholder thực dưỡng nội bộ).
- Sửa `copyright_text` trong `src/data/mockDb.ts`, `migrations/0003_seed_settings_and_articles.sql` và D1 thành `"Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền."`.
- Xóa hoàn toàn nút "Quản trị" trên Topbar (`Header.tsx`), nút "Mở trang Quản trị Haravan (/admin)" trong dropdown tài khoản khách hàng (`Header.tsx`), và liên kết "Quản trị Haravan (/admin)" ở Footer (`Footer.tsx`).
- Đổi toàn bộ tiêu đề và thông báo trong `AdminPage.tsx`, `package.json`, `metadata.json`, `wrangler.toml`, `CLOUDFLARE_BLUEPRINT.md` sang thương hiệu "Phúc Thọ Commerce Core" (`thucduongphuctho-commerce`).

2. NÂNG CẤP CƠ SỞ DỮ LIỆU D1 LÊN 19 BẢNG (`migrations/0005_phuctho_enterprise_upgrade.sql`):
- Bổ sung 6 bảng mới: `admin_users` (xác thực đa tài khoản bằng Email hoặc SĐT + PBKDF2-SHA256, phân quyền RBAC `owner | manager | editor | staff`, khởi tạo sẵn 2 tài khoản Quản lý cửa hàng Mrs.Tran `cherry05tran@gmail.com` / `0767518592` và Mrs.Dung `thucduonghiendaiphuctho@gmail.com` / `0858816070`), `admin_audit_logs`, `product_combos`, `product_reviews`, `inventory_logs`, và `site_media`.
- Mở rộng bảng `products` với `health_needs_tags`, `macrobiotic_properties_html`, `cooking_guide_html`, `origin_certification_html`, `badge_labels_json`, `cost_price`, `rating_avg`, `rating_count`.
- Mở rộng bảng `collections` với `allowed_filters_json` (ẩn bộ lọc Dung tích `volume` đối với các danh mục Gạo, Ngũ cốc, Bún phở khô, Thực phẩm ăn liền) và xóa bỏ hoàn toàn danh mục quá hạn `khuyen-mai-30-04-2026`.

3. NÂNG CẤP BACKEND `worker.ts` & `server.ts` (100% PURE WEB STANDARD API, KHÔNG DÙNG NODE.JS FS/PATH/CRYPTO):
- Nâng cấp `/api/admin/auth/login` hỗ trợ đăng nhập bằng Email hoặc Số điện thoại + Mật khẩu từ bảng `admin_users` (kèm fallback `ADMIN_PASSCODE`).
- Chuẩn hóa VietQR thật theo tài khoản ngân hàng cấu hình trong `store_settings` (mặc định: BIDV - STK `8610312888` - Chủ TK `HO KINH DOANH CUA HANG PHUC THO`, tạo URL ảnh QR chuẩn Napas `img.vietqr.io` đồng bộ với trang Chính sách thanh toán).
- Tự động hoàn tồn kho (`inventory_quantity`) và ghi thẻ kho (`inventory_logs`) khi đơn hàng chuyển sang `cancelled` hoặc `returned` trong `PATCH /api/admin/orders/:id`; tự động cập nhật `orders_count` và `total_spent` cho khách hàng khi đơn hoàn tất.
- Bổ sung đầy đủ các API quản trị cho: Dashboard Analytics (`/api/admin/analytics/overview`), Đa biến thể (`/api/admin/products/:id/variants`), Combo mua kèm (`/api/admin/products/:id/combos`), CRUD Danh mục (`/api/admin/collections`), Thẻ kho (`/api/admin/inventory/adjust`), Khách hàng CRM & Đánh giá (`/api/admin/customers`, `/api/admin/reviews`), CRUD Bài viết Cẩm nang & Trang chính sách (`/api/admin/articles`, `/api/admin/pages`), Upload ảnh R2 (`/api/admin/r2-upload`), Tra cứu đơn hàng công khai (`/api/storefront/orders/lookup`) và Bộ lập lịch 14 chủ đề động (`/api/public/theme-state`, `/api/admin/theme-config`, `/api/public/theme-stream`).

4. NÂNG CẤP GIAO DIỆN QUẢN TRỊ `/admin` (`src/pages/AdminPage.tsx`) ĐẦY ĐỦ 10 PHÂN HỆ:
- Thiết kế giao diện quản trị chuyên nghiệp gồm 10 tab: (1) Tổng quan & Báo cáo doanh thu/tồn kho, (2) Sản phẩm thực dưỡng 4 tab + Đa biến thể + Combo mua kèm + Upload ảnh R2 trực tiếp, (3) Danh mục & Cấu hình bộ lọc động, (4) Đơn hàng & Vận đơn (hiển thị chi tiết mặt hàng, ô nhập mã vận đơn `tracking_code`, ghi chú nội bộ, hoàn kho tự động và nút In phiếu giao hàng A5), (5) Kho hàng & Thẻ kho, (6) Khuyến mãi & Quà tặng, (7) Khách hàng CRM, Leads & Duyệt đánh giá/Hỏi đáp, (8) Nội dung CMS (Bài viết Cẩm nang, Trang chính sách, Hero Carousel 3 slides & Banner), (9) Bộ lập lịch xoay vòng 14 chủ đề (Tứ Quý, Tứ Đại, Âm Dương Ngũ Hành theo Phút/Giờ/Ngày, Khung giờ sinh học hoặc Lịch sự kiện), (10) Cấu hình cửa hàng, VietQR, Tài khoản Admin RBAC & Nhật ký thao tác.

5. NÂNG CẤP TOÀN DIỆN FRONTEND STOREFRONT & MOBILE-FIRST:
- Chuyển điều hướng từ Hash URL (`/#/`) sang Clean URL History API (`/collections/...`, `/products/...`, `/kiem-tra-don-hang`, `/admin`).
- Tích hợp 14 bộ Design Tokens (`data-theme` trên `<html>`) chuyển cảnh mượt `1.2s ease-in-out` và tự động đổi giao diện đúng thời điểm `next_switch_at` mà không cần tải lại trang.
- Chuẩn hóa Trang chủ 10 khối (Hero Carousel chữ HTML trên ảnh sạch, Trust Bar 4 cột, Chọn nhanh theo 4 nhu cầu sức khỏe, Danh mục cốt lõi, Tab Bán chạy & Combo, Về Phúc Thọ văn bản chuẩn mực không viết hoa toàn bộ, Đánh giá khách hàng, Cẩm nang sức khỏe, Footer sạch không còn icon G+ hay link `/admin`).
- Chuẩn hóa Trang Chi tiết sản phẩm (PDP): Preload ảnh `1:1`, thanh tiến trình nhắc Freeship đơn từ `500.000₫`, khối gợi ý mua kèm Cross-sell tích chọn nhanh, và 4 Tab nội dung thực dưỡng (chuyển thành Accordion đóng/mở dọc trên Mobile kèm Sticky Bottom Bar).
```

## 8. Checklist Nghiệm Thu Toàn Dự Án Sau Khi AI Studio Thực Thi

- [ ] Chạy lệnh `grep -ri "haravan\|hstatic" src/ worker.ts server.ts wrangler.toml package.json metadata.json` trả về **0 kết quả**.
- [ ] Giao diện khách hàng (Topbar, Header, Account Dropdown, Footer) hoàn toàn không còn bất kỳ nút hay liên kết `/admin` nào; dòng bản quyền cuối trang hiển thị đúng `Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.`.
- [ ] Trang `/admin` cho phép đăng nhập bằng Email hoặc Số điện thoại của tài khoản quản trị viên (`Mrs.Tran` và `Mrs.Dung`), hiển thị đúng tên và vai trò RBAC trên thanh tiêu đề quản trị.
- [ ] Toàn bộ 10 phân hệ trong `/admin` hoạt động đầy đủ: tải ảnh mới lên R2 hiển thị ngay, thêm nhiều biến thể quy cách cho 1 sản phẩm, sửa 4 tab nội dung thực dưỡng, nhập mã vận đơn, in phiếu giao hàng A5, hủy đơn tự động cộng trả tồn kho và ghi thẻ kho.
- [ ] Bộ lọc trang danh mục tự động ẩn mục *Dung tích (250ml/500ml/1000ml)* khi xem danh mục *Gạo Sạch Hữu Cơ* hoặc *Ngũ Cốc*, và không còn mục *Khuyến Mãi 30/04/2026* trên menu.
- [ ] Trang thanh toán hiển thị mã VietQR chuẩn Napas đồng bộ đúng tài khoản ngân hàng của Hộ Kinh Doanh Cửa Hàng Phúc Thọ, quét được trực tiếp bằng ứng dụng ngân hàng.
- [ ] Bộ lập lịch 14 chủ đề *Tứ Quý – Tứ Đại – Ngũ Hành* trong `/admin` bật/tắt và xoay vòng theo đúng chu kỳ Phút/Giờ/Ngày theo múi giờ `Asia/Ho_Chi_Minh`, tự động đổi sắc thái mượt mà trên Storefront mà không cần tải lại trang.
