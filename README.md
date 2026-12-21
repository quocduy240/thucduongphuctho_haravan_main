# Thực Dưỡng Hiện Đại PHÚC THỌ — Full-Stack Commerce & Operations Platform

> **AI-IDE & Engineering Onboarding Reference (Claude Code · Gemini CLI / AI Studio · Cursor)**
> - **Production Domain:** `https://thucduongphuctho.net` · **Admin Portal:** `https://thucduongphuctho.net/admin`
> - **Brand / Legal Entity:** **Hộ Kinh Doanh Cửa Hàng Phúc Thọ** · GPKD: `089185004882` · Address: `97A Đường số 19, KDC Bình Hưng, Ấp 1, Xã Bình Hưng, TP. Hồ Chí Minh` · Hotline/Zalo: `0767.518.592 - 0858.816.070`
> - **Brand Visual Tokens:** Primary Green `#1E4D3B` / `#2D4A3E`, Accent Terracotta `#C85A32`, Fonts `Be Vietnam Pro` (sans) + `Lora` (editorial serif), **100% Vietnamese UI with proper diacritics**.

---

## 0. Fast Orientation & Non-Negotiable Invariants (Read First Before Editing)

If you are an AI coding assistant or engineer starting a task on this repository, follow these **10 hard rules**:

1. **Dual-Runtime Parity (`worker.ts` ↔ `server.ts`):**
   - **Production:** Cloudflare Workers (`worker.ts` + `src/routes/posWmsWorkerRoutes.ts` + `src/omni/routes.ts`) bound to Cloudflare **D1 (`DB`)**, **KV (`KV`)**, **R2 (`R2`)**, and **Static Assets (`ASSETS`)**.
   - **Local / Preview:** Node.js + Express (`server.ts` + `src/routes/posWmsExpressRoutes.ts` + `src/omni/expressRoutes.ts`) running on **port `3000`** (`npm run dev`), mounting Vite middleware in dev and serving `dist/` in prod, backed by deterministic in-memory state seeded from `src/data/*`.
   - **Rule:** Every API endpoint, response schema, status code, HTML/SEO behavior, and RBAC rule added or changed in `worker.ts` **MUST** have an equivalent implementation in `server.ts` (and vice versa).
2. **`worker.ts` Must Stay 100% Pure Web Standard:**
   - **Zero `node:*` imports**, zero `fs`, `path`, `Buffer`, or Node-only libraries in `worker.ts` or any module it imports (`src/routes/posWmsWorkerRoutes.ts`, `src/omni/*`, `src/seo/edgeSeo.ts`, `src/utils/*`, `src/notifications/*`).
   - Always verify with: `npx esbuild worker.ts --bundle --platform=browser --format=esm --outfile=/tmp/w.mjs && rm -f /tmp/w.mjs`.
3. **Zero-LLM Runtime / 100% Deterministic Business Logic:**
   - Do **not** call AI/LLM APIs at runtime. All filtering, pricing, cart rewards, VietQR, POS checkout, FEFO batch allocation, weighted-average unit cost, 2-step CSV/JSON import, COD reconciliation, KiotViet 2-way sync, review personalization, smart bundles, and 14-theme scheduling are pure deterministic TypeScript.
4. **Never Edit, Rename, or Delete Existing Migrations:**
   - `/migrations/` contains **24 files (`0001` through `0033`, including two `0024_*` files)**. Never touch existing migration files; any new schema change must be a new additive file starting at **`migrations/0034_*.sql`**.
5. **Server-Only Boundary:**
   - Never import `src/server-only/*` (e.g., `src/server-only/adminSeeds.ts` containing PBKDF2 admin password hashes) from any client file (`src/pages/*`, `src/components/*`, `src/App.tsx`).
6. **Dynamic Cart Rewards & Freeship Thresholds (Never Hardcode Amounts):**
   - Never hardcode `500000` or `350000` in UI or logic. Always derive thresholds and gift copy from `store_settings` (`freeship_threshold`, `cart_rewards`) via `evaluateCartRewards` (`src/utils/cartRewards.ts`) and `src/utils/rewardText.ts`.
7. **No Blocking Browser Dialogs:**
   - Never call `window.alert`, `window.confirm`, or `window.open`. Use inline UI states/modals and standard `<a href="..." target="_blank" rel="noopener noreferrer">`.
8. **React Hooks Order Gate:**
   - Declare all React hooks **before** any early `return` in page components (enforced automatically by `scripts/check-hooks-order.ts` inside `npm run lint`).
9. **Medical & Health-Claim Compliance:**
   - Health articles and product copy must **never** claim to cure, treat, or replace medical prescriptions ("chữa khỏi", "đặc trị", "thay thế thuốc"). Validate with `npx tsx scripts/scan-health-claims.ts`.
10. **Self-Hosted Media Only:**
    - All product, banner, and article images are self-hosted via `/media/*`, `/r2/*`, `/blog-assets/*`, or `/src/assets/images/*` (WebP preferred). Never link third-party e-commerce CDNs.

---

## 1. Tech Stack & Cloudflare Infrastructure

