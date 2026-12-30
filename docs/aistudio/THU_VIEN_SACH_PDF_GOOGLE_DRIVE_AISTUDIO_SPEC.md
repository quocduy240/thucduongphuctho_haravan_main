# ĐẶC TẢ KỸ THUẬT AI STUDIO: TÍCH HỢP THƯ VIỆN CHIA SẺ SÁCH `.PDF` TỪ GOOGLE DRIVE CÔNG KHAI

> **Mục đích:** Tài liệu đặc tả độc lập (Self-Contained Blueprint) dùng để đính kèm trực tiếp vào **Google AI Studio Build** khi muốn tích hợp nhanh một **Thư viện chia sẻ sách điện tử `.pdf` miễn phí** vào bất kỳ dự án Web App nào (React/Vite, Next.js, Express, Cloudflare Workers/D1, Vercel...).
>
> **Cơ chế vận hành:** Chỉ cần chia sẻ công khai thư mục gốc trên Google Drive ở chế độ **"Bất kỳ ai có đường liên kết → Người xem"** (`Anyone with the link → Viewer`) và cấu hình 1 biến môi trường `GOOGLE_DRIVE_API_KEY` ở phía máy chủ — **khách truy cập không cần đăng nhập Google** vẫn xem trọn bìa sách, đọc thử PDF ngay trên trang và tải miễn phí mọi phiên bản `.pdf`.

---

## 1. KHỐI NHẬP THÔNG TIN NHANH (DÀNH CHO CHỦ DỰ ÁN KHI IMPORT VÀO AI STUDIO)

Khi đính kèm file `.md` này vào AI Studio cho một dự án web mới, chủ dự án chỉ cần gửi kèm prompt ngắn theo mẫu sau:

```text
Đọc file đặc tả THU_VIEN_SACH_PDF_GOOGLE_DRIVE_AISTUDIO_SPEC.md đính kèm và tích hợp trọn bộ module Thư viện sách PDF vào dự án hiện tại với thông tin sau:
- Link thư mục Google Drive gốc (đã chia sẻ công khai "Anyone with the link - Viewer"): https://drive.google.com/drive/folders/<NHAP_FOLDER_ID_CUA_BAN>?usp=drive_link
- Đường dẫn trang công khai: /thu-vien-sach
- Tên thư viện hiển thị: Thư Viện Sách <Tên Thương Hiệu>
- Tác giả mặc định (khi không có file metadata): <Tên Thương Hiệu>
- Chuyên mục mặc định: Tài Liệu Tổng Hợp
```

*(Nếu chủ dự án chỉ gửi mỗi link thư mục Google Drive mà không điền các dòng còn lại, AI Studio tự động trích xuất `FOLDER_ID`, dùng route `/thu-vien-sach` và khớp màu sắc/font chữ theo design system hiện có của webapp.)*

---

## 2. QUY ƯỚC TỔ CHỨC THƯ MỤC SÁCH TRÊN GOOGLE DRIVE

### 2.1. Yêu cầu quyền chia sẻ (Bắt buộc)
- Thư mục gốc trên Google Drive **BẮT BUỘC** đặt quyền chia sẻ: **Quyền truy cập chung → Bất kỳ ai có đường liên kết → Vai trò: Người xem** (*Anyone with the link → Viewer*).
- Tất cả thư mục con và tệp `.pdf` bên trong sẽ tự động thừa hưởng quyền xem công khai này (trừ các thư mục con bị chỉnh riêng sang "Bị hạn chế").

### 2.2. Hỗ trợ quét đệ quy tự động tới 4 cấp thư mục
Bộ quét Google Drive phải hỗ trợ đồng thời **5 cách tổ chức thực tế** mà chủ dự án hay dùng:

1. **Chuẩn 1 cấp đánh số (Khuyên dùng):**
   ```text
   Thu_Muc_Goc/
   ├── 01_ten_sach_thu_nhat/
   │   ├── ten_sach_v1.0.pdf
   │   ├── ten_sach_v2.1.pdf        ← Tự chọn làm bản mới nhất (Latest)
   │   ├── cover.jpg                ← (Tùy chọn) Ảnh bìa riêng
   │   └── book.json                ← (Tùy chọn) Metadata tùy chỉnh
   ├── 02_ten_sach_thu_hai/
   │   └── ten_sach_tai_ban_2.pdf   ← Không có cover.jpg? Tự lấy ảnh trang 1 của PDF!
   ```
