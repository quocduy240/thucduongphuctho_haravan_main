# Phase 3: Cẩm nang công khai đọc thêm bài D1, và nút Xuất bản của người

**Vì sao có phase này.** Toàn bộ Cẩm nang sức khoẻ công khai đang đọc **dữ liệu đóng gói** `HEALTH_ARTICLES_20`
(`src/data/healthArticles*.ts`), không đọc D1. Nếu không có phase này, bài người duyệt xong cũng không bao giờ hiện lên site.

**Mục tiêu:** trang công khai hiển thị **bài đóng gói + bài D1 có `source = 'post_import'` và `is_published = 1`**.
Admin có nút "Xuất bản" và "Gỡ xuống". Sau phase này tính năng đã dùng được từ đầu tới cuối, dù nháp mới chỉ là khuôn mẫu.

## 1. Hàm thuần `src/postImport/publicArticles.ts`

```ts
/** Map a D1 health_articles row (+ faqs, products, references, safety box) to the bundled record shape. */
export function rowToHealthArticleRecord(row: D1HealthArticleRow, extras: D1ArticleExtras): HealthArticleRecord;

/** Bundled articles always win on slug; D1 rows only add new slugs. */
export function mergeHealthArticles(bundled: HealthArticleRecord[], fromDb: HealthArticleRecord[]): HealthArticleRecord[];
```

Quy tắc ghép:

- Dòng D1 trùng `slug` hoặc trùng một `legacy_handles` của bài đóng gói thì **bỏ qua** (bài đóng gói thắng). Phase 2 đã tránh
  trùng khi tạo slug, đây là lớp chặn thứ hai.
- `cover_image_url` dựng từ `cover_image_r2_key` theo đúng cách bài đóng gói đang dùng (`/media/<key>` hoặc hàm có sẵn);
  `infographic_*` để rỗng nếu không có.
- `summary_points_json` phải ra đúng 3 ý; thiếu thì lấy từ đoạn đầu, thừa thì cắt.
- `combo_cta` rỗng hợp lệ (`product_handles: []`); `product_links` lấy từ `article_products`.
- `author` mặc định `'Ban Chuyên Môn Thực Dưỡng Phúc Thọ'`, giống bài đóng gói.

## 2. Nạp dữ liệu trong `worker.ts`

```ts
async function loadPublicHealthArticles(env: Env): Promise<HealthArticleRecord[]>
```

- Một truy vấn: `SELECT ... FROM health_articles WHERE source = 'post_import' AND is_published = 1 ORDER BY published_at DESC LIMIT 500`,
  cộng một truy vấn gộp cho FAQ, sản phẩm, nguồn tham khảo, hộp an toàn theo danh sách id.
- Lỗi D1 thì trả `HEALTH_ARTICLES_20` (site không bao giờ trắng vì D1).
- Cache trong KV `health:public:v1` 5 phút; Xuất bản hoặc Gỡ thì xoá khoá này.

Thay `HEALTH_ARTICLES_20` bằng kết quả của hàm này ở các chỗ **công khai** sau (tìm bằng `grep -n "HEALTH_ARTICLES_20" worker.ts`):

| Chỗ | Dòng hiện tại (khoảng) |
|---|---|
| `GET /api/articles` (lọc, đếm theo cụm) | 1939 |
| `GET /api/articles/by-product/:handle` | 1969 |
| `GET /api/articles/:slug` (chi tiết, bài liên quan) | 1998 |
| `sitemap.xml` | 5403 |
| SEO edge cho `/cam-nang-suc-khoe/*` và `/blogs/cam-nang-suc-khoe/*` | 5562 |
| `loadArticles()` (danh sách trang chủ) | 1293 |

`HEALTH_ARTICLES_20` vẫn import như cũ làm nguồn gốc; không sửa file dữ liệu đóng gói.

**Frontend:** kiểm tra `src/App.tsx` (khoảng dòng 384–544) và `HealthArticleComponents.tsx`: nếu trang nào tra bài bằng
`HEALTH_ARTICLES_20` hay `healthArticlesMeta.generated.json` phía trình duyệt thay vì gọi `/api/articles/:slug`, thì
chuyển sang dùng API khi không tìm thấy trong dữ liệu đóng gói. Nếu không, bài D1 mở ra sẽ báo 404 dù API trả đúng.

## 3. Xuất bản và gỡ (quyền module `cms`)

| Method, path | Việc |
|---|---|
| `POST /api/admin/post-import/jobs/:id/publish` | Chỉ khi job `ready_review`. Một câu `UPDATE` có điều kiện: `UPDATE health_articles SET is_published = 1, published_at = ?, updated_at = ? WHERE id = ? AND source = 'post_import' AND is_published = 0`; job sang `published`, ghi `decided_by`, `decided_at`. Xoá cache KV |
| `POST /api/admin/post-import/jobs/:id/unpublish` | Đặt `is_published = 0`; job về `ready_review`. Xoá cache KV |

Trước khi xuất bản, server chạy lại `findHealthClaims()` trên bản cuối (người có thể đã sửa tay). Có từ cấm thì trả 409
kèm danh sách, người phải sửa rồi bấm lại. Thiếu `medical_disclaimer` thì cũng trả 409.

Phase 7 bổ sung số vòng duyệt vào điều kiện `UPDATE`; phase này chỉ cần trạng thái.

**Express (`server.ts`):** `healthArticles` trong bộ nhớ đã có sẵn; thêm bài nháp vào mảng này với `is_published = 0`,
và các route `/api/articles*` của Express lọc `is_published === 1`, để preview hành xử giống production.

## Test

- `publicArticles.test.ts`: bài D1 trùng slug hoặc `legacy_handles` bị bỏ; bài mới được thêm; `summary_points` luôn 3 ý;
  dòng `is_published = 0` không bao giờ lọt vào kết quả (lọc ở SQL, test ở hàm ghép bằng dữ liệu giả có cờ 0).
- Test publish: lần gọi thứ hai không đổi gì; job không ở `ready_review` thì 409; văn bản có "chữa khỏi" thì 409.

## Gate

- [ ] `npm test`, `npm run lint` đạt.
- [ ] Trước khi deploy: chạy câu truy vấn ở phase 0 (`id > 40`) và xác nhận không có dòng `source = 'post_import'` nào ngoài ý muốn.
- [ ] Bài nháp chưa xuất bản: `/cam-nang-suc-khoe/<slug>` trả 404, không có trong sitemap, không có trong `/api/articles`.
- [ ] Bấm Xuất bản: bài hiện trong danh sách, trang chi tiết, sitemap và thẻ SEO (xem nguồn trang có `<title>` đúng) trong vòng 5 phút.
- [ ] Bấm Gỡ: bài biến mất khỏi các chỗ trên.
- [ ] 40 bài đóng gói vẫn hiển thị y nguyên (so số lượng với `BASELINE.md`).
- [ ] Tài khoản `staff` (không có `cms`) gọi publish nhận 403.

## Rollback

Revert phase này: trang công khai quay về chỉ đọc dữ liệu đóng gói. Bài D1 vẫn còn trong bảng, không mất gì.
