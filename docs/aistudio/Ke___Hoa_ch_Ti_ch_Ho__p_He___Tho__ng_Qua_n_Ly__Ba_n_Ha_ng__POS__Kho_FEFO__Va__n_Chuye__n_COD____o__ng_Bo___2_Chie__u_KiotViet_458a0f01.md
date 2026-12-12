# Thực Dưỡng Hiện Đại PHÚC THỌ — Kế Hoạch Tích Hợp Hệ Thống Quản Lý Bán Hàng (POS, Kho FEFO, Vận Chuyển/COD & Đồng Bộ 2 Chiều KiotViet)

> **Tài liệu triển khai tích hợp (Integration Plan)**
> Hệ thống đích: `https://thucduongphuctho.net` · Cổng quản trị: `https://thucduongphuctho.net/admin`
> Pháp nhân: **Hộ Kinh Doanh Cửa Hàng Phúc Thọ** · GPKD: `089185004882` · Zalo/Hotline: `0767.518.592 - 0858.816.070`

---

## Phần 1: Tóm Tắt Phạm Vi & Nguyên Tắc Bất Biến

### 1.1. Mục tiêu nâng cấp
Nâng cấp nền tảng quản trị bán hàng hiện tại của **Thực Dưỡng Hiện Đại PHÚC THỌ** (đang vận hành trên kiến trúc Dual-Runtime Node/Express + Cloudflare Workers, D1, KV, R2, React 19 + TypeScript + Tailwind v4 với cổng Admin 10 phân hệ) thành hệ thống quản lý bán hàng chuyên nghiệp toàn diện cho đặc thù thực dưỡng, gạo lứt, ngũ cốc, đậu hạt, gia vị tự nhiên và thực phẩm dưỡng sinh:
1. **POS tại quầy:** Lên đơn nhanh cho khách lẻ/khách định kỳ/CTV, tìm kiếm & quét mã vạch/SKU, giữ đơn chờ (`F2`), áp dụng ưu đãi/combo, thanh toán đa hình thức (Tiền mặt, Chuyển khoản/VietQR BIDV `970418 / 8610312888`, Công nợ, hoặc thanh toán kết hợp), trừ tồn theo FEFO và in phiếu/hóa đơn quầy.
2. **Quản lý kho & Nhập kho nâng cao (WMS FEFO):** Quản lý chi nhánh/kho, phân tách **Tồn thực tế (`on_hand`) / Tồn giữ chỗ (`reserved`) / Tồn khả dụng (`available`)**, lập **Phiếu nhập kho (GRN)** có cập nhật giá vốn bình quân gia quyền & số lô/hạn sử dụng (**FEFO** — First-Expired, First-Out), phiếu xuất hủy/chuyển kho/kiểm kê, cùng **Import/Export Excel/CSV** có bước xem trước & báo lỗi từng dòng trước khi lưu.
3. **Đơn vị vận chuyển & Đối soát COD:** Tạo vận đơn trực tiếp từ đơn hàng/POS, tính phí theo địa chỉ/khối lượng/ngưỡng miễn phí vận chuyển (`>= 500.000₫`), in nhãn giao hàng, nhận webhook cập nhật hành trình theo thời gian thực và đối soát tiền thu hộ **COD** theo hãng vận chuyển.
4. **Đồng bộ 2 chiều & Import/Export dữ liệu với KiotViet:** Kết nối KiotViet Public API (OAuth 2.0 `client_credentials` + `Retailer`) và Webhook hai chiều, chống trùng lặp (`external_code`, `idempotency_key`), chặn vòng lặp đồng bộ vô hạn (`source` flag), có hàng đợi chạy lại (`retry` + `dead_letter`) và giao diện giám sát/xử lý lỗi.

