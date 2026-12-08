# Kế hoạch & Hướng dẫn Tích hợp Tính năng Haravan + KiotViet vào Trang Admin (Google AI Studio)

* **Tài liệu gốc tham chiếu (Dự án nguồn — File 1):** `README_thucduong_shop.md` & `haravan-kiotviet-backend-package.md` (`thucduong-shop`).
* **Kiến trúc dự án nhận (File 2):** `README_phuctho_haravan.md` (`Thực Dưỡng Hiện Đại PHÚC THỌ` — React 19 + Vite 8 + Dual-Runtime `server.ts` Express & `worker.ts` Cloudflare Workers + D1 `thucduongphuctho-db` + KV `thucduongphuctho-kv` + R2 `thucduongphuctho-r2`).
* **AI Studio App đích:** `https://aistudio.google.com/apps/9f59b3fb-8dab-450c-9051-67c4a01f4ac8?showAssistant=true&showCode=true`

## 1. Hai Quy tắc Cốt lõi Khi Tích hợp Sang Dự án Nhận

1. **Chỉ Tích hợp Tính năng — Tuyệt đối Không Tự động Import hay Ghi đè Dữ liệu (`Feature-Only Integration, Zero Data Seed/Purge`):**
   * Dự án nhận (`file2`) đã có sẵn bộ dữ liệu chuẩn gồm 54 sản phẩm thực dưỡng (`src/data/products-catalog.json` & D1 `0004_phuctho_54_products_r2_media.sql`), cấu trúc lô tồn kho FEFO (`inventory_batches`) và kho ảnh R2.
   * **Không chạy script xóa dữ liệu (`DELETE FROM products...`)** và **không nạp đè dữ liệu sản phẩm từ dự án cũ** vào migration hay lúc khởi động server.
   * Chỉ tích hợp **công cụ, thuật toán, API và giao diện Admin** để quản trị viên chủ động sử dụng trên dữ liệu hiện có (bật/tắt Public, bật giá Liên hệ, sửa Bảng giá nhanh Pricebook, đối soát/vá dữ liệu từ Haravan hoặc đồng bộ 2 chiều với KiotViet khi cần).
2. **Hợp nhất Duy nhất 1 Mã `sku` Đồng bộ Xuyên suốt (`Single Canonical SKU`):**
   * Loại bỏ hoàn toàn sự phân mảnh nhiều cột mã hàng ở dự án cũ (tuyệt đối **không tạo thêm** các cột trùng lặp `kv_code`, `kiotviet_code`, `kiotviet_sku`).
   * Sử dụng **duy nhất 1 trường `sku` chuẩn** đã có sẵn trên bảng `products` và `product_variants` làm khóa định danh chung kết nối cả 5 phân hệ: **Storefront Website ↔ POS Bán tại quầy ↔ WMS FEFO ↔ KiotViet 2 Chiều ↔ Haravan Matcher**.
   * Khi đối soát với Haravan hoặc đồng bộ KiotViet (API / Webhook / Excel / CSV), mọi sản phẩm và biến thể đều khớp và kế thừa trực tiếp qua cột **`sku`** duy nhất này.

## 2. Ma trận Chuyển đổi Kiến trúc (`file1` Next.js $\to$ `file2` Vite + Dual-Runtime `server.ts` ↔ `worker.ts`)