2. **Phân tầng theo Chuyên mục (2–4 cấp):**
   ```text
   Thu_Muc_Goc/
   ├── Dinh Dưỡng & Sức Khỏe/       ← Tự nhận làm Chuyên mục (Category)
   │   ├── 01_cam_nang_an_lanh/
   │   │   └── cam_nang_v1.pdf
   │   └── 02_bai_thuoc_dan_gian/
   │       └── bai_thuoc_2026.pdf
   └── Kỹ Năng & Học Thuật/         ← Tự nhận làm Chuyên mục thứ 2
       └── 03_phuong_phap_hoc/
           └── phuong_phap_v3.pdf
   ```
3. **Thư mục phiên bản lồng nhau trong thư mục sách:**
   ```text
   01_ten_sach/
   ├── ten_sach_v2.pdf
   └── ban_cu/
       └── ten_sach_v1.pdf          ← Tự gom thành phiên bản cũ của cùng đầu sách 01
   ```
4. **Lối tắt Google Drive (`application/vnd.google-apps.shortcut`):**
   - Hỗ trợ cả lối tắt trỏ tới thư mục sách/chuyên mục và lối tắt trỏ tới tệp `.pdf` (tự truy vấn metadata của `shortcutDetails.targetId` để lấy dung lượng, ngày sửa và link tải chính xác).
5. **Tệp `.pdf` đặt trực tiếp** trong thư mục gốc hoặc thư mục chuyên mục → tự tạo thành đầu sách độc lập, không bỏ sót tệp nào.

### 2.3. Quy tắc tự động nhận diện thứ tự sách & xếp hạng phiên bản `.pdf`
- **Tên thư mục sách:** Regex `/^(\d{1,4})\s*[_\-.–—\s]+\s*(.+)$/`
  - Trích xuất `bookNumber` (`1`, `2`, `12`...), `folderCode` (`"01"`, `"02"`, `"12"`), chuẩn hóa tiêu đề (`01_thuc_duong_can_ban` → `"Thuc Duong Can Ban"`, giữ nguyên chữ hoa/dấu tiếng Việt nếu tên gốc đã viết đẹp), tạo `slug` SEO duy nhất (`01-thuc-duong-can-ban`).
  - Thư mục không đánh số có `bookNumber = 9999` (xếp sau các tập có đánh số).
- **Xếp hạng phiên bản `.pdf` (`versionRank` cao nhất = Bản mặc định mới nhất):**
  1. Semantic version (`v2`, `v2.1`, `ver_3`, `version-1.2`): rank `3_000_000_000 + major*1_000_000 + minor*1_000 + patch` → nhãn `v2.1`.
  2. Tái bản / Ấn bản (`tai_ban_3`, `tái bản lần 2`, `phien_ban_4`, `ed2`): rank `2_000_000_000 + num*1000` → nhãn `Tái bản lần 3` / `Phiên bản 4`.
  3. Revision (`r1`, `rev_2`): rank `2_000_000_000 + num*1000` → nhãn `Bản R2`.
  4. Ngày trong tên tệp (`2026-03-15`, `2026_03`, `20260315`): rank `1_000_000_000 + YYYYMMDD` → nhãn `Bản 2026.03.15`.
  5. Năm trong tên tệp (`2026`): rank `500_000_000 + YYYY*10000` → nhãn `Bản 2026`.
  6. Fallback theo `modifiedTime` của Google Drive → nhãn `Bản DD/MM/YYYY`.
- **Tệp metadata tùy chọn `book.json` / `metadata.json` (<= 32KB) trong thư mục sách:**
  ```json
  {
    "title": "Tên sách hiển thị chuẩn",
    "author": "Tên tác giả / Nhóm biên soạn",
    "category": "Chuyên mục sách",
    "description": "Mô tả ngắn gọn về nội dung cuốn sách..."
  }
  ```

---

## 3. KIẾN TRÚC KỸ THUẬT & CÁC NGUYÊN TẮC BẮT BUỘC (ZERO-BUG GUARDRAILS)

### 3.1. Nguyên tắc bảo mật & quyền riêng tư bắt buộc
1. **KHÔNG mở hoặc để lộ thư mục gốc Google Drive trên giao diện công khai:**
   - Giao diện công khai (`/thu-vien-sach`) **TUYỆT ĐỐI KHÔNG** có nút/link "Mở thư mục Google Drive", không hiển thị Folder ID hay đường dẫn Drive gốc.
   - Các API công khai (`GET /api/library/books`, `GET /api/library/books/:slug`) **PHẢI ẩn (redact)** hoàn toàn `root_folder_id: ''`, `root_folder_url: ''`, `drive_folder_id: ''`, `drive_folder_name: ''`.
   - Chỉ hiển thị: danh mục sách, ảnh bìa đầy đủ, nút **Xem trước (đọc thử PDF ngay trong trang)**, nút **Tải PDF trực tiếp** và modal **Chọn phiên bản PDF**.
