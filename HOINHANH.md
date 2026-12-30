# HOINHANH.md — Đặc Tả Kỹ Thuật & Kiến Trúc Module "Hỏi Nhanh" (Zero-LLM, Ultra-Low D1/R2, Google Sheets + Cloudflare KV)

> **Tài liệu dành cho AI Coding Assistants (Gemini / Claude / AI Studio) và Kỹ sư phát triển.**
> Đọc file này để hiểu toàn bộ kiến trúc, cấu trúc dữ liệu, thuật toán sửa lỗi chính tả tiếng Việt, chiến lược đệm đa tầng tối thiểu hóa truy vấn D1/R2/KV, hợp đồng API và quy chuẩn mở rộng của module **Hỏi Nhanh Thực Dưỡng**.

---

## 1. Mục tiêu & Triết lý thiết kế

Module **Hỏi Nhanh** đóng vai trò một **trợ lý hỏi–đáp giống chatbot AI chạy 100% bằng code thuần** (không tốn chi phí LLM token cho mỗi câu hỏi, không phụ thuộc API trả phí, chạy tốt trên gói miễn phí của Google Workspace + Cloudflare Workers/KV/D1/R2).

### 5 nguyên tắc cốt lõi
1. **100% Pure Code & Pure Web Standard:**
   - Toàn bộ thuật toán sửa lỗi chính tả tiếng Việt, chỉ mục tìm kiếm đảo, chấm điểm ngữ nghĩa, tổng hợp câu trả lời 3 tầng và gắn liên kết sản phẩm/bài viết/sách PDF chạy bằng TypeScript thuần trên trình duyệt và Cloudflare Worker (không dùng `fs/path/crypto` của Node.js trong Worker).
   - **Cấm gọi detached `globalThis.fetch`** trong Cloudflare Workers (tránh lỗi `Illegal invocation`). Luôn gọi trực tiếp `globalThis.fetch(...)`.
2. **Độ phủ tự hoàn thiện (Self-Improving Coverage Loop — 100% câu hỏi đều có câu trả lời):**
   - Tầng 1 (`exact` / `high`): Khớp trực tiếp kho tri thức (Seed + Google Sheets + Admin).
   - Tầng 2 (`composed`): Khớp trung bình → tự tổng hợp 2 mục tri thức gần nhất + đính kèm bài viết/sản phẩm/sách liên quan + ghi nhận vào hàng đợi câu hỏi chưa phủ.
   - Tầng 3 (`guided`): Câu hỏi hoàn toàn mới → trả lời định hướng nguyên lý chuẩn Thực Dưỡng Hiện Đại kèm gợi ý liên hệ tư vấn 1-1 + tự động ghi nhận vào bảng `quick_qa_unanswered` để Admin trả lời ngay hoặc xuất CSV bổ sung vào Google Sheet.
3. **Trải nghiệm hội thoại như Chatbot AI:**
   - Hiệu ứng "đang suy luận" 3 bước (~1,18 giây), hiển thị thông báo sửa chính tả tự động (`Đã hiểu ý bạn: ...`), sau đó **stream chữ mượt theo nhịp** (có nút `Hiện ngay` để xem toàn bộ tức thì), hiển thị ảnh minh họa, lưu ý y khoa, thẻ sản phẩm (có nút `+ Giỏ`), bài viết chuyên sâu, sách PDF miễn phí, câu hỏi gợi ý tiếp theo và nút chia sẻ MXH 1 chạm.
4. **Hạ tầng miễn phí & Dữ liệu dễ nâng cấp:**
   - Biên tập câu hỏi trực tiếp bằng **Google Sheets** trong thư mục Google Drive chia sẻ công khai (*Anyone with the link*).
   - Quản lý ảnh minh họa trong thư mục **MEDIA** trên Google Drive hoặc tải thẳng lên **Cloudflare R2** (nhân bản R2 tăng dần để ảnh tải nhanh qua CDN `/media/quickqa/*`).
5. **Tối thiểu hóa truy vấn D1 & R2 (Ultra-Low D1/R2 Architecture):**
   - Khách truy cập thông thường hỏi đáp liên tục phát sinh **0 lượt đọc D1, 0 lượt đọc R2, 0 lượt ghi D1**.

---

## 2. Bản đồ mã nguồn (Codebase Map)

