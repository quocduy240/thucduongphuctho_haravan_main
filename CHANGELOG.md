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

---

## v3 — Nâng cấp giao diện

Ngày hoàn thành: 12/12/2026  
Phạm vi: Hoàn thành đủ 12 hạng mục (**Việc 1 → Việc 12**) theo kế hoạch `KE_HOACH_NANG_CAP_GIAO_DIEN_v3_thucduongphuctho.md`, giữ nguyên toàn bộ nguyên tắc bất biến (parity `worker.ts` & `server.ts`, worker thuần Web Standard, không thêm dependency, không viết cứng ngưỡng quà/freeship).

### Tóm tắt 12 hạng mục đã triển khai
1. **Việc 1 — Sửa lỗi trắng trang sản phẩm (#310) & bộ kiểm tra hook tự động:** Đưa toàn bộ `useState`/`useMemo`/`useEffect` trong `src/pages/ProductDetailPage.tsx` lên trước nhánh `early return`; bổ sung script `scripts/check-hooks-order.ts` và tích hợp trực tiếp vào `npm run lint`.
2. **Việc 2 — Checkout không xao nhãng:** Thêm `variant="checkout"` tối giản cho `Header.tsx`, ẩn Footer/nút nổi/thanh đáy mobile trên `/checkout`; bổ sung tóm tắt đơn thu gọn phía trên trên mobile và thanh cố định dưới đáy 72px `"Đặt hàng · {tổng tiền}"` trong `src/pages/CartAndCheckoutPages.tsx`.
3. **Việc 3 — Trang sản phẩm mobile ưu tiên quyết định mua:** Bổ sung `SHIPPING_FEE_HCM`, `SHIPPING_FEE_PROVINCE`, `extractWeightGrams`, `isWeightPricedProduct`, `pricePerKg` trong `src/utils/commerceRules.ts` (+ unit test); ảnh PDP mobile chuyển sang tỉ lệ `4:3`, hiển thị giá quy đổi `≈ X₫/kg` và hộp cam kết 3 dòng có liên kết `/pages/chinh-sach-doi-tra`.
4. **Việc 4 — Gọn banner đồng ý cookie trên mobile:** Nén `src/components/ConsentBanner.tsx` còn 1 thanh mảnh `max-h-[64px]` đặt cao hơn thanh điều hướng/thanh mua đáy (`bottom-[64px]` / `bottom-[72px]`) trên màn hình `< 768px`, không che nút mua.
5. **Việc 5 — Chuẩn vùng chạm 44px & cỡ chữ dễ đọc trên mobile:** Thêm class `.tap-44` và sàn cỡ chữ mobile (áp dụng cho storefront `body:not(.is-admin)`) trong `src/index.css`; tăng tương phản chữ trên ảnh hero bằng lớp phủ gradient.
6. **Việc 6 — Tinh gọn Header & Màn hình đầu tiên Trang chủ:** Ẩn huy hiệu giao diện phụ & hotline thứ 2 trên mobile; rút gọn ảnh hero mobile còn `max-h-[45vh]` kèm 3 gạch đầu dòng giá trị cốt lõi và CTA cuộn mượt xuống khối **Bán chạy tuần này** đặt ngay dưới hero; nén khối Mục tiêu sức khỏe & Danh mục cốt lõi trên mobile.
7. **Việc 7 — Thẻ sản phẩm dễ so sánh & Lọc mượt trên danh mục:** `ProductCard.tsx` hiển thị tối đa 2 nhãn chế độ ăn (`V2_DIET_TAGS`) và giá quy đổi `≈ X₫/kg`; `CollectionPage.tsx` thêm mô tả thu gọn trên mobile, dải chip mục tiêu sticky đầu trang, ngăn kéo `"Lọc & sắp xếp"` từ dưới lên và phân trang `"Xem thêm 12 sản phẩm"`.
8. **Việc 8 — Đồng bộ 100% mốc quà & Freeship theo `settings`:** Tạo `src/utils/rewardText.ts` (+ 5 unit test) và loại bỏ toàn bộ mốc viết cứng `500000`/`350000`/`500K`/`350K` khỏi giao diện bán hàng, đọc hoàn toàn qua `evaluateCartRewards`.
9. **Việc 9 — Rà soát giá gạch, chuẩn hóa handle & chuyển hướng 301:** Tạo `migrations/0029_ui_v3_data_fixes.sql` (gỡ `compare_at_price = NULL` trên SP #50 `Canh rong biển 1,2,3 Ngon 55g` và đổi handle `1071825815` → `canh-rong-bien-1-2-3-ngon-55g` đồng bộ trên `products`, `article_products`, `health_articles`); tạo `src/utils/legacyRedirects.ts` (+ 4 unit test) và gắn chuyển hướng HTTP `301` giữ nguyên query string đồng bộ trên `worker.ts`, `server.ts` và fallback canonical trong `App.tsx`; tái tạo `src/data/healthArticlesMeta.generated.json`.
10. **Việc 10 — Cẩm nang 60 bài phân trang 12 bài & thanh combo dính cuối bài viết:** `HealthGuidePages.tsx` phân trang 12 bài/lần với bộ đếm `"Đang xem X/Y bài"`, tinh gọn thẻ bài viết để bấm toàn thẻ; nâng cấp thanh combo dính trong `HealthArticleDetailPage` (chỉ hiện sau 30% chiều dài bài, tự ẩn khi gặp khối tư vấn cuối bài qua `IntersectionObserver`, lưu nút đóng `X` theo slug vào `sessionStorage`, ẩn khi bài chưa gắn sản phẩm và đo sự kiện `add_to_cart` với `source: 'article_sticky_bundle'`).
11. **Việc 11 — Footer Zalo thực đơn 7 ngày, thời gian giao dự kiến & Trang Cảm ơn giữ chân:** Thay form email ở `Footer.tsx` bằng nút CTA `"Nhận thực đơn 7 ngày qua Zalo"` (`generate_lead`); nối trường `delivery_estimate_text` (tối đa 120 ký tự) xuyên suốt Admin Settings, `worker.ts` và `server.ts`; nâng cấp trang Cảm ơn trong `CartAndCheckoutPages.tsx` với dòng `"Giao dự kiến"`, CTA `"Theo dõi đơn qua Zalo"` điền sẵn mã đơn, nút `"Sao chép link mua lại 1 chạm"` và khối `"Lần sau mua kèm"` gợi ý 3 sản phẩm cùng mục tiêu sức khỏe.
12. **Việc 12 — Gọn trang sản phẩm trên mobile, Smart Bundle chọn 1 món & nút Zalo dính:** Các khối phụ (`Tiêu chuẩn 5 Không`, `Tính chất âm–dương`, `Kiến Thức Khoa Học & Cách Dùng Hiệu Quả`) mặc định mở trên desktop và thu gọn trên mobile; `Smart Bundle` mặc định chỉ tick 1 món kèm tiến độ freeship/quà động; gộp Đánh giá & Hỏi đáp thành một khối thống nhất (ẩn sẵn cả 2 form, có 2 nút chính `"Viết đánh giá"` và `"Hỏi nhanh qua Zalo"` + link phụ `"Đặt câu hỏi trên web"`); thêm nút tròn Zalo 44×44 bên trái thanh mua dính trên mobile (`generate_lead`, `context: 'pdp_sticky'`).

---

## Cần chủ shop quyết định

1. **Giá gạch của sản phẩm #50 (`Canh rong biển 1,2,3 Ngon 55g`):** Khi rà soát toàn bộ 54 sản phẩm trong `src/data/products-catalog.json`, chỉ có duy nhất sản phẩm #50 có handle toàn số (`1071825815`) và giá gạch `compare_at_price = 140.000₫` cao hơn `2 × 46.000₫` (các sản phẩm khác đều không bị lệch quá 2 lần). Code và `migrations/0029_ui_v3_data_fixes.sql` đã tạm đưa `compare_at_price = NULL` để tránh hiển thị mức giảm bất thường; chủ shop vui lòng xác nhận giá niêm yết thực tế để cập nhật lại trong Admin nếu cần.
2. **Đường dẫn ảnh R2 của sản phẩm #50:** Khi đổi handle `1071825815` → `canh-rong-bien-1-2-3-ngon-55g`, hệ thống giữ nguyên đường dẫn ảnh cũ (`products/1071825815/01.webp..03.webp`) nhằm không làm gãy ảnh đang lưu sẵn trên R2 và `public/media/`. Nếu sau này chủ shop muốn đổi tên thư mục ảnh trên R2 cho trùng handle mới, cần upload bản sao trước rồi mới cập nhật cột `images_json`.
3. **Chạy migration `0029` và xóa cache KV sau deploy:** Sau khi chạy `migrations/0029_ui_v3_data_fixes.sql` lên Cloudflare D1 production (`npm run cf:migrate:remote`), cần xóa các khóa KV `seo:product:1071825815` và `cache:sitemap:v1` để Edge SEO và Sitemap đồng bộ đường dẫn mới ngay lập tức.
4. **Cấu hình thời gian giao hàng dự kiến:** Chủ shop vào **Admin → Cài đặt → Thông tin cửa hàng & Freeship** để điền nội dung **Thời gian giao hàng dự kiến** (ví dụ: `"TP.HCM 1–2 ngày · Tỉnh khác 2–4 ngày"`, tối đa 120 ký tự); hệ thống sẽ tự động hiển thị trên trang sản phẩm và trang cảm ơn sau đặt hàng.
5. **Duyệt bảng đối chiếu `docs/compliance/product-copy-review-v2.md` trước khi chạy `0030`:** Bản khôi phục mô tả chi tiết cho 13 sản phẩm (`migrations/0030_restore_product_copy.sql`) được lấy từ bản gốc trước `0025` trong `migrations/0004_phuctho_54_products_r2_media.sql` (script `npm run restore:copy` cũng hỗ trợ đọc `/tmp/catalog-original.json` nếu trích từ git `1e208f1`). Chủ shop vui lòng duyệt bảng đối chiếu câu gốc / câu thay thế trước khi chạy `npm run cf:migrate:remote` cho `0030_restore_product_copy.sql` và `0031_privacy_policy_cookie.sql`.
6. **Upload ảnh thu nhỏ (`-400.webp`, `-800.webp`) lên R2 (nếu R2 tách biệt Assets):** Đã tạo 306 ảnh thu nhỏ trong `public/media/products/` (giảm ~70% dung lượng) và tự động đi kèm bản build `dist/media/` của Cloudflare Assets; trường hợp có CDN/R2 bucket riêng phục vụ `/media/products/`, cần đồng bộ thêm các tệp `*-400.webp` và `*-800.webp` lên R2 (frontend đã có fallback tự động về ảnh gốc nếu thiếu).

---

## v4 — Hoàn thiện

Ngày hoàn thành: 12/12/2026  
Phạm vi: Hoàn thành đủ 12 hạng mục (**Việc 1 → Việc 12**) theo kế hoạch `KE_HOACH_HOAN_THIEN_v4_thucduongphuctho.md`, tuân thủ đầy đủ 8 nguyên tắc bất biến (parity `worker.ts` & `server.ts`, worker thuần Web Standard, không sửa/xóa migration `0001`→`0029`, chỉ thêm duy nhất `sharp` ở `devDependencies`, giữ `check-hooks-order`, không viết cứng ngưỡng quà/freeship).

### Tóm tắt 12 hạng mục đã triển khai
1. **Việc 1 — Sửa lỗi tính giá/kg (`extractWeightGrams`):** Nâng cấp `src/utils/commerceRules.ts` dùng hậu tố biên chữ Unicode `(?!\p{L})` để không nhận nhầm `"50 gói"` thành `50g`, ưu tiên khối lượng tịnh trong tiêu đề biến thể/sản phẩm trước `weight_grams` đóng gói (+ unit test cho Bột ngũ cốc Tami 900g, Nước tương Tamari 500ml, Bún gạo lứt 500g).
2. **Việc 2 — Chống chồng huy hiệu trên ảnh thẻ sản phẩm:** Thu gọn `ProductAuthenticBadge` trong `PhucThoWatermarkSeal.tsx` thành biểu tượng khiên 20×20 trên mobile `< 640px` và ẩn huy hiệu góc phải trong `ProductCard.tsx` khi thẻ đã có nhãn giảm giá hoặc quà tặng bên trái.
3. **Việc 3 — Ẩn nút nổi tư vấn góc phải dưới trên mobile:** Ẩn nhóm nút tư vấn nổi trong `OmniConsultationDock.tsx` trên màn hình `< 768px` (`hidden md:flex`) trong khi vẫn giữ nút Hộp thư quản trị cho tài khoản admin.
4. **Việc 4 — Sửa tràn thanh tiêu đề `/checkout` ở 360px:** Rút gọn `Header.tsx` (`variant="checkout"`) trên màn hình `< 400px` (giữ icon khóa với `aria-label`, rút gọn nút gọi thành `"Gọi"`, chống tràn ngang `overflow-hidden`).
5. **Việc 5 — Ảnh thu nhỏ sản phẩm (`-400.webp`, `-800.webp`) & `srcSet`:** Cài `sharp` ở `devDependencies`, tạo script `scripts/build-thumbs.ts` (`npm run thumbs`) sinh 306 ảnh thu nhỏ cho 153 ảnh sản phẩm (giảm tổng dung lượng từ `8.87 MB` xuống `2.62 MB`, trung bình `17.1 KB`/ảnh 400w); thêm `buildProductSrcSet` (+ unit test) và gắn `srcSet`/`sizes`/`width`/`height`/fallback tự động trên `ProductCard.tsx` và `ProductDetailPage.tsx`.
6. **Việc 6 — Rút ngắn chiều cao trang mobile & Footer:** Chuyển các cột phụ `Footer.tsx` sang `<details>` đóng mặc định trên mobile, nén thông tin pháp nhân; chuyển khối Combo & Cẩm nang trên `HomePage.tsx` sang cuộn ngang mobile (bỏ danh sách sản phẩm lồng trong thẻ bài viết), lưới cam kết 2×2; gọn trạng thái trống của `CustomerReviewsSection.tsx` và danh sách Smart Bundle / Hướng dẫn 3 bước trên `ProductDetailPage.tsx`.
7. **Việc 7 — Sàn cỡ chữ tối thiểu 13px trên mobile:** Mở rộng quy tắc `@media (max-width: 767px)` trong `src/index.css` áp dụng cho toàn bộ `body:not(.is-admin)` (trừ `.pt-img-badge` giữ `12px`, giữ nguyên `/admin`); cập nhật cỡ chữ phụ trên `ProductCard.tsx` và `CollectionPage.tsx` đạt `≥ 13px`.
8. **Việc 8 — Thanh "Bộ nguyên liệu" dính đáy trong bài viết:** Tách component `src/components/ArticleStickyBundleBar.tsx` gồm icon Zalo 44×44 bên trái, tên bộ + tổng tiền, nút `"Thêm vào giỏ"` và nút đóng `✕`; trong `HealthGuidePages.tsx` thay listener `scroll` bằng `IntersectionObserver` theo dõi mốc 30% nội dung + ẩn khi chạm CTA cuối bài, lưu trạng thái đóng vào `sessionStorage['pt_bundlebar_closed_' + slug]` và chừa đệm đáy `72px` không chồng `ConsentBanner`.
9. **Việc 9 — Không cache HTML nguyên trang trong KV & `Cache-Control: no-cache`:** Đổi khóa KV Edge SEO trong `worker.ts` sang `seo:v2:<type>:<slug>`, chỉ lưu JSON `{ status, payload }` (không bao giờ lưu HTML đã ghép), luôn ghép vào khung HTML mới và trả `Cache-Control: no-cache` cho mọi phản hồi HTML ở cả `worker.ts` và `server.ts`.
10. **Việc 10 — Lấy khung SPA qua `/` thay vì `/index.html`:** Bổ sung hàm `fetchSpaShell(env, origin)` trong `worker.ts` gọi `env.ASSETS.fetch(new Request(new URL('/', origin), { headers: { Accept: 'text/html' } }))` để tránh lỗi redirect `307` của Cloudflare Assets trên `/index.html` và fallback an toàn về `env.ASSETS.fetch(request)` khi cần.
11. **Việc 11 — Khôi phục mô tả chi tiết 13 sản phẩm, chỉ sửa đúng câu nhạy cảm:** Tạo script `scripts/restore-product-copy.ts` (`npm run restore:copy`) xuất bảng đối chiếu `docs/compliance/product-copy-review-v2.md`, tạo `migrations/0030_restore_product_copy.sql` và đồng bộ `src/data/products-catalog.json`; toàn bộ 13/13 sản phẩm giữ `101.8% – 126.0%` độ dài gốc (≥ 85%), giữ nguyên bảng thông số/hướng dẫn nấu, gắn câu miễn trừ thực phẩm chuẩn và kiểm tra lại còn `0` từ nhạy cảm.
12. **Việc 12 — Đồng bộ Chính sách bảo mật D1, sửa câu video & hoàn thiện CHANGELOG:** Cập nhật mục 2 Chính sách bảo mật trong `src/data/mockDb.ts` khớp với mục 3 về cookie đo lường, tạo `migrations/0031_privacy_policy_cookie.sql`; sửa câu `"Hàng nghìn gia đình ..."` trong `src/data/videoLibrary12.ts` thành `"Nhiều gia đình ... cho biết ..."`; cập nhật `CHANGELOG.md`.


