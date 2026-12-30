# Phase 1: Bảng job, cấu hình trong admin, sổ hạn mức

**Mục tiêu:** có chỗ lưu job nhập bài, cấu hình chỉnh trong admin (mặc định **3 bài/ngày**) và sổ cái hạn mức.
Chưa có pipeline. Phase 2 dùng những thứ này.

## 1. Migration `migrations/0033_post_import.sql`

```sql
CREATE TABLE IF NOT EXISTS post_import_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_url TEXT NOT NULL,
  canonical_url TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'article',          -- article | youtube
  status TEXT NOT NULL DEFAULT 'queued',
  -- queued | extracting | waiting_quota | writing | ready_review | revising | publishing
  -- | published | rejected | expired | failed
  review_round INTEGER NOT NULL DEFAULT 1,
  engine TEXT NOT NULL DEFAULT 'inline',                -- inline | workflow
  workflow_instance_id TEXT,
  article_id INTEGER,                                    -- draft row in health_articles (is_published = 0)
  draft_r2_key TEXT,
  provider_used TEXT,                                    -- gemini | workers-ai | template
  fallback_reason TEXT,
  last_ai_error TEXT,
  editor_feedback TEXT,
  decided_by TEXT,
  decided_at TEXT,
  tg_chat_id TEXT,
  tg_message_id INTEGER,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_post_import_jobs_status ON post_import_jobs(status, id DESC);
CREATE INDEX IF NOT EXISTS idx_post_import_jobs_canonical ON post_import_jobs(canonical_url);

CREATE TABLE IF NOT EXISTS post_import_quota_ledger (
  job_id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,                                     -- Vietnam day, e.g. 2026-12-14
  claimed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_post_import_quota_day ON post_import_quota_ledger(day);

CREATE TABLE IF NOT EXISTS ai_usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task TEXT NOT NULL,                                    -- post_import.write | post_import.revise
  job_id INTEGER,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  fallback_reason TEXT,
  cached INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Mark where each D1 health article came from. Only 'post_import' rows are ever shown publicly (phase 3).
ALTER TABLE health_articles ADD COLUMN source TEXT NOT NULL DEFAULT 'seed';
ALTER TABLE health_articles ADD COLUMN updated_at TEXT;
CREATE INDEX IF NOT EXISTS idx_health_articles_source ON health_articles(source, is_published);
```

**Bản nháp ở đâu, ai thấy được.** Bài nháp nằm trong `health_articles` với `source = 'post_import'`, `is_published = 0`.
Hiện **không** trang công khai nào đọc bảng D1 này: `/api/articles`, `/api/articles/:slug`, `/api/articles/by-product/*`,
sitemap và SEO edge cho `/cam-nang-suc-khoe/*` đều đọc `HEALTH_ARTICLES_20` đóng gói. Tab CMS hiện có cũng không đọc nó
(`/api/admin/articles` đọc bảng `articles` khác). Vì vậy phase 2 tự làm trang xem nháp, và phase 3 mới mở đường hiển thị.

Trước khi viết migration, agent kiểm tra `health_articles` có tồn tại trên production (phase 0 đã đếm). Nếu chưa có,
migration phải `CREATE TABLE` theo đúng câu trong `migrations/0009_health_blog_20_articles.sql` trước khi `ALTER`.

## 1b. Chặn rủi ro của `/api/admin/articles/import`

Trong `worker.ts` (khoảng dòng 4423) và bản Express tương ứng:

- `is_published` mặc định `0` thay vì `1`; ghi `source = 'bulk_import'`.
- Đổi `INSERT OR REPLACE` thành `INSERT ... ON CONFLICT(slug) DO UPDATE ... WHERE health_articles.source != 'post_import'`,
  để import hàng loạt không ghi đè bài người đã duyệt.
- Test: import một bài trùng slug với dòng `post_import` thì dòng đó giữ nguyên.

## 2. Cấu hình trong `store_settings.main`

Thêm vào `StoreSettings` (`src/types/commerce.ts`) nhánh tuỳ chọn `post_import?: PostImportSettings`, theo đúng mẫu `order_ops`.

`src/utils/postImportSettings.ts` (thuần):

```ts
export interface PostImportSettings {
  daily_limit: number;            // 0-20, default 3, 0 = paused
  engine: 'inline' | 'workflow';  // default 'inline'
  max_revisions: number;          // 0-3, default 3
  ai_images_per_post: number;     // 0-1, default 0 (library cover image)
  max_source_chars: number;       // 2000-40000, default 12000
  review_timeout_days: number;    // 1-30, default 14
}

export const DEFAULT_POST_IMPORT: PostImportSettings = {
  daily_limit: 3, engine: 'inline', max_revisions: 3, ai_images_per_post: 0, max_source_chars: 12000, review_timeout_days: 14,
};

export function getEffectivePostImport(raw?: Partial<PostImportSettings> | null): PostImportSettings { /* clamp each field */ }
export function validatePostImportSettings(raw: unknown):
  { ok: true; value: PostImportSettings } | { ok: false; error: string } { /* Vietnamese error messages */ }

const VN_OFFSET_MS = 7 * 3_600_000;   // Asia/Ho_Chi_Minh, no DST
export const vnDayKey = (nowMs: number) => new Date(nowMs + VN_OFFSET_MS).toISOString().slice(0, 10);
export function msUntilNextVnMidnight(nowMs: number): number {
  const vn = nowMs + VN_OFFSET_MS;
  return Math.floor(vn / 86_400_000) * 86_400_000 + 86_400_000 - vn;
}
```

