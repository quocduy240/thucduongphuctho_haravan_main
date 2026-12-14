# Post Importer cho thucduongphuctho.net: kế hoạch triển khai từng bước

Bộ tài liệu này dành cho agent viết code (Google AI Studio) và người vận hành (Duy).
Mỗi file là một **phase**. Agent làm đúng một phase, chạy hết **Gate** ở cuối file, báo kết quả rồi dừng.
Chỉ sang phase sau khi người vận hành xác nhận.

**Tính năng:** admin dán link bài viết hoặc video YouTube. Hệ thống tạo **bản nháp** bài Cẩm nang sức khoẻ
(bảng D1 `health_articles`, `source = 'post_import'`, `is_published = 0`). AI viết nháp **một lần**, code thuần lo mọi bước còn lại.
Người duyệt đọc rồi mới xuất bản. Mỗi ngày AI viết tối đa **3 bài**, và con số này chỉnh được trong admin.

## Repo này khác gì với bản kế hoạch trước (viết cho `thucduongshop_cloudflare`)

| Mặt | thucduongshop_cloudflare (bản cũ) | Repo này (`thucduongphuctho_haravan_main`) |
|---|---|---|
| Khung | Next.js 16 qua OpenNext | React + Vite (SPA) và một `worker.ts` tự định tuyến |
| Môi trường preview | `next dev` | `server.ts` (Express, dữ liệu trong bộ nhớ) mà AI Studio chạy. Mọi API phải có bản Express tương ứng |
| Post Importer | Đã có (idle worker, khuôn mẫu) | **Chưa có.** Xây mới |
| Nơi lưu bài | `posts` (HTML), trang công khai đọc thẳng D1 | Cẩm nang công khai (`/cam-nang-suc-khoe`, `/api/articles`, sitemap, SEO) đọc **dữ liệu đóng gói** `HEALTH_ARTICLES_20` trong `src/data/`, **không đọc D1**. Bảng D1 `health_articles` có cùng cấu trúc nhưng chưa trang nào đọc. Phase 3 thêm lớp đọc D1 cho bài `source = 'post_import'` |
| Cấu hình | Bảng `settings` (key/value) | `store_settings` khoá `main` (một JSON). Thêm nhánh `post_import`, có validator giống `order_ops` |
| Quyền | `requireRole` | `canAccessAdminModule(role, 'cms' \| 'settings')`; editor được `cms`, không được `settings` |
| Telegram | Token trong `settings` | Đã có kênh thông báo (`notification_channels`) nhưng nút "Tìm chat ID" dùng `getUpdates`, sẽ hỏng nếu đặt webhook. Dùng **bot duyệt riêng** (phase 8) |
| So khớp secret | `safeEqualSecret()` | `verifyConstantTime()` trong `worker.ts` |
| Workflow | Cần entry tuỳ biến OpenNext và route nội bộ | Export class thẳng từ `worker.ts`; các step gọi hàm trực tiếp với `env`, **không cần route nội bộ** |
| Cấu hình Wrangler | `wrangler.jsonc` | `wrangler.toml`, Worker `thucduongphuctho-commerce`, D1 `thucduongphuctho-db`, R2 `thucduongphuctho-r2` |
| Schema | Tạo trong code | Thư mục `migrations/` dùng `wrangler d1 migrations apply` (số kế tiếp: `0033`) |
| AI | Gemini từng có rồi bị gỡ | `@google/genai` có trong `package.json` nhưng chưa dùng ở đâu |
| Test, lint | `npm test`, `npm run typecheck` | `npm test` (`src/**/*.test.ts`) và `npm run lint` (`tsc --noEmit` cộng kiểm tra thứ tự hook) |

## Quy tắc bất biến

1. **Không tự xuất bản.** Pipeline chỉ ghi `health_articles` với `source = 'post_import'`, `is_published = 0`.
   Chỉ thao tác "Xuất bản" của người có quyền `cms` mới đặt `is_published = 1`. Mỗi bản AI sửa đều quay về trạng thái chờ duyệt.
2. **Code thuần trước, AI sau cùng.** Mỗi bài có **1 lần gọi AI** để viết nháp. Lần gọi thêm chỉ xảy ra khi
   người duyệt yêu cầu sửa, tối đa 3 lần.
3. **Hạn mức theo ngày nằm trong D1** (`store_settings.main.post_import.daily_limit`, mặc định 3, tính theo giờ Việt Nam).
   Đặt 0 là tạm dừng.
4. **Luôn có đường lui:** Gemini qua AI Gateway, rồi Workers AI, rồi khuôn mẫu. Nếu Workflow chưa bật, pipeline
   chạy đồng bộ (engine `inline`).
5. **Nội dung trung gian ở bucket R2 riêng** (`thucduongphuctho-pipeline`). Không dùng bucket `R2`, vì route `/media/*`, `/r2/*`
   trả công khai mọi key hợp lệ trong bucket đó.