### 1.2. Các nguyên tắc bất biến bắt buộc tuân thủ
Mọi hạng mục trong bản kế hoạch phải giữ nguyên 4 nguyên tắc bất biến của dự án:
1. **100% Deterministic (Zero-LLM Runtime):** Toàn bộ logic tính giá, chiết khấu, phí ship, trừ tồn FEFO, đối soát COD, kiểm tra file import và đồng bộ KiotViet phải thuần định thức (TypeScript rõ ràng). Không gọi LLM/AI API vào luồng nghiệp vụ hoặc giao dịch.
2. **Dual-Runtime Parity (`server.ts` ↔ `worker.ts`):** Mọi API route, payload, mã trạng thái, kiểm tra quyền và xử lý lỗi thêm mới phải được triển khai tương đương trên cả `server.ts` (Express local/preview cổng `3000`) và `worker.ts` (Cloudflare Workers thuần Web Standard, không `node:*`, `fs`, `path`, `Buffer`).
3. **Self-Hosted Media Only:** Toàn bộ ảnh sản phẩm, chứng từ nhập/xuất, biên lai đối soát hoặc tài nguyên trực quan đều đi qua Cloudflare R2 / tài sản nội bộ qua `/media/*`, không phụ thuộc CDN thương mại điện tử bên ngoài.
4. **No Blocking Browser Dialogs:** Tuyệt đối không sử dụng `window.alert`, `window.confirm`, `window.open`. Mọi xác nhận xóa/hủy/chạy lại job, thông báo lỗi hoặc mở hóa đơn/nhãn/liên kết đều dùng state/modal/inline UI và thẻ `<a href="..." target="_blank" rel="noopener noreferrer">`.

---

## Phần 2: Kiến Trúc Mở Rộng & Thiết Kế Dữ Liệu

### 2.1. Sơ đồ kiến trúc tổng thể (Target Architecture)

```text
[Khách hàng / Nhân viên quầy / Thủ kho / Admin]
        │
        ├── Storefront & Admin SPA (React 19 + TS + Tailwind v4)
        │        │
        ▼        ▼
[API Gateway / Router: server.ts (Express)  <==Parity==>  worker.ts (Cloudflare Workers)]
        │                                                       │
        ├── D1 Database (19 bảng hiện có + migration 0011+ mới) ──┤
        ├── KV Namespace (Session + Token cache + Webhook dedup)  ├── (D1 fallback khi local/miss)
        ├── R2 Bucket (/media/* cho ảnh SP, chứng từ, nhãn/file)   │
        │                                                       │
        ├──▶ [Shipping Carriers / Gateway] (Tạo đơn, Webhook, COD)
        └──▶ [KiotViet Public API & Webhooks] (OAuth2, Sync 2 chiều, Queue Retry/DLQ)
```

### 2.2. Thiết kế Migration D1 mới (`migrations/0011_pos_wms_shipping_kiotviet.sql`)
Bổ sung các bảng sau để mở rộng 19 bảng hiện có mà vẫn giữ nguyên tương thích ngược với `products`, `product_variants`, `orders`, `order_items`, `inventory_logs`, `customers`, `admin_users`, `admin_audit_logs`:

