# Đặc tả Tích hợp Tư vấn Đa kênh 2 chiều & Cài đặt Backend cho thucduongphuctho.net (Google AI Studio Spec)

Tài liệu này là bản đặc tả kỹ thuật hoàn chỉnh dùng để đưa trực tiếp vào **Google AI Studio** nhằm xây dựng và tích hợp module **Tư vấn Đa kênh & Trả lời Bình luận 2 chiều** vào hệ thống storefront + admin của **Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ (`thucduongphuctho.net`)** trên nền tảng **Cloudflare Workers, D1 (`env.DB`), KV (`env.KV`) và R2 (`env.BUCKET`)**.

---

## 1. Mục tiêu sản phẩm & nguyên tắc phân tách 2 lớp

1. **Phía Khách hàng (Public Storefront trên `thucduongphuctho.net`):**
   - Khách truy cập có thể chat trực tiếp với shop qua **Zalo OA Chat Widget** ngay trên website, hoặc bấm nút **Kết bạn Zalo ngay** (`https://zalo.me/0767518592`, kèm mã QR cho người dùng máy tính) và **Messenger**.
   - Khách có thể đặt câu hỏi/bình luận trực tiếp trong mục Bình luận trên trang chính / trang chi tiết sản phẩm và nhận phản hồi từ shop ngay tại chỗ.
   - **Nguyên tắc bảo mật bắt buộc:** Không bao giờ hiển thị công khai tin nhắn riêng tư hoặc bình luận chưa duyệt từ Shopee, Lazada, TikTok, Facebook, Zalo của khách khác cho người lạ xem.

2. **Phía Quản trị viên (Admin Frontend Overlay + Backend `/admin/`):**
   - Khi Admin đã đăng nhập phiên quản trị hiện tại của hệ thống, ngay trên **frontend trang web** (`thucduongphuctho.net`) sẽ tự động mở thêm **Ngăn kéo Tư vấn Đa kênh (Admin Omnichannel Drawer)** và tab **Bình luận từ các sàn (Shopee, Lazada, TikTok, Facebook, Zalo OA)** ngay trong khu vực bình luận.
   - Admin xem được toàn bộ bình luận/tin nhắn đổ về từ các kênh, lọc theo sàn, và **trả lời 2 chiều tức thì** (câu trả lời được lưu vào D1 và đẩy ngược ra đúng bình luận/hội thoại gốc trên sàn qua API).
   - Trong trang quản trị backend (`/admin/`), bổ sung mục **Cài đặt Kết nối Đa kênh (`/admin/omnichannel-settings`)** có sẵn **Webhook URL, Verify Token, form nhập khóa API, nút Test Webhook, nhật ký lỗi và hướng dẫn cài đặt từng bước bằng tiếng Việt cho từng kênh** để chủ shop tự cấu hình mà không cần sửa code.

3. **Nguyên tắc tích hợp không phá vỡ hệ thống cũ:**
   - Giữ nguyên toàn bộ bảng D1, route sản phẩm/giỏ hàng/đơn hàng và cơ chế xác thực `/admin/` hiện có.
   - Toàn bộ bảng mới dùng tiền tố `omni_`, toàn bộ API mới đặt dưới `/api/omni/*`, `/api/webhooks/*` và `/api/admin/omni/*`.

---

## 2. Lược đồ Cơ sở dữ liệu Cloudflare D1 (`migrations/omni_multichannel.sql`)

Thực thi migration sau trên binding `env.DB`:

```sql
-- 1. Cấu hình kết nối & khóa xác thực từng kênh (quản lý tại /admin/omnichannel-settings)
CREATE TABLE IF NOT EXISTS omni_channel_configs (
  channel TEXT PRIMARY KEY,              -- 'zalo_oa' | 'zalo_personal' | 'facebook' | 'pancake_bridge' | 'shopee' | 'lazada' | 'tiktok'
  display_name TEXT NOT NULL,
  connection_mode TEXT NOT NULL DEFAULT 'direct', -- 'direct' | 'bridge'
  is_enabled INTEGER NOT NULL DEFAULT 0,
  webhook_secret TEXT NOT NULL,          -- Secret/Verify Token tự sinh để xác thực webhook
  config_json TEXT NOT NULL DEFAULT '{}',-- JSON không nhạy cảm hoặc cấu hình: oa_id, phone, page_id, partner_id, shop_id, welcome_message
  access_token TEXT,                     -- Token gọi API trả lời 2 chiều (chỉ đọc ở Worker backend)
  refresh_token TEXT,
  token_expires_at TEXT,
  last_webhook_at TEXT,
  last_sync_status TEXT DEFAULT 'not_configured', -- 'not_configured' | 'connected' | 'error'
  last_error TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Danh sách hội thoại / luồng bình luận đa kênh
CREATE TABLE IF NOT EXISTS omni_threads (
  id TEXT PRIMARY KEY,                   -- UUID
  channel TEXT NOT NULL,                 -- 'web' | 'zalo_oa' | 'facebook' | 'shopee' | 'lazada' | 'tiktok'
  thread_type TEXT NOT NULL DEFAULT 'comment', -- 'comment' | 'chat' | 'review'
  external_thread_id TEXT NOT NULL,      -- ID bình luận gốc / conversation_id trên sàn
  external_post_id TEXT,                 -- ID bài viết FB / item_id Shopee / video_id TikTok
  product_id TEXT,                       -- Liên kết tới sản phẩm trong D1 (nếu ánh xạ được)
  product_sku TEXT,
  product_title TEXT,
  customer_name TEXT NOT NULL DEFAULT 'Khách hàng',
  customer_external_id TEXT,
  customer_avatar TEXT,
  status TEXT NOT NULL DEFAULT 'open',   -- 'open' | 'replied' | 'resolved'
  unread_count INTEGER NOT NULL DEFAULT 1,
  last_message_preview TEXT,
  last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(channel, external_thread_id)
);

-- 3. Chi tiết từng bình luận / tin nhắn trong luồng
CREATE TABLE IF NOT EXISTS omni_messages (
  id TEXT PRIMARY KEY,                   -- UUID
  thread_id TEXT NOT NULL REFERENCES omni_threads(id) ON DELETE CASCADE,
  direction TEXT NOT NULL,               -- 'in' (khách hỏi) | 'out' (shop trả lời)
  sender_name TEXT NOT NULL,
  external_msg_id TEXT,                  -- Chống ghi trùng khi sàn retry webhook
  body TEXT NOT NULL,
  media_r2_key TEXT,                     -- Ảnh đính kèm lưu trên R2 (nếu có)
  is_public_approved INTEGER NOT NULL DEFAULT 0, -- 1 = Admin duyệt hiện công khai ở mục bình luận web
  delivery_status TEXT NOT NULL DEFAULT 'received', -- 'received' | 'sent' | 'failed'
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(thread_id, external_msg_id)
);

-- 4. Nhật ký sự kiện Webhook (hiển thị 50 dòng mới nhất trong Backend để kiểm tra kết nối)
CREATE TABLE IF NOT EXISTS omni_webhook_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  event_type TEXT,
  http_status INTEGER NOT NULL,
  payload_preview TEXT,                  -- Lưu tối đa 500 ký tự đầu để debug
  error_detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Chỉ mục tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_omni_threads_channel_time ON omni_threads(channel, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_omni_threads_status_time ON omni_threads(status, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_omni_threads_sku ON omni_threads(product_sku);
CREATE INDEX IF NOT EXISTS idx_omni_messages_thread_time ON omni_messages(thread_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_omni_messages_public ON omni_messages(is_public_approved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_omni_logs_time ON omni_webhook_logs(created_at DESC);

-- Seed mặc định cấu hình ban đầu cho 7 kênh
INSERT OR IGNORE INTO omni_channel_configs (channel, display_name, connection_mode, is_enabled, webhook_secret, config_json) VALUES
  ('zalo_personal', 'Zalo Cá nhân (Kết bạn ngay)', 'direct', 1, 'zalo_personal_static', '{"phone":"0767518592","secondary_phone":"0858816070","label":"Kết bạn Zalo tư vấn ngay"}'),
  ('zalo_oa', 'Zalo Official Account (OA)', 'direct', 0, 'pt_zalo_verify_change_me', '{"oa_id":"","app_id":"","welcome_message":"Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn sản phẩm và cách dùng!"}'),
  ('facebook', 'Facebook Page & Messenger', 'direct', 0, 'pt_fb_verify_change_me', '{"page_id":"","page_username":"","app_id":""}'),
  ('pancake_bridge', 'Cổng trung gian Pancake (Shopee/Lazada/TikTok/FB/Zalo)', 'bridge', 0, 'pt_bridge_secret_change_me', '{"api_base_url":"https://pages.fm/api/public_api/v1","shop_ids":""}'),
  ('shopee', 'Shopee Open Platform (Trực tiếp)', 'direct', 0, 'pt_shopee_secret_change_me', '{"partner_id":"","shop_id":"","env":"live"}'),
  ('lazada', 'Lazada Open Platform (LazOP 2.0)', 'direct', 0, 'pt_lazada_secret_change_me', '{"app_key":"","seller_id":"","region":"vn"}'),
  ('tiktok', 'TikTok Shop Customer Service API', 'direct', 0, 'pt_tiktok_secret_change_me', '{"app_key":"","shop_cipher":""}');
```

