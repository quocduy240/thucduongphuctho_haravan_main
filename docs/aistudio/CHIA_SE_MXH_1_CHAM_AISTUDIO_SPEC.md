# ĐẶC TẢ KỸ THUẬT AI STUDIO: TÍCH HỢP TÍNH NĂNG CHIA SẺ MẠNG XÃ HỘI 1 CHẠM (TỰ ĐỘNG COPY ẢNH & TÓM TẮT CHUẨN THƯƠNG HIỆU)

> **Mục đích:** Tài liệu đặc tả độc lập (*Self-Contained Blueprint*) dùng để đính kèm trực tiếp vào **Google AI Studio Build** nhằm tích hợp nhanh hệ thống **Chia sẻ mạng xã hội 1 chạm** cho **Bài viết**, **Sản phẩm**, **Tài liệu / Sách PDF**, **Khóa học** hoặc bất kỳ trang nội dung nào trên Web App (React/Vite, Next.js, SPA/SSR).
>
> **Giá trị cốt lõi:** Tối ưu thực tế cho hành vi người dùng tại **Việt Nam** (Facebook, Zalo, Messenger, Threads, Telegram, X và chia sẻ trực tiếp qua ứng dụng điện thoại). Chỉ với **1 chạm**, hệ thống tự động soạn sẵn **tóm tắt chuẩn thương hiệu + đường link chính thức + sao chép ảnh bìa vào bộ nhớ tạm (Clipboard)** để người dùng dán ngay lên dòng thời gian (*timeline*) mà không cần gõ lại nội dung hay chụp màn hình.

---

## 1. KHỐI NHẬP THÔNG TIN NHANH (DÀNH CHO CHỦ DỰ ÁN KHI IMPORT VÀO AI STUDIO)

Khi đính kèm file `.md` này vào một dự án AI Studio mới, chủ dự án chỉ cần gửi kèm prompt ngắn theo mẫu sau:

```text
Đọc file đặc tả CHIA_SE_MXH_1_CHAM_AISTUDIO_SPEC.md đính kèm và tích hợp trọn bộ hệ thống Chia sẻ MXH 1 chạm vào dự án hiện tại với cấu hình:
- Tên miền chính thức (Canonical Origin): https://<ten-mien-cua-ban>.com
- Tên thương hiệu: <Tên Thương Hiệu>
- Chữ ký thương hiệu cuối bài chia sẻ: — <Tên Thương Hiệu> | <Slogan ngắn>
- Bộ hashtag mặc định: #<TenThuongHieu> #<NganhHang>
- Loại nội dung cần gắn nút chia sẻ: Bài viết, Sản phẩm, Tài liệu PDF (hoặc tùy chỉnh theo dự án)
- Màu chủ đạo (Primary Color): Tự khớp theo Design System hiện có của dự án
```

*(Nếu chủ dự án không điền các tham số trên, AI Studio tự động đọc tên thương hiệu, màu sắc, font chữ và cấu trúc route hiện có trong mã nguồn dự án để tự điền mặc định.)*

---

## 2. KIẾN TRÚC MODULE & DANH SÁCH FILE CẦN TẠO

Toàn bộ tính năng được đóng gói gọn nhẹ, **100% thuần Web Standard API ở phía trình duyệt** (không phụ thuộc SDK nặng của Facebook/Zalo, không yêu cầu App ID hay phí bên thứ 3, không làm chậm tốc độ tải trang):

```text
src/
├── utils/
│   ├── socialShare.ts           # Core engine: chuẩn hóa URL, format caption, build link MXH, copy ảnh+text, Web Share API
│   └── socialShare.test.ts      # Bộ unit test chuẩn node:test (chạy độc lập không cần DOM)
└── components/
    └── SocialShareKit.tsx       # 3 UI component tái sử dụng: SocialShareTrigger, SocialShareBar, SocialShareModal
```

**Yêu cầu ràng buộc kỹ thuật:**
- `src/utils/socialShare.ts` **KHÔNG** import bất kỳ module Node.js hay React nào để có thể chạy mượt trên cả trình duyệt, SSR và `node:test`.
- Tận dụng icon có sẵn (`lucide-react`) + 6 SVG icon tối giản cho logo nền tảng MXH (Facebook, Zalo, Messenger, Threads, Telegram, X) — **không cần cài thêm gói npm mới**.
- Tuân thủ tuyệt đối **React Hooks Order**: không bao giờ đặt hook sau câu lệnh `if (...) return`.

