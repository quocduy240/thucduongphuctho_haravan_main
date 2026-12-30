# Phase 4: Hạ tầng Cloudflare (R2 riêng, AI Gateway, secret, binding)

**Mục tiêu:** chuẩn bị mọi thứ phase 5–8 cần. Code chỉ thêm khai báo; phần lớn là lệnh Duy chạy.

## 1. Bucket R2 riêng cho dữ liệu trung gian

Bucket `R2` hiện có bị `/media/*`, `/r2/*`, `/api/r2/assets/*` phục vụ công khai mọi key hợp lệ, nên văn bản nguồn và
bản nháp JSON không được để ở đó.

```bash
npx wrangler r2 bucket create thucduongphuctho-pipeline
# Tự xoá sau 30 ngày: nguồn đã cắt gọn, bản nháp JSON, cache AI
npx wrangler r2 bucket lifecycle add thucduongphuctho-pipeline expire-30d post-import/ --expire-days 30
npx wrangler r2 bucket lifecycle list thucduongphuctho-pipeline
```

Quy ước key: `post-import/<jobId>/source.txt`, `post-import/<jobId>/draft-r<round>.json`, `post-import/cache/<sha256>.json`.
Workflow truyền **key** giữa các step, không truyền văn bản dài (giới hạn 1 MiB mỗi step).

## 2. AI Gateway

Tạo trong dashboard: **AI → AI Gateway → Create Gateway**, tên `thucduongphuctho`. Bật Logs; bật Rate limiting
(ví dụ 30 request/phút) làm lớp chặn cuối. Wrangler chưa có lệnh tạo gateway.

Gemini đi qua endpoint gốc của provider trên gateway (Universal Endpoint đã ngừng khuyến nghị từ 04/11/2026):

```
https://gateway.ai.cloudflare.com/v1/<CF_ACCOUNT_ID>/thucduongphuctho/google-ai-studio/v1beta/models/<model>:generateContent
header: x-goog-api-key: <GEMINI_API_KEY>
```

Workers AI đi qua binding với `gateway: { id: 'thucduongphuctho' }` để chung log.

## 3. `wrangler.toml`

Thêm vào cuối file (giữ nguyên mọi khối hiện có):

```toml
# 6. Workers AI (fallback writer for Post Importer)
[ai]
binding = "AI"

# 7. Private R2 bucket for Post Importer intermediates (never served publicly)
[[r2_buckets]]
binding = "PIPELINE_BUCKET"
bucket_name = "thucduongphuctho-pipeline"

# 8. Post Importer settings that are not secrets
[vars]
CF_ACCOUNT_ID = "<điền Account ID từ wrangler whoami>"
AI_GATEWAY_ID = "thucduongphuctho"
GEMINI_TEXT_MODELS = "<model chính>,<model dự phòng>"
WORKERS_AI_TEXT_MODEL = "<model Workers AI có JSON Mode>"
```

Khối `[[workflows]]` để sang phase 6, khi class đã tồn tại (deploy sẽ lỗi nếu khai báo class chưa có).

Tên model **không viết cứng trong code**. Chọn model lúc làm phase này:

```bash
npx wrangler ai models | grep -i -E "llama|qwen|gemma|mistral"   # model Workers AI hiện có
```

Gemini: chọn trong Google AI Studio một model văn bản hỗ trợ `responseMimeType: application/json`. Ghi lựa chọn vào
`BASELINE.md`.

`Env` trong `worker.ts` (dòng ~197) khai báo tay, nên thêm:

```ts
AI?: { run(model: string, input: unknown, options?: { gateway?: { id: string } }): Promise<unknown> };
PIPELINE_BUCKET?: R2Bucket;
CF_ACCOUNT_ID?: string;
AI_GATEWAY_ID?: string;
GEMINI_TEXT_MODELS?: string;
WORKERS_AI_TEXT_MODEL?: string;
GEMINI_API_KEY?: string;
```

Đều là tuỳ chọn: thiếu thì tính năng tự lùi về khuôn mẫu, site không lỗi.

## 4. Secret

```bash
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret list
```

Secret cho Telegram để sang phase 8. Không ghi key vào `.dev.vars` đã commit (phase 0 đã thêm `.dev.vars` vào `.gitignore`).

## Gate

- [ ] `npx wrangler r2 bucket list` thấy `thucduongphuctho-pipeline`; `lifecycle list` thấy luật 30 ngày.
- [ ] AI Gateway `thucduongphuctho` tồn tại, Logs bật.
- [ ] `npx wrangler deploy --dry-run` đạt (binding hợp lệ).
- [ ] `npm run lint` đạt sau khi sửa `Env`.
- [ ] Sau `npm run cf:deploy`, site bình thường; `secret list` thấy `GEMINI_API_KEY`.
- [ ] `server.ts` không cần đổi (Express không có các binding này).

## Rollback

Xoá các khối vừa thêm trong `wrangler.toml` rồi deploy. Bucket có thể để lại (không tốn phí khi rỗng).