`PUT /api/admin/settings` trong `worker.ts` (và route tương ứng trong `server.ts`): khi body có `post_import`, chạy
`validatePostImportSettings`, lỗi thì trả 400, giống cách đang xử lý `order_ops`. Quyền vẫn là module `settings`.

## 3. Sổ cái hạn mức: `src/postImport/quota.ts`

Nhận một đối tượng D1 tối giản (giống `NotificationDbLike` trong `src/notifications/dispatch.ts`) để test được bằng bản giả.

```ts
/** Idempotent: a job that already holds a slot gets it back, so retries never double count. */
export async function claimDailySlot(db: DbLike, jobId: number, limit: number, nowMs = Date.now()) {
  const day = vnDayKey(nowMs);
  const held = await db.prepare('SELECT day FROM post_import_quota_ledger WHERE job_id = ?').bind(jobId).first<{ day: string }>();
  if (held) return { ok: true as const, day: held.day };
  if (limit <= 0) return { ok: false as const, reason: 'paused' as const, day };
  await db.prepare(
    `INSERT INTO post_import_quota_ledger (job_id, day)
     SELECT ?, ? WHERE (SELECT COUNT(*) FROM post_import_quota_ledger WHERE day = ?) < ?
     ON CONFLICT(job_id) DO NOTHING`,
  ).bind(jobId, day, day, limit).run();
  const after = await db.prepare('SELECT day FROM post_import_quota_ledger WHERE job_id = ?').bind(jobId).first<{ day: string }>();
  return after ? { ok: true as const, day: after.day } : { ok: false as const, reason: 'full' as const, day };
}
export async function releaseDailySlot(db: DbLike, jobId: number) { /* DELETE ... WHERE job_id = ? */ }
export async function quotaUsage(db: DbLike, limit: number, nowMs = Date.now()) { /* COUNT(*) for today */ }
```

Câu SQL giữ chỗ đã được thử trên SQLite: gọi lần 2 với cùng job không thêm dòng, job thứ hai bị từ chối khi đã đủ.

**Tính gì:** một bài chiếm một chỗ khi bắt đầu bước viết nháp (bước gọi AI). Các lần trau chuốt sau đó không tính thêm.
Bài lỗi hoặc bị huỷ trước bước viết thì được trả chỗ.

## 4. Giao diện admin

Trong `AdminCmsSettingsTab.tsx` (hoặc tab cài đặt): thêm thẻ "Nhập bài tự động", gồm các ô số cho từng giới hạn,
ô chọn engine, và dòng "Hôm nay: x/y bài" lấy từ endpoint mới `GET /api/admin/post-import/quota` (quyền `cms`).
Lưu qua `PUT /api/admin/settings` có sẵn.

## Test

`src/utils/postImportSettings.test.ts`:
- Giá trị rỗng cho ra mặc định. Giá trị âm, chữ hay quá lớn bị kẹp hoặc bị từ chối kèm lỗi tiếng Việt.
- `vnDayKey(Date.UTC(2026, 11, 13, 16, 59))` là `"2026-12-13"`; `Date.UTC(2026, 11, 13, 17, 0)` là `"2026-12-14"`.
- `msUntilNextVnMidnight` lúc 23:59:00 giờ Việt Nam là 60 000.

`src/postImport/quota.test.ts` dùng D1 giả bọc `node:sqlite` hoặc mảng trong bộ nhớ: giữ chỗ idempotent, dừng ở giới hạn, `limit = 0` thì báo `paused`.

## Lệnh Duy chạy

```bash
npx wrangler d1 migrations apply thucduongphuctho-db --local     # thử local trước
npx wrangler d1 migrations apply thucduongphuctho-db --remote
npx wrangler d1 execute thucduongphuctho-db --remote --command "PRAGMA table_info(post_import_jobs)"
npm run cf:deploy
```

## Gate

- [ ] `npm test` và `npm run lint` đạt, có test mới.
- [ ] Migration áp được cả local và remote, `PRAGMA` thấy đủ cột.
- [ ] Lưu cấu hình với giá trị rác thì nhận 400 kèm lỗi tiếng Việt. Giá trị hợp lệ thì lưu và đọc lại đúng.
- [ ] Tài khoản editor không lưu được cấu hình (không có module `settings`), nhưng xem được "Hôm nay: x/y" (có `cms`).
- [ ] `server.ts` có route tương ứng; preview AI Studio vẫn chạy.

## Rollback

Không cần xoá bảng hay cột: chúng không được đọc ở đâu ngoài tính năng mới (cột `source` có mặc định nên code cũ không bị ảnh hưởng). Revert code là đủ.