---

## 3. CẤU TRÚC DỮ LIỆU CHUẨN (`src/utils/socialShare.ts`)

### 3.1. Interface đầu vào thống nhất (`SharePayload`)
Mọi loại trang/thẻ trên website chỉ cần truyền đúng một object `SharePayload`:

```ts
export type ShareContentType = 'article' | 'product' | 'book'; // Có thể mở rộng thêm 'course' | 'event' | 'page'

export interface SharePayload {
  type: ShareContentType;
  title: string;
  canonicalPath: string;       // Ví dụ: '/bai-viet/slug', '/san-pham/slug', '/thu-vien-sach?book=slug'
  summary?: string;            // Mô tả ngắn / meta description / trích dẫn
  highlights?: string[];       // Tối đa 3 điểm cốt lõi (gạch đầu dòng)
  imageUrl?: string;           // Ảnh bìa bài viết / ảnh sản phẩm / ảnh bìa sách
  category?: string;           // Chuyên mục / danh mục
  author?: string;             // Tác giả / thương hiệu
  priceText?: string;          // Giá hiển thị (dành cho sản phẩm, ví dụ '185.000đ' hoặc 'Liên hệ tư vấn')
  readingMinutes?: number;     // Thời gian đọc (dành cho bài viết)
  versionLabel?: string;       // Nhãn phiên bản (dành cho sách/tài liệu PDF, ví dụ 'v2.1')
  fileSizeText?: string;       // Dung lượng tệp (ví dụ '4.2 MB')
  hashtags?: string[];         // Hashtag bổ sung riêng cho mục này
}

export interface SocialShareUrls {
  canonicalUrl: string;
  facebook: string;
  zalo: string;
  messenger: string;
  threads: string;
  x: string;
  telegram: string;
}

export interface RichCopyResult {
  textCopied: boolean;
  imageCopied: boolean;
  mode: 'image+text' | 'html+text' | 'text-only' | 'failed';
}
```

### 3.2. Quy tắc chuẩn hóa Canonical URL & Chống lộ link nội bộ
Hàm `buildCanonicalShareUrl(pathOrUrl: string)` phải đảm bảo:
1. Luôn ghép về `CANONICAL_SITE_ORIGIN` (ví dụ `https://ten-mien-cua-ban.com`) dù người dùng đang mở bản preview/staging hay `localhost:3000`.
2. Giữ nguyên `pathname` và `search` sạch (như `?book=slug`), tránh giữ lại các tham số tracking thừa nếu không cần thiết.
3. **Chống rò rỉ tài nguyên nội bộ:** Nếu `pathOrUrl` vô tình chứa URL kho lưu trữ gốc (ví dụ `drive.google.com`, link admin `/admin`, link signed storage tạm thời), tự động quy đổi về trang danh mục công khai (ví dụ `/thu-vien-sach`).

---

## 4. BỘ SOẠN TÓM TẮT CHUẨN THƯƠNG HIỆU (`formatBrandShareCaption`)

Hàm định dạng nội dung tự động chuyển đổi `SharePayload` thành bài đăng tiếng Việt tự nhiên, mạch lạc, không mang cảm giác spam, sẵn sàng dán lên Facebook / Zalo / Threads:

### 4.1. Quy tắc làm sạch văn bản
- Loại bỏ toàn bộ thẻ HTML (`/<[^>]+>/g`) và gom khoảng trắng thừa.
- Cắt ngắn thông minh (`truncateClean`): không bao giờ cắt ngang giữa một từ, ưu tiên dừng tại khoảng trắng gần nhất (`> 65%` giới hạn) và bỏ dấu câu thừa trước khi thêm `…`.
- Giới hạn đề xuất: `summary` tối đa `240` ký tự; tối đa `3` dòng `highlights`, mỗi dòng tối đa `130` ký tự.
- Tự sinh hashtag từ tên chuyên mục (`toHashtagToken`): chuẩn hóa tiếng Việt không dấu (`NFD` + đổi `đ/Đ` → `d/D`), viết kiểu `CamelCase` (tối đa 4 từ), gộp với hashtag mặc định của thương hiệu, lọc trùng và giới hạn tối đa `5` hashtag.

