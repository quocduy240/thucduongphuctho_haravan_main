# Phase 8: Thẻ duyệt Telegram

**Mục tiêu:** khi bài sẵn sàng duyệt, người duyệt nhận thẻ Telegram có nút **Xuất bản / Yêu cầu sửa / Từ chối**.
Góp ý gửi bằng cách **trả lời (reply) vào thẻ**. Telegram chỉ là một cửa khác gọi cùng `recordEditorDecision` của phase 7.

## 0. Vì sao dùng bot duyệt riêng

Repo đã có kênh thông báo Telegram (`notification_channels`, token ở cột `secret`) và nút "Tìm chat ID" trong admin dùng
`getUpdates` (`fetchTelegramUpdates` trong `src/notifications/channels.ts`). **Telegram không cho dùng `getUpdates` khi bot
đã đặt webhook** (trả 409). Nếu đặt webhook cho bot thông báo hiện có, nút "Tìm chat ID" sẽ hỏng.

Vì vậy dùng **một bot riêng cho việc duyệt** (tạo bằng @BotFather), token để trong Worker secret. Bot thông báo đơn hàng
giữ nguyên. Hàm gửi tin vẫn tái dùng mẫu `sendTelegram` có sẵn, chỉ thêm `reply_markup`.

## 1. Cấu hình

```bash
npx wrangler secret put TELEGRAM_REVIEW_BOT_TOKEN
npx wrangler secret put TELEGRAM_REVIEW_WEBHOOK_SECRET    # chuỗi ngẫu nhiên 32+ ký tự, chỉ chữ, số, _ và -
```

Thêm vào `PostImportSettings` (phase 1): `review_chat_id: string` (nhóm hoặc chat nhận thẻ) và
`reviewer_telegram_ids: string[]` (danh sách user id được bấm nút). Validator: id chỉ gồm chữ số (chat nhóm có dấu `-` đầu).
Thêm vào `Env`: `TELEGRAM_REVIEW_BOT_TOKEN?`, `TELEGRAM_REVIEW_WEBHOOK_SECRET?`.

## 2. Gửi thẻ: `src/postImport/telegram.ts`

- `buildReviewCard(job, article, round, maxRevisions)` (thuần): tiêu đề, cụm chủ đề, 3 ý tóm tắt, số vòng, cảnh báo nếu
  `provider_used` không phải `gemini`, cảnh báo nếu `findHealthClaims` có kết quả, link mở trang xem nháp trong admin.
  Escape HTML (`&`, `<`, `>`), `parse_mode: 'HTML'`, tổng dưới **4 096 ký tự** (cắt tóm tắt trước, không cắt link).
- Nút: `callback_data` dạng `pi:<action>:<jobId>:<round>` (dưới 64 byte). Vòng cuối không có nút "Yêu cầu sửa".
- `sendReviewCard()` gọi `sendMessage`, lưu `tg_chat_id`, `tg_message_id` vào job.
- Gọi ở cuối `composeAndSaveDraft` (cả `inline` lẫn workflow, trong step riêng `notify-r<round>` để retry riêng).
  Gửi lỗi thì chỉ ghi log; bài vẫn duyệt được trong admin.

## 3. Webhook `POST /api/telegram/post-import-webhook`

Trong `worker.ts`, đặt **trước** khối kiểm tra phiên admin:

1. Không có `TELEGRAM_REVIEW_WEBHOOK_SECRET` hoặc `TELEGRAM_REVIEW_BOT_TOKEN` → 404 (fail closed).
2. So header `X-Telegram-Bot-Api-Secret-Token` bằng `verifyConstantTime()` có sẵn; sai → 401.
3. Đọc update rồi **trả 200 ngay**, xử lý trong `ctx?.waitUntil?.(...)` (fetch của `worker.ts` đã nhận `ctx`) để Telegram không gửi lại.
4. `callback_query`:
   - `from.id` không nằm trong `reviewer_telegram_ids` → `answerCallbackQuery` "Bạn không có quyền duyệt", dừng.
   - Tách `pi:<action>:<jobId>:<round>`; `revise` qua nút thì chỉ trả lời "Hãy reply vào thẻ này để gửi góp ý".
   - `publish`/`reject` → `recordEditorDecision(..., decidedBy: 'tg:<from.id>')`, rồi `sendEvent` nếu là workflow.
   - Kết quả `stale` → "Thẻ này đã cũ". Thành công → `editMessageReplyMarkup` bỏ nút, sửa thẻ ghi "Đã xuất bản bởi …".
5. `message` có `reply_to_message`: tìm job theo `tg_chat_id` + `tg_message_id`; người gửi phải trong allowlist;
   nội dung là góp ý → `recordEditorDecision(action: 'revise', feedback)`.
6. Mọi lỗi được nuốt và ghi log; không bao giờ trả 5xx cho Telegram.

**Express:** thêm route cùng đường dẫn trả 404 (preview không nhận webhook thật). Không đưa token vào log.

## 4. Đặt webhook (Duy chạy)

```bash
# Thay <TOKEN> và <SECRET>; chạy ở máy cá nhân, không lưu vào lịch sử dùng chung
curl -s "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  --data-urlencode "url=https://thucduongphuctho.net/api/telegram/post-import-webhook" \
  --data-urlencode "secret_token=<SECRET>" \
  --data-urlencode 'allowed_updates=["callback_query","message"]'
curl -s "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

Thêm bot duyệt vào nhóm duyệt, tắt Privacy Mode trong @BotFather nếu muốn bot đọc reply trong nhóm
(hoặc giữ bật: bot vẫn nhận reply trực tiếp vào tin của nó).

## Test (`src/postImport/telegram.test.ts`)

- Thẻ có ký tự `<script>` trong tiêu đề được escape; thẻ dài vẫn dưới 4 096 ký tự; `callback_data` dưới 64 byte.
- Webhook: thiếu secret → 404; sai header → 401; user ngoài allowlist → không gọi `recordEditorDecision`.
- Reply vào thẻ của vòng cũ → `stale`, không gọi AI.

## Gate

- [ ] `npm test`, `npm run lint` đạt.
- [ ] `getWebhookInfo` không có `last_error_message`.
- [ ] Một bài nhận thẻ; reply góp ý → nhận thẻ vòng 2; bấm Xuất bản → bài lên site, thẻ đổi trạng thái.
- [ ] Tài khoản Telegram ngoài allowlist bấm nút → bị từ chối, D1 không đổi.
- [ ] Nút "Tìm chat ID" của kênh thông báo đơn hàng vẫn chạy (bot cũ không bị đặt webhook).

## Rollback

```bash
curl -s "https://api.telegram.org/bot<TOKEN>/deleteWebhook"
npx wrangler secret delete TELEGRAM_REVIEW_WEBHOOK_SECRET    # endpoint trả 404
```

Duyệt trong admin vẫn chạy bình thường.