| Layer | Technology / Binding |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 (Rolldown bundler), Tailwind CSS v4 (`@import "tailwindcss";`), `lucide-react`, `motion` |
| **Client Routing** | Custom History API SPA router in `src/App.tsx` (paired with Cloudflare `not_found_handling = "single-page-application"`) |
| **Production Compute** | Cloudflare Workers (`worker.ts`, `wrangler.toml`, `compatibility_date = "2026-04-01"`, Smart Placement + Observability enabled) |
| **Database (D1)** | `DB` binding → `thucduongphuctho-db` (ID: `41721ef3-7398-4204-9ada-43ee8e3bc049`, **52 tables**, 24 migrations incl. `0033` composite indexes) |
| **Cache & Sessions (KV)** | 3-tier Edge `caches.default` + `KV` binding (`thucduongphuctho-kv`, non-blocking `ctx.waitUntil`) + D1 session dual-write |
| **Object Storage (R2)** | `R2` binding → `thucduongphuctho-r2` (conditional `If-None-Match` / `304 Not Modified` via `httpEtag`) |
| **Static Assets Edge** | Cloudflare Workers Static Assets (`dist/` + `public/_headers`: 1-year immutable `/assets/*`, 7-day SWR media, security headers) |
| **Cron Trigger** | `0 */3 * * *` — Omnichannel OAuth token refresh (Zalo OA / TikTok / Shopee / Lazada), notification retry & daily summary hooks |
| **Vietnam Addresses** | `vn-local-divisions` (`src/utils/address/*`) — dual 34-province (post-2025) & legacy 63-province lookup + server-side normalization |
| **Image Pipeline** | `sharp` (devDependency) — responsive product thumbs (`-400.webp`, `-800.webp`) + brand/hero/blog WebP optimization |
| **Local Dev Server** | Express (`server.ts`) via `tsx server.ts` on `http://localhost:3000` |
| **Testing** | Node built-in test runner (`node:test` + `node:assert/strict`) executed via `npm test` (**79 tests across 16 test files**) |

---

## 2. Complete Repository Structure

