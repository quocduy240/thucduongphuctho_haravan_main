# CHANGELOG — Nâng Cấp Thực Dưỡng Hiện Đại Phúc Thọ (Đợt 1: Batch 0 → Batch 7)

Ngày hoàn thành: 12/12/2026  
Phạm vi: Triển khai đầy đủ **Batch 0 → Batch 7 (Đợt 1)** theo đặc tả `KE_HOACH_NANG_CAP_PHUCTHO_AISTUDIO_v2.md`. Không triển khai các hạng mục thuộc Mục 11 (Đợt 2).

---

## 1. Số đo Bundle Trước / Sau

| Chỉ số | Trước nâng cấp (Batch 0) | Sau nâng cấp (Batch 7) | Thay đổi |
|---|---:|---:|---:|
| Main JS chunk (`dist/assets/index-*.js`) | `2,866.71 kB` | `1,025.13 kB` | **-64.2%** |
| Main JS chunk (gzip) | `698.26 kB` | `266.60 kB` | **-61.8%** (đạt mục tiêu ≤ 300 kB) |
| Kiểm thử tự động (`npm test`) | 20/20 pass (sau sửa `formatVND`) | **42/42 pass** | +22 unit test mới |
| Kiểm tra TypeScript (`npm run lint`) | 0 lỗi | **0 lỗi** | Đạt |
| Pure Web Standard Worker (`esbuild --platform=browser`) | — | **Pass (0 import `node:*`)** | Đạt |

Các chunk đã được tách tải lười (lazy-load):
- `AdminPage` (`643.18 kB` / `125.91 kB gzip`) — chỉ tải khi truy cập `/admin/*`
- `healthArticles20` (`472.76 kB` / `134.86 kB gzip`) — chỉ tải khi mở chi tiết bài viết
- `vnLegacyDirectory` (`442.92 kB` / `125.64 kB gzip`) — chỉ tải khi mở tra cứu địa chỉ cũ
- `HealthGuidePages` (`223.43 kB` / `46.11 kB gzip`)
- `catalogSeed` (`194.39 kB` / `55.77 kB gzip`) — chỉ tải làm fallback khi cần
- `CartAndCheckoutPages`, `VideoLibraryPage`, `ContentPages`, `OmniAdminDrawer`

---

## 2. Chi tiết thay đổi theo từng Batch

### Batch 0 — Chuẩn bị & Vệ sinh Repo
- Thêm script `"test": "tsx --test \"src/**/*.test.ts\""` và `"gen:articles"` vào `package.json`.
- Sửa test `formatVND` trong `src/utils/commerceRules.test.ts` khớp định dạng thực tế (`120.000₫`).
- Di chuyển toàn bộ tệp nội bộ từ `public/assets/aistudio/*` sang `docs/aistudio/*` (không còn nằm trong `public/` khi deploy).
- Tách seed tài khoản quản trị sang `src/server-only/adminSeeds.ts`, chỉ giữ kiểu/RBAC phía client trong `src/data/adminUsers.ts`.

### Batch 1 — Dọn Tín Hiệu Giả & Tuân Thủ Nội Dung Thực Phẩm
- Gỡ bỏ `aggregateRating` cứng trong `index.html` và `src/utils/seo.ts`; bổ sung unit test `src/utils/seo.test.ts`.
- Gỡ bỏ testimonial giả trong bài viết (`ContextualSocialProof`) và thay bằng `<ArticleTrustStrip>` minh bạch (pháp nhân, GPKD, chính sách đổi trả, tư vấn Zalo).
- Tạo `src/utils/reviewVerification.ts` (+ 6 unit test) đối chiếu khách đã mua hàng thật từ đơn `delivered` (chuẩn hóa số điện thoại `+84`/`0` và khớp sản phẩm).
- Xây dựng hệ thống đánh giá thật lưu trên D1 (và parity trên Express):
  - Migration `migrations/0024_reviews_trust_and_rewards.sql` (cột `source`, `order_code`, `is_verified_purchase`, `author_phone`, `admin_reply`, `replied_at`, `approved_at` trên `product_reviews` và cột `rewards_json` trên `orders`).
  - API công khai `GET /api/storefront/reviews` (lọc `status='approved'`, tuyệt đối không trả `author_phone`), `POST /api/storefront/reviews` (trạng thái `pending`, tự động kiểm tra `is_verified_purchase` theo `order_code` + SĐT).
  - API quản trị `GET/PATCH/DELETE /api/admin/reviews`, `POST /api/admin/reviews/import` cho phép nhập đánh giá từ Zalo/Facebook/Shopee/Lazada.
  - Cập nhật `CustomerReviewsSection.tsx`, `ProductDetailPage.tsx` và tab duyệt/nhập đánh giá trong `AdminPromosCrmTab.tsx`.