### 4.2. Mẫu định dạng theo từng loại nội dung
- **Bài viết (`article`):**
  ```text
  🌿 <Tiêu đề bài viết>
  Chuyên mục: <Chuyên mục> · Đọc <N> phút

  <Đoạn tóm tắt ngắn gọn...>

  Điểm cốt lõi bài viết:
  • <Điểm nổi bật 1>
  • <Điểm nổi bật 2>

  👉 Đọc trọn bài viết tại: https://<domain>/<slug>

  — <Tên Thương Hiệu> | <Slogan>
  #<BrandTag> #<CategoryTag> ...
  ```
- **Sản phẩm (`product`):**
  ```text
  🌾 <Tên sản phẩm>
  Giá tham khảo: <Giá> · <Danh mục>

  <Mô tả ngắn về thành phần/công dụng...>

  • <Điểm cam kết / ưu điểm 1>
  • <Điểm cam kết / ưu điểm 2>

  👉 Xem chi tiết & đặt mua chính hãng: https://<domain>/products/<handle>

  — <Tên Thương Hiệu> | <Slogan>
  #<BrandTag> #<ProductTag> ...
  ```
- **Sách / Tài liệu PDF (`book`):**
  ```text
  📖 Tặng sách PDF miễn phí: <Tên sách>
  Tác giả: <Tác giả> · <Chuyên mục> · Ấn bản <vX.Y> · <Dung lượng>

  <Mô tả ngắn nội dung sách...>

  • Đọc thử trực tiếp và tải file .PDF miễn phí 100%

  👉 Đọc thử & tải PDF miễn phí tại: https://<domain>/thu-vien-sach?book=<slug>

  — <Tên Thương Hiệu> | <Slogan>
  #<BrandTag> #<LibraryTag> ...
  ```

---

## 5. CƠ CHẾ SAO CHÉP ẢNH + NỘI DUNG ĐA TẦNG (PROGRESSIVE CLIPBOARD ENGINE)

Do quy định bảo mật khác nhau giữa Chrome, Safari, Firefox, WebView Zalo/Facebook và chính sách CORS của ảnh ngoài, hệ thống **BẮT BUỘC** áp dụng chiến lược phân tầng mượt mà, **không bao giờ văng lỗi ra giao diện**:

### 5.1. Chuyển đổi ảnh sang PNG Blob chuẩn Clipboard (`fetchImageAsPngBlob`)
Clipboard API trên đa số trình duyệt hiện đại chỉ chấp nhận định dạng `image/png` (không nhận trực tiếp `image/jpeg` hay `image/webp`). Quy trình xử lý:
1. Chuẩn hóa đường dẫn ảnh tương đối (`/assets/...`) sang URL tuyệt đối theo `window.location.origin`.
2. Thử `fetch(resolvedUrl, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })`:
   - Nếu `blob.type === 'image/png'` → trả thẳng Blob.
   - Ngược lại → tạo `createImageBitmap(blob)` và vẽ lên `<canvas>` ẩn (giới hạn cạnh lớn nhất `1200px`, giữ nguyên tỷ lệ khung hình, tô nền `#FFFFFF` trước khi vẽ để ảnh trong suốt không bị đen nền khi dán lên Zalo/Facebook) → xuất `canvas.toBlob(..., 'image/png', 0.95)`.
3. Nếu `fetch` bị lỗi → thử tải qua `new Image()` với `crossOrigin = 'anonymous'` và `referrerPolicy = 'no-referrer'` rồi vẽ lên `<canvas>`.
4. Nếu ảnh thuộc domain ngoài không cấp header CORS (ví dụ thumbnail Google Drive hoặc CDN khóa CORS) → bắt lỗi êm ái và trả `null`.

### 5.2. Thứ tự hạ cấp khi gọi `copyRichShareBundle(payload, caption)`
1. **Tầng 1 (Tối ưu nhất — `image+text`):**
   Nếu có `pngBlob` và trình duyệt hỗ trợ `navigator.clipboard.write` + `ClipboardItem`:
   - Ghi đồng thời `image/png` + `text/plain` + `text/html` (HTML chứa thẻ `<img>`, các đoạn `<p>` và link `<a>`).
   - Nếu trình duyệt từ chối gộp cả 3 MIME type → thử ngay `image/png` + `text/plain`.
2. **Tầng 2 (`html+text`):**
   Nếu không lấy được `pngBlob` (do CORS) nhưng hỗ trợ `ClipboardItem`:
   - Ghi `text/html` + `text/plain`.
3. **Tầng 3 (`text-only`):**
   - Gọi `navigator.clipboard.writeText(caption)`.