```text
/
├── README.md                                  # This master architecture & feature reference
├── CHANGELOG.md                               # Detailed chronological log of v2/v3/v4 upgrades & decisions
├── CLOUDFLARE_BLUEPRINT.md                    # Cloudflare D1/KV/R2 provisioning & deploy checklist
├── wrangler.toml                              # Worker entry, ASSETS, D1, KV, R2, Cron, run_worker_first
├── vite.config.ts                             # Vite 8 Rolldown codeSplitting, copy-unbundled-src-assets & post-transform LCP WebP preload
├── index.html                                 # SEO shell, async Google Fonts, /api/storefront/home early prefetch (same-origin)
├── package.json                               # Scripts: dev, build (NODE_ENV=production), lint, test, thumbs, optimize:images, cf:*
├── server.ts                                  # Express backend (local/preview, 100% parity with worker.ts)
├── worker.ts                                  # Cloudflare Worker backend (pure Web Standard, D1/KV/R2, Edge SEO, Cron)
├── migrations/                                # 24 immutable D1 SQL migrations (0001..0033; next = 0034)
├── scripts/
│   ├── build-article-meta.ts                  # Generates src/data/healthArticlesMeta.generated.json (60 articles) in prebuild
│   ├── build-thumbs.ts                        # Generates -400.webp & -800.webp responsive product thumbnails
│   ├── optimize-brand-images.ts               # Converts src/assets/images & public/blog-assets JPEGs -> WebP (-91% size)
│   ├── check-hooks-order.ts                   # Static guard preventing React Error #310 (hooks after early return)
│   ├── restore-product-copy.ts                # Product copy restoration utility
│   └── scan-health-claims.ts                  # Checks product/article copy for prohibited medical cure claims
├── public/
│   ├── _headers                               # Cloudflare Static Assets edge caching (1y immutable /assets/*) & security headers
│   ├── robots.txt                             # Search crawler directives & sitemap pointer
│   ├── blog-assets/                           # Static blog cover images (.webp optimized + .jpg fallback)
│   └── media/                                 # Self-hosted WebP product images (orig, -400.webp, -800.webp) & homepage banners
└── src/
    ├── main.tsx                               # React 19 root mount
    ├── index.css                              # Tailwind v4 + 14-theme CSS variables + .pt-below-fold (content-visibility)
    ├── App.tsx                                # Global SPA router, lazy routes, SWR home cache, Cart, Auth, SEO, Theme shell
    ├── types/
    │   └── commerce.ts                        # Master domain models (Catalog, Cart Rewards, Orders, POS, WMS, COD, KiotViet, Omni, RBAC)
    ├── server-only/
    │   └── adminSeeds.ts                      # SERVER-ONLY initial PBKDF2 admin seeds (never import in client)
    ├── services/
    │   ├── api.ts                             # PhucThoApi typed client (Storefront, V2, Auth, Admin, POS/WMS/KiotViet, Omni, R2)
    │   └── googleAuth.ts                      # Firebase/Google OAuth sign-in helper for Admin Portal
    ├── routes/
    │   ├── posWmsExpressRoutes.ts             # Express routes: POS, Debt, WMS FEFO, Shipments/COD, KiotViet, Haravan Sync
    │   └── posWmsWorkerRoutes.ts              # Cloudflare Worker D1 routes (100% parity with Express)
    ├── omni/
    │   ├── shared.ts                          # Pure Web Standard omnichannel types, HMAC/SHA-256, secret masking, SSRF guard
    │   ├── routes.ts                          # Worker D1+KV routes (/api/omni/*, /api/webhooks/*, /api/admin/omni/*) + token refresh
    │   ├── expressRoutes.ts                   # Express dev parity routes for Omnichannel
    │   └── adapters/                          # Channel adapters: zalo.ts, facebook.ts, pancakeBridge.ts, shopee.ts, lazada.ts, tiktok.ts
    ├── notifications/                         # Pure Web Standard order/summary notification scaffolding (ready for Admin v5 wiring)
    │   ├── channels.ts                        # Telegram Bot, Cloudflare Email, Zalo OA sender utilities
    │   ├── dispatch.ts                        # Deduplicated dispatch & retry logic (+ dispatch.test.ts)
    │   └── messages.ts                        # Vietnamese order & daily-summary message formatters (+ messages.test.ts)
    ├── seo/
    │   └── edgeSeo.ts                         # Edge HTML meta/OG/JSON-LD injection & dynamic /sitemap.xml builder (+ edgeSeo.test.ts)
    ├── pages/
    │   ├── HomePage.tsx                       # Hero Carousel (WebP LCP), Health Goals, Best Sellers, Combos, Lazy Reviews, 3 Featured Guides, Video Banner
    │   ├── CollectionPage.tsx                 # Lazy-loaded catalog with vendor/price/weight/health-goal filters, sorting & 12-item pagination
    │   ├── ProductDetailPage.tsx              # Lazy-loaded PDP: responsive gallery, 4 macrobiotic tabs, 5-No flags, Smart Bundle, Reviews, Omni Comments, Related Guides
    │   ├── CartAndCheckoutPages.tsx           # Lazy-loaded Cart, Checkout (distraction-free header, 34/63-province address, BIDV VietQR, Cart Rewards progress)
    │   ├── HealthGuidePages.tsx               # Lazy-loaded 60-article Health Guide Hub (12 cluster tabs, Quick Tags, Search) & Article Detail (FAQPage JSON-LD, safety box, shortcodes, calculators)
    │   ├── VideoLibraryPage.tsx               # Lazy-loaded 12 instructional macrobiotic videos (Duy Võ) with chapters & product pairings
    │   ├── ContentPages.tsx                   # Lazy-loaded Policy/Static pages, Contact form & Public Order Tracking
    │   └── AdminPage.tsx                      # Lazy-loaded 13-module Enterprise Admin Portal (PBKDF2 + Google Auth, Self Change-Password, ErrorBoundary)
    ├── components/
    │   ├── Header.tsx / Footer.tsx / MobileBottomBar.tsx / PageSkeleton.tsx
    │   ├── ProductCard.tsx                    # Responsive -400.webp/-800.webp srcSet, unit price/kg, diet tags, quick-add
    │   ├── CartDrawer.tsx                     # Lazy-loaded slide-out cart drawer with dynamic reward/freeship progress & upsells
    │   ├── CustomerReviewsSection.tsx         # Lazy-loaded verified-purchase reviews + personalized chronological ranking
    │   ├── OmniConsultationDock.tsx           # Floating Zalo/Hotline/Contact dock (dynamic-import QRCode on click) + Admin unread badge
    │   ├── OmniAdminDrawer.tsx                # Lazy-loaded floating Storefront 2-way Omnichannel Admin Inbox overlay
    │   ├── OmniCommentsSection.tsx            # Public product/article comments integrated into Omnichannel threads
    │   ├── ConsentBanner.tsx                  # Non-intrusive cookie consent bar (gates GA4/Pixel analytics)
    │   ├── LegacyAddressHelper.tsx            # 63-province legacy -> 34-province current Vietnamese address converter helper
    │   ├── ThemeSwitcher.tsx                  # 14-theme dynamic hook + optional customer theme badge picker
    │   ├── PhucThoWatermarkSeal.tsx           # Branded authentic/organic badges & watermark seals
    │   ├── HealthArticleComponents.tsx        # Rich article renderer: shortcodes ([product_practice], [kitchen_combo8], [freeship_bundle]), safety boxes, FAQ accordion, citations
    │   ├── HealthConversionWidgets.tsx        # 7-day meal plan widget, contextual Zalo CTAs, retention reminders
    │   ├── HealthInteractiveWidgets.tsx       # Interactive health calculators & self-check tools embedded in Health Guide articles
    │   ├── ArticleStickyBundleBar.tsx         # Sticky mobile/desktop bundle bar inside Health Guide articles
    │   ├── RelatedArticlesForProduct.tsx      # Maps products to relevant Health Guide articles
    │   ├── ContextualVideoMicroEmbed.tsx      # Contextual video micro-embed for products/articles
    │   ├── AdminThemeScheduler.tsx            # Admin Module: 14-theme seasonal & date-range scheduler + storefront preview
    │   └── admin/
    │       ├── AdminDashboardTab.tsx          # KPI overview, 7-day revenue chart, low-stock alerts
    │       ├── AdminPosTab.tsx                # 3-column POS: barcode/SKU focus, F2 Hold Cart, F9 Checkout, VietQR/Cash/Debt/Split, receipt print
    │       ├── AdminProductsTab.tsx           # 5-section PIM, variants, R2 picker/upload, Haravan/KiotViet CSV dry-run import/export
    │       ├── AdminCollectionsInventoryTab.tsx # Collections CRUD + WMS FEFO host tab
    │       ├── AdminWmsFefoPanels.tsx         # FEFO batches/expiry, GRN stock docs (weighted-average cost), 2-step CSV/JSON import/export
    │       ├── AdminOrdersTab.tsx             # Web/POS OMS, status transitions, auto-restock, A5 delivery slip print
    │       ├── AdminShippingCodPanels.tsx     # Multi-carrier shipments (GHN/GHTK/VTP/VNPost/Self) & COD reconciliation
    │       ├── AdminPromosCrmTab.tsx          # Promotions, Customers, Debt Ledger/Collection, Leads, Reviews moderation
    │       ├── AdminCmsSettingsTab.tsx        # CMS Articles, Static Pages, R2 Bucket Explorer & Sync, Store/Cart Rewards/Tracking/VietQR Settings, RBAC Users + Reset Password, Audit Logs, Cloudflare SQL Blueprint
    │       ├── AdminKiotVietTab.tsx           # KiotViet 2-way sync config, manual trigger, retry/dead-letter jobs, webhook logs
    │       ├── AdminOmnichannelSettingsTab.tsx # 7-channel Omnichannel config, webhook URLs/secrets, test webhook & logs
    │       └── ChangePasswordModal.tsx        # Reusable self-service & admin-reset password modal (PBKDF2)
    ├── data/
    │   ├── catalog.ts / catalogSeed.ts / catalogMedia.ts / products-catalog.json / image-manifest.json
    │   ├── homepageMedia.ts / homepage-media.json
    │   ├── v2Catalog.ts                       # 6 Health Goals, 5-No flags, Yin-Yang nature, Smart Bundles, Cart V2 evaluation
    │   ├── healthArticles20.ts                # Cluster 1–4 (Articles 1–20)
    │   ├── healthArticlesBatch2.ts            # Cluster 5–6 (Articles 21–30)
    │   ├── healthArticlesBatch2Part2.ts       # Cluster 7–8 (Articles 31–40)
    │   ├── healthArticlesBatch3Part1.ts       # Cluster 9–10 (Articles 41–50)
    │   ├── healthArticlesBatch3Part2.ts       # Cluster 11–12 (Articles 51–60)
    │   ├── healthArticlesMeta.ts              # 12 cluster definitions + lookup + WebP image resolver (imports generated JSON)
    │   ├── healthArticlesMeta.generated.json  # Auto-generated 60-article metadata index (`npm run gen:articles`)
    │   ├── homeFeaturedArticles.ts            # Lightweight 3-article homepage subset (~2 KB) to avoid loading 110 KB JSON on `/`
    │   ├── videoLibrary12.ts                  # 12 curated macrobiotic video lessons
    │   ├── themes.ts                          # 14 Vietnamese cultural/seasonal/WuXing themes + scheduler
    │   ├── adminUsers.ts                      # 6-role RBAC matrix & sanitizeAdminUser (exposes safe `has_password` boolean)
    │   ├── mockDb.ts                          # Default settings, promotions, articles, static pages, dev seed records
    │   └── upgradeContent.ts                  # BRAND_IMAGES (WebP), hero slides, core categories, certificates, 4-tab product copy
    └── utils/
        ├── address/                           # 34-province current & 63-province legacy directories + shippingAddress normalizer
        ├── adminPassword.ts                   # Password strength validation & RBAC reset authorization (+ test)
        ├── analytics.ts                       # Consent-gated GA4 / Meta Pixel / TikTok Pixel tracker & settings validator (+ test)
        ├── cartRewards.ts                     # Multi-tier dynamic gift & freeship reward evaluator (+ test)
        ├── rewardText.ts                      # Dynamic Vietnamese reward summary text builders (+ test)
        ├── commerceRules.ts                   # Filtering, sorting, discount %, price/kg, promo & order total calculators (+ test)
        ├── contextualVideoEmbed.ts            # Deterministic product/article -> video matcher
        ├── haravanKiotVietEngine.ts           # Haravan/KiotViet CSV parser & dry-run product match engine
        ├── httpCache.ts                       # Pure Web Standard weak ETag, If-None-Match (304) & security headers (+ test)
        ├── legacyRedirects.ts                 # 301 map from old Haravan numeric product IDs -> canonical slug handles (+ test)
        ├── orderOps.ts                        # Order confirmation state machine (call confirm, no-answer counter, settings validator) (+ test)
        ├── posWmsKiotViet.ts                  # Shared pure Web Standard engine: FEFO, Weighted Cost, CSV I/O, HMAC-SHA256, KiotViet OAuth2
        ├── rateLimit.ts                       # KV + memory sliding-window rate limiter (+ test)
        ├── reviewPersonalization.ts           # Seeded Fisher-Yates shuffle + behavioral scoring
        ├── reviewVerification.ts              # Verified-purchase matcher (delivered order + normalized VN phone + product) (+ test)
        ├── seo.ts                             # Client-side title, meta, OG & Product/Article JSON-LD manager (+ test)
        ├── vietqr.ts                          # Napas BIDV VietQR payload & QR image URL builder (BIN 970418)
        ├── vnTime.ts                          # Asia/Ho_Chi_Minh (UTC+7) day-boundary & SQLite timestamp utilities (+ test)
        └── zaloUrl.ts                         # Lightweight contextual Zalo deep-link builder
```