- Tạo script `scripts/scan-health-claims.ts`, xuất báo cáo `docs/compliance/product-copy-review.md`, rà soát & viết lại mô tả 14 sản phẩm có cụm từ nhạy cảm thành ngôn ngữ dinh dưỡng lành mạnh, tạo `migrations/0025_product_copy_compliance.sql` và bổ sung câu khuyến cáo thực phẩm dưới mô tả chi tiết sản phẩm.
- Gỡ bỏ các con số không kiểm chứng (`10.000+ gia đình`, `12.500+ gia đình`, `4.9/5`) khỏi giao diện công khai.

### Batch 2 — Bảo Mật Cơ Bản & Tra Cứu Đơn Tối Ưu
- Tạo `src/utils/rateLimit.ts` (+ 3 unit test) hỗ trợ cả Cloudflare KV (`expirationTtl >= 60s`) và bộ nhớ cục bộ Express, trả HTTP `429` kèm header `Retry-After` và thông báo tiếng Việt.
- Áp dụng giới hạn tần suất (rate limit) đồng bộ trên cả `worker.ts` và `server.ts` cho 7 endpoint nhạy cảm:
  1. `POST /api/admin/auth/login` (5 lần / 15 phút)
  2. `POST /api/auth/login` (10 lần / 15 phút)
  3. `POST /api/auth/register` (5 lần / giờ)
  4. `POST /api/auth/forgot-password` (3 lần / giờ)
  5. `POST /api/storefront/orders/lookup` (10 lần / 5 phút)
  6. `POST /api/storefront/reviews` (5 lần / giờ)
  7. `POST /api/storefront/contact` (5 lần / giờ)
- Sửa `POST /api/auth/forgot-password` và giao diện Quên mật khẩu trên `Header.tsx` sang thông báo trung thực dẫn trực tiếp sang Zalo/Hotline `0767.518.592`.
- Tối ưu tra cứu đơn hàng trong `worker.ts` (`loadHydratedOrders(env, { orderCode })`) chỉ truy vấn đúng 1 đơn hàng thay vì tải toàn bộ bảng `orders`.

### Batch 3 — Tối Ưu Tải Nhanh & Giảm Dung Lượng Bundle
- Chuyển các trang nặng sang `React.lazy` + `Suspense` trong `src/App.tsx`.
- Tạo `scripts/build-article-meta.ts` sinh tệp metadata gọn nhẹ `src/data/healthArticlesMeta.generated.json` (50 bài viết) cho danh sách Cẩm nang, chỉ tải nội dung chi tiết khi mở bài.
- Tách `src/data/catalog.ts` thành `src/data/catalogMedia.ts` (nhẹ, dùng chung) và `src/data/catalogSeed.ts` (dữ liệu seed fallback tải động).
- Gỡ bỏ kết nối SSE `EventSource` không cần thiết trong `src/components/ThemeSwitcher.tsx`.
- Tinh gọn tải font Google trong `index.html` (chỉ giữ weight cần dùng + `font-display: swap`).

### Batch 4 — SEO Ở Edge & Sitemap
- Tạo `src/seo/edgeSeo.ts` (+ 4 unit test) sinh thẻ `<title>`, `<meta description>`, OpenGraph, Twitter Card, `canonical`, `robots` và JSON-LD (`Product`, `Article`, `CollectionPage`) không có `aggregateRating` giả.
- Cập nhật `wrangler.toml` với `run_worker_first` cho các đường dẫn trang sản phẩm, danh mục, cẩm nang, chính sách, `/sitemap.xml`, `/robots.txt`.
- Triển khai đồng bộ trên cả `worker.ts` và `server.ts`:
  - `GET /sitemap.xml` động gồm trang chủ, toàn bộ danh mục, sản phẩm đang hoạt động, 50 bài Cẩm nang và trang tĩnh (128 URL).
  - Edge HTML injection chèn meta + JSON-LD (`id="phuctho-jsonld-edge-*"`) trực tiếp vào HTML trả về cho bot Google/Facebook/Zalo.
  - Trả đúng mã HTTP `404` kèm `<meta name="robots" content="noindex, nofollow">` cho sản phẩm/bài viết/trang không tồn tại.
- Tạo `public/robots.txt` khai báo `Sitemap: https://thucduongphuctho.net/sitemap.xml` và chặn `/admin`, `/cart`, `/checkout`, `/api/`.
- Cập nhật `src/utils/seo.ts` tự động dọn script JSON-LD edge khi SPA hydrate để tránh trùng lặp Schema.

