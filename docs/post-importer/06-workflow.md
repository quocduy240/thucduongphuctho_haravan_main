# Phase 6: Workflow `post-import` trong `worker.ts`

**Mục tiêu:** chạy pipeline bền bỉ bằng Cloudflare Workflows: mỗi bước có retry riêng, hết hạn mức thì ngủ tới
0 giờ Việt Nam rồi tự chạy tiếp, và chờ người duyệt bằng `waitForEvent`. Engine `inline` vẫn giữ làm đường lui.

## 1. Class `src/postImport/workflow.ts`

Repo này chỉ có một `worker.ts`, nên **không cần route nội bộ** như bản Next.js: các step gọi thẳng các hàm thuần
(phase 2), `writeDraft` (phase 5) và `env.DB`.

```ts
import { WorkflowEntrypoint, WorkflowStep, WorkflowEvent } from 'cloudflare:workers';
import { NonRetryableError } from 'cloudflare:workflows';

export interface PostImportParams { jobId: number }

export class PostImportWorkflow extends WorkflowEntrypoint<Env, PostImportParams> {
  async run(event: WorkflowEvent<PostImportParams>, step: WorkflowStep) {
    const { jobId } = event.payload;

    const sourceKey = await step.do('fetch-and-clean', { retries: { limit: 3, delay: '20 seconds', backoff: 'exponential' }, timeout: '2 minutes' },
      async () => fetchCleanAndStore(this.env, jobId));        // writes post-import/<jobId>/source.txt, returns the key

    // Quota: claim, otherwise sleep until Vietnam midnight and try again (max 7 nights).
    for (let night = 0; ; night++) {
      const claim = await step.do(`claim-quota-${night}`, async () => claimForJob(this.env, jobId));
      if (claim.ok) break;
      if (night >= 7) throw new NonRetryableError('quota_wait_exceeded');
      await step.do(`mark-waiting-${night}`, async () => setStatus(this.env, jobId, 'waiting_quota'));
      await step.sleep(`sleep-until-vn-midnight-${night}`, msUntilNextVnMidnight(Date.now()) + 60_000);
    }

    const draftKey = await step.do('write-draft-r1', { retries: { limit: 2, delay: '30 seconds', backoff: 'exponential' }, timeout: '3 minutes' },
      async () => writeDraftForJob(this.env, jobId, sourceKey));   // one AI call, stores draft-r1.json

    await step.do('compose-and-save-r1', async () => composeAndSaveDraft(this.env, jobId, draftKey, 1));  // ready_review

    // Phase 7 adds the review loop here. In this phase the workflow ends at ready_review.
  }
}
```

Quy tắc:

- **Tên step cố định và có số vòng/số đêm**, không dùng `Date.now()` hay giá trị ngẫu nhiên trong tên.
- Mỗi step **idempotent**: chạy lại không tạo bài thứ hai (cập nhật theo `job_id`, `INSERT ... ON CONFLICT`), không giữ
  thêm chỗ hạn mức (sổ cái phase 1 đã idempotent).
- Step trả về **key R2** hoặc số, không trả văn bản dài (giới hạn 1 MiB).
- Lỗi không nên thử lại (URL bị chặn, nguồn rỗng) thì ném `NonRetryableError`; trước đó đặt `status = 'failed'` và
  trả chỗ hạn mức nếu đã giữ.
- `sleep` tính bằng `msUntilNextVnMidnight` của phase 1, cộng 1 phút cho chắc.

## 2. Export và khai báo

Trong `worker.ts`, cạnh `export default { fetch, scheduled }`:

```ts
export { PostImportWorkflow } from './src/postImport/workflow';
```

Thêm vào `Env`: `POST_IMPORT_WF?: Workflow<PostImportParams>` (kiểu lấy từ `@cloudflare/workers-types` hoặc khai báo tay
tối giản `create`, `get`).

`wrangler.toml`:

```toml
# 9. Durable pipeline for Post Importer
[[workflows]]
name = "post-import"
binding = "POST_IMPORT_WF"
class_name = "PostImportWorkflow"
```

`server.ts` **không** import file này (Express không có `cloudflare:workers`). Giữ `workflow.ts` tách biệt để
`tsc` của Express không kéo nó vào; nếu `npm run lint` kêu thiếu module `cloudflare:workers`, thêm khai báo kiểu
trong `src/types/cloudflare-workflows.d.ts`.

## 3. Chọn engine

`POST /api/admin/post-import/jobs`:

- `settings.post_import.engine === 'workflow'` **và** có `env.POST_IMPORT_WF` → `create({ id: 'post-import-<jobId>', params: { jobId } })`,
  lưu `workflow_instance_id`, `engine = 'workflow'`. Lỗi tạo instance thì ghi log và chạy `inline`.
- Ngược lại → `inline` như phase 5.

`id` cố định theo `jobId` nên bấm hai lần không tạo hai instance.

Thêm `GET /api/admin/post-import/jobs/:id` trả kèm `instance.status()` khi là workflow. `DELETE` thì `terminate()` instance.

Cron `scheduled()` hiện có (3 giờ/lần) thêm một việc nhỏ: job `inline` đang `waiting_quota` thì chạy tiếp; job ở
`ready_review` quá `review_timeout_days` thì sang `expired`.

## Test

`src/postImport/workflow.test.ts` với `step` giả (ghi lại tên step, chạy callback ngay, `sleep` chỉ ghi lại):
- Hạn mức đủ → thứ tự step đúng, không có `sleep`.
- Hạn mức 0 hai đêm rồi có chỗ → có `sleep-until-vn-midnight-0` và `-1`, sau đó `write-draft-r1`.
- Chạy `run` hai lần với cùng D1 giả → vẫn một bài, một chỗ hạn mức.

## Lệnh Duy chạy

```bash
npx wrangler deploy --dry-run
npm run cf:deploy
npx wrangler workflows list
# Đặt engine = workflow trong admin, tạo 1 job, rồi:
npx wrangler workflows instances list post-import
npx wrangler workflows instances describe post-import post-import-<jobId>
```

## Gate

- [ ] `npm test`, `npm run lint` đạt; preview Express vẫn chạy.
- [ ] `workflows list` thấy `post-import`.
- [ ] Job engine workflow đi tới `ready_review`; `instances describe` thấy đủ step.
- [ ] Đặt hạn mức 1, tạo 2 job workflow: job 2 ở `waiting_quota`, instance đang `sleep`; hôm sau tự chạy tiếp.
- [ ] Đổi engine về `inline`: job mới chạy inline bình thường.

## Rollback

Đặt `engine = 'inline'` trong admin (không cần deploy). Instance đang chạy: `npx wrangler workflows instances terminate post-import <id>`.