---

## 3. Feature Inventory

### A. Public Storefront Features
- **Homepage (`/`):** 3-slide Hero Carousel (WebP LCP preloaded), 6 Health Goals quick filter, Core Category cards, Best Sellers & Combos/Promos grids, Store Certificates lightbox (GPKD / VSATTP), Lazy-loaded Verified Customer Reviews, 3 Featured Health Guide cards, and Video Library banner.
- **Catalog & Collections (`/collections/:handle`):** Dynamic filtering by vendor, price range, weight/volume, health goal (`chon-theo-nhu-cau`), keyword search, sorting, 12-item pagination, and 54-product macrobiotic catalog.
- **Product Detail Page (`/products/:handle`):** Above-the-fold title/price/3-trust-commitments, responsive image gallery, 4 structured macrobiotic tabs (Công dụng · Cách nấu/dùng · Xuất xứ & Tiêu chuẩn · FAQ), 5-No badges, Yin-Yang nature, Smart Bundle one-click add, verified reviews submission, Omnichannel Q&A comments, related Health Guide articles, and contextual video micro-embed.
- **Legacy Haravan 301 Redirects:** Numeric legacy URLs (e.g., `/products/1071825815`) redirect `301` cleanly (preserving query/UTM params) to canonical slugs both at the Edge (`worker.ts`/`server.ts`) and in `App.tsx`.
- **Cart & Distraction-Free Checkout (`/cart`, `/checkout`, `CartDrawer`):**
  - Dynamic multi-tier **Cart Rewards** (e.g., gift tier + freeship tier read strictly from `store_settings.cart_rewards` / `freeship_threshold`), promo code validation (`COMBO8`, gift promos), sticky mobile checkout total bar, minimal checkout header (no distracting footer/bottom bar).
  - Dual **Vietnam 34-province (current)** & **63-province (legacy)** address picker + server-side normalization.
  - Payment methods: **COD** and **BIDV VietQR** (`970418` / `8610312888` / `HO KINH DOANH CUA HANG PHUC THO`).
