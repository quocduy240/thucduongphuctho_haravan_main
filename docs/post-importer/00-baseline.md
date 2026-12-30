# Phase 0: Chuẩn bị và số liệu nền

**Mục tiêu:** có bản backup D1 kiểm tra được, biết test và lint đang ở trạng thái nào, và bịt hai lỗ trong `.gitignore`
trước khi bắt đầu.

## Việc của agent

1. Tạo nhánh `feat/post-import` từ `main`.
2. `npm ci` (hoặc `bun install` nếu dùng `bun.lock`), rồi chạy và ghi vào `docs/post-importer/BASELINE.md`:
   - `npm test`: số test đạt/không đạt
   - `npm run lint`
   - `npm run build`
   - `npx wrangler --version`
3. Thêm vào `.gitignore` (hiện chưa có):
   ```
   backups/
   .dev.vars
   .dev.vars.*
   .wrangler/
   ```
4. Đọc trước, không sửa: `worker.ts` (khối `/api/admin/` từ dòng ~3409, `/api/admin/articles/import`, `/api/admin/settings`,
   route `/media/*`, `scheduled()`), `server.ts` (bản Express tương ứng), `src/data/adminUsers.ts`
   (`canAccessAdminModule`), `src/notifications/*`, `src/utils/orderOps.ts` (mẫu validator cấu hình),
   `scripts/scan-health-claims.ts` (regex từ ngữ sức khoẻ), `src/components/admin/AdminCmsSettingsTab.tsx`.

## Lệnh Duy chạy

```bash
npx wrangler login
npx wrangler whoami                      # ghi lại Account ID cho phase 4
mkdir -p backups
npx wrangler d1 export thucduongphuctho-db --remote --output=backups/d1-before-post-import.sql
npx wrangler d1 migrations list thucduongphuctho-db --remote     # đã áp tới migration nào
npx wrangler d1 execute thucduongphuctho-db --remote \
  --command "SELECT COUNT(*) AS n, SUM(is_published) AS published FROM health_articles"
# slug trong D1 nhưng không có trong dữ liệu đóng gói (phase 3 sẽ cần biết)
npx wrangler d1 execute thucduongphuctho-db --remote \
  --command "SELECT id, slug, is_published FROM health_articles WHERE id > 40 ORDER BY id"
```

## Gate

- [ ] `BASELINE.md` có đủ số liệu. Test hỏng từ trước được ghi rõ.
- [ ] File backup có dung lượng > 0, mở ra thấy `CREATE TABLE health_articles`.
- [ ] `migrations list` không còn migration nào chờ áp. Nếu còn, Duy quyết định áp trước hay không, rồi mới sang phase 1.
- [ ] `git status` sạch, ngoài `.gitignore` và `BASELINE.md`.

## Rollback

Không có gì để hoàn tác.
