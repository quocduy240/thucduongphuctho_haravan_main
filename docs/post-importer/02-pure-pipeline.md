# Phase 2: Pipeline bằng hàm thuần và engine `inline` (chưa có AI)

**Mục tiêu:** admin dán link và nhận một **bản nháp khuôn mẫu** trong `health_articles` (`source = 'post_import'`, `is_published = 0`), toàn bộ bằng
code thuần. Phase 5 chỉ cắm thêm một lời gọi AI vào giữa chuỗi này. Phase 6 dùng lại y nguyên các hàm này trong Workflow.

## Thư mục `src/postImport/pure/`

Không import `worker.ts`, không dùng `env`, không gọi `fetch`. Chỉ nhận dữ liệu vào và trả dữ liệu ra.

| File | Hàm | Việc |
|------|-----|------|
| `url.ts` | `assertSafePublicUrl(raw)`, `canonicalizeUrl(raw)`, `youtubeId(raw)` | Chỉ chấp nhận http/https; chặn `localhost`, IP nội bộ, IP literal; bỏ `utm_*`, `#`; nhận diện YouTube |
| `extract.ts` | `extractArticleFromHtml(html, baseUrl)` | Lấy tiêu đề (`og:title`, `<h1>`, `<title>`) và phần thân (`<article>`, `<main>`, hoặc khối `<p>` dài nhất). Regex thuần, không cheerio |
| `clean.ts` | `cleanSourceText(raw)` | Bỏ thẻ, script, style, số điện thoại Việt Nam, URL và domain ngoài, dòng trùng |
| `budget.ts` | `fitToBudget(text, maxChars)` | Cắt theo đoạn văn, không cắt giữa câu; trả `{ text, truncated }` |
| `match.ts` | `pickCluster(text, clusters)`, `pickProducts(text, products, max = 3)` | Chấm điểm từ khoá (bỏ dấu, viết thường) theo `health_clusters` và tên sản phẩm; trả kèm điểm để admin thấy lý do |
| `claims.ts` | `findHealthClaims(text)` | Chuyển `HEALTH_CLAIM_REGEX` từ `scripts/scan-health-claims.ts` vào đây, thêm "chữa khỏi", "thay thế thuốc", "cam kết khỏi". Script cũ import lại từ file này |
| `compose.ts` | `composeArticle(draft, ctx)` | Dựng `content_markdown`, `summary_points`, `meta_title` (tối đa 60 ký tự), `meta_description` (140–160), `slug` (`slugifyVietnamese` có sẵn trong `src/utils/vietqr.ts`; thêm hậu tố khi trùng slug hoặc `legacy_handles` của `HEALTH_ARTICLES_20` hay slug trong D1), `reading_minutes` (khoảng 200 từ/phút), `medical_disclaimer` cố định, hộp an toàn |
| `template.ts` | `buildTemplateDraft(source, ctx)` | Bản nháp khuôn mẫu: tiêu đề nguồn, 3 mục rút từ các đoạn đầu, có ghi rõ "Bản nháp tự động, cần biên tập" |
| `validate.ts` | `validateDraft(json)` | Kiểm tra JSON AI trả về: có `title`, 3–8 `sections`, mỗi mục có `heading` và `paragraphs`, độ dài tối thiểu |
| `hash.ts` | `contentKey(text, promptVersion, model)` | SHA-256 qua `crypto.subtle` làm khoá cache R2 (phase 5) |

Kiểu bản nháp dùng chung:

```ts
export interface DraftJson {
  title: string;
  excerpt: string;
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  faqs?: { question: string; answer: string }[];
  provider_used: 'gemini' | 'workers-ai' | 'template';
  fallback_reason?: string;
}
```

AI chỉ sinh `title`, `excerpt`, `sections`, `faqs`. Code lo phần còn lại: cụm chủ đề, sản phẩm, SEO, slug, ảnh bìa,
disclaimer, hộp an toàn, kiểm tra từ ngữ.

## Engine `inline`: `src/postImport/run.ts`

`runPostImportInline(deps, jobId)` chạy tuần tự: lấy nguồn → làm sạch → giữ chỗ hạn mức (phase 1) → viết nháp
(phase này: khuôn mẫu) → dựng bài → ghi `health_articles` (`source = 'post_import'`, `is_published = 0`), `article_products`, `article_faqs` →
`status = 'ready_review'`. `deps` gồm `db`, `fetchText`, `now`, để test được bằng bản giả.