| Thành phần | Đường dẫn | Vai trò |
| --- | --- | --- |
| Kiểu dữ liệu chuẩn | `src/types/quickQa.ts` | Định nghĩa `QuickQaItem`, `QuickQaUnansweredItem`, `QuickQaMediaAsset`, `QuickQaSyncLog`, API responses |
| Kho tri thức lõi (Seed) | `src/data/quickQaCoreSeed.ts` | 300 câu hỏi chuẩn Đông – Tây Y (Đợt 1: 100 câu × 10 nhóm + Đợt 2: 100 câu Tiểu đường & Giảm cân + Đợt 3: 100 câu Tim mạch, Huyết áp & Đột quỵ — tổng 11 nhóm chuyên đề) |
| Bộ máy NLP & Tìm kiếm | `src/utils/quickQaEngine.ts` | Sửa chính tả tiếng Việt & thuật ngữ y khoa (`PCOS`, `IBS`, `eGFR`, `HbA1c`, `HOMA-IR`, `SGLT2i`, `GLP-1`, `Statin`, `DOAC`, `ACEi/ARB`, `CoQ10`, `hs-CRP`, `TMAO`...), Damerau-Levenshtein, chỉ mục đảo (`buildQuickQaSearchIndex`), chấm điểm raw không trần + 3 tầng, parser CSV RFC-4180 |
| Đồng bộ Google Drive | `src/utils/quickQaDriveSync.ts` | Quét đệ quy Google Sheets & thư mục MEDIA bằng Google Drive API v3 kèm **fallback không cần API key** cho thư mục công khai (`embeddedfolderview` + export CSV/`gviz`), nhân bản ảnh sang R2 |
| Backend Cloudflare Worker | `src/routes/quickQaWorkerRoutes.ts` | Route `/api/quick-qa/*` & `/api/admin/quick-qa/*` với kiến trúc đệm L0/L1/L2/L3 + `db.batch` + incremental R2 |
| Backend Express (Dev) | `src/routes/quickQaExpressRoutes.ts` | Bản phản chiếu 1:1 cho máy chủ dev cục bộ (`.data/quick-qa-store.json` + `.data/quickqa-media/`) |
| Gọi API + Cache trình duyệt | `src/services/api.ts` | `PhucThoApi.getQuickQaKnowledgeCached()` (L-1 `localStorage` `phuctho_quickqa_kb_v5` + fallback RAM tự động khi kho vượt 1.000+ câu tránh `QuotaExceededError` + `If-None-Match` ETag `304`) |
| Giao diện hội thoại AI | `src/components/QuickQaExperience.tsx` | Component dùng chung cho cả `mode="widget"` (khung nổi) và `mode="page"` (trang đầy đủ) |
| Nút nổi góc dưới phải | `src/components/OmniConsultationDock.tsx` | Tích hợp nút **Hỏi nhanh** hòa hợp cạnh `Chat Zalo` + `Tư vấn` (desktop) và nút nổi gọn trên `MobileBottomBar` (mobile), lazy-load panel |
| Trang chuyên mục đầy đủ | `src/pages/QuickQaPage.tsx` | Route `/hoi-nhanh` (cùng alias `/hoi-dap`, `/hoi-nhanh-thuc-duong`) gồm khung hội thoại + danh bạ lọc theo nhóm bệnh |
| Phân hệ Quản trị Admin | `src/components/admin/AdminQuickQaTab.tsx` | Tab `Hỏi nhanh (Sheets/KV)` trong `/admin`: KPI độ phủ, nút Đồng bộ Drive/R2, Hộp thư Câu hỏi chưa phủ, thêm/sửa Q&A, upload ảnh R2, tải mẫu CSV |
| Kiểm thử đơn vị | `src/utils/quickQaEngine.test.ts` | Test sửa chính tả, Damerau-Levenshtein, matching 3 tầng, chỉ mục đảo 1.000+ câu hỏi, parse CSV, tính độ phủ |

---

## 3. Nguồn dữ liệu Google Drive & Cấu trúc Google Sheets

### 3.1. Thư mục Google Drive mặc định
- **Thư mục chứa các file Google Sheet Q&A:**
  `1JAIEBklcXuzhJ91ZQkm2LgROGaIzn0zj` (`https://drive.google.com/drive/folders/1JAIEBklcXuzhJ91ZQkm2LgROGaIzn0zj`)