4. **Tầng 4 (Fallback trình duyệt cũ / ngữ cảnh không HTTPS):**
   - Tạo `<textarea readonly>` ẩn ngoài màn hình, `select()` và gọi `document.execCommand('copy')`, sau đó xóa ngay khỏi DOM.

### 5.3. Nút thao tác ảnh độc lập & Chia sẻ gốc trên điện thoại (`navigator.share`)
- **`copyImageOnlyToClipboard(imageUrl)`:** Ghi riêng `image/png` vào clipboard để người dùng dán nhanh ảnh bìa (`Ctrl+V`) sau khi đã dán nội dung text trên Facebook/Zalo. Nếu CORS chặn → tự động chuyển sang `downloadShareImage()`.
- **`downloadShareImage(imageUrl, filenameBase)`:** Xuất ảnh PNG qua `URL.createObjectURL` và tải về máy với tên file chuẩn SEO không dấu (`ten-bai-viet.png`).
- **`triggerNativeShare(payload, caption)` (iOS / Android):**
  - Nếu thiết bị hỗ trợ `navigator.share` VÀ `navigator.canShare({ files: [pngFile] })` → gửi **đồng thời ảnh bìa + tiêu đề + tóm tắt + link** thẳng sang bảng chia sẻ hệ điều hành (chọn thẳng app Zalo, Facebook, Messenger, Telegram trong 1 chạm!).
  - Nếu không hỗ trợ đính kèm file → gọi `navigator.share({ title, text: caption, url })`.
  - Bắt riêng `AbortError` khi người dùng bấm hủy để không báo lỗi giả.

---

## 6. MA TRẬN TÍCH HỢP 6 NỀN TẢNG MẠNG XÃ HỘI TẠI VIỆT NAM

> **QUY TẮC BẮT BUỘC VỀ MÔI TRƯỜNG IFRAME / WEBVIEW:**
> - **TUYỆT ĐỐI KHÔNG** dùng `window.open(...)` (dễ bị chặn popup trong AI Studio preview iframe và Zalo/Facebook in-app browser).
> - **LUÔN DÙNG** thẻ `<a href={shareUrl} target="_blank" rel="noopener noreferrer" onClick={...}>`.
> - **TUYỆT ĐỐI KHÔNG** dùng `window.alert(...)`; mọi phản hồi phải hiển thị bằng thanh thông báo nội tuyến (`role="status" aria-live="polite"`).

| Nền tảng | URL chia sẻ (`buildSocialShareUrls`) | Hành vi thông minh khi bấm 1 chạm |
| :--- | :--- | :--- |
| **Facebook** | `https://www.facebook.com/sharer/sharer.php?u={url}&quote={caption}` | Tự động gọi `copyRichShareBundle()` trước khi mở tab Facebook Sharer (vì Facebook đôi khi ẩn tham số `quote`, người dùng chỉ cần `Ctrl+V` là có đủ tóm tắt). |
| **Zalo** | `https://chat.zalo.me/` (Desktop) / `navigator.share` (Mobile) | Trên **Mobile**: ưu tiên bật Web Share API có đính kèm ảnh + caption để gửi thẳng vào App Zalo. Trên **Desktop**: tự động copy ảnh + tóm tắt + link rồi mở Zalo Web kèm thông báo *"Chỉ cần dán (Ctrl+V) vào Zalo!"*. |
| **Messenger** | `https://www.messenger.com/t/` (Desktop) / `navigator.share` (Mobile) | Tương tự Zalo: Mobile gọi `navigator.share`, Desktop tự động copy sẵn nội dung + link rồi mở Messenger. |
| **Threads** | `https://www.threads.net/intent/post?text={compactCaption<=460}` | Tự điền sẵn nội dung rút gọn <= 460 ký tự vào ô đăng bài Threads + tự copy sẵn bản đầy đủ vào clipboard. |
| **Telegram** | `https://t.me/share/url?url={url}&text={caption<=400}` | Mở thẳng hộp thoại gửi Telegram đã điền sẵn link và tóm tắt bài viết. |
| **X / Twitter** | `https://twitter.com/intent/tweet?text={shortText<=210}&url={url}` | Mở hộp thoại đăng bài X đã rút gọn vừa khung ký tự kèm canonical URL. |

---

## 7. THIẾT KẾ 3 BIẾN THỂ GIAO DIỆN (`src/components/SocialShareKit.tsx`)