Hết hạn mức thì đặt `status = 'waiting_quota'` và dừng. Engine `inline` thử lại khi admin bấm "Chạy tiếp", hoặc lần
cron 3 giờ kế tiếp trong `scheduled()`.

**Lấy nguồn** (trong `worker.ts`, không nằm ở `pure/`): `fetch` với timeout 15 giây, tối đa 2 MB, chỉ nhận `text/html`.
Với YouTube, lấy tiêu đề và mô tả từ trang video; transcript không ổn định nên form có thêm ô "Dán nội dung/transcript"
(`raw_text_override`) để admin dán tay khi cần.

## Endpoint mới (quyền module `cms`)

| Method, path | Việc |
|---|---|
| `POST /api/admin/post-import/jobs` | Tạo job từ `{ url, raw_text_override? }`. Trùng `canonical_url` với job chưa xong thì trả job cũ |
| `GET /api/admin/post-import/jobs` | Danh sách 50 job gần nhất |
| `GET /api/admin/post-import/jobs/:id` | Chi tiết job kèm toàn bộ bài nháp (đọc `health_articles` theo `article_id`, cộng FAQ và sản phẩm) để xem trước |
| `PUT /api/admin/post-import/jobs/:id/draft` | Người sửa tay tiêu đề, tóm tắt, `content_markdown`, meta, cụm, ảnh bìa của bản nháp (chỉ khi chưa xuất bản) |
| `POST /api/admin/post-import/jobs/:id/run` | Chạy hoặc chạy tiếp engine `inline` |
| `DELETE /api/admin/post-import/jobs/:id` | Huỷ: trả chỗ hạn mức, xoá bài nháp nếu chưa xuất bản |
| `GET /api/admin/post-import/quota` | "Hôm nay: x/y" |

Mỗi endpoint có rate limit (`enforceWorkerRateLimit` có sẵn) và **bản tương ứng trong `server.ts`**: Express lưu job trong
bộ nhớ, chạy khuôn mẫu, không gọi mạng ra ngoài trong preview.

Giao diện: thêm mục "Nhập bài tự động" trong tab CMS với form dán link, danh sách job kèm trạng thái, và trang xem/sửa nháp
hiển thị bằng chính component bài viết công khai (`HealthArticleComponents.tsx`) với nhãn "BẢN NHÁP". Tab CMS hiện có
không đọc `health_articles`, nên không có trang xem nháp sẵn.

## Test (`src/postImport/pure/*.test.ts`, `src/postImport/run.test.ts`)

- `url`: chặn `http://127.0.0.1`, `http://10.0.0.1`, `file://`, `http://localhost`; nhận diện đúng link YouTube.
- `clean`: xoá `0912 345 678`, `+84 912345678` và URL ngoài; giữ nguyên chữ có dấu.
- `budget`: không vượt `maxChars`, không cắt giữa câu.
- `match`: văn bản về "ngưu bàng" chọn đúng sản phẩm có "ngưu bàng" trong tên; không có từ khoá thì trả mảng rỗng.
- `claims`: bắt "chữa khỏi tiểu đường"; không bắt "ăn uống điều độ".
- `compose`: slug không dấu, độ dài meta trong giới hạn, luôn có `medical_disclaimer`.
- `run`: với `fetchText` giả và D1 giả, job đi tới `ready_review`, bài có `is_published = 0`; hạn mức 0 thì dừng ở `waiting_quota`.

## Gate

- [ ] `npm test` và `npm run lint` đạt.
- [ ] `grep -rn "worker\|env\.\|fetch(" src/postImport/pure/` không ra kết quả.
- [ ] Trên production: dán một link bài thật, xem được bản nháp trong admin, **không** xuất hiện trên `/cam-nang-suc-khoe/`, sitemap hay `/api/articles`.
- [ ] Đặt hạn mức 1, tạo 2 job: job thứ hai ở trạng thái `waiting_quota`.
- [ ] Preview AI Studio (Express) tạo được job và bản nháp khuôn mẫu.
- [ ] Phase này không gọi AI.

## Rollback

Ẩn mục "Nhập bài tự động" (đặt `daily_limit = 0`) hoặc revert. Bài nháp đã tạo có `is_published = 0`, không ai thấy.