* **`warehouses`:** Quản lý chi nhánh/kho (`id`, `code`, `name`, `address`, `phone`, `kiotviet_branch_id`, `is_default`, `status`, `created_at`).
* **`inventory_batches`:** Quản lý tồn theo từng lô & hạn sử dụng (`id`, `warehouse_id`, `product_id`, `variant_id`, `batch_code`, `manufactured_date`, `expiry_date`, `unit_cost`, `on_hand_qty`, `reserved_qty`, `created_at`, `updated_at`) với ràng buộc duy nhất `(warehouse_id, product_id, variant_id, batch_code)`. Tồn khả dụng tính nhất quán bằng `MAX(0, on_hand_qty - reserved_qty)`.
* **`stock_documents` & `stock_document_items`:** Quản lý phiếu **Nhập kho (GRN)**, **Xuất kho / Xuất hủy**, **Chuyển kho**, và **Kiểm kê** (`doc_code`, `doc_type`, `warehouse_id`, `target_warehouse_id`, `supplier_name`, `status`, `total_amount`, `note`, `created_by`, `approved_by`, `created_at`). Chi tiết dòng hàng lưu `product_id`, `variant_id`, `batch_code`, `manufactured_date`, `expiry_date`, `qty`, `unit_cost`, `line_total`.
* **`pos_held_carts`:** Lưu các đơn chờ thanh toán tại quầy (`id`, `tab_label`, `warehouse_id`, `customer_id`, `items_json`, `note`, `created_by`, `created_at`, `updated_at`).
* **`customer_debt_ledger`:** Nhật ký công nợ & thu/trả công nợ khách hàng/CTV (`id`, `customer_id`, `order_id`, `entry_type`, `amount_delta`, `balance_after`, `payment_method`, `note`, `created_by`, `created_at`).
* **`shipments` & `cod_reconciliation_items`:** Quản lý vận đơn (`order_id`, `carrier_code`, `tracking_code`, `service_name`, `shipping_status`, `cod_amount`, `carrier_fee`, `weight_grams`, `label_url`, `raw_payload_json`, `updated_at`) và phiên/dòng đối soát COD (`reconciliation_code`, `carrier_code`, `reconciled_date`, `expected_cod`, `received_cod`, `fee_deducted`, `status`, `note`).
* **`kv_sync_config`, `kv_entity_mappings`, `kv_sync_jobs`, `kv_webhook_events`:**
  * `kv_sync_config`: Lưu cấu hình bật/tắt đồng bộ 2 chiều từng thực thể (`product`, `inventory`, `order`, `invoice`, `customer`), nguồn ưu tiên tồn kho (`system` hoặc `kiotviet`), khoảng thời gian polling bù.
  * `kv_entity_mappings`: Ánh xạ ID nội bộ (`entity_type`, `local_id`, `sku`) với ID KiotViet (`kv_id`, `kv_code`, `last_synced_at`).
  * `kv_sync_jobs`: Hàng đợi đồng bộ hai chiều (`direction`: `outbound_to_kv` | `inbound_from_kv`, `entity_type`, `local_id`, `external_code`, `idempotency_key` unique, `status`: `pending` | `processing` | `success` | `failed` | `dead_letter`, `retry_count`, `max_retries`, `next_run_at`, `last_error`, `payload_json`, `created_at`, `updated_at`).
  * `kv_webhook_events`: Lưu sự kiện webhook nhận từ KiotViet để truy vết và chống xử lý trùng (`event_key` unique, `event_type`, `signature_valid`, `processed_status`, `payload_json`, `received_at`).
* **Cập nhật cột bổ sung trên bảng hiện có (thông qua migration):**
  * `orders`: Thêm `channel` (`pos` | `web` | `kiotviet`), `warehouse_id`, `external_code` (unique khi có giá trị), `paid_amount`, `debt_amount`, `kiotviet_order_id`, `kiotviet_invoice_id`, `sync_source`.
  * `customers`: Thêm `debt_balance`, `customer_group` (`retail` | `macrobiotic_regular` | `ctv_agent`), `kiotviet_customer_id`.

### 2.3. Hợp đồng API mới (Bắt buộc đồng bộ giữa `server.ts` & `worker.ts`)
* **POS & Công nợ:**
  * `GET /api/admin/pos/bootstrap` — Lấy danh mục, sản phẩm kèm tồn khả dụng & danh sách lô FEFO theo kho, khách hàng, đơn chờ (`pos_held_carts`).
  * `GET/POST/DELETE /api/admin/pos/held-carts` — Lưu/khôi phục/xóa đơn chờ quầy.
  * `POST /api/admin/pos/checkout` — Tạo đơn POS, trừ tồn theo FEFO, ghi nhận thanh toán (tiền mặt/VietQR/công nợ/kết hợp), cập nhật công nợ nếu có, sinh `external_code` và đẩy job đồng bộ KiotViet.
  * `POST /api/admin/customers/:id/debt-payment` — Ghi nhận khách/CTV thanh toán công nợ.
* **Kho & Nhập kho FEFO + Import/Export:**
  * `GET /api/admin/wms/batches` — Danh sách lô & hạn sử dụng (lọc theo kho, sản phẩm, cảnh báo sắp hết hạn).
  * `GET/POST /api/admin/wms/documents` — Danh sách và lập phiếu nhập kho (GRN), xuất kho/xuất hủy, chuyển kho, kiểm kê (tính lại giá vốn bình quân gia quyền khi nhập kho, cập nhật `inventory_batches` và `inventory_logs`).
  * `POST /api/admin/wms/documents/:id/approve` — Duyệt phiếu nháp (nếu lập phiếu ở trạng thái nháp).
  * `POST /api/admin/wms/import/preview` & `POST /api/admin/wms/import/commit` — Kiểm tra từng dòng file CSV/JSON trước khi ghi, trả về danh sách dòng hợp lệ/lỗi; chỉ ghi khi xác nhận.
  * `GET /api/admin/wms/export` — Xuất dữ liệu tồn kho/lô HSD/nhập-xuất-tồn/sổ công nợ (CSV/JSON).