### Batch 5 — Đo Lường, Đồng Ý Cookie & Tinh Gọn Trang Chủ
- Thêm trường `tracking` (`ga4_id`, `meta_pixel_id`, `tiktok_pixel_id`, `clarity_id`) vào `StoreSettings`, xác thực chặt chẽ trên backend và thêm mục cấu hình **Đo lường & Pixel** trong `AdminCmsSettingsTab.tsx`.
- Tạo `src/utils/analytics.ts` (+ 3 unit test) và `src/components/ConsentBanner.tsx`: chỉ nạp script đo lường sau khi khách bấm Đồng ý; hỗ trợ 6 sự kiện chuẩn (`view_item`, `add_to_cart`, `begin_checkout`, `add_payment_info`, `purchase` có chống trùng theo `sessionStorage`, `generate_lead`).
- Cập nhật trang Chính sách bảo mật (`chinh-sach-bao-mat`) bổ sung nội dung công khai cookie & quyền từ chối đo lường.
- Tinh gọn `src/pages/HomePage.tsx` còn đúng 9 khối mạch lạc, đưa sản phẩm bán chạy & combo lên vị trí nổi bật và bỏ lưới 30 bài viết dài cùng khối bình luận đa kênh trên trang chủ.

### Batch 6 — Thang Quà Tặng Linh Hoạt & Hạn Sử Dụng Lô Thực Tế
- Tạo `src/utils/cartRewards.ts` (+ 5 unit test): `DEFAULT_CART_REWARDS`, `getEffectiveCartRewards`, `validateCartRewards`, `evaluateCartRewards`, `parseOrderRewardsSnapshot`, `formatExpiryBadge`.
- Nối `cart_rewards` xuyên suốt:
  - Backend (`worker.ts` & `server.ts`): xác thực khi lưu cài đặt, tính toán trong `/api/v2/cart/evaluate`, `/api/storefront/cart/validate-promo`, `/api/storefront/orders` và lưu snapshot vào cột `orders.rewards_json`.
  - Frontend: thanh tiến độ giỏ hàng trên `CartDrawer.tsx`, `CartPage`, và tính tổng trên `CheckoutPage` tự động đọc từ `settings.cart_rewards`.
  - Quản trị: trình chỉnh sửa **Thang Quà Tặng & Freeship** trong `AdminCmsSettingsTab.tsx`; hiển thị hộp quà tặng mở khóa trên chi tiết đơn hàng và **Phiếu giao hàng A5** trong `AdminOrdersTab.tsx`.
- Nối hạn sử dụng lô hàng thực tế (`nearest_expiry_date`) từ bảng `inventory_batches` lên `GET /api/v2/products/:slug` và `GET /api/storefront/products/:handle` (cả Worker & Express); hiển thị nhãn `"Lô đang bán: HSD đến dd/mm/yyyy"` trên `ProductDetailPage.tsx` khi HSD còn từ 60 ngày trở lên.

---

## 3. Ghi chú về Đánh số Migration & Danh sách File

> **Lưu ý đánh số Migration:** Vì repo đã có sẵn `migrations/0023_seed_articles_batch3_part1.sql` (không sửa/xóa migration cũ), hai migration mới của Đợt 1 được đánh số nối tiếp là:
> - `migrations/0024_reviews_trust_and_rewards.sql` (tương ứng mục `0023_reviews_trust_and_rewards.sql` trong tài liệu kế hoạch)
> - `migrations/0025_product_copy_compliance.sql` (tương ứng mục `0024_product_copy_compliance.sql` trong tài liệu kế hoạch)

### File mới tạo
- `src/server-only/adminSeeds.ts`
- `src/utils/reviewVerification.ts`, `src/utils/reviewVerification.test.ts`
- `src/utils/seo.test.ts`
- `src/utils/rateLimit.ts`, `src/utils/rateLimit.test.ts`
- `src/utils/analytics.ts`, `src/utils/analytics.test.ts`
- `src/utils/cartRewards.ts`, `src/utils/cartRewards.test.ts`
- `src/seo/edgeSeo.ts`, `src/seo/edgeSeo.test.ts`
- `src/components/ConsentBanner.tsx`
- `src/data/catalogMedia.ts`, `src/data/catalogSeed.ts`, `src/data/healthArticlesMeta.generated.json`
- `scripts/scan-health-claims.ts`, `scripts/build-article-meta.ts`
- `docs/compliance/product-copy-review.md`
- `public/robots.txt`
- `migrations/0024_reviews_trust_and_rewards.sql`, `migrations/0025_product_copy_compliance.sql`
- `CHANGELOG.md`