- **60-Article Evidence-Based Health Guide (`/cam-nang-suc-khoe`, `/cam-nang-suc-khoe/:slug`, `/blogs/cam-nang-suc-khoe/*`):**
  - **12 thematic clusters** (horizontal scrollable mobile tabs): Clusters 1–4 (Articles 1–20), Clusters 5–8 (Articles 21–40), Clusters 9–10 (Articles 41–50), Clusters 11–12 (Articles 51–60).
  - Each article supports Quick Tags, 3-point summary, structured H2 sections, mandatory medical `safety_box_md` warnings (zero cure claims), 3 FAQs (`FAQPage` JSON-LD), authentic PubMed/WHO/FDA/AHA/NIH/EFSA/KDIGO/AICR citations, interactive health calculators (`HealthInteractiveWidgets`), sticky bundle bar, and embedded product shortcodes (`[product_practice]`, `[kitchen_combo8]`, `[freeship_bundle]`).
- **Video Library (`/thu-vien-video-thuc-duong`):** 12 macrobiotic instructional videos with timestamp chapters, 4-layer East-West commentary, and linked practice bundles.
- **Order Lookup, Static Policies & Contact (`/tra-cuu-don-hang`, `/pages/:slug`, `/lien-he`):** Public order status tracker by code + phone, privacy/cookie policy, shipping/return policies, store contact & lead capture.
- **Omnichannel Consultation Dock & Storefront Admin Overlay:** Floating Zalo (with on-demand offline QR code on desktop) + Hotline + Callback form. When an Admin cookie session is active, an unread badge and floating **Omnichannel Admin Drawer** appear directly on the storefront.
- **14 Dynamic Philosophy Themes:** Tứ Quý (4 seasons), Tứ Đại (Earth/Water/Wind/Fire), and Âm Dương – Ngũ Hành themes controlled by the Admin Theme Scheduler with SSE live updates.
- **Consent-Gated Analytics & Edge SEO:** Compact cookie consent banner gating GA4/Meta/TikTok tracking (`src/utils/analytics.ts`), Edge HTML meta/OG/JSON-LD injection (`src/seo/edgeSeo.ts`), and dynamic `/sitemap.xml`.

### B. 13-Module Enterprise Admin Portal (`/admin`)
- **Authentication, PBKDF2 & Password Management:**
  - Dual login: **Email/Phone + PBKDF2-SHA256 Password** and **Google OAuth** (for Google-provisioned accounts like SuperAdmin).
  - Once a Google-seeded admin sets a password, they can log in with **either** Google or Email + Password.
  - **Self-Service Change Password (`POST /api/admin/auth/change-password`):** Available anytime from the Admin topbar, sidebar footer, mobile drawer, and User Management tab for **all roles** (`superadmin`, `owner`, `admin`, `manager`, `editor`, `staff`). Rate-limited (5 attempts / 15 min), verifies current password when present, enforces 8–128 chars, updates live session `has_password`, and logs audit events without plaintext secrets.
  - **Admin Team Password Reset (`PATCH /api/admin/users/:id`):** Full-privileged roles (`superadmin`, `owner`, `admin`) can reset passwords for team members; server-side RBAC strictly ensures **only `superadmin`** can modify a `superadmin`'s password.
  - **Session Strong Consistency:** Dual-written to Cloudflare **KV** + **D1 (`admin_sessions`)** with HttpOnly cookie + Bearer header support.
- **6-Role RBAC Matrix (`src/data/adminUsers.ts`):**
  - `superadmin` / `owner` / `admin`: All 13 modules (only `superadmin` may alter `superadmin` password/status).
  - `manager`: All operational modules except `settings`.
  - `editor`: `dashboard`, `products`, `collections`, `cms`, `theme-scheduler`, `omnichannel`.
  - `staff`: `dashboard`, `pos`, `orders`, `inventory`, `crm`, `omnichannel`.
- **13 Admin Modules:**
  1. **Dashboard:** Revenue/order KPIs, 7-day trend chart, low-stock alerts.
  2. **POS (Point of Sale):** Barcode/SKU auto-focus, multi-tab held carts (`F2`), instant checkout (`F9`), Cash/VietQR/COD/Customer Debt/Split payment, printable receipt, optional instant shipment creation.
  3. **Products (PIM):** Full product/variant/combo CRUD, R2 image picker & direct upload, Haravan/KiotViet CSV dry-run import/export.
  4. **Collections:** Category hierarchy, banners, and allowed filter configuration.
  5. **Orders (OMS) + Shipments & COD:** Web/POS order lifecycle, auto-restock on cancel/return (`restocked_on_return = 1`), A5 printable delivery slip, multi-carrier shipments (`GHN`, `GHTK`, `Viettel Post`, `VNPost`, `Self Delivery`), and COD discrepancy reconciliation.
  6. **Inventory & WMS FEFO:** Multi-warehouse (`WH-MAIN`), FEFO batch allocation (`expiry_date ASC`, oversell protection), GRN stock documents with weighted-average unit cost recalculation (`cost_new = ((old_qty * old_cost) + (in_qty * unit_cost)) / (old_qty + in_qty)`), 2-step CSV/JSON preview → commit import/export.
  7. **Promotions:** Discount codes, minimum order rules, product-specific gift promos.
  8. **CRM & Reviews:** Customer directory, customer debt ledger & debt repayment collection, consultation leads, product review moderation & verified-purchase flags.
  9. **CMS & R2 Media:** Article/Static Page editors, Homepage media slot bindings, Live Cloudflare R2 Bucket Explorer (`GET /api/admin/r2-list`), direct R2 upload, and bundled-to-R2 sync.
  10. **Theme Scheduler:** 14-theme date-range/seasonal scheduler + live storefront preview bar.
  11. **KiotViet 2-Way Sync:** OAuth 2.0 `client_credentials` token cache, manual sync triggers, exponential backoff retry queue (`10s → 30s → 90s → 270s → 810s` → `dead_letter` after 5 failures), webhook deduplication & anti-loop guard (`sync_source = 'kiotviet_webhook'`).
  12. **Omnichannel Hub:** 7 channels (Zalo Personal, Zalo OA, Facebook Messenger/Comments, Pancake Bridge, Shopee, Lazada, TikTok Shop), webhook configuration, secret masking, SSRF guard, test webhook tool, unified thread inbox & reply.
  13. **Settings, RBAC & Audit:** Store identity, dynamic Cart Rewards tiers, Tracking IDs (GA4/Meta/TikTok), Order Ops settings, BIDV VietQR live preview, Admin User & Password management, Audit Log viewer, Cloudflare D1/KV/R2 SQL Blueprint dump.