- **Thư mục MEDIA chứa ảnh minh họa:**
  `1BZG-uwPsJG-JpL6m1r2MF0NhM8d0jG3t` (`https://drive.google.com/drive/folders/1BZG-uwPsJG-JpL6m1r2MF0NhM8d0jG3t`)
- Cả 2 thư mục đều có thể thay đổi trực tiếp trong tab Admin **Hỏi nhanh (Sheets/KV)** mà không cần sửa code.
- **Yêu cầu cấu hình máy chủ:** Biến môi trường `GOOGLE_DRIVE_API_KEY` (Cloudflare Workers secret & `.env` local) và bật chế độ chia sẻ **Bất kỳ ai có đường liên kết đều có thể xem** cho 2 thư mục Drive.

### 3.2. Cấu trúc cột Google Sheet chuẩn (hỗ trợ cả tiêu đề tiếng Anh & tiếng Việt)

Mỗi file Google Sheet (hoặc CSV) trong thư mục Q&A (kể cả trong các thư mục con theo chuyên đề bệnh) đều được quét tự động. Dòng 1 là tiêu đề cột:

| Tên cột chuẩn | Alias tiếng Việt được hỗ trợ | Bắt buộc | Mô tả & Định dạng |
| --- | --- | --- | --- |
| `id` | `ma`, `ma_cau_hoi` | Tùy chọn | Mã định danh duy nhất (vd: `qa-tieuduong-01`). Bỏ trống sẽ tự sinh ổn định theo nội dung |
| `topic` | `chu_de`, `nhom_benh`, `danh_muc` | Khuyến nghị | Nhóm bệnh/chủ đề (vd: `Tiểu đường & Đường huyết`, `Dạ dày & Tiêu hóa`, `Gan, Thận & Gout`) |
| `question` | `cau_hoi`, `tieu_de` | **Bắt buộc** | Câu hỏi chuẩn tiếng Việt |
| `aliases` | `tu_khoa`, `cau_hoi_tuong_tu`, `bien_the` | Khuyến nghị | Các cách hỏi khác hoặc từ khóa cách nhau bởi dấu `\|` |
| `short_answer` | `tom_tat`, `tra_loi_ngan` | Khuyến nghị | Câu kết luận súc tích 1–2 câu |
| `answer` | `tra_loi`, `noi_dung`, `chi_tiet` | **Bắt buộc** | Nội dung hướng dẫn chi tiết (hỗ trợ xuống dòng RFC-4180) |
| `caution` | `luu_y`, `luu_y_y_khoa`, `canh_bao` | Tùy chọn | Lưu ý an toàn y khoa (nhắc dùng thuốc theo bác sĩ, không bỏ thuốc đột ngột) |
| `image` | `image_url`, `hinh_anh`, `anh` | Tùy chọn | **Tên file ảnh** trong thư mục MEDIA (vd: `gao-lut-tieu-duong.jpg`) hoặc đường dẫn `/media/quickqa/...` |
| `product_handles` | `san_pham_lien_quan`, `san_pham` | Tùy chọn | Handle sản phẩm cách nhau dấu `,` hoặc `\|` (vd: `gao-lut-do-huu-co,tuong-tamari-lau-nam`) |
| `article_slugs` | `bai_viet_lien_quan`, `bai_viet` | Tùy chọn | Slug bài viết Cẩm Nang Sức Khỏe cách nhau `,` hoặc `\|` |
| `book_slugs` | `sach_lien_quan`, `sach` | Tùy chọn | Slug hoặc từ khóa tên sách trong Thư Viện Sách PDF |
| `follow_ups` | `cau_hoi_tiep_theo`, `goi_y_tiep` | Tùy chọn | 2–3 câu hỏi gợi ý tiếp theo cách nhau bởi dấu `\|` |
| `priority` | `do_uu_tien` | Tùy chọn | Số nguyên `1–100` (mặc định `50`, cao hơn được ưu tiên khi điểm tương đương) |
| `status` | `trang_thai` | Tùy chọn | `active` (hiển thị) hoặc `draft`/`an`/`inactive` (ẩn nháp) |