* **Vận chuyển & Đối soát COD:**
  * `GET/POST /api/admin/shipments` — Danh sách vận đơn và tạo vận đơn cho đơn hàng.
  * `PATCH /api/admin/shipments/:id/status` — Cập nhật trạng thái giao hàng/hoàn hàng.
  * `POST /api/webhooks/shipping/:carrier` — Nhận webhook hành trình & COD từ hãng vận chuyển (xác thực token/chữ ký, chống lặp).
  * `GET/POST /api/admin/cod-reconciliations` — Tạo và chốt phiên đối soát tiền thu hộ COD.
* **Đồng bộ 2 chiều KiotViet:**
  * `GET/PUT /api/admin/kiotviet/config` — Đọc/cập nhật cấu hình đồng bộ 2 chiều.
  * `POST /api/admin/kiotviet/sync/trigger` — Kích hoạt đồng bộ thủ công theo thực thể (`product`, `inventory`, `order`, `customer`).
  * `GET /api/admin/kiotviet/jobs` & `POST /api/admin/kiotviet/jobs/:id/retry` — Xem danh sách job (`pending`/`failed`/`dead_letter`), xem lỗi chi tiết và chạy lại job.
  * `POST /api/webhooks/kiotviet` — Nhận webhook từ KiotViet, kiểm tra chữ ký HMAC-SHA256, sinh `idempotency_key`, đẩy vào `kv_sync_jobs` (`inbound_from_kv`).

### 2.4. Phân quyền RBAC mở rộng (`src/data/adminUsers.ts`)
Mở rộng ma trận quyền hiện có (`superadmin`, `owner`, `manager`, `admin`, `editor`, `staff`) theo nguyên tắc tối thiểu đặc quyền:
* **`staff` (Nhân viên quầy / kho):** Sử dụng POS tại quầy, tạo đơn chờ, xem tồn kho & lô FEFO, lập phiếu nhập/xuất nháp (không xóa dữ liệu hệ thống hay đổi cấu hình KiotViet/RBAC).
* **`editor` (Biên tập / vận hành nội dung):** Giữ quyền PIM/CMS/Media hiện có; quyền POS/Kho/KiotViet ở chế độ chỉ xem nếu được cấp.
* **`manager` & `admin`:** Quản lý POS, duyệt phiếu nhập/xuất/kiểm kê, quản lý vận đơn & đối soát COD, xem & chạy lại job đồng bộ KiotViet, xử lý công nợ.
* **`superadmin` & `owner`:** Toàn quyền bao gồm cấu hình kết nối KiotViet, quản lý người dùng/RBAC và xem toàn bộ nhật ký kiểm toán (`admin_audit_logs`).

---

## Phần 3: Đặc Tả Chi Tiết Từng Phân Hệ & Luồng Tích Hợp

### 3.1. Phân hệ POS tại quầy
* **Bố cục 3 cột trực quan:**
  * *Cột trái (Catalog & Tìm kiếm):* Ô tìm kiếm theo mã vạch/SKU/tên (tự focus, hỗ trợ máy quét mã vạch), lọc nhóm hàng thực dưỡng, lọc nhanh *Hàng sắp hết hạn (FEFO)*, hiển thị giá bán và tồn khả dụng tại quầy.
  * *Cột giữa (Giỏ hàng POS & Lô FEFO):* Danh sách mặt hàng, chỉnh số lượng, chọn lô hàng (mặc định tự động phân bổ theo **FEFO** — ưu tiên lô có `expiry_date` sớm nhất còn hạn và còn tồn khả dụng), chiết khấu dòng, nút **Giữ đơn chờ (`F2`)** và thanh chuyển tab đơn chờ.
  * *Cột phải (Khách hàng, Thanh toán & Chốt đơn):* Tìm khách qua số điện thoại/tên (mặc định *Khách lẻ*), hiển thị nhóm khách & công nợ hiện có; tính tổng tiền, giảm giá, phí vận chuyển; chọn hình thức thanh toán (*Tiền mặt* kèm gợi ý mệnh giá & tiền thối, *Chuyển khoản / VietQR BIDV `970418 / 8610312888`*, *Ghi công nợ*, hoặc *Thanh toán kết hợp*); nút **Chốt đơn & In phiếu (`F9`)** và **Chốt đơn & Tạo vận đơn**.