---

## 4. Database Schema & Migrations (Cloudflare D1 — 52 Tables, 23 Migrations)

### Migration Timeline (`migrations/`)
| Migration(s) | Purpose |
| :--- | :--- |
| `0001` – `0005` | Core schema, initial seed, settings/articles, 54 products + R2 media manifest, homepage media slots |
| `0006` – `0007` | Admin users RBAC, `admin_sessions`, `admin_audit_logs`, initial admin accounts |
| `0008` – `0010` | V2 Health Goals, retention schedules, Health Guide Clusters 1–4 (Articles 1–20), Enterprise upgrade |
| `0011` – `0012` | POS, WMS FEFO batches/GRN, Shipments/COD, Customer Debt, KiotViet 2-way sync, Haravan import runs |
| `0013` | Omnichannel 7-channel configs, threads, messages, webhook logs |
| `0021` – `0023` | Health Guide Batch 2 (Articles 21–40, Clusters 5–8) & Batch 3 Part 1 (Articles 41–50, Clusters 9–10) |
| `0024_reviews_trust_and_rewards.sql` | Verified-purchase review fields & dynamic `cart_rewards` tiers |
| `0024_seed_articles_batch3_part2.sql` | Health Guide Batch 3 Part 2 (Articles 51–60, Clusters 11–12) |
| `0025`, `0029`, `0030`, `0031` | Product copy compliance & restoration, UI v3 data fixes, Privacy/Cookie policy updates |
| `0032_admin_sales_ops.sql` | Order call-confirmation columns (`confirm_status`, `confirm_attempts`, `utm_json`), `notification_channels`, `notification_log`, `cart_sessions` (abandoned-cart opt-in) |
| `0033_cloudflare_perf_indexes.sql` | 16 composite Cloudflare D1 SQLite indexes for hot Storefront, Checkout, OMS, CRM, Shipments & Admin Session queries |

### Table Domains (52 Tables Total)
- **Catalog & PIM:** `products`, `product_variants`, `product_images`, `collections`, `product_collections`, `product_combos`, `health_goals`, `product_health_goals`, `media`, `site_media`
- **Orders, POS & Sales Ops:** `orders`, `order_items`, `pos_held_carts`, `order_retention_schedules`, `cart_sessions`, `shipments`, `cod_reconciliation_items`
- **WMS FEFO & Costing:** `warehouses`, `inventory_batches`, `stock_documents`, `stock_document_items`, `inventory_logs`
- **Promotions, CRM & Reviews:** `promotions`, `customers`, `customer_addresses`, `customer_debt_ledger`, `leads`, `product_reviews`
- **Health Guide & CMS:** `health_clusters`, `health_articles`, `article_faqs`, `article_products`, `article_references`, `article_safety_boxes`, `articles`, `pages`, `store_settings`
- **Omnichannel & Notifications:** `omni_channel_configs`, `omni_threads`, `omni_messages`, `omni_webhook_logs`, `notification_channels`, `notification_log`
- **KiotViet & Haravan Sync:** `kv_sync_config`, `kv_entity_mappings`, `kv_sync_jobs`, `kv_webhook_events`, `haravan_kiotviet_map`, `sync_haravan_runs`
- **Security & Governance:** `admin_users`, `admin_sessions`, `admin_audit_logs`

---

## 5. REST API Surface (Implemented in Both `worker.ts` & `server.ts`)

### Public Storefront, SEO & V2 APIs
- `GET /api/storefront/home` — Slim bootstrap (`settings`, `collections`, `homepage_media`, `featured_banners`, `all_products`, slim `new_products`/`best_selling_products`/`articles`, `promotions`, `pages`) with `Cache-Control: public, max-age=60, stale-while-revalidate=300` & KV edge cache (`cache:storefront:home:v4`)
- `GET /api/products` (`?collection=&q=`) · `GET /api/homepage-media` · `GET /api/storefront/collections/:handle` · `GET /api/storefront/products/:handle` · `GET /api/storefront/search?q=`
- `POST /api/storefront/cart/validate-promo` · `POST /api/storefront/orders` · `GET /api/storefront/orders/lookup?code=&phone=` · `GET/POST /api/storefront/reviews` · `POST /api/storefront/leads`
- `GET /api/v2/health-goals` · `GET /api/v2/products` · `GET /api/v2/products/:slug` · `POST /api/v2/cart/evaluate` · `GET /api/v2/orders/:idOrCode/reorder-link` · `POST /api/cart/add`
- `GET /api/articles` · `GET /api/articles/:slug` · `GET /api/articles/by-product/:handle`
- `GET /api/public/theme-state` · `GET /api/public/theme-stream` (SSE) · `GET /robots.txt` · `GET /sitemap.xml`
- `GET /media/*` & `GET /r2/*` — Deterministic R2 → `R2_PUBLIC_URL` → bundled `ASSETS` (7-day SWR cache) → thematic WebP fallback (`catalogMedia.ts`) → branded SVG resolver (`X-Media-Source` debug header)