> **Cơ chế gắn ảnh thông minh:** Khi cột `image` chỉ ghi tên file (vd `tra-binh-minh.jpg`), bộ đồng bộ tự động ánh xạ sang ảnh tương ứng trong thư mục `MEDIA` (ưu tiên bản đã nhân bản trên R2 `/media/quickqa/...`, fallback sang URL thumbnail Drive chuẩn).

---

## 4. Kiến trúc tối ưu hóa cực tiểu D1, R2 và KV (5 tầng đệm)

Đây là trọng tâm giúp hệ thống chịu tải cao trên gói miễn phí mà vẫn linh hoạt khi nâng cấp lên 500 – 5.000+ câu hỏi:

```text
[Người dùng gõ & hỏi đáp]
   │
   ▼
[Client Inverted Search Index (<1ms)]  ──► 0 network request khi gõ gợi ý & tìm câu trả lời
   │
   ▼ (chỉ tải kho tri thức 1 lần / 15 phút)
[L-1: Browser localStorage + ETag]     ──► Còn hạn 15p: 0 network / 0 Worker / 0 KV / 0 D1
   │ (hết hạn → gửi If-None-Match)
   ▼
[L0: Cloudflare Worker Isolate RAM]    ──► 5 phút: trả 304 hoặc JSON tức thì (0 KV / 0 D1)
   │
   ▼
[L1: Cloudflare Edge Cache API]        ──► caches.default, s-maxage=3600 (0 KV / 0 D1)
   │
   ▼
[L2: Cloudflare KV Snapshot]           ──► key `quick_qa:knowledge:v5`, TTL 24h (0 D1)
   │ (chỉ chạm D1 khi KV cold miss hoặc Admin vừa sửa/sync)
   ▼
[L3: Cloudflare D1 Database]           ──► Rebuild snapshot 1 lần → ghi ngược L2/L1/L0
```

### Các cơ chế tiết kiệm D1 & R2 cụ thể
1. **Đọc công khai (`GET /api/quick-qa/knowledge`):**
   - `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`.
   - Tính weak ETag bằng FNV-1a (`W/"qa-<hash>-<len>"`), trả `304 Not Modified` khi `If-None-Match` khớp.
   - Mọi thao tác Admin (đồng bộ Sheet, thêm/sửa/xóa Q&A, đổi cấu hình) đều chủ động làm mới lại snapshot KV & xóa Edge Cache + `localStorage` để dữ liệu mới hiển thị ngay lập tức.
2. **Ghi nhận câu hỏi — Gap-Only Logging (`POST /api/quick-qa/log-question`):**
   - Khi câu hỏi đã khớp tốt ở Tầng 1 (`shouldLogGap === false`): **Frontend KHÔNG gọi API** → **0 Worker invocation, 0 D1 write**.
   - Khi câu hỏi chưa phủ (`shouldLogGap === true`): Worker kiểm tra bộ chống trùng 10 phút trong RAM (`recentlyLoggedGaps`) trước khi `INSERT ... ON CONFLICT DO UPDATE` vào `quick_qa_unanswered`.
3. **Đồng bộ Google Sheets dùng `db.batch()`:**
   - Gom lệnh upsert vào D1 theo lô **50 câu lệnh/batch** (`env.DB.batch(...)`) thay vì chạy từng `run()` rời rạc → giảm mạnh độ trễ và số round-trip D1 khi kho tăng lên hàng nghìn dòng.
4. **Nhân bản ảnh sang R2 tăng dần (Incremental R2 Mirroring):**
   - Worker đối chiếu `drive_file_id` + `modified_time` đã lưu trong bảng `quick_qa_media` (D1).
   - Ảnh đã có `r2_key` và chưa đổi `modified_time` sẽ được bỏ qua hoàn toàn → **0 lệnh `R2.head()`, 0 lệnh `R2.put()`, 0 lượt tải lại từ Google Drive**.
   - Ảnh mới khi đẩy lên R2 được gắn `cacheControl: 'public, max-age=31536000, immutable'` để Cloudflare CDN cache vĩnh viễn tại `/media/quickqa/*`.

---

## 5. Bộ máy NLP tiếng Việt & Chấm điểm 3 tầng (`src/utils/quickQaEngine.ts`)