* **Luồng trừ tồn & chống trùng lặp:** Khi bấm chốt đơn, kiểm tra tồn khả dụng của từng dòng; nếu thiếu tồn, trả về thông báo rõ ràng ngay trên giao diện POS. Khi hợp lệ, thực hiện trừ tồn lô theo FEFO, ghi `inventory_logs`, tạo bản ghi `orders` với `channel = 'pos'` và `external_code = 'POS-<timestamp>-<rand>'`, ghi `customer_debt_ledger` nếu có công nợ, và xếp job `outbound_to_kv` vào `kv_sync_jobs`.

### 3.2. Phân hệ Quản lý kho, Nhập kho FEFO & Import/Export
* **Phiếu nhập kho (GRN) & Giá vốn bình quân gia quyền:**
  * Khi nhập kho mặt hàng có `qty_in > 0` và `unit_cost >= 0`, tính giá vốn mới:
    $$\text{cost\_new} = \frac{(\text{on\_hand\_old} \times \text{cost\_old}) + (\text{qty\_in} \times \text{unit\_cost})}{\text{on\_hand\_old} + \text{qty\_in}}$$
    (nếu tổng tồn sau nhập bằng `0`, giữ `unit_cost` của lô mới nhất).
  * Bắt buộc ghi nhận `batch_code` và `expiry_date` cho nhóm hàng thực dưỡng có theo dõi hạn dùng (gạo lứt, ngũ cốc, bột, gia vị, đồ ăn liền).
* **Kiểm kê & Xuất hủy:** Tạo phiếu kiểm kê nhập số lượng thực đếm, tự tính chênh lệch (`actual_qty - on_hand_qty`), sinh bút toán điều chỉnh vào `inventory_batches` và `inventory_logs`, đồng thời đồng bộ chênh lệch tồn sang KiotViet theo cấu hình.
* **Import / Export file có kiểm tra lỗi trước khi lưu:**
  * *Import (CSV / JSON chuẩn hóa):* Đọc toàn bộ file ở client/server trước khi ghi DB; kiểm tra từng dòng (mã SKU tồn tại, số lượng hợp lệ, định dạng ngày `YYYY-MM-DD`, giá trị âm/bất thường). Hiển thị bảng xem trước tách riêng **Dòng hợp lệ** và **Dòng lỗi** kèm lý do từng dòng. Người dùng chỉ bấm **Xác nhận nhập dữ liệu hợp lệ** sau khi rà soát.
  * *Export:* Xuất báo cáo tồn kho theo lô/HSD, sổ nhập-xuất-tồn, danh sách đơn/công nợ và đối soát COD.

### 3.3. Phân hệ Đơn vị vận chuyển & Đối soát COD
* **Tạo vận đơn & Phí ship:** Áp dụng quy tắc sẵn có của hệ thống (ví dụ miễn phí vận chuyển khi `subtotal >= 500.000₫` theo cấu hình cửa hàng), cho phép chọn hãng vận chuyển (`ghn`, `ghtk`, `viettel_post`, `vnpost`, `self_delivery`), nhập khối lượng, tiền thu hộ (`cod_amount`), sinh `tracking_code` và lưu thông tin nhãn/vận đơn (`shipments`).
* **Webhook hành trình & Hoàn hàng:** Khi nhận webhook chuyển trạng thái `delivered`, hệ thống cập nhật `shipping_status` và trạng thái đơn hàng; khi chuyển `returned`, hỗ trợ luồng hoàn hàng & hoàn tồn kho theo lô tương tự cơ chế auto-restock hiện có.
* **Đối soát COD:** Tổng hợp các vận đơn có `cod_amount > 0`, cho phép đối chiếu số tiền thực nhận từ hãng giao hàng với số tiền dự kiến thu hộ và phí vận chuyển (`carrier_fee`), đánh dấu chênh lệch để kế toán/quản trị kiểm tra.