Thiết kế sạch sẽ, tương phản cao (WCAG AA), đồng bộ ngôn ngữ thiết kế của dự án, không lạm dụng pill trang trí rườm rà, mọi nút giữ trên **1 dòng duy nhất (`whitespace-nowrap`)**:

1. **`<SocialShareTrigger payload={...} variant="icon" | "button" | "subtle" />`**
   - **`variant="icon"`:** Nút vuông gọn có icon `Share2`, dùng gắn cạnh nút *Thêm vào giỏ* trên `ProductCard` hoặc cạnh nút *Xem trước / Tải PDF* trên thẻ sách.
   - **`variant="button"`:** Nút có viền kèm chữ *"Chia sẻ 1 chạm"* / *"Chia sẻ sách"*, dùng ở thanh tiêu đề trang chi tiết bài viết hoặc thanh công cụ modal xem trước PDF.
   - **`variant="subtle"`:** Nút chữ + icon gọn đặt ở góc chân thẻ danh sách bài viết.
   - **Bắt buộc:** Hàm `onClick` gọi `e.preventDefault(); e.stopPropagation();` để không kích hoạt chuyển trang khi đặt bên trong thẻ `<a>` hoặc card có sự kiện click.

2. **`<SocialShareBar payload={...} heading="..." compact?: boolean />`**
   - Dải chia sẻ ngang đặt trực tiếp trên trang chi tiết sản phẩm, cuối bài viết, hoặc trong modal chi tiết sách.
   - Gồm hàng nút 1 chạm ngay lập tức không cần mở modal:
     - Nút chính (màu chủ đạo): **Copy ảnh & tóm tắt**
     - Các nút nền tảng: **Facebook**, **Zalo**, **Messenger**, **Threads**, **Telegram**
     - Nút phụ: **Copy Link**
     - Liên kết góc phải: **Xem mẫu đăng & ảnh bìa** (mở `SocialShareModal`)
   - Có thanh phản hồi trạng thái tự ẩn sau 5 giây (`role="status"`).

3. **`<SocialShareModal isOpen={...} onClose={...} payload={...} />`**
   - **Bắt buộc render bằng `createPortal(..., document.body)`** với `z-[80]` để không bao giờ bị che khuất hoặc cắt góc bởi `overflow-hidden` của card/modal cha.
   - Đóng bằng nút `X`, bấm ra nền tối bên ngoài hoặc nhấn phím `Escape`.
   - Cấu trúc bên trong gồm 3 phần trực quan:
     1. **Khung xem trước trực quan:** Ảnh bìa/ảnh sản phẩm hiển thị nguyên vẹn không bị cắt (`object-contain` + `referrerPolicy="no-referrer"`), tiêu đề, đường link chính thức và 3 nút nhanh: *Copy Link*, *Copy Ảnh Bìa*, *Tải ảnh*.
     2. **Khung nội dung tóm tắt chuẩn thương hiệu (`<textarea>`):** Điền sẵn caption chuẩn, cho phép người dùng sửa nhanh 1–2 câu theo ý cá nhân + nút *Khôi phục mẫu chuẩn* + CTA chính **Copy Ảnh + Nội dung tóm tắt (1 chạm)** + nút **Chia sẻ qua ứng dụng ĐT** (hiển thị khi `isNativeShareSupported()` là `true`).
     3. **Lưới 6 nút mạng xã hội Việt Nam** (`grid-cols-2 sm:grid-cols-3`) kèm hướng dẫn 1 dòng ngắn gọn.

---

## 8. ĐIỂM TÍCH HỢP KHUYẾN NGHỊ & DEEP-LINK TỰ ĐỘNG

### 8.1. Bản đồ vị trí gắn trên Web App
- **Trang Bài viết / Blog / Cẩm nang:**
  - Thẻ danh sách bài viết → `<SocialShareTrigger variant="subtle" />` ở thanh footer của thẻ.
  - Trang chi tiết bài viết → `<SocialShareTrigger variant="button" />` ở thanh thông tin tác giả/ngày đăng phía trên + `<SocialShareBar />` đầy đủ ở cuối bài viết.
- **Trang Sản phẩm (E-commerce):**
  - Thẻ sản phẩm (`ProductCard`) → `<SocialShareTrigger variant="icon" />` đặt cạnh nút *Thêm vào giỏ* / *Liên hệ*.
  - Trang chi tiết sản phẩm (`ProductDetailPage`) → `<SocialShareBar compact />` đặt ngay dưới hộp cam kết vận chuyển/bảo hành ở cột phải.