### 5.1. Pipeline sửa lỗi chính tả tiếng Việt (`correctVietnameseQuery`)
1. **Chuẩn hóa Unicode & không dấu (`normalizeVietnameseText`):** NFD + bỏ dấu thanh, chuyển `đ → d`, rút gọn khoảng trắng.
2. **Khôi phục cụm từ miền Thực Dưỡng & lỗi gõ vùng miền / Telex (`PHRASE_CORRECTION_MAP`):**
   - Sửa đổi âm vùng miền: `gạo nứt` → `gạo lứt`, `chào ngược` → `trào ngược`, `bột xắn dây` → `bột sắn dây`, `tương tam ri` → `tương tamari`, `mơ muoi` → `mơ muối`.
   - Sửa lỗi gõ Telex: `gaoj luwts` → `gạo lứt`, `tieeur dduowngf` → `tiểu đường`, `huyeets asp` → `huyết áp`.
   - Đồng bộ từ đồng nghĩa bệnh lý: `đái tháo đường` → `tiểu đường`, `gut / gút` → `gout`, `mỡ trong máu / cholesterol` → `mỡ máu`.
3. **Sửa từ đơn mờ (Fuzzy Damerau-Levenshtein ≤ 1):**
   - Chống đảo phím (vd `tamrai → tamari`, `gut → gout`) dựa trên từ điển miền Thực Dưỡng.
4. **Nhận diện chủ đề tự động (`detectedTopics`):**
   - Phát hiện các cụm bệnh/chủ đề để ưu tiên điểm và gắn bài viết/sản phẩm liên quan.

### 5.2. Chỉ mục đảo mở rộng đến 5.000+ câu hỏi (`buildQuickQaSearchIndex`)
- Xây dựng 1 lần trong `useMemo` mỗi khi danh sách Q&A thay đổi:
  - `tokenToIds`: từ khóa đầy đủ + tiền tố 4 ký tự.
  - `bigramToIds`: cụm 2 từ liên tiếp (rất mạnh với từ ghép tiếng Việt như `gao lut`, `tieu duong`, `da day`).
  - `topicToIds`: nhóm chủ đề.
- Khi kho vượt quá `80` mục, `queryQuickQaIndexCandidates` thu hẹp xuống tối đa **60 ứng viên sáng giá nhất** trước khi chạy chấm điểm chi tiết → tốc độ tìm kiếm & gợi ý gõ trực tiếp luôn **< 1ms** ngay cả với 1.000–5.000 câu hỏi.

### 5.3. Logic chấm điểm (`scoreQaItem`) & Guardrail chống khớp nhầm
- Khớp chính xác câu hỏi / alias chuẩn (`length >= 6`, reverse containment `length >= 8`): `+55` điểm.
- Bigram tiêu đề/alias: `+18`, bigram tóm tắt: `+8` (giảm trọng số còn `+5/+2` nếu cả 2 từ thuộc nhóm từ cấu trúc chung `LOW_SIGNAL_TOKENS` như `hoi`, `chung`, `benh`, `anh`, `huong`, `chi`, `so`, `thuc`, `duong`).
- Token có nghĩa trùng tiêu đề (`+14`), thân bài (`+5`), hoặc fuzzy Damerau-Levenshtein ≤ 1 (`+11`).
- Tỷ lệ phủ token (`coverageRatio * 26`) + thưởng chủ đề (`+12`).
- **Guardrail chống dương tính giả:** Nếu câu hỏi dài (`>= 4` token) mà không khớp nguyên cụm và có `coverageRatio < 0.35` hoặc `strongMatchedCount < 1.2` → chặn điểm tối đa ở `44` để rơi xuống Tầng 2/3 thay vì trả lời lệch chủ đề.

### 5.4. 3 tầng tổng hợp câu trả lời (`answerQuickQuestion`)
| Tầng | Ngưỡng điểm | `confidence` | `shouldLogGap` | Hành vi trả lời |
| --- | --- | --- | --- | --- |
| Tầng 1 | `>= 52` (`>= 82` là `exact`) | `exact` / `high` | `false` | Trả lời trực tiếp mục khớp nhất + gắn tối đa 3 sản phẩm, 2 bài viết, 2 sách PDF + 3 câu hỏi tiếp theo |
| Tầng 2 | `28 – 51` | `composed` | `true` | Kết hợp mục chính + góc nhìn bổ sung từ mục đứng thứ 2 + gắn tài nguyên liên quan + ghi nhận vào Gap Inbox |
| Tầng 3 | `< 28` | `guided` | `true` | Trả lời theo khung nguyên lý Thực Dưỡng Hiện Đại phù hợp chủ đề + gợi ý sản phẩm/bài viết/sách nền tảng + nút hỏi chuyên viên Zalo + ghi nhận vào Gap Inbox |