---

## 3. Đặc tả Backend API trên Cloudflare Workers

Tổ chức thành module riêng `src/omni/` để dễ bảo trì:
- `src/omni/routes.ts` — Router cho các nhóm endpoint dưới đây.
- `src/omni/adapters/` — Bộ chuyển đổi (normalize webhook đầu vào & gọi API trả lời đầu ra) cho `zalo.ts`, `facebook.ts`, `pancakeBridge.ts`, `shopee.ts`, `lazada.ts`, `tiktok.ts`.

### 3.1. Nhóm Public API (Dành cho khách truy cập trang web)

| Method & Endpoint | Chức năng | Ghi chú bảo mật |
| :--- | :--- | :--- |
| `GET /api/omni/public-config` | Trả về cấu hình hiển thị widget khách: `zalo_oa_id`, `zalo_personal_phone`, `messenger_url`, `welcome_message`, trạng thái bật/tắt từng nút. | Tuyệt đối chỉ lọc các trường công khai, không trả về `access_token`, `refresh_token`, `webhook_secret`. |
| `GET /api/omni/public-comments?product_id=...` | Lấy danh sách bình luận công khai trên trang chính hoặc trang sản phẩm (`channel = 'web'` hoặc `is_public_approved = 1`). | Ẩn số điện thoại / ID nội bộ khách hàng nếu có; escape HTML để chống XSS. |
| `POST /api/omni/public-comments` | Khách hàng gửi câu hỏi/bình luận trực tiếp trên frontend web. Tạo bản ghi trong `omni_threads` (`channel='web'`) và `omni_messages` (`direction='in'`, `is_public_approved=1`). | Áp dụng rate limit qua `env.KV` (tối đa 5 bình luận / IP / 10 phút) để chống spam. |

### 3.2. Nhóm Webhook Receiver (Nhận bình luận & tin nhắn từ các sàn)