6. **Giữ bản Express song song.** Mọi endpoint mới trong `worker.ts` phải có bản tương ứng trong `server.ts`
   để preview của AI Studio không hỏng. Phía Express chạy engine `inline` và không có Workflow.
7. **Nội dung sức khoẻ:** luôn có `medical_disclaimer`. Không hứa chữa bệnh, không thay thuốc. Tham khảo
   `docs/compliance/product-copy-review-v2.md`.

## Danh sách phase

| # | File | Kết quả | Cần Cloudflare? |
|---|------|---------|-----------------|
| 0 | [00-baseline.md](00-baseline.md) | Backup D1, số liệu nền | `wrangler login`, `d1 export` |
| 1 | [01-config-and-quota.md](01-config-and-quota.md) | Bảng job, cột `source`, cấu hình `post_import` trong admin, sổ hạn mức | `d1 migrations apply` |
| 2 | [02-pure-pipeline.md](02-pure-pipeline.md) | Pipeline bằng hàm thuần, khuôn mẫu, engine `inline` (chưa có AI) | Không |
| 3 | [03-public-surface.md](03-public-surface.md) | Cẩm nang công khai đọc thêm bài D1 đã xuất bản; nút Xuất bản/Gỡ cho người | Không (deploy thường) |
| 4 | [04-infra.md](04-infra.md) | R2 riêng, AI Gateway, secret, binding AI | Có |
| 5 | [05-ai-provider.md](05-ai-provider.md) | 1 lần gọi AI mỗi bài: Gemini, rồi Workers AI, rồi khuôn mẫu | Có (secret) |
| 6 | [06-workflow.md](06-workflow.md) | Workflow `post-import` trong `worker.ts`, ngủ khi hết hạn mức | Có (deploy) |
| 7 | [07-review-loop.md](07-review-loop.md) | Vòng duyệt có giới hạn 3 vòng | Không |
| 8 | [08-telegram.md](08-telegram.md) | Thẻ duyệt Telegram bằng bot duyệt riêng | Có (setWebhook) |
| 9 | [09-rollout.md](09-rollout.md) | Bật, theo dõi, quay lui | Có |

Sau phase 3 tính năng đã dùng được (nháp khuôn mẫu, người sửa và xuất bản trong admin). Các phase sau chỉ làm nháp tốt
hơn và việc duyệt tiện hơn, nên có thể dừng ở bất kỳ phase nào.

## Rủi ro có sẵn trong repo (nên sửa ở phase 1)

`POST /api/admin/articles/import` (`worker.ts`, khoảng dòng 4423) ghi `health_articles` bằng `INSERT OR REPLACE` theo `slug`
và mặc định `is_published = 1`. Hiện chưa trang nào đọc bảng này nên chưa gây hại. Nhưng khi phase 3 cho trang công khai đọc
D1, endpoint này có thể **ghi đè** bài người đã duyệt và **tự xuất bản**. Phase 1 đổi mặc định của nó thành `is_published = 0`
và `source = 'bulk_import'`, chặn ghi đè dòng có `source = 'post_import'`. Phase 3 chỉ hiển thị dòng `source = 'post_import'`.

## Phân công: code thuần hay AI

| Bước | Làm bằng |
|------|----------|
| Kiểm tra URL (chỉ http/https, chặn IP nội bộ), chống trùng nguồn | Code |
| Lấy bài, bóc HTML, lấy transcript YouTube | Code |
| Làm sạch (bỏ script, số điện thoại, domain ngoài), cắt theo ngân sách ký tự | Code |
| Chọn cụm chủ đề (1–12) và sản phẩm gắn kèm (`article_products`) | Code: chấm điểm từ khoá theo `health_clusters` và tên sản phẩm |
| **Viết nháp:** tiêu đề, tóm tắt, các mục, câu hỏi thường gặp | **AI, 1 lần, trả JSON** |
| Kiểm tra JSON; sai thì dùng khuôn mẫu | Code |
| Dựng `content_markdown`, `meta_title`, `meta_description`, `slug`, `reading_minutes`, disclaimer, hộp an toàn | Code |
| Kiểm tra từ ngữ cấm (chữa khỏi, thay thuốc, cam kết…) | Code |
| Ảnh bìa | Code: chọn từ ảnh có sẵn trong R2 (`blog-assets/`). Ảnh AI chỉ khi bật trong cấu hình |
| Trau chuốt theo góp ý | AI, chỉ khi người yêu cầu |
| Xuất bản | Người |

## Cách giao việc cho AI Studio

Dán `README.md` này cùng **một** file phase, kèm lời dặn:

> Thực hiện đúng phase này trong repo thucduongphuctho_haravan_main. Không làm việc của phase khác. Mọi endpoint mới
> trong worker.ts phải có bản tương ứng trong server.ts. Khi xong, chạy toàn bộ mục Gate và báo kết quả từng dòng.
> Lệnh wrangler ghi "Duy chạy" thì chỉ in ra, không tự chạy.

Mỗi phase là một commit hoặc PR riêng: `feat(post-import): phase N ...`.