2. **Bảo vệ `GOOGLE_DRIVE_API_KEY` phía máy chủ:**
   - Tuyệt đối không dùng tiền tố `VITE_` / `NEXT_PUBLIC_`, không nhúng vào bundle client, không tạo ô nhập API key trong UI trình duyệt.
   - Mọi lệnh quét thư mục và stream tải file qua Google Drive API v3 đều chạy qua backend route (`/api/library/*` và `/api/admin/library/*`).
3. **Chống SSRF & Header Injection:**
   - `extractDriveFolderId(input)` chỉ chấp nhận ID khớp `/^[a-zA-Z0-9_-]{10,128}$/` hoặc URL thuộc host `drive.google.com` / `docs.google.com`.
   - `sanitizePdfFilename(name)` loại bỏ `/`, `\`, ký tự điều khiển `\r\n`, dấu `"` trước khi gán vào header `Content-Disposition: attachment; filename="..."`.

### 3.2. Các lỗi thực chiến BẮT BUỘC phải phòng tránh sẵn trong code
1. **Lỗi Cloudflare Workers `TypeError: Illegal invocation` trên `fetch`:**
   - Trên Cloudflare Workers, gọi `params.fetchImpl(url, init)` khi `fetchImpl === globalThis.fetch` sẽ bị lỗi `Illegal invocation: function called with incorrect 'this' reference`.
   - **Bắt buộc:** Luôn bọc mặc định `const fetchImpl: typeof fetch = options.fetchImpl ? (input, init) => options.fetchImpl!(input, init) : (input, init) => globalThis.fetch(input, init);` và destructure `const { fetchImpl } = params;` rồi gọi `await fetchImpl(...)` như hàm độc lập.
2. **Lỗi Google Drive API Key trả về `HTTP 200 { "files": [] }` (báo ảo 0 sách) khi thư mục bị "Bị hạn chế":**
   - Google Drive API v3 `GET /drive/v3/files?q='<folderId>' in parents&key=<API_KEY>` trả về `200 OK` với mảng rỗng thay vì `403/404` khi thư mục gốc đang ở chế độ riêng tư!
   - **Bắt buộc:** Bước 1 của `scanGoogleDriveBookLibrary` **PHẢI gọi kiểm tra metadata thư mục gốc trước**:
     `GET https://www.googleapis.com/drive/v3/files/{rootFolderId}?fields=id,name,mimeType,shortcutDetails(targetId,targetMimeType)&supportsAllDrives=true&key={API_KEY}`
     Nếu trả về `401`/`403`/`404`, ném lỗi tiếng Việt rõ ràng yêu cầu bật chia sẻ **"Bất kỳ ai có đường liên kết → Người xem"** thay vì báo "Đồng bộ thành công: 0 đầu sách".
3. **Chống xóa trắng kho sách khi lỗi quyền tạm thời:**
   - Chỉ đánh dấu `is_active = 0` với các sách bị xóa khỏi Drive **khi và chỉ khi** lần quét tìm thấy `scannedBooks.length > 0`.
4. **Giới hạn an toàn đệ quy cho Serverless / Workers:**
   - Dùng `visitedFolders: Set<string>` chống vòng lặp vô hạn do Shortcut, giới hạn `MAX_SCAN_DEPTH = 4`, `MAX_FOLDERS_SCANNED = 120`, đồng thời xử lý song song có kiểm soát (`concurrency = 4..5`).
5. **Pure Web Standard Module:**
   - Tách riêng `src/utils/bookLibraryDrive.ts` **0 import Node.js** (`fetch`, `URL`, `Intl` chuẩn Web) để dùng chung cho cả Cloudflare Workers, Node/Express, Next.js Edge và Unit Tests.

---

## 4. CẤU TRÚC FILE & CƠ SỞ DỮ LIỆU