---

## 6. Lược đồ cơ sở dữ liệu D1 (`quick_qa_*`)

Tự động khởi tạo bằng `CREATE TABLE IF NOT EXISTS` trong `ensureQuickQaTablesD1(env)`:

1. **`quick_qa_settings`** (`id = 1`):
   - `sheets_folder_id`, `media_folder_id`, `auto_sync_interval_minutes`, `is_auto_sync_enabled`, `last_synced_at`, `last_sync_error`, `total_sheets_scanned`, `updated_at`.
2. **`quick_qa_items`**:
   - `id PRIMARY KEY`, `topic`, `question`, `aliases_json`, `short_answer`, `answer`, `caution`, `image_url`, `image_alt`, `product_handles_json`, `article_slugs_json`, `book_slugs_json`, `follow_ups_json`, `priority`, `source` (`core` | `google_sheet` | `admin`), `source_sheet_name`, `hit_count`, `is_active`, `updated_at`.
3. **`quick_qa_unanswered`** (Hàng đợi mở rộng độ phủ):
   - `id PRIMARY KEY`, `original_query`, `corrected_query`, `normalized_key UNIQUE`, `hit_count`, `matched_topic`, `best_score`, `status` (`pending` | `answered` | `dismissed`), `first_asked_at`, `last_asked_at`.
4. **`quick_qa_media`** (Chỉ mục ảnh MEDIA & metadata tránh ghi R2 trùng):
   - `normalized_name PRIMARY KEY`, `file_name`, `drive_file_id`, `url`, `r2_key`, `mime_type`, `modified_time`, `updated_at`.
5. **`quick_qa_sync_logs`** (Lịch sử đồng bộ gần nhất):
   - `id PRIMARY KEY`, `trigger_source`, `status`, `sheets_scanned`, `items_synced`, `media_indexed`, `r2_mirrored`, `error_message`, `started_at`, `finished_at`.

---

## 7. Hợp đồng API (Worker & Express đồng nhất 100%)

### Public Endpoints (không cần đăng nhập)
- `GET /api/quick-qa/knowledge`
  - Hỗ trợ `If-None-Match` → trả `304 Not Modified`.
  - Trả về `{ items, topics, total_items, coverage_percent, config, cache_layer }`.
- `POST /api/quick-qa/log-question`
  - Body: `{ original_query, corrected_query?, matched_item_id?, matched_topic?, best_score?, is_gap? }`.
  - Chỉ ghi D1 khi `is_gap === true` (chống trùng 10 phút/query trong isolate RAM).

### Admin Endpoints (yêu cầu Bearer Token + quyền module `'quick-qa'`)
- `GET /api/admin/quick-qa/overview` — Lấy toàn bộ cấu hình, KPI độ phủ, danh sách Q&A, danh sách `unanswered`, `media`, và `sync_logs`.
- `POST /api/admin/quick-qa/sync` — Body `{ mirror_r2?: boolean }`. Quét toàn bộ Google Sheets & thư mục MEDIA, upsert lô 50 vào D1, nhân bản ảnh mới sang R2, dựng lại snapshot KV.
- `PATCH /api/admin/quick-qa/config` — Cập nhật URL/ID thư mục Google Sheets, thư mục MEDIA, chu kỳ auto-sync.
- `POST /api/admin/quick-qa/items` — Thêm/cập nhật 1 câu Q&A; nếu truyền `from_unanswered_id`, tự đánh dấu câu trong hàng đợi Gap là `answered`.
- `DELETE /api/admin/quick-qa/items/:id` — Xóa 1 câu Q&A và làm mới KV.
- `DELETE /api/admin/quick-qa/unanswered/:id` — Bỏ qua/ẩn 1 câu hỏi trong Gap Inbox.
- `POST /api/admin/quick-qa/upload-media` — Tải ảnh trực tiếp (Base64) lên R2 (`quickqa/<slug>-<ts>.<ext>`) và trả URL `/media/quickqa/...`.