- **Trang Thư viện Sách / Tài liệu PDF:**
  - Thẻ sách (cả dạng Lưới và Danh sách) → `<SocialShareTrigger variant="icon" />` cạnh nút *Tải PDF*.
  - Cửa sổ Đọc thử PDF (*Preview Modal*) → `<SocialShareTrigger variant="button" label="Chia sẻ sách" />` trên thanh top bar.
  - Cửa sổ Lịch sử phiên bản → `<SocialShareBar compact />`.

### 8.2. Hỗ trợ Deep-Link mở thẳng tài liệu/sách khi bấm link chia sẻ
Khi chia sẻ một mục mở bằng modal (như sách PDF dùng URL `/thu-vien-sach?book=<slug>`), thêm một `useEffect` (dùng `useRef` để chỉ chạy 1 lần) trên trang danh sách:
```ts
const handledBookQueryRef = useRef(false);

useEffect(() => {
  if (handledBookQueryRef.current || books.length === 0 || typeof window === 'undefined') return;
  const slug = new URLSearchParams(window.location.search).get('book')?.trim();
  if (!slug) return;

  const matched = books.find((item) => item.slug === slug || item.id === slug);
  handledBookQueryRef.current = true;
  if (matched) {
    openPreview(matched);
  }
}, [books]);
```

### 8.3. Đồng bộ thẻ OpenGraph (Để link tự hiện thẻ đẹp khi dán lên Facebook / Zalo)
Để Facebook và Zalo tự động hiển thị khung xem trước (ảnh + tiêu đề + mô tả) khi người dùng dán link:
- Đảm bảo `index.html` (và/hoặc middleware SSR / Worker HTML meta injector cho từng route) xuất đầy đủ các thẻ:
  - `<meta property="og:title" content="..." />`
  - `<meta property="og:description" content="..." />`
  - `<meta property="og:image" content="https://<domain>/..." />` (khuyên dùng tỷ lệ `1200x630px`, URL tuyệt đối HTTPS)
  - `<meta property="og:url" content="https://<domain>/..." />`
  - `<meta property="og:type" content="article | product | website" />`
  - `<meta name="twitter:card" content="summary_large_image" />`

---

## 9. BỘ UNIT TEST BẮT BUỘC (`src/utils/socialShare.test.ts`)

Trước khi hoàn tất triển khai trong dự án mới, AI Studio phải viết và chạy thành công ít nhất 5 test case sau bằng `node:test`:

1. `buildCanonicalShareUrl`: chuẩn hóa đường dẫn tương đối, chuyển `http://localhost:3000/...` sang `https://<domain>/...`, và **chặn tuyệt đối** URL nội bộ như `drive.google.com`.
2. `formatBrandShareCaption (article)`: kiểm tra đủ tiêu đề, chuyên mục, thời gian đọc, điểm cốt lõi, canonical URL, chữ ký thương hiệu và hashtag.
3. `formatBrandShareCaption (product)`: kiểm tra đủ tên sản phẩm, giá tham khảo, điểm nổi bật, canonical URL và hashtag sản phẩm.
4. `formatBrandShareCaption (book)`: kiểm tra đủ tên sách, phiên bản, dung lượng, link `?book=<slug>` và **không chứa** `drive.google.com`.
5. `buildSocialShareUrls`: kiểm tra mã hóa URI đúng chuẩn cho Facebook, Threads, X và Telegram.

---

## 10. CHECKLIST NGHIỆM THU TRƯỚC KHI BÀN GIAO

- [ ] Toàn bộ giao diện chia sẻ sử dụng tiếng Việt tự nhiên, đồng nhất màu sắc & typography của dự án.
- [ ] Không dùng `window.open` hay `window.alert` ở bất kỳ vị trí nào.
- [ ] Bấm nút chia sẻ trên card sản phẩm/bài viết/sách **không** vô tình điều hướng trang (`stopPropagation`).
- [ ] `SocialShareModal` portaled ra `document.body`, hiển thị trọn ảnh bìa (`object-contain`), đóng được bằng phím `Escape` và click nền ngoài.
- [ ] Đã kiểm tra cơ chế fallback khi ảnh bị CORS: vẫn sao chép trọn nội dung tóm tắt + link và thông báo rõ ràng, không lỗi runtime.
- [ ] `npm test`, build (`npm run build`) và TypeScript lint (`tsc --noEmit`) đều đạt 100% không lỗi.