### 4.1. Danh sách file cần tạo trong dự án đích
- `src/types/bookLibrary.ts` — Kiểu dữ liệu TypeScript (`LibraryBook`, `LibraryBookVersion`, `LibrarySyncLog`, `LibraryConfigSummary`, `LibraryBooksResponse`, `LibrarySyncResponse`).
- `src/utils/bookLibraryDrive.ts` — Bộ quét Google Drive đệ quy chuẩn Web Standard + bộ phân tích tên thư mục, xếp hạng phiên bản, sanitize tên file, helper URL preview/thumbnail/download.
- `src/utils/bookLibraryDrive.test.ts` — Bộ kiểm thử đơn vị (SSRF, parse tên sách, xếp hạng version, đệ quy chuyên mục/shortcut/PDF trực tiếp, lỗi thư mục riêng tư, test chống `Illegal invocation`).
- Backend routes (chọn theo stack dự án, hoặc cả 2 nếu dự án dùng Express dev + Cloudflare Worker prod):
  - `migrations/xxxx_book_library.sql` (nếu dùng D1 / SQLite / PostgreSQL)
  - `src/routes/bookLibraryWorkerRoutes.ts` (Cloudflare Workers + D1 + Edge Cache + Cron auto-sync)
  - `src/routes/bookLibraryExpressRoutes.ts` (Express + lưu trữ file `.data/book-library-store.json` hoặc DB của dự án)
- Frontend:
  - `src/pages/BookLibraryPage.tsx` — Trang công khai hiển thị tủ sách, lọc chuyên mục, đọc thử PDF, tải PDF, chọn phiên bản.
  - `src/components/admin/AdminBookLibraryTab.tsx` — Tab quản trị trong Admin (cấu hình thư mục gốc, chu kỳ tự cập nhật, nút đồng bộ ngay, sửa metadata sách, ghim phiên bản mặc định, xem nhật ký đồng bộ).

### 4.2. Schema cơ sở dữ liệu chuẩn (SQLite / Cloudflare D1 — dễ chuyển sang PostgreSQL)
```sql
CREATE TABLE IF NOT EXISTS library_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  root_folder_id TEXT NOT NULL,
  auto_sync_interval_minutes INTEGER NOT NULL DEFAULT 15,
  is_auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
  last_synced_at TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS library_books (
  id TEXT PRIMARY KEY,
  book_number INTEGER NOT NULL DEFAULT 9999,
  folder_code TEXT DEFAULT '',
  drive_folder_id TEXT UNIQUE NOT NULL,
  drive_folder_name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT DEFAULT '',
  category TEXT DEFAULT 'Tài Liệu Tổng Hợp',
  description TEXT DEFAULT '',
  cover_drive_file_id TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  pinned_version_id TEXT DEFAULT '',
  latest_version_id TEXT DEFAULT '',
  latest_version_label TEXT DEFAULT '',
  latest_file_size_bytes INTEGER DEFAULT 0,
  latest_modified_time TEXT DEFAULT '',
  version_count INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  is_published INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS library_book_versions (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL,
  drive_file_id TEXT UNIQUE NOT NULL,
  file_name TEXT NOT NULL,
  version_label TEXT NOT NULL,
  version_rank INTEGER NOT NULL DEFAULT 0,
  release_notes TEXT DEFAULT '',
  file_size_bytes INTEGER DEFAULT 0,
  mime_type TEXT DEFAULT 'application/pdf',
  md5_checksum TEXT DEFAULT '',
  drive_modified_time TEXT DEFAULT '',
  drive_version TEXT DEFAULT '1',
  web_view_link TEXT DEFAULT '',
  web_content_link TEXT DEFAULT '',
  is_latest INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  download_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS library_sync_logs (
  id TEXT PRIMARY KEY,
  trigger_source TEXT NOT NULL DEFAULT 'auto_api_key',
  status TEXT NOT NULL DEFAULT 'success',
  root_folder_id TEXT NOT NULL,
  books_found INTEGER DEFAULT 0,
  books_added INTEGER DEFAULT 0,
  books_updated INTEGER DEFAULT 0,
  versions_found INTEGER DEFAULT 0,
  versions_added INTEGER DEFAULT 0,
  versions_updated INTEGER DEFAULT 0,
  error_message TEXT DEFAULT '',
  synced_by TEXT DEFAULT '',
  duration_ms INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_library_books_order ON library_books(is_active, is_published, book_number);
CREATE INDEX IF NOT EXISTS idx_library_versions_book ON library_book_versions(book_id, is_active, is_latest, version_rank DESC);
```

---

## 5. HỢP ĐỒNG API & CƠ CHẾ TỰ ĐỘNG CẬP NHẬT SÁCH MỚI