### 3.4. Luồng đồng bộ 2 chiều với KiotViet
* **Xác thực OAuth 2.0:** Sử dụng `client_id`, `client_secret` và `Retailer` qua endpoint token KiotViet (`scopes: "PublicApi.Access"`, `grant_type: "client_credentials"`). Cache token trong bộ nhớ / KV / D1 và tự động làm mới trước khi hết hạn (hoặc retry 1 lần nếu nhận `401`).
* **Chống lặp & Chống vòng lặp vô hạn:**
  * Mỗi bản ghi đẩy đi từ hệ thống sang KiotViet mang `external_code` duy nhất và job có `idempotency_key`. Nếu KiotViet phản hồi lỗi trùng mã hoặc job chạy lại sau timeout, hệ thống đối chiếu `kv_entity_mappings` / tra cứu mã tham chiếu để cập nhật ánh xạ thay vì tạo trùng.
  * Mỗi sự kiện webhook từ KiotViet sinh `idempotency_key` theo `event_id + entity_id + timestamp` và lưu vào `kv_webhook_events` + `kv_sync_jobs` (`direction = 'inbound_from_kv'`). Khi áp dụng dữ liệu từ KiotViet, gắn cờ `sync_source = 'kiotviet_webhook'` để worker bỏ qua việc tạo job `outbound_to_kv` cho chính thay đổi vừa nhận.
* **Hàng đợi chạy lại (`retry` & `dead_letter`):** Khi gọi API KiotViet gặp lỗi mạng, `429` hoặc `5xx`, tăng `retry_count` và đặt `next_run_at` theo cấp số nhân (`10s, 30s, 90s, 270s, 810s`). Nếu vượt `max_retries` (mặc định `5`), chuyển trạng thái `dead_letter` để quản trị viên xem lỗi và bấm **Chạy lại** trên giao diện Admin.

---

## Phần 4: Lộ Trình Triển Khai Theo Phase

| Phase | Trọng tâm triển khai | File & Module chính tác động | Tiêu chí hoàn thành (Definition of Done) |
| :--- | :--- | :--- | :--- |
| **Phase 1: Schema, Types & RBAC** | Tạo migration `0011`, mở rộng domain types và phân quyền POS/Kho/KiotViet | `migrations/0011_pos_wms_shipping_kiotviet.sql`, `src/types/commerce.ts`, `src/data/adminUsers.ts` | Migration chạy sạch trên D1; TypeScript biên dịch không lỗi (`npm run lint`); phân quyền RBAC hoạt động đúng |
| **Phase 2: WMS Nhập kho FEFO & Import/Export** | Xây dựng nghiệp vụ nhập kho (GRN), tính giá vốn bình quân, tồn theo lô/HSD FEFO, kiểm kê & Import/Export có kiểm tra lỗi trước khi ghi | `server.ts`, `worker.ts`, `src/services/api.ts`, `src/components/admin/AdminCollectionsInventoryTab.tsx` | Lập phiếu nhập kho cộng đúng lô/HSD & giá vốn; trừ tồn ưu tiên lô hết hạn sớm; file import báo lỗi từng dòng & chỉ ghi khi xác nhận |
| **Phase 3: POS tại quầy & Công nợ** | Xây dựng giao diện POS 3 cột, giữ đơn chờ (`F2`), thanh toán tiền mặt/VietQR/công nợ/kết hợp, chốt đơn & in phiếu (`F9`) | `server.ts`, `worker.ts`, `src/components/admin/AdminPosTab.tsx` (hoặc tích hợp trong `AdminPage.tsx`), `src/pages/AdminPage.tsx` | Lên đơn POS nhanh, trừ tồn FEFO chính xác, lưu công nợ & VietQR hoạt động trên cả `server.ts` và `worker.ts` |
| **Phase 4: Vận chuyển & Đối soát COD** | Tích hợp tạo vận đơn, cập nhật trạng thái/webhook hành trình, hoàn hàng và bảng đối soát tiền thu hộ COD | `server.ts`, `worker.ts`, `src/components/admin/AdminOrdersTab.tsx`, `src/services/api.ts` | Tạo được vận đơn từ đơn hàng, nhận webhook cập nhật trạng thái & đối soát COD rõ ràng, không dùng `window.alert/confirm/open` |
| **Phase 5: Đồng bộ 2 chiều KiotViet** | Cài OAuth 2.0, Webhook receiver có xác thực chữ ký, `kv_sync_jobs` worker (`retry` + `dead_letter`), chống lặp & vòng lặp, màn hình quản trị KiotViet | `server.ts`, `worker.ts`, `src/components/admin/AdminKiotVietTab.tsx`, `src/services/api.ts` | Đồng bộ 2 chiều sản phẩm/tồn/đơn/khách hàng chạy được; lỗi tạm thời tự retry, lỗi quá ngưỡng vào `dead_letter` và bấm chạy lại được trên UI |