| Thành phần tại Dự án Gốc (`file1`) | Cách Chuyển đổi Chuẩn sang Dự án Nhận (`file2`) |
| :--- | :--- |
| **Các cột mã hàng rời rạc (`sku`, `kv_code`, `kiotviet_code`)** | Hợp nhất về **1 cột `sku` duy nhất** trên `products`, `product_variants` và `haravan_kiotviet_map`. |
| **Migration schema (`0005_haravan_sync.sql`)** | Chuyển thành **`migrations/0012_haravan_kiotviet_features.sql`** chỉ bổ sung các cột thuộc tính tính năng còn thiếu và bảng lịch sử đồng bộ (không dùng comment `--`, không dùng CTE `WITH ... AS`, **không chứa lệnh `DELETE` hay seed dữ liệu**). |
| **`lib/haravan-import.ts` & `lib/kiotviet-import.ts`** | Chuyển thành **`src/utils/haravanKiotVietEngine.ts`** viết bằng **100% Pure Web Standard TypeScript** (không dùng `node:*`, `fs`, `path`, `Buffer`) để cả `server.ts` và `worker.ts` dùng chung. |
| **Đường dẫn ảnh `/api/media/products/{code_key}/...`** | Lưu ảnh tải về vào bucket `R2` với key `products/{sku_key}/{sku_key}-01.webp` (trong đó `sku_key = toVietSlug(sku)`) và phục vụ qua **`/media/products/{sku_key}/{sku_key}-01.webp`**. |
| **API Haravan & KiotViet (`app/api/admin/...`)** | Đăng ký đồng thời trong **`src/routes/posWmsExpressRoutes.ts`** (`server.ts`) và **`src/routes/posWmsWorkerRoutes.ts`** (`worker.ts`). |
| **Giao diện Quản lý Hàng hóa & Đồng bộ** | Nâng cấp **`src/components/admin/AdminProductsTab.tsx`** (bố cục KiotViet 2 cột, Bảng giá nhanh Pricebook, công tắc Public/Ẩn 1 chạm, nút Giá Liên hệ) và mở rộng **`src/components/admin/AdminKiotVietTab.tsx`** thành 3 Sub-tabs tính năng. |

## 3. Cấu trúc Database Migration Chỉ Thêm Tính Năng (`migrations/0012_haravan_kiotviet_features.sql`)

File migration này chỉ mở rộng thuộc tính tính năng và tạo bảng lưu trạng thái đồng bộ, giữ nguyên 100% dữ liệu sản phẩm hiện có và chỉ dùng duy nhất cột `sku`:

```sql
ALTER TABLE products ADD COLUMN haravan_product_id TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN haravan_handle TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN show_contact_price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN unit_spec TEXT NOT NULL DEFAULT '';

ALTER TABLE product_variants ADD COLUMN haravan_variant_id TEXT NOT NULL DEFAULT '';
ALTER TABLE product_variants ADD COLUMN unit_spec TEXT NOT NULL DEFAULT '';

ALTER TABLE collections ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL,
  source_url TEXT NOT NULL,
  code_key TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'image/webp',
  byte_size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_haravan_runs (
  id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL,
  hidden_product_ids_json TEXT,
  hidden_category_ids_json TEXT,
  matched_count INTEGER DEFAULT 0,
  created_count INTEGER DEFAULT 0,
  images_synced_count INTEGER DEFAULT 0,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS haravan_kiotviet_map (
  haravan_product_id TEXT PRIMARY KEY,
  haravan_slug TEXT NOT NULL,
  d1_product_id TEXT NOT NULL,
  sku TEXT NOT NULL,
  match_method TEXT NOT NULL,
  confidence REAL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_haravan_handle ON products(haravan_handle);
CREATE INDEX IF NOT EXISTS idx_products_is_public ON products(is_public);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_media_source_url ON media(source_url);
CREATE INDEX IF NOT EXISTS idx_media_code_key ON media(code_key);
CREATE INDEX IF NOT EXISTS idx_haravan_kv_map_slug ON haravan_kiotviet_map(haravan_slug);
CREATE INDEX IF NOT EXISTS idx_haravan_kv_map_sku ON haravan_kiotviet_map(sku);
```

## 4. Đặc tả Engine Thuần TypeScript Với 1 SKU Duy Nhất (`src/utils/haravanKiotVietEngine.ts`)

### 4.1. Chuẩn hóa Tên & Chốt chặn Quy cách Trọng lượng
* **`normalizeHaravanMatchName(input)`:**
  * Chuyển chữ thường, tách dấu NFD (`\u0300-\u036f`), đổi `đ` $\to$ `d`.
  * Chuẩn hóa đơn vị đo lường về một chuẩn duy nhất:
    * `0,5kg` / `0.5 kg` / `500 gr` / `500gram` $\to$ `500g`
    * `1000g` / `1000gr` / `1 kg` / `1,0kg` $\to$ `1kg`
    * `60 gói` / `60 goi` $\to$ `60goi`