| Method & Endpoint | Xác thực & xử lý | Tài liệu API gốc |
| :--- | :--- | :--- |
| `GET /api/webhooks/facebook` | Xác minh `hub.verify_token` khớp với `webhook_secret` trong bảng `omni_channel_configs` và trả về `hub.challenge`. | [Meta Webhooks for Pages](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-pages/) |
| `POST /api/webhooks/facebook` | Kiểm tra chữ ký `X-Hub-Signature-256`; xử lý sự kiện `feed` (bình luận mới) và `messages` (Messenger). Ghi D1 trong `ctx.waitUntil(...)`, trả HTTP `200` ngay. | [Meta Messenger Webhooks](https://developers.facebook.com/documentation/business-messaging/messenger-platform/webhooks) |
| `POST /api/webhooks/zalo` | Nhận sự kiện `user_send_text`, `user_send_image`, `follow` từ Zalo OA; xác thực MAC/Secret Key; lưu vào `omni_threads` (`channel='zalo_oa'`). | [Zalo OA Webhook](https://developers.zalo.me/docs/official-account/webhook/tong-quan) |
| `POST /api/webhooks/bridge` | Nhận webhook tổng hợp từ cổng trung gian (Pancake) cho Shopee, Lazada, TikTok, Facebook, Zalo; xác thực header `X-Webhook-Secret`; ánh xạ trường nguồn về `channel` tương ứng. | [Pancake Webhooks Docs](https://docs.pancake.biz/pancake/st-f12/st-p2?lang=vi) |
| `POST /api/webhooks/shopee` | Nhận Push Mechanism từ Shopee Open Platform (kiểm tra chữ ký HMAC-SHA256); lưu bình luận/đánh giá vào `omni_threads` (`channel='shopee'`). | [Shopee v2.product.reply_comment](https://open.shopee.com/documents/v2/v2.product.reply_comment?module=89&type=1) |
| `POST /api/webhooks/lazada` | Nhận Lazada Push (review mới, tin nhắn IM mới) từ LazOP 2.0. | [Lazada Open Platform LazOP 2.0](https://open.lazada.com/doc/doc.htm) |
| `POST /api/webhooks/tiktok` | Nhận sự kiện `New Conversation Started` và `New Message Received` từ TikTok Shop Customer Service API. | [TikTok Shop Customer Service API](https://partner.tiktokshop.com/docv2/page/customer-service-api-overview) |

### 3.3. Nhóm Admin API (Bắt buộc qua middleware xác thực Admin hiện có)

| Method & Endpoint | Chức năng |
| :--- | :--- |
| `GET /api/admin/omni/configs` | Lấy danh sách 7 kênh cấu hình (ẩn nửa cuối `access_token` khi trả ra UI, ví dụ `••••a1b2`). |
| `PUT /api/admin/omni/configs/:channel` | Lưu cấu hình, chế độ `direct`/`bridge`, bật/tắt kênh, cập nhật `access_token` / `config_json`. |
| `POST /api/admin/omni/configs/:channel/regenerate-secret` | Tạo mới `webhook_secret` ngẫu nhiên bằng `crypto.randomUUID()`. |
| `POST /api/admin/omni/configs/:channel/test` | Tạo 1 bản ghi bình luận thử nghiệm vào `omni_threads` + ghi log vào `omni_webhook_logs` và kiểm tra tính hợp lệ của cấu hình hiện tại. |
| `GET /api/admin/omni/logs` | Trả về 50 dòng mới nhất từ `omni_webhook_logs`. |
| `GET /api/admin/omni/threads?channel=&status=&q=&limit=30` | Lấy danh sách hội thoại/bình luận đa kênh kèm tổng số `unread_count` để hiển thị badge trên Frontend Admin Drawer. |
| `GET /api/admin/omni/threads/:id/messages` | Lấy toàn bộ lịch sử tin nhắn/bình luận của 1 luồng và đặt `unread_count = 0`. |
| `POST /api/admin/omni/threads/:id/reply` | Lưu câu trả lời của Admin vào `omni_messages` (`direction='out'`), sau đó gọi adapter tương ứng gửi ngược về sàn gốc. Cập nhật `delivery_status` = `sent` hoặc `failed` (kèm `error_message` nếu API sàn từ chối). |
| `PATCH /api/admin/omni/messages/:id/approve` | Bật/tắt `is_public_approved` để cho phép một bình luận/đánh giá đẹp hiển thị công khai trên trang sản phẩm. |
| `PATCH /api/admin/omni/threads/:id/status` | Chuyển trạng thái luồng (`open` / `replied` / `resolved`). |

---

## 4. Đặc tả Giao diện Frontend 2 lớp trên `thucduongphuctho.net`

### 4.1. Lớp Khách hàng (Public Consultation & Chat Widget)

1. **Cụm nút nổi tư vấn góc dưới bên phải (Floating Consultation Dock):**
   - **Khung chat Zalo OA trực tiếp:** Tự động tải SDK chính thức từ [Zalo Widget Chat](https://docs.zaloplatforms.com/docs/Social/social-plugin/widget-chat) khi `zalo_oa.is_enabled = 1` và có `oa_id`:
     ```html
     <div class="zalo-chat-widget"
          data-oaid="{oa_id}"
          data-welcome-message="{welcome_message}"
          data-autopopup="0"
          data-width="350"
          data-height="420">
     </div>
     <script src="https://sp.zalo.me/plugins/sdk.js"></script>
     ```
   - **Nút "Kết bạn Zalo ngay":** Mở thẳng `https://zalo.me/0767518592` trên điện thoại; trên máy tính mở hộp thoại nhỏ hiện **mã QR Zalo + số điện thoại `0767.518.592` + nút mở Zalo Web/App** để khách kết bạn trong 1 chạm.
   - **Nút Messenger & Hotline:** Nút mở `https://m.me/{page_username}` (khi bật kênh Facebook) và nút gọi nhanh `tel:0767518592`.

2. **Khu vực Bình luận & Hỏi đáp trên trang chính / trang sản phẩm:**
   - Form gọn gàng cho khách nhập: Tên, Số điện thoại (tùy chọn, không hiển thị công khai), Nội dung câu hỏi → gọi `POST /api/omni/public-comments`.
   - Hiển thị danh sách câu hỏi và câu trả lời có nhãn **"Thực Dưỡng Phúc Thọ · Quản trị viên"**.

### 4.2. Lớp Quản trị viên ngay trên Frontend (Admin Omnichannel Overlay)

Kiểm tra trạng thái đăng nhập Admin (qua endpoint `/api/admin/me` hoặc session cookie hiện tại). Nếu là Admin:

1. **Nút nổi "Hộp thư Đa kênh" + Badge đỏ** gắn phía trên cụm nút chat góc phải (polling nhẹ `/api/admin/omni/threads?status=open` mỗi 10 giây khi tab trình duyệt đang mở, hoặc kết nối SSE/WebSocket).
2. **Tab riêng ngay trong khu vực Bình luận trên Frontend:** Bên cạnh tab `Bình luận trên Web`, Admin thấy thêm tab `Bình luận từ các sàn (Shopee / Lazada / TikTok / FB / Zalo)` để trả lời trực tiếp mà không phải chuyển sang trang `/admin/`.
3. **Ngăn kéo trượt ngang (Admin Slide-over Drawer — rộng 480px trên desktop, toàn màn hình trên mobile):**
   - **Thanh lọc nhanh theo kênh:** `Tất cả`, `Zalo OA`, `Facebook`, `Shopee`, `Lazada`, `TikTok`, `Web` (mỗi chip có badge màu thương hiệu và số tin chưa đọc).
   - **Danh sách luồng bên trên / cột trái:** Tên khách, biểu tượng kênh, tên sản phẩm/SKU đang hỏi, nội dung tóm tắt, thời gian tương đối.
   - **Khung hội thoại 2 chiều & ô trả lời:**
     - Hiện lịch sử hỏi – đáp rõ ràng, kèm nhãn trạng thái gửi (`Đã gửi về Shopee`, `Lỗi gửi — thử lại`).
     - **Mẫu trả lời nhanh (Quick Replies):** 4–5 nút mẫu chèn nhanh (hướng dẫn nấu gạo lứt, cách dùng bột ngũ cốc/canh dưỡng sinh, chính sách giao hàng, mời kết bạn Zalo `0767.518.592`).
     - Nút công tắc **"Hiện công khai trên web"** trên từng bình luận/đánh giá để Admin chủ động duyệt hiển thị.

---

## 5. Đặc tả Màn hình Hướng dẫn Cài đặt Kết nối trong Backend (`/admin/omnichannel-settings`)

Bổ sung mục menu **"Kết nối Đa kênh"** vào thanh điều hướng bên trái của trang quản trị `/admin/`. Giao diện được thiết kế theo dạng **Thẻ kênh (Channel Accordion Cards)** để chủ shop tự thiết lập theo từng bước mà không cần kỹ thuật viên.

### 5.1. Thành phần chung trên mỗi thẻ kênh trong Backend

- **Tiêu đề & trạng thái:** Tên kênh, công tắc `Bật / Tắt`, huy hiệu trạng thái (`Đã kết nối`, `Chưa cấu hình`, `Lỗi Webhook`) và thời điểm nhận webhook gần nhất.
- **Khối Thông số Hệ thống cấp sẵn (chỉ đọc + nút Sao chép):**
  - `Webhook URL`: tự sinh động theo domain hiện tại, ví dụ `https://thucduongphuctho.net/api/webhooks/zalo`.
  - `Verify Token / Secret Header`: chuỗi bảo mật từ `omni_channel_configs.webhook_secret`, kèm nút **Sao chép** và nút **Tạo mã mới**.
- **Form nhập thông tin kênh:** Các ô input phù hợp với từng kênh + nút **Lưu cấu hình** + nút **Kiểm tra kết nối (Test Webhook)**.
- **Khối Hướng dẫn Cài đặt Từng bước (Step-by-step Guide nhúng ngay trong UI):** Hiển thị danh sách đánh số 1–4 chi tiết theo đúng nội dung mục 5.2 bên dưới.
- **Bảng Nhật ký Webhook (Webhook Logs):** Đặt ở cuối trang `/admin/omnichannel-settings`, hiển thị 20–50 sự kiện gần nhất (Thời gian, Kênh, Loại sự kiện, Mã HTTP, Lỗi nếu có) kèm nút **Làm mới**.

### 5.2. Nội dung hướng dẫn cài đặt từng bước nhúng sẵn trong giao diện Backend

1. **Zalo Cá nhân (Kết bạn Zalo ngay):**
   - Bước 1: Nhập số điện thoại Zalo chính (`0767518592`) và số phụ (`0858816070`).
   - Bước 2: Nhập dòng chữ kêu gọi hiển thị trên nút nổi (mặc định: *"Kết bạn Zalo tư vấn ngay"*).
   - Bước 3: Bật công tắc và bấm **Lưu cấu hình** — hệ thống tự tạo liên kết `https://zalo.me/{phone}` và mã QR trên frontend.

2. **Zalo Official Account (Chat 2 chiều & Webhook):**
   - Bước 1: Truy cập `https://developers.zalo.me/`, tạo ứng dụng và liên kết với Zalo OA đã xác thực của cửa hàng.
   - Bước 2: Vào mục **Webhook** trên Zalo Developers, dán `Webhook URL` (`.../api/webhooks/zalo`) đã sao chép ở trên và bật các sự kiện: `user_send_text`, `user_send_image`, `follow`.
   - Bước 3: Cấp quyền `Official Account Access Token` cho ứng dụng, sau đó nhập `OA ID`, `App ID`, `Secret Key` và `Access Token` vào form bên trái.
   - Bước 4: Bấm **Lưu cấu hình** → **Kiểm tra kết nối**, rồi dùng Zalo cá nhân nhắn thử 1 câu tới OA để thấy tin hiện ngay trong Admin Drawer trên frontend.

3. **Facebook Page & Messenger (Bình luận bài viết + Tin nhắn):**
   - Bước 1: Truy cập `https://developers.facebook.com/`, tạo App loại **Business**, thêm hai sản phẩm **Webhooks** và **Messenger**.
   - Bước 2: Tại mục Webhooks chọn đối tượng **Page**, dán `Webhook URL` (`.../api/webhooks/facebook`) và `Verify Token` sao chép từ trang này.
   - Bước 3: Tích chọn đăng ký hai trường `feed` (kéo bình luận bài viết) và `messages` (kéo tin nhắn Messenger).
   - Bước 4: Nhập `Page ID`, `Page Username` (để tạo nút `m.me/...`), `App Secret` và `Page Access Token` vào form rồi bấm **Lưu cấu hình**.

4. **Cổng trung gian Pancake (Khuyên dùng cho Shopee, Lazada, TikTok):**
   - *Ghi chú hiển thị nổi bật trong UI:* Nên dùng chế độ này nếu gian hàng Shopee chưa đạt **Shop Yêu Thích / Shopee Mall** (điều kiện tự đăng ký Open API của Shopee Việt Nam) hoặc chưa duyệt xong scope Customer Service của TikTok Shop.
   - Bước 1: Đăng nhập Pancake và kết nối sẵn các gian hàng Shopee, Lazada, TikTok, Facebook, Zalo.
   - Bước 2: Trong Pancake vào **Cấu hình → Ứng dụng → Webhook/API**, dán `Webhook URL` (`.../api/webhooks/bridge`) và thêm Header `X-Webhook-Secret` bằng chuỗi bí mật ở trên.
   - Bước 3: Lấy `API Key` từ Pancake dán vào ô cấu hình trên trang này và nhập danh sách ID gian hàng cần đồng bộ.
   - Bước 4: Bấm **Lưu cấu hình** → **Kiểm tra kết nối**. Toàn bộ bình luận và tin nhắn từ các sàn sẽ chảy tự động về khung trả lời trên frontend.

5. **Kết nối trực tiếp Shopee / Lazada / TikTok (Chế độ nâng cao):**
   - **Shopee:** Nhập `Partner ID`, `Partner Key`, `Shop ID` từ Shopee Open Platform (yêu cầu Shop Yêu Thích/Mall); hệ thống gọi `v2.product.reply_comment` để trả lời bình luận/đánh giá.
   - **Lazada:** Nhập `App Key`, `App Secret`, `Seller ID` từ Lazada Open Platform (LazOP 2.0); hệ thống dùng `/review/seller/list`, `/review/seller/reply/add` và Instant Messaging API.
   - **TikTok Shop:** Nhập `App Key`, `App Secret`, `Shop Cipher` sau khi được duyệt scope `seller.customer_service` tại TikTok Shop Partner Center.

---

## 6. Adapter gọi ngược API trả lời 2 chiều (`src/omni/adapters/`)

Khi Admin bấm **Gửi trả lời** (`POST /api/admin/omni/threads/:id/reply`), Worker điều phối theo `thread.channel`:

| Kênh (`channel`) | Chế độ | Endpoint đích khi trả lời 2 chiều |
| :--- | :--- | :--- |
| `web` | Nội bộ D1 | Lưu thẳng vào `omni_messages` với `is_public_approved = 1`, `delivery_status = 'sent'`. |
| `zalo_oa` | Direct | `POST https://openapi.zalo.me/v3.0/oa/message/cs` với header `access_token` và `recipient.user_id = thread.customer_external_id`. |
| `facebook` | Direct | Bình luận (`thread_type='comment'`): `POST https://graph.facebook.com/v21.0/{external_thread_id}/comments`. Messenger (`thread_type='chat'`): `POST https://graph.facebook.com/v21.0/me/messages`. |
| `shopee` / `lazada` / `tiktok` | Bridge (`pancake_bridge` bật) | Gọi API gửi trả lời của cổng trung gian với `external_thread_id` và `API Key` đã lưu trong `omni_channel_configs`. |
| `shopee` | Direct | `POST https://partner.shopeemobile.com/api/v2/product/reply_comment` (ký HMAC-SHA256 theo chuẩn Shopee v2). |
| `lazada` | Direct | `POST https://api.lazada.vn/rest/review/seller/reply/add` (trả lời đánh giá) hoặc endpoint Instant Messaging API. |
| `tiktok` | Direct | Gọi Customer Service Send Message API với `conversation_id = thread.external_thread_id`. |

**Cron Trigger làm mới token (tùy chọn trong `wrangler.toml`):**
- Thêm lịch `crons = ["0 */3 * * *"]` (mỗi 3 giờ) để Worker kiểm tra các kênh có `token_expires_at` sắp hết hạn trong vòng 60 phút (đặc biệt là Shopee token có hạn 4 giờ) và tự động gọi refresh token.

---

## 7. Checklist kiểm thử bàn giao cho Google AI Studio

Trước khi hoàn tất triển khai, xác minh đủ 6 tiêu chí sau:

1. Chạy migration D1 thành công, bảng `omni_channel_configs` có đủ 7 dòng cấu hình mặc định mà không ảnh hưởng bảng sản phẩm/đơn hàng cũ.
2. Người dùng ẩn danh (chưa đăng nhập Admin) mở trang chủ và trang sản phẩm chỉ thấy **Zalo OA Widget (khi đã nhập OA ID), nút Kết bạn Zalo (`0767.518.592`), nút Messenger và bình luận công khai** — tuyệt đối không thấy Admin Drawer hay gọi được `/api/admin/omni/*` (trả HTTP `401`).
3. Đăng nhập Admin → mở lại trang chính frontend thấy **nút Hộp thư Đa kênh + tab Bình luận từ các sàn** ngay trên trang web.
4. Vào `/admin/omnichannel-settings` thấy đủ 7 thẻ kênh với **Webhook URL tự sinh, nút Sao chép, hướng dẫn từng bước bằng tiếng Việt, nút Test Webhook và bảng Nhật ký Webhook**.
5. Bấm **Test Webhook** cho kênh `shopee` hoặc `facebook` → một bình luận mẫu xuất hiện ngay trong Admin Drawer trên frontend; Admin nhập câu trả lời → lưu thành công vào `omni_messages` và cập nhật trạng thái `replied`.
6. Giao diện hiển thị sạch sẽ trên cả desktop và mobile, đồng bộ tông màu thương hiệu Thực Dưỡng Phúc Thọ, không có lỗi console hay rò rỉ token ra Network tab.
