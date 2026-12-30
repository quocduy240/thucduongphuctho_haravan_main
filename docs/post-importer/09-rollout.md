# Phase 9: Bật dần, theo dõi, quay lui

**Mục tiêu:** đưa vào dùng thật mà không bất ngờ. Phase này chủ yếu là việc của người vận hành.

## 1. Bật dần

| Tuần | Cấu hình | Theo dõi |
|---|---|---|
| 1 | `daily_limit = 1`, `engine = 'inline'`, `max_revisions = 1` | Chất lượng nháp, thời gian người sửa mỗi bài |
| 2 | `daily_limit = 2`, `engine = 'workflow'` | Instance có kẹt không, ngủ qua đêm có tự chạy tiếp không |
| 3+ | `daily_limit = 3`, `max_revisions = 3`, bật Telegram | Tỉ lệ xuất bản / từ chối, số vòng sửa trung bình |

## 2. Truy vấn theo dõi (Duy chạy)

```bash
DB=thucduongphuctho-db
# Job theo trạng thái
npx wrangler d1 execute $DB --remote --command \
  "SELECT status, COUNT(*) n FROM post_import_jobs GROUP BY status"
# Hạn mức 7 ngày gần nhất
npx wrangler d1 execute $DB --remote --command \
  "SELECT day, COUNT(*) n FROM post_import_quota_ledger GROUP BY day ORDER BY day DESC LIMIT 7"
# Provider và độ trễ
npx wrangler d1 execute $DB --remote --command \
  "SELECT provider, model, COUNT(*) n, AVG(latency_ms) avg_ms, SUM(fallback_reason IS NOT NULL) fallbacks FROM ai_usage_log WHERE created_at > datetime('now','-7 days') GROUP BY provider, model"
# Job kẹt quá 1 ngày ở trạng thái trung gian
npx wrangler d1 execute $DB --remote --command \
  "SELECT id, status, engine, updated_at FROM post_import_jobs WHERE status IN ('extracting','writing','revising') AND updated_at < datetime('now','-1 day')"
# Bài đã xuất bản từ pipeline
npx wrangler d1 execute $DB --remote --command \
  "SELECT id, slug, published_at FROM health_articles WHERE source='post_import' AND is_published=1 ORDER BY published_at DESC LIMIT 20"

npx wrangler workflows instances list post-import
npx wrangler tail thucduongphuctho-commerce --format pretty      # log trực tiếp khi cần
```

AI Gateway → Analytics: số request, lỗi, chi phí Gemini. Workers AI → dashboard: Neuron đã dùng.

## 3. Ngưỡng cần dừng lại xem

- Trên 30% bài dùng `workers-ai` hoặc `template` trong một tuần → kiểm tra key, model, giới hạn Gemini.
- Có job kẹt quá 1 ngày → `instances describe`, sửa nguyên nhân, `terminate` rồi tạo lại job.
- Bài đã xuất bản bị phát hiện từ cấm → gỡ ngay (nút Gỡ), bổ sung từ vào `claims.ts`, thêm test.

## 4. Quay lui theo mức

| Mức | Làm gì | Cần deploy? |
|---|---|---|
| Tạm dừng | `daily_limit = 0` trong admin | Không |
| Bỏ Workflow | `engine = 'inline'` | Không |
| Bỏ AI ngoài | `npx wrangler secret delete GEMINI_API_KEY` | Không |
| Bỏ Telegram | `deleteWebhook` (phase 8) | Không |
| Gỡ một bài | Nút Gỡ trong admin | Không |
| Ẩn toàn bộ bài D1 khỏi site | Revert phase 3 | Có |
| Khôi phục dữ liệu | `npx wrangler d1 time-travel restore thucduongphuctho-db --timestamp=<ISO>` hoặc file backup phase 0 | Không |

## Gate (hoàn tất tính năng)

- [ ] Một tuần chạy `daily_limit = 3` không vượt hạn mức ngày nào.
- [ ] Không bài nào lên site mà không có `decided_by` của người.
- [ ] Mọi mức quay lui ở bảng trên đã thử ít nhất một lần trên production hoặc local.
- [ ] Cập nhật `README.md` của repo (mục vận hành) với các truy vấn theo dõi ở trên.