### File di chuyển
- `public/assets/aistudio/*` → `docs/aistudio/*`

### File cập nhật chính
- `package.json`, `index.html`, `wrangler.toml`, `worker.ts`, `server.ts`
- `src/App.tsx`, `src/types/commerce.ts`, `src/services/api.ts`, `src/data/adminUsers.ts`, `src/data/catalog.ts`, `src/data/v2Catalog.ts`, `src/data/mockDb.ts`, `src/data/upgradeContent.ts`, `src/utils/seo.ts`, `src/utils/commerceRules.ts`, `src/utils/commerceRules.test.ts`, `src/utils/reviewPersonalization.ts`, `src/routes/posWmsExpressRoutes.ts`
- `src/pages/HomePage.tsx`, `src/pages/ProductDetailPage.tsx`, `src/pages/CartAndCheckoutPages.tsx`, `src/pages/HealthGuidePages.tsx`
- `src/components/CartDrawer.tsx`, `src/components/CustomerReviewsSection.tsx`, `src/components/HealthConversionWidgets.tsx`, `src/components/HealthArticleComponents.tsx`, `src/components/ThemeSwitcher.tsx`, `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/components/MobileBottomBar.tsx`, `src/components/OmniConsultationDock.tsx`
- `src/components/admin/AdminPromosCrmTab.tsx`, `src/components/admin/AdminCmsSettingsTab.tsx`, `src/components/admin/AdminOrdersTab.tsx`

---

## 4. Việc chủ shop cần làm sau deploy (Mục 10.4)

1. Đọc và rà soát tệp `docs/compliance/product-copy-review.md`; nếu cần điều chỉnh câu chữ sản phẩm, cập nhật tương ứng trong `migrations/0025_product_copy_compliance.sql` trước khi chạy migration.
2. Chạy migration lên D1 production (`npm run cf:migrate:remote`) để áp dụng `0024_reviews_trust_and_rewards.sql` và `0025_product_copy_compliance.sql`.
3. Triển khai Worker & Assets lên Cloudflare (`npm run cf:deploy`).
4. Đổi mật khẩu các tài khoản quản trị mặc định ngay sau khi đăng nhập (và nếu dùng Firebase/API ngoài thì giới hạn key theo domain `thucduongphuctho.net`).
5. Vào **Admin → Cài đặt → Thông tin cửa hàng & Freeship**: nhập GA4 Measurement ID, Meta Pixel ID, TikTok Pixel ID, Microsoft Clarity ID (nếu sử dụng) và tùy chỉnh **Thang Quà Tặng & Freeship** theo chương trình hiện tại.
6. Vào **Google Search Console**: xác minh tên miền và gửi sitemap `https://thucduongphuctho.net/sitemap.xml`.
7. Kiểm tra ảnh chia sẻ và thẻ OpenGraph bằng công cụ Facebook Sharing Debugger và gửi thử 1 link sản phẩm qua Zalo.
8. Nhập các đánh giá thật đã có từ Zalo/Facebook/Shopee/Lazada (khi khách đồng ý) trong **Admin → Khuyến mãi & Đánh giá → Nhập đánh giá từ kênh khác**.

---

## 5. Checklist tổng (Mục 10.5)

- [x] B0.1 script test · [x] B0.2 sửa test formatVND · [x] B0.3 chuyển `public/assets/aistudio` · [x] B0.4 tách seed admin
- [x] B1.1 gỡ aggregateRating · [x] B1.2 gỡ testimonial bài viết · [x] B1.3 review D1 (migration `0024`, API, UI, admin) · [x] B1.4 rà soát mô tả SP (script, docs, migration `0025`, seed, câu cảnh báo) · [x] B1.5 gỡ con số không kiểm chứng
- [x] B2.1 rate limit 7 endpoint · [x] B2.2 quên mật khẩu · [x] B2.3 tra cứu đơn tối ưu
- [x] B3.1 lazy routes · [x] B3.2 article meta · [x] B3.3 tách catalog · [x] B3.4 bỏ SSE · [x] B3.5 font & ảnh
- [x] B4.1 edgeSeo + test · [x] B4.2 Worker SEO + sitemap · [x] B4.3 Express parity · [x] B4.4 robots.txt · [x] B4.5 chống trùng JSON-LD
- [x] B5.1 tracking settings · [x] B5.2 analytics + 6 sự kiện · [x] B5.3 consent · [x] B5.4 trang chủ 9 khối · [x] B5.5 cỡ chữ/vùng chạm
- [x] B6.1 thang quà + test · [x] B6.2 HSD lô
- [x] B7 lint/test/build pass · kịch bản kiểm thử live · CHANGELOG