### 5.1. Public API (Khách không cần đăng nhập)
| Method | Endpoint | Chức năng & Quy tắc bắt buộc |
|---|---|---|
| `GET` | `/api/library/books` | Hỗ trợ `?q=`, `?category=`, `?sort=number\|updated\|downloads`. **Tự động đồng bộ:** Nếu kho đang trống (`books.length === 0`) và `GOOGLE_DRIVE_API_KEY` có sẵn → `await` đồng bộ ngay lần đầu; nếu đã có sách nhưng quá chu kỳ `auto_sync_interval_minutes` → chạy đồng bộ ngầm (non-blocking `waitUntil` / background promise) để tự phát hiện thư mục sách mới & bản PDF mới. **Ẩn hoàn toàn** `root_folder_id`, `root_folder_url`, `drive_folder_id`, `drive_folder_name`. |
| `GET` | `/api/library/books/:slug` | Chi tiết 1 đầu sách và toàn bộ các phiên bản `.pdf` còn hoạt động (đã ẩn `drive_folder_id`, `drive_folder_name`). |
| `GET` | `/api/library/download/:fileId` | Kiểm tra `fileId` hợp lệ & tồn tại trong DB, tăng `download_count` cho cả phiên bản và đầu sách, sau đó **stream trực tiếp file PDF** từ `https://www.googleapis.com/drive/v3/files/{fileId}?alt=media&supportsAllDrives=true&key={GOOGLE_DRIVE_API_KEY}` với header `Content-Type: application/pdf` và `Content-Disposition: attachment; filename="<safeName>"` (fallback 302 redirect sang `https://drive.google.com/uc?export=download&id={fileId}` nếu stream lỗi). |

### 5.2. Admin API (Bảo vệ bằng phiên đăng nhập Admin của dự án)
| Method | Endpoint | Chức năng |
|---|---|---|
| `GET` | `/api/admin/library/overview` | Trả về toàn bộ đầu sách (kể cả ẩn/chưa có PDF), 30 log đồng bộ gần nhất, cấu hình thư mục gốc & trạng thái `server_api_key_configured`. |
| `POST` | `/api/admin/library/sync` | Quét đệ quy Google Drive ngay lập tức bằng `GOOGLE_DRIVE_API_KEY` phía server, upsert sách mới & phiên bản mới, xóa cache, trả về `summary` gồm `folders_scanned`, `books_found`, `books_added`, `books_updated`, `versions_found`, `versions_added`, `duration_ms`. |
| `PATCH` | `/api/admin/library/settings` | Lưu `root_folder_id` (nhận cả link Drive đầy đủ hoặc ID), `auto_sync_interval_minutes` (5–1440), `is_auto_sync_enabled`. |
| `PATCH` | `/api/admin/library/books/:id` | Sửa `title`, `author`, `category`, `description`, `is_published`, `pinned_version_id`. Khi đồng bộ lại từ Drive, luôn giữ nguyên các chỉnh sửa thủ công của Admin. |
| `PATCH` | `/api/admin/library/versions/:id` | Sửa `version_label`, `release_notes`, ẩn/hiện phiên bản (`is_active`), hoặc đặt làm **Bản tải mặc định** (`promote_to_latest: true` → ghim vào `pinned_version_id`). |

### 5.3. Tự động đồng bộ định kỳ (Cron)
- Nếu chạy trên Cloudflare Workers: khai báo `[triggers] crons = ["*/15 * * * *"]` trong `wrangler.toml` và gọi `autoSyncBookLibraryOnCronD1(env, invalidateCache)` trong `scheduled()`.
- Nếu chạy trên Express / VPS: ngoài cơ chế Stale-While-Revalidate khi khách mở trang, có thể bật `setInterval` hoặc cron hệ thống gọi hàm đồng bộ theo chu kỳ cấu hình.

---

## 6. ĐẶC TẢ GIAO DIỆN UI/UX (HIỂN THỊ TRỌN BÌA SÁCH & TỔ CHỨC TRỰC QUAN)