### Public Omnichannel & Webhooks
- `GET /api/omni/session-status` (safe non-401 session probe) · `GET /api/omni/public-config` · `GET/POST /api/omni/public-comments`
- `GET/POST /api/webhooks/facebook` · `POST /api/webhooks/zalo` · `POST /api/webhooks/pancake` · `POST /api/webhooks/shopee` · `POST /api/webhooks/lazada` · `POST /api/webhooks/tiktok`
- `POST /api/webhooks/shipping/:carrier` · `POST /api/webhooks/kiotviet` (HMAC-SHA256 verified)

### Customer & Admin Authentication
- **Customer:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `GET /api/auth/me/orders`, `GET/POST/DELETE /api/auth/me/addresses`
- **Admin:** `GET /api/admin/auth/status`, `POST /api/admin/auth/login`, `POST /api/admin/auth/google`, `GET /api/admin/auth/me` (alias `/api/admin/me`), **`POST /api/admin/auth/change-password`**, `POST /api/admin/auth/logout`

### Admin APIs (`Authorization: Bearer <token>` or HttpOnly Session Cookie)
- **Analytics:** `GET /api/admin/analytics/overview`
- **POS & Debt:** `GET /api/admin/pos/bootstrap`, `GET/POST /api/admin/pos/held-carts`, `DELETE /api/admin/pos/held-carts/:id`, `POST /api/admin/pos/checkout`, `GET /api/admin/customers/:id/debt-ledger`, `POST /api/admin/customers/:id/debt-payment`
- **PIM & Collections:** `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id`, `POST /api/admin/products/:id/variants`, `PUT/DELETE /api/admin/variants/:id`, `PUT /api/admin/products/:id/combos`, `GET/POST /api/admin/collections`, `PUT/DELETE /api/admin/collections/:id`
- **WMS FEFO & Import/Export:** `GET /api/admin/inventory`, `POST /api/admin/inventory/adjust`, `GET /api/admin/wms/batches`, `GET/POST /api/admin/wms/documents`, `POST /api/admin/wms/documents/:id/approve`, `POST /api/admin/wms/import/preview`, `POST /api/admin/wms/import/commit`, `GET /api/admin/wms/export`
- **Orders, Shipments & COD:** `GET /api/admin/orders`, `PATCH /api/admin/orders/:id`, `POST /api/admin/orders/:id/restock`, `GET/POST /api/admin/shipments`, `PATCH /api/admin/shipments/:id/status`, `GET/POST /api/admin/cod-reconciliations`
- **Promos, CRM & Reviews:** `GET/POST /api/admin/promotions`, `PUT/DELETE /api/admin/promotions/:id`, `GET /api/admin/customers`, `GET/PATCH /api/admin/leads`, `GET/PATCH/DELETE /api/admin/reviews`
- **CMS, R2 & Theme:** `GET/POST/PUT/DELETE /api/admin/articles`, `GET/PUT /api/admin/pages`, `GET/PUT /api/admin/media-slots`, `GET /api/admin/r2-list`, `POST /api/admin/r2-upload`, `POST /api/admin/r2-sync-bundled`, `GET/PUT /api/admin/theme-config`
- **KiotViet & Haravan:** `GET/PUT /api/admin/kiotviet/config`, `POST /api/admin/kiotviet/sync/trigger`, `GET /api/admin/kiotviet/jobs`, `POST /api/admin/kiotviet/jobs/:id/retry`, Haravan dry-run/import endpoints
- **Omnichannel:** `GET/PUT /api/admin/omni/configs`, `GET /api/admin/omni/logs`, `GET /api/admin/omni/threads`, `GET/POST /api/admin/omni/threads/:id/messages`, `PATCH /api/admin/omni/threads/:id`, `POST /api/admin/omni/test-webhook`
- **Settings, RBAC & Audit:** `PUT /api/admin/settings`, `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id`, `GET /api/admin/audit-logs`, `GET /api/admin/cloudflare/blueprint`

---

## 6. Cloudflare Edge & Frontend Performance Architecture

The application is engineered end-to-end for sub-second LCP/FCP, low Worker CPU time, and minimal D1/KV/R2 latency on Cloudflare:
- **Cloudflare Workers & Smart Placement (`wrangler.toml`, `worker.ts`):**
  - `[placement] mode = "smart"` executes Workers close to the D1 primary (`thucduongphuctho-db`) to slash multi-query round-trips; `[observability] enabled = true` streams real-time edge telemetry.
  - **3-Tier Edge Caching on `/api/storefront/home`:** Cloudflare PoP `caches.default` (`X-Edge-Cache: EDGE-HIT`, sub-5ms) → Global KV (`cache:storefront:home:v4`, `KV-HIT`) → D1 (`MISS`). Admin mutations purge both KV and active PoP `caches.default`.
  - **Non-Blocking `ctx.waitUntil(...)`:** All read-through KV & Edge Cache writes run asynchronously off the response critical path, shaving 50–150ms off cache-miss TTFB.
  - **Single-Round-Trip D1 Batching & Composite Indexes:** `loadHydratedProducts` (5 queries) and `/api/storefront/reviews` (3 queries) execute via `env.DB.batch([...])` in 1 network round-trip, backed by 16 composite indexes in `migrations/0033_cloudflare_perf_indexes.sql`.
  - **Conditional `ETag` / `304 Not Modified` & Security Headers (`src/utils/httpCache.ts`):** Hot JSON/XML endpoints (`/api/storefront/home`, `/api/products`, `/api/homepage-media`, `/api/v2/health-goals`, `/api/storefront/reviews`, `/sitemap.xml`) and R2 objects (`obj.httpEtag`) support `If-None-Match` → `304 Not Modified` (0 bytes) in both `worker.ts` and `server.ts`.
  - **Isolate-Cached SPA Shell & Static Asset Headers (`public/_headers`):** Edge SEO HTML caches `dist/index.html` once per Worker isolate. `public/_headers` enforces `Cache-Control: public, max-age=31536000, immutable` on hashed `/assets/*`, 7-day SWR on media, and `nosniff`/`SAMEORIGIN`/`Referrer-Policy` headers at zero Worker cost.