* **`extractWeightOrSpecTokens(input, fallbackWeightGrams)` & `areProductSpecsCompatible(nameA, nameB, weightA, weightB)`:**
  * Trích xuất token quy cách đóng gói (`110g`, `200g`, `250g`, `450g`, `500g`, `1kg`, `60goi`, `500ml`...).
  * Chặn tuyệt đối việc ghép nhầm 2 sản phẩm cùng tên nhưng khác quy cách trọng lượng (`110g` $\ne$ `450g`, `200g` $\ne$ `450g` $\ne$ `1kg`).

### 4.2. Thuật toán Đối sánh 4 Tầng Bảo toàn 1 Mã `sku` (`matchHaravanProductToD1`)
Hàm `matchHaravanProductToD1(item, candidates, savedMapOverride)` ưu tiên sắp xếp `candidates` đang `is_public = 1` lên đầu và trả về **duy nhất 1 mã `sku` chuẩn** (`inheritedSku = candidate.sku`):
* **Tier 0 (`manual_override` / `saved_map`, confidence `1.0`):** Khớp theo `manual_d1_product_id` do Admin chọn trực tiếp từ dropdown trên bảng đối soát hoặc đã lưu trong `haravan_kiotviet_map`.
* **Tier 1 (`sku_or_slug_exact`, confidence `1.0`):** Khớp chính xác theo `item.sku === candidate.sku` hoặc `item.handle === candidate.handle` hoặc `item.handle === candidate.haravan_handle`.
* **Tier 2 (`normalized_name`, confidence `0.95`):** Khớp chính xác `normalizeHaravanMatchName(item.name) === normalizeHaravanMatchName(candidate.name)` **VÀ** `areProductSpecsCompatible(...) === true`.
* **Tier 3 (`token_jaccard`, confidence `>= 0.72`):** Độ tương đồng tập từ khóa Jaccard $\ge 0.72$ (ưu tiên Dice cao hơn khi hòa) **VÀ** bắt buộc `areProductSpecsCompatible(...) === true`.
* **Fallback (`unmatched`, confidence `0`):** Giữ `item.sku` từ file nếu có, hoặc sinh mã `HRV-{SLUG}` nếu trống.

### 4.3. Đặt tên Ảnh R2 Theo Mã `sku` Duy Nhất (`buildR2CodeKey` & `buildR2ProductImageKey`)
* `buildR2CodeKey(sku, slug)`:
  * Lấy `toVietSlug(sku)` làm `code_key` nếu `sku` hợp lệ (không rỗng và không bắt đầu bằng `HRV-`); ngược lại dùng `toVietSlug(slug)`.
* `buildR2ProductImageKey(codeKey, index1Based, ext = 'webp')`:
  * Đường dẫn R2 key: `products/{code_key}/{code_key}-01.webp`.
  * Đường dẫn hiển thị trên Storefront: `/media/products/{code_key}/{code_key}-01.webp`.

## 5. Đặc tả API Tính năng Trên Dual-Runtime (`server.ts` & `worker.ts`)

Mọi API dưới đây là công cụ phục vụ thao tác của Admin (chỉ chạy khi Admin bấm nút kích hoạt), đăng ký đồng thời trong `src/routes/posWmsExpressRoutes.ts` và `src/routes/posWmsWorkerRoutes.ts`:

1. **Nhóm Quản lý Hàng hóa Chuẩn KiotViet & Bảng giá nhanh (Pricebook):**
   * `PATCH /api/admin/products/:id/quick-toggle`:
     * Bật/tắt 1 chạm `is_public` (`🌐 Đang Public` $\leftrightarrow$ `🙈 Chưa Public`).
     * Bật/tắt 1 chạm `show_contact_price` (`📞 Hiện "Liên hệ" ngoài Web` — ẩn giá ngoài Storefront thành nút Liên hệ tư vấn nhưng giữ nguyên `price` và `cost_price` trong Admin, POS và báo cáo).
     * Cập nhật nhanh `sku`, `price`, `compare_at_price`, `cost_price` ngay trên lưới Bảng giá nhanh (Pricebook).
   * `POST /api/admin/products/bulk-visibility`: Chuyển trạng thái `is_public` hoặc `show_contact_price` hàng loạt cho các sản phẩm được tích chọn.
   * `GET /api/admin/products/export-public-json`: Xuất file JSON snapshot các sản phẩm đang `is_public = 1` kèm mã `sku` chuẩn.