### 6.1. Hiển thị trọn 100% bìa sách không bị cắt xén
- **Tỷ lệ khung bìa:** Dùng khung dọc tỷ lệ sách chuẩn `aspect-[3/4]` có nền giấy trung tính (như `#F3EFE8`) và khoảng đệm thoáng (`p-5 sm:p-6`).
- **Quy tắc chống cắt ảnh:** Ảnh bìa bên trong **BẮT BUỘC dùng `object-contain` (`max-h-full max-w-full w-auto h-auto`)** kết hợp bóng đổ tự nhiên như quyển sách dựng đứng trên kệ và viền mỏng `ring-1 ring-black/8`. Tuyệt đối không dùng `object-cover` trên khung ngang `4:3`/`16:9` và không dán tem/badge đè lên mặt bìa sách.
- **Chuỗi tự động lấy ảnh bìa 3 tầng (đảm bảo 100% sách đều có bìa đẹp):**
  1. Nếu thư mục sách có ảnh riêng (`cover.jpg`, `bia.png`, `thumb.webp`...) → dùng `https://drive.google.com/thumbnail?id={cover_drive_file_id}&sz=w1000`.
  2. Nếu không có ảnh bìa riêng (hoặc ảnh lỗi) → **tự động lấy ảnh bìa trang 1 của tệp `.pdf` bản mới nhất** qua `https://drive.google.com/thumbnail?id={latest_pdf_drive_file_id}&sz=w1000` (luôn gắn `referrerPolicy="no-referrer"`).
  3. Nếu cả 2 tầng trên đều lỗi mạng → hiển thị bìa cứng Editorial tỷ lệ `2:3` thiết kế bằng CSS (tên sách font serif, số tập, tác giả, nhãn phiên bản) để không bao giờ hiện khung ảnh vỡ.

### 6.2. Tổ chức trực quan cho bạn đọc
- **Phần đầu trang (Editorial Masthead):** Breadcrumb, tiêu đề thư viện, mô tả ngắn gọn và thống kê sạch dạng chữ (tổng đầu sách · tổng chuyên mục · tổng bản PDF · tổng lượt tải · ngày cập nhật) — không dùng hộp pill rườm rà.
- **Thanh lọc chuyên mục ngang:** Tab `Tất cả sách (N)` + từng chuyên mục với số lượng đầu sách, cuộn ngang mượt trên di động.
- **Thanh công cụ khám phá:** Ô tìm kiếm tức thì (theo tên sách, số tập `01`, tác giả, chuyên mục, tên file/phiên bản) + Bộ sắp xếp (`Thứ tự bộ sách 01 → 99`, `Mới cập nhật nhất`, `Được tải nhiều nhất`) + Nút chuyển đổi chế độ xem **Kệ sách (Grid 1/2/3/4 cột)** và **Danh sách chi tiết (List View)**.
- **Tự động gom nhóm theo Kệ chuyên mục:** Khi đang xem `Tất cả sách`, không nhập từ khóa tìm kiếm, sắp xếp mặc định và có từ 2 chuyên mục trở lên → chia thành từng kệ rõ ràng (`01. Tên Chuyên Mục · X đầu sách`) kèm nút `Lọc riêng chuyên mục này`.
- **Hành động trực tiếp trên mỗi thẻ sách:**
  - Click vào bìa hoặc tên sách hoặc nút **Xem trước** → mở **Modal Đọc thử PDF ngay trong trang** (`<iframe src="https://drive.google.com/file/d/{drive_file_id}/preview" />`) có sẵn menu đổi phiên bản và nút **Tải PDF**.
  - Nút **Tải PDF** → tải trực tiếp file `.pdf` bản mới nhất qua `/api/library/download/{drive_file_id}`.
  - Nếu sách có từ 2 phiên bản PDF trở lên → hiện dòng `Xem đủ N phiên bản PDF` mở **Modal Lịch sử phiên bản** (hiển thị bìa sách thu gọn không cắt xén + danh sách mọi ấn bản kèm nút Xem trước & Tải PDF từng bản).

### 6.3. Tab Quản trị Admin (`AdminBookLibraryTab`)
- Nút **Đồng bộ ngay từ Google Drive** (hiển thị rõ số thư mục con đã quét, số sách/PDF mới và cập nhật).
- Nếu đồng bộ trả về `0` đầu sách hoặc `0` PDF → hiển thị khung cảnh báo màu vàng hướng dẫn kiểm tra lại quyền chia sẻ công khai của thư mục gốc và các thư mục con.
- Form cấu hình Link/ID thư mục gốc + chu kỳ tự kiểm tra (phút) + bật/tắt tự đồng bộ.
- Danh sách quản lý từng đầu sách (sửa tên, tác giả, chuyên mục, mô tả, ẩn/hiện) và từng phiên bản PDF (sửa nhãn phiên bản, ghi chú thay đổi, nút **Đặt mặc định**, ẩn/hiện).
- Bảng nhật ký 10–30 lần đồng bộ gần nhất (thời gian, nguồn kích hoạt, kết quả hoặc thông báo lỗi chi tiết).

---

## 7. HƯỚNG DẪN CHI TIẾT CẤU HÌNH `GOOGLE_DRIVE_API_KEY` TRÊN MÁY CHỦ

