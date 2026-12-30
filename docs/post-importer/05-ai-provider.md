# Phase 5: Một lần gọi AI mỗi bài (Gemini → Workers AI → khuôn mẫu)

**Mục tiêu:** thay bước "viết nháp" bằng **đúng 1 lời gọi AI** trả JSON. Mọi bước khác vẫn là code của phase 2.
Sau phase này engine `inline` đã có nháp do AI viết.

## 1. `src/postImport/ai.ts`

```ts
export interface AiDeps {
  fetch: typeof fetch;
  ai?: Env['AI'];
  bucket?: R2Bucket;            // PIPELINE_BUCKET, for cache
  accountId?: string; gatewayId?: string;
  geminiKey?: string; geminiModels: string[]; workersAiModel?: string;
  log: (row: AiUsageRow) => Promise<void>;   // inserts into ai_usage_log
}

export async function writeDraft(deps: AiDeps, input: WriteInput): Promise<DraftJson>;
export async function reviseDraft(deps: AiDeps, input: ReviseInput): Promise<DraftJson>;   // used in phase 7
```

Thứ tự trong `writeDraft`:

1. **Cache:** `contentKey(sourceText, PROMPT_VERSION, models)` → có `post-import/cache/<key>.json` trong R2 thì dùng lại,
   không gọi AI (job tạo lại từ cùng nguồn không tốn thêm).
2. **Gemini qua AI Gateway**, thử lần lượt từng model trong `GEMINI_TEXT_MODELS`:
   `POST .../google-ai-studio/v1beta/models/<m>:generateContent`, header `x-goog-api-key`, body có
   `generationConfig: { responseMimeType: 'application/json', temperature: 0.4 }`, timeout 45 giây.
   429 hoặc 5xx thì sang model kế; 400/403 thì dừng Gemini (lỗi cấu hình, thử tiếp vô ích).
3. **Workers AI** (`env.AI.run(WORKERS_AI_TEXT_MODEL, { messages, response_format: { type: 'json_schema', json_schema } }, { gateway: { id } })`).
4. **Khuôn mẫu** (`buildTemplateDraft` của phase 2). Không bao giờ ném lỗi ra ngoài: luôn có nháp.

Mỗi kết quả qua `validateDraft()`. JSON sai thì coi như provider đó lỗi và sang lớp kế. Ghi `provider_used`,
`fallback_reason` vào job và một dòng `ai_usage_log` cho mỗi lần gọi (kể cả lần lỗi).

## 2. Prompt `src/postImport/prompt.ts`

- `PROMPT_VERSION = 'pi-v1'`. Đổi prompt thì tăng số, cache cũ tự hết hiệu lực.
- System prompt tiếng Việt, ngắn: vai biên tập viên Cẩm nang Thực Dưỡng Phúc Thọ; viết lại bằng lời mới, không chép
  nguyên văn; không hứa chữa bệnh, không khuyên ngưng thuốc; giọng ấm, rõ ràng; trả **chỉ** JSON theo schema
  `{ title, excerpt, sections[{heading, paragraphs[], bullets?[]}], faqs?[{question, answer}] }`.
- User prompt: văn bản nguồn đã làm sạch (phase 2, đã cắt theo `max_source_chars`), tên cụm chủ đề đã chọn bằng code,
  tên tối đa 3 sản phẩm đã chọn bằng code (để AI nhắc tự nhiên, không bịa sản phẩm khác).
- Không gửi số điện thoại, URL ngoài, tên khách hàng (đã bỏ ở bước làm sạch).

## 3. Nối vào engine `inline`

`runPostImportInline` gọi `writeDraft` ở đúng chỗ phase 2 đang gọi `buildTemplateDraft`. Giữ chỗ hạn mức **ngay trước**
lời gọi này (phase 1). Sau đó vẫn chạy `findHealthClaims`; có từ cấm thì đánh dấu đỏ trong trang xem nháp, không tự sửa.

Bản nháp JSON lưu vào R2 `post-import/<jobId>/draft-r1.json` (`draft_r2_key`), rồi dựng vào `health_articles` như phase 2.

**Express:** không có Gemini key trong preview thì chạy khuôn mẫu; có `GEMINI_API_KEY` trong môi trường AI Studio thì
có thể gọi thẳng Gemini (không qua gateway) bằng cùng hàm, `accountId` rỗng thì bỏ gateway.

## Test (`src/postImport/ai.test.ts`, `fetch` giả)

- Gemini model 1 trả 429, model 2 trả JSON hợp lệ → `provider_used = 'gemini'`, 2 dòng log.
- Gemini trả 403 → không thử model 2, sang Workers AI.
- Gemini và Workers AI cùng trả JSON sai → nháp khuôn mẫu, `fallback_reason` ghi rõ.
- Cache có sẵn → không gọi `fetch` lần nào.
- Không có key và không có binding → khuôn mẫu, không lỗi.
- Không log key: `JSON.stringify(logRows)` không chứa chuỗi key giả.

## Gate

- [ ] `npm test`, `npm run lint` đạt.
- [ ] Production: một bài thật cho nháp `provider_used = 'gemini'`; AI Gateway → Logs thấy đúng 1 request.
- [ ] Tạo lại job cùng nguồn: không có request mới trong Logs (cache R2).
- [ ] Tạm đặt `GEMINI_TEXT_MODELS` thành tên sai, deploy, tạo job: nháp từ Workers AI. Trả lại tên đúng.
- [ ] `SELECT provider, COUNT(*) FROM ai_usage_log GROUP BY provider` khớp số lần thử.
- [ ] Mỗi bài không quá 1 lời gọi AI thành công (`SELECT job_id, COUNT(*) FROM ai_usage_log WHERE task='post_import.write' AND fallback_reason IS NULL GROUP BY job_id HAVING COUNT(*) > 1` rỗng).

## Rollback

`npx wrangler secret delete GEMINI_API_KEY` → mọi bài lùi về Workers AI hoặc khuôn mẫu, không cần deploy.