2. **Nhóm Công cụ Đồng bộ KiotViet 2 Chiều & Excel/CSV Theo `sku` Duy Nhất:**
   * **OAuth2 & Webhook (`src/utils/posWmsKiotViet.ts`):**
     * Đẩy đơn hàng Web/POS sang KiotViet (`pushOrderToKiotViet`) sử dụng trực tiếp cột `sku` của sản phẩm/biến thể.
     * Đồng bộ tồn kho & giá vốn từ KiotViet về Web (`syncInventoryFromKiotViet`) và Webhook real-time (`POST /api/webhooks/kiotviet` xác thực HMAC-SHA256 fail-closed) khớp trực tiếp qua `WHERE sku = ?`, tự động cập nhật tồn kho vào lô FEFO (`inventory_batches`) và ghi thẻ kho `inventory_logs`.
   * **Công cụ Đọc File Excel/CSV KiotViet (`POST /api/admin/kiotviet/import`):**
     * Chỉ thực thi khi Admin chủ động tải file lên:
       * `mode = "preview"`: Đối chiếu các dòng trong file với bảng `products`/`product_variants` qua cột **`sku`** (hoặc tên chuẩn hóa), báo cáo số lượng khớp cập nhật giá/tồn kho, số lượng mã mới, số dòng dịch vụ bỏ qua.
       * `mode = "apply"`: Cập nhật giá bán, giá vốn, tồn kho FEFO cho các mã **`sku`** được Admin xác nhận.
   * **Xuất CSV Đơn hàng Chuẩn KiotViet (`GET /api/admin/orders/export-kiotviet`):** Xuất đơn hàng kèm cột mã hàng `sku`.

3. **Nhóm Công cụ Đối soát & Đồng bộ Haravan 1 Chiều (`POST /api/admin/import/haravan`):**
   * Chỉ thực thi khi Admin chủ động tải file CSV/JSON lên để vá ảnh/mô tả hoặc đối soát:
     * `action: "dry-run"`: Chạy `matchHaravanProductToD1`, hiển thị bảng đối soát ghép từng sản phẩm với mã **`sku`** hiện có trên D1, kèm danh sách `candidates` để Admin chọn tay (Tier 0) nếu muốn.
     * `action: "start-cutover"`: Chụp snapshot `hidden_product_ids_json` và `hidden_category_ids_json` vào `sync_haravan_runs` trước khi chạy chế độ `one_way_cutover`.
     * `action: "import-batch"`: Xử lý theo lô 5 sản phẩm/request, bảo toàn 100% mã **`sku`** trên D1, tải ảnh về R2 theo key `products/{sku_key}/{sku_key}-01.webp` (idempotent qua bảng `media`) và lưu ánh xạ vào `haravan_kiotviet_map`.
     * `action: "rollback-cutover"`: Khôi phục nguyên trạng trạng thái `is_public` từ snapshot trong 1 cú nhấp chuột.

## 6. Bộ Master Prompt Copy-Paste Trực tiếp Cho Google AI Studio

Mở dự án nhận trên Google AI Studio:
`https://aistudio.google.com/apps/9f59b3fb-8dab-450c-9051-67c4a01f4ac8?showAssistant=true&showCode=true`

Đính kèm file `.md` này vào khung chat Assistant của AI Studio và dán **Prompt Tổng** dưới đây:

```text
Hãy đọc kỹ file thiết kế đính kèm và tích hợp trọn bộ TÍNH NĂNG "Quản lý Hàng hóa Chuẩn KiotViet (Pricebook, Public/Ẩn 1 chạm, Giá Liên hệ) + Cầu nối KiotViet 2 Chiều (OAuth2 API, Webhook HMAC-SHA256, Công cụ Đọc/Xuất Excel & CSV) + Công cụ Đối soát & Đồng bộ Haravan 1 Chiều" vào trang Admin của dự án này.

BẮT BUỘC TUÂN THỦ 6 QUY TẮC KIẾN TRÚC:
1. CHỈ TÍCH HỢP TÍNH NĂNG, KHÔNG IMPORT HAY XÓA DỮ LIỆU HIỆN CÓ: Giữ nguyên 100% dữ liệu 54 sản phẩm, danh mục, lô tồn kho FEFO và ảnh R2 đang có của dự án. Tuyệt đối KHÔNG viết script xóa sản phẩm (`DELETE FROM products...`) và KHÔNG seed/import đè dữ liệu sản phẩm vào migration hay khi khởi động app. Mọi công cụ import/sync chỉ chạy khi Admin chủ động thao tác trên giao diện.
2. GIỮ LẠI DUY NHẤT 1 MÃ `sku` ĐỒNG BỘ XUYÊN SUỐT: Không tạo thêm các cột mã hàng dư thừa (`kv_code`, `kiotviet_code`, `kiotviet_sku`). Sử dụng duy nhất cột `sku` chuẩn trên bảng `products`, `product_variants` và `haravan_kiotviet_map` làm khóa định danh chung kết nối Website Storefront <-> POS <-> WMS FEFO <-> KiotViet <-> Haravan.
3. 100% Deterministic (Zero-LLM Runtime): Toàn bộ parser CSV/JSON/Excel, chuẩn hóa đơn vị (`0,5kg`/`500 gr` -> `500g`, `1000g`/`1 kg` -> `1kg`, `60 gói` -> `60goi`), chốt chặn quy cách trọng lượng (`areProductSpecsCompatible`: không ghép nhầm `110g` với `450g`, hay `200g` với `450g`/`1kg`), và 4-Tier Matcher đều viết bằng Pure TypeScript, không gọi LLM/AI API.
4. Dual-Runtime Parity (`server.ts` <-> `worker.ts`): Viết toàn bộ hàm xử lý trong `src/utils/haravanKiotVietEngine.ts` bằng 100% Pure Web Standard APIs (không import `node:*`, `fs`, `path`, `Buffer`). Mọi API mới phải hoạt động giống hệt nhau trên cả `src/routes/posWmsExpressRoutes.ts` và `src/routes/posWmsWorkerRoutes.ts`.
5. Self-Hosted Media Only (`/media/*` + Cloudflare R2): Khi Admin dùng tính năng Mirror ảnh, lưu ảnh vào bucket R2 theo chuẩn mã `sku` duy nhất: `products/{sku_key}/{sku_key}-01.webp` (với `sku_key = toVietSlug(sku)`) và phục vụ qua `/media/products/{sku_key}/{sku_key}-01.webp`.
6. No Blocking Browser Dialogs & D1 SQL Safety: Không dùng `window.alert`, `window.confirm`, `window.open` (dùng inline modal trong React). Trong file SQL migration D1 không dùng comment `--` và không dùng `WITH ... AS` CTE.

CÁC HẠNG MỤC CẦN TRIỂN KHAI:
1. Tạo `migrations/0012_haravan_kiotviet_features.sql` (không comment `--`, không CTE, không xóa/ghi đè dữ liệu):
   - Mở rộng bảng `products` (`haravan_product_id`, `haravan_handle`, `show_contact_price`, `is_public`, `unit_spec`), `product_variants` (`haravan_variant_id`, `unit_spec`), `collections` (`is_public`).
   - Tạo 3 bảng tính năng `media`, `sync_haravan_runs`, `haravan_kiotviet_map` (dùng cột `sku` duy nhất) và các chỉ mục.
2. Tạo `src/utils/haravanKiotVietEngine.ts`:
   - `normalizeHaravanMatchName`, `extractWeightOrSpecTokens`, `areProductSpecsCompatible`.
   - `matchHaravanProductToD1(item, candidates, savedMapOverride)` đối sánh 4 tầng (Tier 0 chọn tay qua dropdown, Tier 1 khớp chính xác `sku` hoặc `handle` 100%, Tier 2 khớp tên chuẩn hóa + quy cách 95%, Tier 3 Token Jaccard >= 0.72 + khớp quy cách) và kế thừa duy nhất mã `sku` chuẩn.
   - `parseHaravanCsvToProducts` & `parseHaravanPayload`, `buildR2CodeKey(sku, slug)`, `buildR2ProductImageKey`, và `parseKiotVietImportRows` (đối soát theo cột `sku` duy nhất).
3. Triển khai các API endpoints đồng thời trên `src/routes/posWmsExpressRoutes.ts`, `src/routes/posWmsWorkerRoutes.ts` và `src/services/api.ts`:
   - `PATCH /api/admin/products/:id/quick-toggle` (bật/tắt 1 chạm `is_public`, `show_contact_price`, sửa nhanh `sku`, `price`, `compare_at_price`, `cost_price` trên Bảng giá nhanh Pricebook).
   - `POST /api/admin/products/bulk-visibility` & `GET /api/admin/products/export-public-json`.
   - `POST /api/admin/kiotviet/import` (`mode: "preview" | "apply"` khớp theo cột `sku` duy nhất, cập nhật giá & lô tồn kho FEFO `inventory_batches`) & `GET /api/admin/orders/export-kiotviet`.
   - `POST /api/admin/import/haravan` (`dry-run`, `start-cutover`, `import-batch` 5 SP/request, `rollback-cutover` bảo toàn mã `sku` duy nhất).
   - Cập nhật API Storefront ẩn sản phẩm có `is_public = 0` và hiển thị nút "Liên hệ tư vấn" ngoài Web khi `show_contact_price = 1` (nhưng giữ nguyên giá bán/giá vốn trong Admin & POS).
4. Nâng cấp `src/components/admin/AdminProductsTab.tsx`:
   - Bố cục 2 cột chuẩn KiotViet với thanh lọc trái đóng/mở (`⇤ Ẩn bộ lọc`), chuyển đổi giữa `📦 Danh sách hàng hóa` và `💰 Bảng giá nhanh (Pricebook)` (sửa trực tiếp `sku`, Giá vốn, Giá bán, Giá gốc gạch ngang ngay trên dòng).
   - Công tắc 1 chạm `🌐 Đang Public` <-> `🙈 Chưa Public`, công tắc `📞 Hiện "Liên hệ" ngoài Web (Giữ giá Backend/POS)`, thanh thao tác hàng loạt khi tích chọn nhiều dòng, và nút `📥 Xuất JSON Public`.
5. Nâng cấp `src/components/admin/AdminKiotVietTab.tsx` thành 3 Sub-tabs tính năng (tất cả đều đồng bộ qua 1 trường `sku` duy nhất):
   - Sub-tab 1: Cầu nối KiotViet 2 Chiều (OAuth2 API, Đẩy đơn hàng, Đồng bộ tồn kho & giá vốn theo `sku`, Webhook HMAC-SHA256, Retry Queue / Dead-Letter).
   - Sub-tab 2: Công cụ Đọc/Xuất Excel & CSV KiotViet (Giao diện 2 bước `Preview` -> `Apply` theo `sku` và nút Xuất CSV đơn hàng chuẩn KiotViet).
   - Sub-tab 3: Công cụ Đối soát & Đồng bộ Haravan 1 Chiều (Giao diện 3 bước: Upload file & Dry-Run đối soát theo `sku` -> Bảng đối soát 4 tầng cho phép đổi ghép cặp `sku` thủ công qua dropdown + chọn chế độ `patch_missing` / `upsert_all` / `one_way_cutover` -> Tiến trình chạy batch 5 SP/request & nút `⏪ Rollback 1 chạm`).
6. Chạy `npm run lint` và `npm run build` đảm bảo 0 lỗi TypeScript.
```