Đây là bước duy nhất chủ dự án cần thao tác 1 lần trên Google Cloud Console để mọi máy chủ (Cloudflare Workers, Node/Express, Vercel...) tự động quét thư mục Drive công khai và stream tải file `.pdf` miễn phí 24/7.

### Bước 1: Tạo hoặc chọn Google Cloud Project
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Ở thanh trên cùng, chọn Project hiện có của dự án hoặc bấm **New Project** → đặt tên (ví dụ: `pdf-book-library`) → bấm **Create**.

### Bước 2: Bật Google Drive API
1. Vào menu **APIs & Services → Library** (hoặc tìm `Google Drive API` ở thanh tìm kiếm trên cùng).
2. Chọn **Google Drive API**.
3. Bấm nút **Enable** (Bật). *(Chờ khoảng 5–10 giây cho tới khi chuyển sang trạng thái Enabled; Google Drive API miễn phí hạn mức rất lớn cho nhu cầu đọc danh sách & tải sách.)*

### Bước 3: Tạo API Key
1. Vào menu **APIs & Services → Credentials**.
2. Bấm **+ CREATE CREDENTIALS** ở phía trên → chọn **API key**.
3. Sao chép chuỗi key vừa tạo (có dạng `AIzaSy...`).

### Bước 4: Giới hạn bảo mật cho API Key (Rất quan trọng!)
1. Bấm vào tên API Key vừa tạo (hoặc biểu tượng cây bút *Edit API key*).
2. Tại mục **API restrictions** (Giới hạn API):
   - Chọn **Restrict key**.
   - Tích chọn duy nhất **Google Drive API** → bấm **OK**.
3. Tại mục **Application restrictions** (Giới hạn ứng dụng):
   - **Nếu triển khai trên Cloudflare Workers / Vercel / Render / AI Studio Serverless:** Giữ ở **None** (vì hạ tầng serverless dùng dải IP outbound động và API Key chỉ nằm bí mật trên máy chủ, không bao giờ gửi xuống trình duyệt).
   - **Nếu triển khai trên VPS có IP tĩnh cố định:** Có thể chọn **IP addresses** và điền IPv4/IPv6 của máy chủ.
   - **LƯU Ý TRÁNH LỖI 403:** **KHÔNG chọn** *Websites (HTTP referrers)*! Vì API Key được gọi từ phía server (`fetch` backend không gửi header `Referer`), chọn HTTP referrers sẽ khiến Google trả về lỗi `403 Requests from referer <empty> are blocked`.
4. Bấm **Save** (Lưu) và chờ 1–2 phút để Google cập nhật cấu hình.