- **Frontend Bundle & Code-Splitting (`vite.config.ts`, `src/App.tsx`, `src/pages/AdminPage.tsx`):**
  - **Production React Guarantee:** `npm run build` runs `NODE_ENV=production vite build` with Vite 8 native `build.rolldownOptions.output.codeSplitting.groups` (`vendor-react`, `vendor-lucide`) + `import.meta.dirname`. **Do not revert** to legacy Rollup `manualChunks`.
  - **Zero Dead Seed Data on Storefront:** `PhucThoApi.getHomeData()` dynamically imports `src/data/mockDb.ts` (~61 KB) and `src/data/catalogSeed.ts` (~224 KB) ONLY inside offline fallback branches.
  - **Lazy Storefront & Admin Modules:** All non-homepage routes (`CollectionPage`, `ProductDetailPage`, `CartDrawer`, `CustomerReviewsSection` with `min-h-[320px]` CLS guard, `HealthGuidePages`, `VideoLibraryPage`, `CartAndCheckoutPages`, `ContentPages`, `AdminPage`, `OmniAdminDrawer`), all 12 heavy Admin module tabs, `googleAuth` (`@firebase/auth`), `qrcode`, and `healthArticlesMeta` (60-article index) are lazily loaded on demand.
  - **Lean Static Assets & WebP Pipeline:** `copy-unbundled-src-assets` skips legacy `.jpg`/`.png` duplicates when a sibling `.webp` exists (shrinking `dist/src/assets/images/` from 20 MB → 1.7 MB). `preload-lcp-hero-webp` injects the exact LCP hero WebP preload post-HTML-transform so dev and production match `<img src>` verbatim. Google Fonts load asynchronously and below-the-fold homepage blocks (Khối 6–9) use `.pt-below-fold` (`content-visibility: auto`).

---

## 7. Commands, Verification Gates & Environment Variables

### Standard Development & Verification Workflow
```bash
# 1. Local dev server (Express + Vite middleware on port 3000)
npm run dev

# 2. Mandatory quality gates (run after every feature/fix)
npm run lint                                    # tsc --noEmit + React hooks-order check
npm test                                        # Node test runner (79 unit tests across 16 files)
npm run build                                   # gen:articles + NODE_ENV=production vite build
npx esbuild worker.ts --bundle --platform=browser --format=esm --outfile=/tmp/w.mjs && rm -f /tmp/w.mjs

# 3. Asset & compliance utilities
npm run thumbs                                  # Regenerate -400.webp & -800.webp product thumbnails
npm run optimize:images                         # Regenerate WebP hero, brand & blog covers
npx tsx scripts/scan-health-claims.ts           # Audit copy for prohibited medical cure claims

# 4. Cloudflare D1 migrations & Worker production deploy
npm run cf:migrate:local                        # Apply migrations locally
npm run cf:migrate:remote                       # Apply migrations to production D1
npm run cf:deploy                               # Build + deploy Worker & static assets
```

### Server-Side Environment Variables & Secrets (`.env.example` / `wrangler secret put`)
Never hardcode secrets or expose server secrets to client bundles (only `VITE_*` vars are public):
- `APP_URL` — Hosting origin URL
- `ADMIN_PASSCODE` — Optional override admin passcode
- `R2_PUBLIC_URL` — Optional public R2 custom domain fallback
- `KIOTVIET_CLIENT_ID`, `KIOTVIET_CLIENT_SECRET`, `KIOTVIET_RETAILER`, `KIOTVIET_WEBHOOK_SECRET` — KiotViet 2-way sync & webhook HMAC
- `SHIPPING_WEBHOOK_SECRET` — Carrier webhook HMAC verification
- `VITE_GOOGLE_CLIENT_ID` — Public Google OAuth client ID for Admin Google Sign-In
- `VITE_TURNSTILE_SITE_KEY` — Public Cloudflare Turnstile site key

---

## 8. KV Cache Keys & Pre-Deploy Checklist

### Active Cloudflare KV Cache Keys (`worker.ts`)
Any catalog/CMS/settings mutation automatically triggers `invalidateStorefrontCaches(env)` to purge KV and active PoP `caches.default`:
- `cache:storefront:home:v4` (60s KV TTL + 30s PoP Edge Cache)
- `cache:storefront:products:v2`
- `cache:storefront:homepage-media:v1`
- `v2:health_goals:v1`, `cache:sitemap:v1`, `cache:reviews:*`, `seo:*`

### Pre-Deploy Verification Checklist
1. Confirm **zero** `node:*` imports in `worker.ts` (`esbuild --platform=browser` succeeds cleanly).
2. Confirm `npm run lint` (`tsc --noEmit` + `check-hooks-order.ts`), `npm test` (79/79 pass), and `npm run build` all pass with zero warnings.
3. Confirm `dist/_headers` exists, `dist/index.html` preloads `/src/assets/images/blog_macrobiotic_meal_1796523892100.webp` verbatim, and `dist/src/assets/images/` contains only `.webp` assets (~1.7 MB).
4. Apply migration `0033_cloudflare_perf_indexes.sql` (and any newer additive migrations) via `npm run cf:migrate:remote` **before** running `npm run cf:deploy`.