---

## Phần 5: Danh Sách Kiểm Thử (Test Checklist) & Vận Hành / Rollback

### 5.1. Danh sách kiểm thử bắt buộc trước khi bàn giao
1. **Kiểm thử Dual-Runtime Parity (`server.ts` & `worker.ts`):**
   * Chạy `npm run lint` và `npm run build` thành công.
   * Kiểm tra mọi endpoint mới (`/api/admin/pos/*`, `/api/admin/wms/*`, `/api/admin/shipments*`, `/api/admin/cod-reconciliations`, `/api/admin/kiotviet/*`, `/api/webhooks/kiotviet`, `/api/webhooks/shipping/*`) đều tồn tại và trả cấu trúc dữ liệu đồng nhất trên cả Express (`npm run dev`) lẫn Cloudflare Worker.
2. **Kiểm thử nghiệp vụ POS & Kho FEFO:**
   * Nhập 2 lô cùng sản phẩm có hạn sử dụng khác nhau → khi xuất/bán POS, hệ thống phải ưu tiên trừ lô có `expiry_date` sớm nhất trước.
   * Thử bán vượt tồn khả dụng → hệ thống chặn và báo lỗi rõ ràng, không làm âm tồn khả dụng sai quy tắc.
   * Thử giữ đơn chờ (`F2`), chuyển qua lại giữa các đơn chờ và chốt đơn thanh toán kết hợp tiền mặt + công nợ.
3. **Kiểm thử Import/Export file:**
   * Tải file có 1 dòng sai SKU, 1 dòng sai định dạng ngày HSD, 2 dòng hợp lệ → kiểm tra màn hình preview có liệt kê đúng lỗi từng dòng và chỉ ghi 2 dòng hợp lệ khi bấm xác nhận.
4. **Kiểm thử Đồng bộ 2 chiều KiotViet & Vận chuyển:**
   * Gửi trùng một webhook KiotViet (cùng `event_key` / `idempotency_key`) → chỉ xử lý 1 lần, không nhân đôi đơn/tồn.
   * Nhận webhook cập nhật tồn/đơn từ KiotViet → cập nhật DB nội bộ mà không tạo job đẩy ngược lại gây vòng lặp vô hạn.
   * Giả lập lỗi `500` hoặc `429` khi gọi KiotViet → xác nhận job tăng `retry_count`, lùi lịch `next_run_at`, và chuyển `dead_letter` sau khi vượt `max_retries` để bấm chạy lại thủ công.
5. **Kiểm thử UI & Quy tắc bất biến:**
   * Xác nhận không có lệnh gọi `window.alert`, `window.confirm`, `window.open` hoặc gọi LLM/AI API trong mã nguồn.
   * Kiểm tra ảnh/tài nguyên đi qua `/media/*` và liên kết ngoài mở bằng `<a target="_blank" rel="noopener noreferrer">`.

### 5.2. Vận hành & Quy trình Rollback an toàn
* **Giám sát vận hành hằng ngày:** Theo dõi tỷ lệ job `failed` / `dead_letter` trong `kv_sync_jobs`, các lô sắp hết hạn trong `inventory_batches`, chênh lệch đối soát COD và `admin_audit_logs`.
* **Quy trình Rollback khi có sự cố:**
  1. Tạm tắt cờ tự động đẩy/nhận đồng bộ 2 chiều (`kv_sync_config`) và tạm dừng cron/worker đồng bộ nếu phát sinh sai lệch dữ liệu hàng loạt, giữ nguyên trạng thái dữ liệu đã ghi nhận để đối soát.
  2. Triển khai lại phiên bản Worker/build trước đó qua quy trình build/deploy chuẩn (`npm run build` / `npm run cf:deploy`) nếu lỗi nằm ở tầng ứng dụng hoặc giao diện.
  3. Đối với lỗi dữ liệu nghiệp vụ, thực hiện bút toán điều chỉnh có kiểm soát (`stock_documents`, `customer_debt_ledger`, hoặc chạy lại job đã sửa payload) và ghi nhận đầy đủ vào nhật ký kiểm toán thay vì sửa tay mù mờ trên production.