### Bước 5: Mở quyền chia sẻ công khai cho thư mục sách trên Google Drive
1. Mở thư mục gốc chứa sách trên [Google Drive](https://drive.google.com/).
2. Bấm dấu mũi tên cạnh tên thư mục gốc → chọn **Chia sẻ (Share) → Chia sẻ**.
3. Ở mục **Quyền truy cập chung (General access)**:
   - Đổi từ **Bị hạn chế (Restricted)** sang **Bất kỳ ai có đường liên kết (Anyone with the link)**.
   - Đặt vai trò là **Người xem (Viewer)**.
4. Bấm **Sao chép đường liên kết (Copy link)** và bấm **Xong (Done)**.
5. **Mẹo kiểm tra nhanh:** Dán link thư mục đó vào một **Cửa sổ Ẩn danh (Incognito)** chưa đăng nhập Google. Nếu thấy được các thư mục sách bên trong (không bị chuyển hướng sang trang đăng nhập Google) là đã chia sẻ đúng!

### Bước 6: Cấu hình biến môi trường `GOOGLE_DRIVE_API_KEY` theo từng nền tảng

#### A. Cloudflare Workers / Cloudflare Pages (Khuyên dùng cho production)
- **Cách 1 (CLI Wrangler):**
  ```bash
  npx wrangler secret put GOOGLE_DRIVE_API_KEY
  # Dán chuỗi AIzaSy... rồi nhấn Enter
  ```
- **Cách 2 (Cloudflare Dashboard):**
  1. Vào **Cloudflare Dashboard → Workers & Pages → chọn Worker của dự án**.
  2. Vào tab **Settings → Variables and Secrets → + Add**.
  3. Chọn **Type: Secret**, **Variable name: `GOOGLE_DRIVE_API_KEY`**, **Value: `AIzaSy...`**.
  4. Bấm **Deploy** để áp dụng ngay.

#### B. Node.js / Express / VPS / Docker / AI Studio Dev
1. Khai báo mẫu (không điền key thật) trong `.env.example`:
   ```env
   GOOGLE_DRIVE_API_KEY=
   ```
2. Điền key thật vào biến môi trường máy chủ hoặc file `.env` cục bộ (đã nằm trong `.gitignore`):
   ```env
   GOOGLE_DRIVE_API_KEY=AIzaSy_YOUR_REAL_KEY_HERE
   ```
3. Khởi động lại server để nạp biến môi trường mới.

#### C. Vercel / Netlify / Render / Railway
- Vào mục **Project Settings → Environment Variables**.
- Thêm biến tên chính xác là `GOOGLE_DRIVE_API_KEY` (không thêm tiền tố `VITE_` hay `NEXT_PUBLIC_`), chọn môi trường Production/Preview, lưu lại và Redeploy.

### Bước 7: Lệnh `curl` kiểm thử nhanh (xác minh trong 5 giây)
Thay `<FOLDER_ID>` và `<API_KEY>` rồi chạy thử trên terminal để chắc chắn cả quyền thư mục lẫn API Key đều thông suốt:

```bash
# 1. Kiểm tra đọc thông tin thư mục gốc (phải trả HTTP 200 kèm "mimeType": "application/vnd.google-apps.folder")
curl -s "https://www.googleapis.com/drive/v3/files/<FOLDER_ID>?fields=id,name,mimeType&supportsAllDrives=true&key=<API_KEY>"

# 2. Kiểm tra liệt kê các thư mục con bên trong (phải trả mảng "files" có dữ liệu)
curl -sG "https://www.googleapis.com/drive/v3/files" \
  --data-urlencode "q='<FOLDER_ID>' in parents and trashed = false" \
  --data-urlencode "fields=files(id,name,mimeType)" \
  --data-urlencode "supportsAllDrives=true" \
  --data-urlencode "includeItemsFromAllDrives=true" \
  --data-urlencode "key=<API_KEY>"
```

- **Nếu bước 1 trả lỗi `404 File not found`:** Thư mục gốc vẫn đang để chế độ **Bị hạn chế (Restricted)** → quay lại Bước 5 chuyển sang **Bất kỳ ai có đường liên kết → Người xem**.
- **Nếu bước 1 trả lỗi `403 API_KEY_HTTP_REFERRER_BLOCKED`:** Key đang bị giới hạn HTTP Referrer → quay lại Bước 4 đặt Application restrictions = **None**.
- **Nếu bước 1 trả lỗi `403 accessNotConfigured`:** Chưa bật **Google Drive API** → quay lại Bước 2 bấm Enable.

---

## 8. CHECKLIST NGHIỆM THU BẮT BUỘC CHO AI STUDIO SAU KHI TÍCH HỢP

Trước khi hoàn thành tích hợp vào dự án khách, AI Studio phải viết unit tests và xác nhận đạt toàn bộ các tiêu chí sau:

- [ ] **Quét đệ quy & Shortcut:** Test quét thành công cả cấu trúc phẳng (`01_sach/v1.pdf`), phân tầng chuyên mục (`Chuyen_Muc/01_sach/v2.pdf`), thư mục phiên bản lồng nhau (`01_sach/ban_cu/v1.pdf`), lối tắt Shortcut, và PDF đặt trực tiếp ở thư mục gốc.
- [ ] **Xếp hạng phiên bản:** Xác minh `v2.1` > `v1.0`, `tai_ban_3`, ngày tháng và cơ chế ghim bản mặc định trong Admin.
- [ ] **Cảnh báo thư mục riêng tư:** Xác minh khi `GET /files/{rootFolderId}` trả `404`/`403` bằng API Key sẽ ném lỗi tiếng Việt hướng dẫn chia sẻ công khai, tuyệt đối không báo ảo "0 đầu sách".
- [ ] **Chống `Illegal invocation`:** Unit test mock `globalThis.fetch` kiểm tra `this === undefined || this === globalThis` vượt qua 100%.
- [ ] **Bảo mật công khai:** API `/api/library/books` và giao diện công khai không chứa `root_folder_id`, `root_folder_url`, `drive_folder_id`, không có nút mở thư mục gốc Google Drive, và không để lộ `GOOGLE_DRIVE_API_KEY`.
- [ ] **Hiển thị trọn bìa sách:** Ảnh bìa dùng khung dọc `aspect-[3/4]` + `object-contain` + tự động fallback ảnh bìa trang 1 của tệp `.pdf` (`sz=w1000`) + bìa cứng editorial fallback.
- [ ] **Build & Lint:** Biên dịch TypeScript, chạy toàn bộ unit tests và lint đều đạt `0 lỗi`.
