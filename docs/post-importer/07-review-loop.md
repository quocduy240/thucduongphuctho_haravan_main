# Phase 7: Vòng duyệt có giới hạn

**Mục tiêu:** người duyệt có 3 lựa chọn: **Xuất bản**, **Yêu cầu sửa** (kèm góp ý), **Từ chối**. AI sửa theo góp ý
tối đa `max_revisions` vòng (mặc định 3). Mỗi bản AI sửa **quay lại chờ duyệt**; không bao giờ tự xuất bản.

## 1. Trạng thái và vòng

`review_round` bắt đầu từ 1. Quyết định nào cũng phải mang số vòng; quyết định của vòng cũ bị bỏ qua.

```
ready_review(r) --publish--> published
ready_review(r) --reject---> rejected
ready_review(r) --revise---> revising(r) --AI--> ready_review(r+1)
ready_review(max_revisions + 1): chỉ còn publish / reject / người sửa tay
```

## 2. Ghi quyết định: `src/postImport/review.ts`

```ts
export async function recordEditorDecision(db: DbLike, d: {
  jobId: number; round: number; action: 'publish' | 'revise' | 'reject';
  feedback?: string; decidedBy: string; maxRevisions: number;
}): Promise<{ ok: true } | { ok: false; reason: 'stale' | 'final_round' | 'feedback_required' }>
```

- Một câu `UPDATE ... WHERE id = ? AND status = 'ready_review' AND review_round = ?`; `changes = 0` nghĩa là `stale`
  (bấm hai lần, hai người cùng bấm, thẻ Telegram cũ).
- `revise` khi `round > maxRevisions` → `final_round`. `revise` không có góp ý (sau khi `guardFeedback` cắt 2 000 ký tự,
  bỏ thẻ HTML) → `feedback_required`.
- `publish` dùng đúng câu `UPDATE health_articles ... AND is_published = 0` của phase 3, thêm điều kiện vòng.

Endpoint `POST /api/admin/post-import/jobs/:id/decision` body `{ round, action, feedback? }`, quyền `cms`. Endpoint
`publish` của phase 3 trở thành lớp mỏng gọi hàm này với `action = 'publish'`. Express có bản tương ứng.

## 3. Sửa bằng AI

- Engine `inline`: sau `revise`, gọi `reviseDraft()` (phase 5) với bản nháp hiện tại (đọc từ R2 `draft-r<round>.json`
  hoặc dựng lại từ `health_articles` nếu người đã sửa tay) và góp ý. Lưu `draft-r<round+1>.json`, dựng lại bài,
  `review_round = round + 1`, `status = 'ready_review'`. **Không tính thêm hạn mức.**
- Engine `workflow`: thêm vòng lặp vào cuối `run()` của phase 6:

```ts
for (let round = 1; ; round++) {
  const decision = await step.waitForEvent(`wait-review-r${round}`, {
    type: `review-r${round}`, timeout: `${reviewTimeoutDays} days`,   // read from settings in an earlier step
  }).catch(() => null);                               // timeout -> expired
  if (!decision) { await step.do(`expire-r${round}`, () => setStatus(this.env, jobId, 'expired')); return; }
  const { action } = decision.payload as { action: 'publish' | 'revise' | 'reject' };
  if (action !== 'revise') return;                    // publish/reject already written by the endpoint
  const key = await step.do(`revise-r${round}`, { retries: { limit: 2, delay: '30 seconds' } },
    () => reviseDraftForJob(this.env, jobId, round));
  await step.do(`compose-and-save-r${round + 1}`, () => composeAndSaveDraft(this.env, jobId, key, round + 1));
}
```

Endpoint quyết định ghi D1 **trước**, rồi mới `instance.sendEvent({ type: 'review-r<round>', payload: { action } })`.
Như vậy Xuất bản luôn do endpoint của người làm; Workflow chỉ nghe để biết dừng hay sửa.

Loại sự kiện có số vòng (`review-r1`, `review-r2`…) nên sự kiện cũ gửi muộn không đánh thức nhầm vòng sau.

## 4. Giao diện

Trang xem nháp (phase 2) thêm: số vòng "Vòng 2/4", ô góp ý, 3 nút. Vòng cuối ẩn nút "Yêu cầu sửa" và ghi rõ lý do.
Hiện `provider_used`; nếu là `workers-ai` hoặc `template` thì có dải cảnh báo "Bản này không do model chính viết, đọc kỹ hơn".
Có lịch sử góp ý theo vòng (lưu trong `editor_feedback` dạng JSON mảng hoặc bảng phụ).

## Test (`src/postImport/review.test.ts`)

- Hai lần `publish` cùng vòng: lần 2 `stale`. Quyết định vòng 1 khi job đã ở vòng 2: `stale`.
- `revise` ở vòng `max_revisions + 1`: `final_round`. `revise` không góp ý: `feedback_required`.
- Workflow giả: gửi `review-r1` revise rồi `review-r2` publish → có step `revise-r1`, `compose-and-save-r2`, kết thúc;
  `health_articles.is_published` chỉ đổi do endpoint.
- Hạn mức không đổi sau các vòng sửa.

## Gate

- [ ] `npm test`, `npm run lint` đạt.
- [ ] Production: một bài đi hết revise → revise → publish; AI Gateway Logs thấy 3 request (1 viết + 2 sửa).
- [ ] Bấm Xuất bản ở hai tab cùng lúc: chỉ một thành công, tab kia báo bản đã thay đổi.
- [ ] Vòng cuối không còn nút sửa; gọi API revise trực tiếp nhận lỗi `final_round`.
- [ ] Không có đường code nào đặt `is_published = 1` ngoài endpoint quyết định (`grep -rn "is_published = 1" src worker.ts`).

## Rollback

Đặt `max_revisions = 0`: chỉ còn Xuất bản/Từ chối và người sửa tay.