---

## 8. Quy chuẩn tích hợp UI/UX

1. **Nút nổi góc dưới bên phải (`OmniConsultationDock.tsx`):**
   - **Desktop (`>= 768px`):** Đặt ngay bên trái `[Chat Zalo]` và `[Tư vấn]` trong cùng thanh dock góc dưới phải (`bg-[#FAF8F4] text-[#1E352B] border border-[#C89B3C] hover:bg-[#2D4A3E] hover:text-white min-h-[44px]`).
   - **Mobile (`< 768px`):** Nút nổi gọn đặt tại `fixed right-3.5 bottom-[74px] z-40 md:hidden` ngay phía trên `MobileBottomBar`.
   - **Lazy Loading:** `QuickQaExperience` chỉ được tải bằng `React.lazy` khi khách bấm nút lần đầu → không làm nặng bundle trang chủ.
   - **Tự ẩn thông minh:** Tự ẩn nút nổi khi khách đang đứng sẵn ở trang `/hoi-nhanh`, hỗ trợ phím `Escape` để đóng, có nút mở rộng sang trang đầy đủ `/hoi-nhanh?q=...`.
2. **Trang đầy đủ (`/hoi-nhanh`):**
   - Bố cục 2 cột: trái là khung hội thoại AI `QuickQaExperience`, phải là danh bạ hỏi–đáp lọc theo nhóm bệnh + ô lọc nhanh; bấm câu hỏi nào ở danh bạ sẽ gửi thẳng sang khung hội thoại.
3. **Liên kết chéo thương mại & tri thức tự nhiên:**
   - Trong mỗi câu trả lời hiển thị gọn: thẻ **Sản phẩm gợi ý** (xem chi tiết hoặc `+ Giỏ` 1 chạm), **Bài viết Cẩm Nang Sức Khỏe**, **Sách PDF miễn phí** (mở `/thu-vien-sach-thuc-duong?book=...`), nút **Chia sẻ MXH 1 chạm** (`SocialShareTrigger`), và nút **Nhắn Zalo chuyên viên**.
4. **Ràng buộc an toàn giao diện:**
   - Không dùng `window.alert` hoặc `window.open` (luôn dùng `<a target="_blank" rel="noopener noreferrer">` và banner trạng thái nội tuyến).

---

## 9. Hướng dẫn cho Gemini / Claude khi nâng cấp hoặc tái sử dụng

Khi nhận yêu cầu chỉnh sửa hoặc mang module **Hỏi Nhanh** sang dự án khác, AI assistant cần tuân thủ:

1. **Giữ nguyên 5 tầng cache & Gap-Only Logging:** Không thay tìm kiếm client-side bằng query `SELECT ... LIKE` trực tiếp vào D1 cho mỗi lần khách gõ/hỏi.
2. **Khi thêm/đổi thuật toán chấm điểm (`quickQaEngine.ts`):**
   - Luôn chạy `npm test` (tối thiểu bảo đảm bộ test `src/utils/quickQaEngine.test.ts` pass 100%, đặc biệt case guardrail chống khớp nhầm và chỉ mục đảo 1.000+ mục).
3. **Khi mở rộng nguồn dữ liệu Google Sheets:**
   - Chỉ cần tạo thêm file Google Sheet mới (hoặc thêm dòng mới) trong thư mục Drive Q&A theo đúng bảng cột Mục 3.2, tải ảnh minh họa vào thư mục MEDIA, rồi bấm **Đồng bộ ngay** trong Admin → **Hỏi nhanh (Sheets/KV)**.
4. **Biến môi trường & Bindings Cloudflare (`wrangler.toml`):**
   - `DB` (D1Database), `KV` hoặc `CACHE_KV` (KVNamespace), `R2` (R2Bucket), và secret `GOOGLE_DRIVE_API_KEY`.
5. **Kiểm tra sau mọi chỉnh sửa code:**
   - Chạy đồng thời `npm test`, `npm run lint` (`tsc --noEmit && tsx scripts/check-hooks-order.ts`) và `npm run build` để đảm bảo 0 lỗi TypeScript, 0 lỗi thứ tự React Hooks và Worker không dùng Node APIs.
