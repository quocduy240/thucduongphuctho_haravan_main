# Thực Dưỡng Hiện Đại PHÚC THỌ — Full-Stack Commerce Architecture Guide

> **Canonical Project Overview (Gemini & Engineering Reference)**
> Production Domain: `https://thucduongphuctho.net` · Admin Portal: `https://thucduongphuctho.net/admin`
> Legal Entity: **Hộ Kinh Doanh Cửa Hàng Phúc Thọ** · GPKD: `089185004882` · Zalo/Hotline: `0767.518.592 - 0858.816.070`

---

## 1. Architectural Invariants (Read First Before Editing)

1. **100% Deterministic Architecture (Zero-LLM Runtime):** All business logic—filtering, pricing, cart evaluation, VietQR generation, order calculations, POS checkout, FEFO batch allocation, weighted-average unit cost, 2-step CSV/JSON import validation, COD reconciliation, KiotViet 2-way sync state machine, personalized review ranking, smart bundles, auto-restock, and 14-theme scheduling—is implemented deterministically with explicit TypeScript rules. Never introduce AI/LLM API calls into business or storefront flows.
2. **Dual-Runtime Parity (`server.ts` ↔ `worker.ts`):**
   - **Local / AI Studio Preview:** Node.js + Express (`server.ts` + `src/routes/posWmsExpressRoutes.ts`, port `3000`) mounting Vite middleware in dev and serving `dist/` in prod, backed by in-memory deterministic state seeded from `src/data/*`.
   - **Cloudflare Workers Production:** `worker.ts` + `src/routes/posWmsWorkerRoutes.ts` (100% Pure Web Standard — **zero `node:*` imports, zero `fs`/`path`/`Buffer`**) bound to Cloudflare **D1**, **KV**, **R2**, and **Static Assets (`ASSETS`)**.
   - **Shared Pure Engine:** `src/utils/posWmsKiotViet.ts` is imported identically by both runtimes (Web Crypto HMAC-SHA256, FEFO allocator, weighted-average cost, CSV parser/validator, KiotViet OAuth 2.0 + retry backoff).
   - **Rule:** Every API endpoint, response field, and auth contract added to `server.ts` MUST have an identical counterpart in `worker.ts`.
3. **Self-Hosted Media Only (Cloudflare R2 + Local Bundled Assets):** All product, banner, and article images are served through `/media/*` (or `/blog-assets/*` / `/src/assets/*`). Do not link external third-party e-commerce CDNs.
4. **No Blocking Browser Dialogs:** Never use `window.alert`, `window.confirm`, or `window.open`. Use inline UI confirmations/modals and standard `<a href="..." target="_blank" rel="noopener noreferrer">` links.

---

## 2. Tech Stack & Infrastructure

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@import "tailwindcss";`), `lucide-react`, `motion` |
| **Routing** | Custom SPA client router in `src/App.tsx` (History API + `not_found_handling = "single-page-application"`) |
| **Production Compute** | Cloudflare Workers (`worker.ts`, `wrangler.toml`, `compatibility_date = "2026-04-01"`) |
| **Relational Database** | Cloudflare D1 (`DB` binding → `thucduongphuctho-db`, ID: `41721ef3-7398-4204-9ada-43ee8e3bc049`, **31 tables**) |
| **Session & Edge Cache** | Cloudflare KV (`KV` binding → `thucduongphuctho-kv`, ID: `3e7553792d064b7ea305ba7991d91cfd`) + D1 fallback |
| **Object Media Storage** | Cloudflare R2 (`R2` binding → `thucduongphuctho-r2`) |
| **Local Dev Server** | Express (`server.ts`) via `tsx server.ts` on `http://localhost:3000` |

---

## 3. Repository Directory Structure

```text
/
├── README.md                          # This architectural overview
├── CLOUDFLARE_BLUEPRINT.md            # Cloudflare provisioning & deployment checklist
├── wrangler.toml                      # Worker entry, ASSETS, D1, KV, R2 bindings, run_worker_first
├── vite.config.ts                     # Vite build + copy-unbundled-src-assets plugin
├── index.html                         # HTML shell & SEO meta tags
├── metadata.json                      # AI Studio applet metadata
├── package.json                       # Scripts (dev, build, lint, cf:migrate, cf:deploy)
├── server.ts                          # Local Node/Express backend (full API parity with worker.ts)
├── worker.ts                          # Cloudflare Worker backend (Pure Web Standard, D1/KV/R2)
├── migrations/                        # 11 sequential Cloudflare D1 SQL migrations (0001..0011)
│   ├── 0001_initial_phuctho_schema.sql
│   ├── 0002_seed_phuctho_data.sql
│   ├── 0003_seed_settings_and_articles.sql
│   ├── 0004_phuctho_54_products_r2_media.sql
│   ├── 0005_homepage_media_schema_and_seed.sql
│   ├── 0006_admin_users_rbac.sql
│   ├── 0007_add_admin_dunglnt68.sql
│   ├── 0008_v2_health_goals_and_retention.sql
│   ├── 0009_health_blog_20_articles.sql
│   ├── 0010_phuctho_enterprise_upgrade.sql
│   └── 0011_pos_wms_shipping_kiotviet.sql  # 12 tables: Warehouses, FEFO Batches, GRN Docs, POS, Debt, Shipments, COD, KiotViet
├── public/
│   ├── blog-assets/                   # 17 static JPG covers for health articles
│   └── media/                         # Bundled self-hosted WebP product & homepage photos (synced to R2)
└── src/
    ├── main.tsx                       # React root entry
    ├── index.css                      # Tailwind v4 + 14-theme CSS custom properties
    ├── App.tsx                        # Global SPA router, Cart, Auth, Theme, Storefront/Admin shell
    ├── types/
    │   └── commerce.ts                # Core TypeScript domain models (Catalog, POS, WMS FEFO, COD, KiotViet, RBAC)
    ├── routes/
    │   ├── posWmsExpressRoutes.ts     # Express routes for POS, Debt, WMS FEFO, Shipments/COD, KiotViet
    │   └── posWmsWorkerRoutes.ts      # Pure Web Standard D1 Worker routes (100% parity with Express)
    ├── services/
    │   └── api.ts                     # PhucThoApi typed client (Storefront, V2, Auth, Admin, POS, WMS, Shipments, KiotViet, R2)
    ├── pages/
    │   ├── HomePage.tsx               # Hero Carousel, Health Goals, Collections, Reviews, Lead Capture
    │   ├── CollectionPage.tsx         # Category catalog + price/diet/prep filters + sorting
    │   ├── ProductDetailPage.tsx      # 4 Macrobiotic tabs, Smart Bundle, 5-No flags, Dual Zalo CTA, Reviews
    │   ├── CartAndCheckoutPages.tsx   # Cart, Checkout, BIDV VietQR payment, Order Lookup, Customer Account
    │   ├── HealthGuidePages.tsx       # 20-article Health Guide hub + article detail with embedded products
    │   ├── VideoLibraryPage.tsx       # 12 curated macrobiotic instructional videos
    │   ├── ContentPages.tsx           # Blog list, static policy pages, Contact, Store Locations
    │   └── AdminPage.tsx              # 12-module Enterprise Admin portal + RBAC login + ErrorBoundary
    ├── components/
    │   ├── Header.tsx / Footer.tsx / MobileBottomBar.tsx
    │   ├── ProductCard.tsx / CartDrawer.tsx / ThemeSwitcher.tsx
    │   ├── CustomerReviewsSection.tsx # Personalized, non-repeating, chronological (2022–2026) reviews
    │   ├── HealthConversionWidgets.tsx / HealthArticleComponents.tsx / ContextualVideoMicroEmbed.tsx
    │   ├── AdminThemeScheduler.tsx    # Module 9: 14-theme seasonal & date-range scheduler
    │   └── admin/
    │       ├── AdminDashboardTab.tsx            # Module 1: KPI, 7-day revenue chart, low-stock alerts
    │       ├── AdminPosTab.tsx                  # POS Module: 3-column POS, barcode/SKU, FEFO, F2 Hold, F9 Checkout, VietQR/Debt/Split
    │       ├── AdminProductsTab.tsx             # Module 2: 5-section PIM, variants, R2 picker, CSV I/O
    │       ├── AdminCollectionsInventoryTab.tsx # Modules 3 & 5: Categories + WMS FEFO host tab
    │       ├── AdminWmsFefoPanels.tsx           # WMS FEFO: Batches/Expiry, GRN Stock Docs (Weighted Cost), 2-Step CSV/JSON Import/Export
    │       ├── AdminOrdersTab.tsx               # Module 4: OMS Web/POS orders, auto-restock, A5 delivery slip
    │       ├── AdminShippingCodPanels.tsx       # Shipments (GHN/GHTK/VTP/VNPost/Self) & COD Reconciliation
    │       ├── AdminPromosCrmTab.tsx            # Modules 6 & 7: Promotions, Customers, Debt Ledger/Collection, Leads, Reviews
    │       ├── AdminCmsSettingsTab.tsx          # Modules 8 & 10: CMS, Live R2 Explorer & Bundled Sync, VietQR, RBAC, Audit
    │       ├── AdminKiotVietTab.tsx             # KiotViet Module: 2-Way Sync Config, Manual Triggers, Retry/Dead-Letter Jobs, Webhooks
    │       └── AdminOmnichannelSettingsTab.tsx  # Omnichannel Module: 7 Channels, Webhook URLs/Secrets, Test Webhook & Logs
    ├── omni/
    │   ├── shared.ts                  # Pure Web Standard omnichannel defaults, HMAC/SHA-256, secret masking & SSRF guard
    │   ├── routes.ts                  # Cloudflare Workers D1+KV routes (/api/omni/*, /api/webhooks/*, /api/admin/omni/*)
    │   ├── expressRoutes.ts           # Express dev/preview parity routes for Omnichannel
    │   └── adapters/                  # Zalo OA, Facebook, Pancake Bridge, Shopee, Lazada & TikTok Shop adapters
    ├── data/
    │   ├── catalog.ts                 # Product loader, resolveProductImageSrc(), fallback media mapper
    │   ├── products-catalog.json      # 54 macrobiotic products with variants, tags, and R2 keys
    │   ├── image-manifest.json        # 157 R2 image keys mapped to products
    │   ├── homepage-media.json        # Homepage hero & category banner media slots
    │   ├── homepageMedia.ts           # Applies D1/static homepage media onto settings & collections
    │   ├── v2Catalog.ts               # Health goals, 5-No flags, Yin-Yang nature, Smart Bundles, Cart V2
    │   ├── healthArticles20.ts        # 20 structured health articles across 4 clusters
    │   ├── customerReviews200.ts      # 200 authentic macrobiotic customer reviews (2022–present)
    │   ├── videoLibrary12.ts          # 12 instructional macrobiotic videos
    │   ├── themes.ts                  # 14 seasonal/Vietnamese cultural theme definitions + scheduler
    │   ├── adminUsers.ts              # 6-role RBAC matrix & permission helpers (including pos, kiotviet & omnichannel)
    │   ├── mockDb.ts                  # Default store settings, promotions, articles, static pages
    │   └── upgradeContent.ts          # Copywriting & trust strip constants
    ├── utils/
    │   ├── address/                   # 34-province VN current/legacy address directory & server-side normalization
    │   ├── commerceRules.ts           # Deterministic pricing, freeship (>= 500,000₫), promo validation
    │   ├── posWmsKiotViet.ts          # Pure Web Standard engine: Weighted Cost, FEFO, CSV Preview/Export, HMAC-SHA256, KiotViet OAuth2
    │   ├── vietqr.ts                  # Napas BIDV VietQR payload & QR URL builder (970418 / 8610312888)
    │   ├── reviewPersonalization.ts   # Deterministic seeded shuffle + user-behavior review scoring
    │   ├── contextualVideoEmbed.ts    # Product/article-to-video matcher
    │   └── seo.ts                     # Dynamic document title, meta tags & JSON-LD structured data
    └── assets/images/                 # Bundled macrobiotic photography (copied to dist/src/assets/images)
```

---

## 4. Media & Cloudflare R2 Resolution Pipeline

`wrangler.toml` configures `run_worker_first = ["/api/*", "/media/*", "/r2/*"]`, so every media request passes through the backend resolver (`worker.ts` in Cloudflare, `server.ts` locally) in this deterministic fallback order:

1. **Explicit placeholder** (`defaults/product-placeholder.svg`) → returns inline branded SVG.
2. **Cloudflare R2 Bucket (`getR2Bucket(env)` supporting `R2`, `R2_BUCKET`, `MEDIA_BUCKET`, `BUCKET`):**
   - Exact key match (`products/<handle>/01.webp`)
   - Normalized prefix variants (`r2-assets/...`, `media/...`, `assets/...`, `public/...`, or stripped prefix)
   - Alternate image extensions (`.webp`, `.jpg`, `.jpeg`, `.png`, `.avif`)
   - Folder prefix listing (`r2.list({ prefix: 'products/<handle>/' })`) to match any filename inside a product's R2 folder.
   - *(Local dev `server.ts` checks in-memory uploads → `public/` → `src/assets/` first.)*
3. **Optional Upstream Public R2 URL (`env.R2_PUBLIC_URL`):** If configured, proxies directly from the public R2 custom domain.
4. **Bundled Static Assets (`env.ASSETS`):** Serves direct bundled files (e.g., `/blog-assets/bai-01-cover.jpg`) or maps the product handle/category deterministically via `getFallbackAssetPathForMediaKey()` (`src/data/catalog.ts`) to bundled macrobiotic photography in `/src/assets/images/` with short cache (`max-age=60, must-revalidate`) so newly uploaded R2 photos take effect immediately.
5. **Branded SVG Placeholder:** Final fallback if no binary image exists.

### Debugging Media Headers & Admin R2 Library
- Every `/media/*` response includes an **`X-Media-Source`** header (`r2-direct`, `r2-public-url`, `assets-direct`, `assets-category-fallback`, `local-upload`, `local-disk`, or `placeholder-svg`).
- Inside **Admin → `8. Nội dung & Ảnh R2` → `Hero Banner & Ảnh R2`**, the **Live Cloudflare R2 Bucket Explorer** calls `GET /api/admin/r2-list` to display live bucket connectivity, total object count, thumbnails, URL copy, and direct upload.
- Inside **Admin → `2. Sản phẩm` → Section 5**, editors can either **upload directly to R2** (`POST /api/admin/r2-upload`) or open **"Chọn từ thư viện R2"** to attach existing R2 objects.

---

## 5. Database Schema (Cloudflare D1 — 31 Tables)

All migrations live in `/migrations` (`0001` through `0011`):

| Domain | Tables |
| :--- | :--- |
| **Catalog & PIM** | `products`, `product_variants`, `product_images`, `collections`, `product_collections`, `product_combos` |
| **Orders & POS** | `orders` *(+ `channel`, `warehouse_id`, `paid_amount`, `debt_amount`, `kiotviet_order_id`, `kiotviet_invoice_id`, `sync_source`)*, `order_items`, `pos_held_carts` |
| **WMS FEFO & Costing** | `warehouses` *(default `WH-MAIN`)*, `inventory_batches` *(FEFO batch/expiry/on_hand/reserved)*, `stock_documents`, `stock_document_items`, `inventory_logs` |
| **Shipping & COD** | `shipments`, `cod_reconciliation_items` |
| **Promotions, CRM & Debt** | `promotions`, `customers` *(+ `debt_balance`, `customer_group`, `kiotviet_customer_id`)*, `customer_debt_ledger`, `leads`, `product_reviews` |
| **KiotViet 2-Way Sync** | `kv_sync_config`, `kv_entity_mappings`, `kv_sync_jobs`, `kv_webhook_events` |
| **CMS & Media** | `articles`, `pages`, `site_media`, `store_settings` |
| **Security & Governance** | `admin_users`, `admin_sessions`, `admin_audit_logs` |

> **Session Strong Consistency:** Admin logins dual-write sessions to both Cloudflare **KV** (`admin_session:<token>`) and D1 (`admin_sessions`) so reads immediately after login never suffer KV eventual-consistency misses.

---

## 6. REST API Surface (Implemented in Both `server.ts` & `worker.ts`)

### Storefront & Public APIs
- `GET /api/storefront/home` — Full storefront bootstrap (settings, collections, products, promotions, articles, pages)
- `GET /api/products` — Hydrated catalog (`?collection=&q=`)
- `GET /api/homepage-media` — Homepage media slots (`site_media`)
- `GET /api/storefront/products/:handle` — Product detail + related products + combos + approved reviews
- `GET /api/storefront/search?q=` — Instant search
- `POST /api/storefront/cart/validate-promo` — Coupon & gift-promo eligibility
- `POST /api/storefront/orders` — Create order (deducts inventory, generates BIDV VietQR)
- `GET /api/storefront/orders/lookup?code=&phone=` — Public order tracker
- `POST /api/storefront/reviews` — Submit product review / Q&A
- `POST /api/storefront/leads` — Newsletter & consultation lead capture
- `GET /api/public/theme-state` — Active computed theme from the 14-theme scheduler

### Public Webhooks (HMAC-SHA256 Verified)
- `POST /api/webhooks/shipping/:carrier` — Carrier delivery/return status updates (`ghn`, `ghtk`, `viettel_post`, `vnpost`, `self_delivery`) with automatic return restock
- `POST /api/webhooks/kiotviet` — KiotViet 2-way webhook receiver with HMAC-SHA256 verification, `event_key` deduplication, and `sync_source = 'kiotviet_webhook'` loop prevention

### V2 Macrobiotic Conversion & Health Guide APIs
- `GET /api/v2/health-goals` · `GET /api/v2/products` · `GET /api/v2/products/:slug`
- `POST /api/v2/cart/evaluate` · `GET /api/v2/orders/:idOrCode/reorder-link`
- `GET /api/articles` · `GET /api/articles/:slug` · `GET /api/articles/by-product/:handle`
- `POST /api/cart/add`

### Customer & Admin Authentication
- Customer: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `GET /api/auth/me/orders`
- Admin: `GET /api/admin/auth/status`, `POST /api/admin/auth/login`, `POST /api/admin/auth/google`, `GET /api/admin/auth/me`, `POST /api/admin/auth/logout`

### 12-Module Enterprise Admin APIs (`Authorization: Bearer <token>`)
1. **Analytics:** `GET /api/admin/analytics/overview`
2. **POS & Customer Debt:** `GET /api/admin/pos/bootstrap`, `GET/POST /api/admin/pos/held-carts`, `DELETE /api/admin/pos/held-carts/:id`, `POST /api/admin/pos/checkout`, `GET /api/admin/customers/:id/debt-ledger`, `POST /api/admin/customers/:id/debt-payment`
3. **Products (PIM):** `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id`, `POST /api/admin/products/:id/variants`, `PUT/DELETE /api/admin/variants/:id`, `PUT /api/admin/products/:id/combos`
4. **Collections:** `GET/POST /api/admin/collections`, `PUT/DELETE /api/admin/collections/:id`
5. **WMS FEFO, GRN & Import/Export:** `GET /api/admin/inventory`, `POST /api/admin/inventory/adjust`, `GET /api/admin/wms/batches`, `GET/POST /api/admin/wms/documents`, `POST /api/admin/wms/documents/:id/approve`, `POST /api/admin/wms/import/preview`, `POST /api/admin/wms/import/commit`, `GET /api/admin/wms/export?type=batches|documents|cod|debt&format=csv|json`
6. **Orders, Shipments & COD:** `GET /api/admin/orders`, `PATCH /api/admin/orders/:id`, `POST /api/admin/orders/:id/restock`, `GET/POST /api/admin/shipments`, `PATCH /api/admin/shipments/:id/status`, `GET/POST /api/admin/cod-reconciliations`
7. **Promotions:** `GET/POST /api/admin/promotions`, `PUT/DELETE /api/admin/promotions/:id`
8. **CRM & Reviews:** `GET /api/admin/customers`, `GET /api/admin/leads`, `PATCH /api/admin/leads/:id`, `GET /api/admin/reviews`, `PATCH/DELETE /api/admin/reviews/:id`
9. **CMS & R2 Media:** `GET/POST /api/admin/articles`, `PUT/DELETE /api/admin/articles/:id`, `GET /api/admin/pages`, `PUT /api/admin/pages/:slug`, `GET /api/admin/media-slots`, `PUT /api/admin/media-slots/:slotKey`, `GET /api/admin/r2-list`, `POST /api/admin/r2-upload`, `POST /api/admin/r2-sync-bundled`
10. **Theme Scheduler:** `GET/PUT /api/admin/theme-config`
11. **KiotViet 2-Way Sync:** `GET/PUT /api/admin/kiotviet/config`, `POST /api/admin/kiotviet/sync/trigger`, `GET /api/admin/kiotviet/jobs`, `POST /api/admin/kiotviet/jobs/:id/retry`
12. **Settings, RBAC & Audit:** `PUT /api/admin/settings`, `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id`, `GET /api/admin/audit-logs`, `GET /api/admin/cloudflare/blueprint`

---

## 7. Core Business Rules & RBAC Matrix

- **Free Shipping Threshold:** Orders with `subtotal >= 500,000₫` receive `shipping_fee = 0₫` (configurable in Admin Settings).
- **Payment Methods:** Cash (with denomination hints & change), COD, Customer Debt, Split Payment, and Napas VietQR Bank Transfer — **BIDV (BIN `970418`)**, Account `8610312888`, Holder `HO KINH DOANH CUA HANG PHUC THO`.
- **POS Operations:** Barcode/SKU auto-focus search, multi-tab held carts (`F2` Hold Cart), instant checkout & inline printable receipt (`F9` Checkout), optional immediate shipment creation (`GHN`/`GHTK`/`Viettel Post`/`VNPost`/`Self Delivery`), and customer debt ledger tracking.
- **WMS FEFO & Weighted-Average Cost:**
  - Outbound deductions automatically pick active, non-expired batches sorted by earliest `expiry_date ASC` and block overselling beyond `available_qty = MAX(0, on_hand_qty - reserved_qty)`.
  - Approved GRN (`purchase_in`) receipts recalculate unit cost via `cost_new = ((on_hand_old * cost_old) + (qty_in * unit_cost)) / (on_hand_old + qty_in)`.
  - Bulk CSV/JSON imports enforce a 2-step **Preview** (separating `valid_rows` vs `error_rows` with exact row numbers & reasons) before **Commit**.
- **Auto-Restock & COD Reconciliation:** Cancelling an order or marking a shipment `returned` automatically restores stock once (`restocked_on_return = 1`). COD reconciliation compares `received_cod - expected_cod` and flags discrepancies.
- **KiotViet 2-Way Sync Safety:** OAuth 2.0 `client_credentials` token caching with auto-retry on HTTP 401; exponential backoff retry schedule (`10s → 30s → 90s → 270s → 810s`) transitioning to `dead_letter` after 5 failures with 1-click Admin retry; anti-loop guard (`sync_source = 'kiotviet_webhook'`); single inventory master source (`system` or `kiotviet`).
- **6-Role RBAC (`src/data/adminUsers.ts`):**
  - `superadmin` / `owner` / `admin`: Full access (including KiotViet config, RBAC, Settings).
  - `manager`: All operational modules (POS, PIM, OMS/Shipments/COD, WMS approve, Promos, CRM, CMS, KiotViet jobs) except Settings/RBAC.
  - `editor`: Dashboard, Products, Collections, CMS & Theme Scheduler.
  - `staff`: Dashboard, POS, Orders, Inventory (view/draft), CRM & Debt collection.
  - Storefront link in Admin topbar opens `/` in a **new browser tab** (`target="_blank"`).
- **Personalized Customer Reviews (`src/utils/reviewPersonalization.ts`):** 200 authentic reviews spanning 2022–present using visit-counter seeded Fisher-Yates shuffle combined with real-time scoring.

---

## 8. Commands & Deployment Workflow

```bash
# 1. Local development (Express + Vite on port 3000)
npm run dev

# 2. TypeScript check & production bundle (copies src/assets into dist/)
npm run lint
npm run build

# 3. Apply Cloudflare D1 migrations (remote production — includes 0011 POS/WMS/KiotViet)
npm run cf:migrate:remote

# 4. Deploy Cloudflare Worker + Static Assets to production
npm run cf:deploy
```

### Environment Variables (Cloudflare Secrets / `.env`)
Configure sensitive secrets strictly on the server (e.g., via `wrangler secret put <NAME>`), never in client-side code:
- `ADMIN_PASSCODE` — Optional override passcode for admin login
- `R2_PUBLIC_URL` — Optional public custom R2 domain fallback (e.g., `https://pub-xxx.r2.dev`)
- `KIOTVIET_CLIENT_ID` — KiotViet OAuth 2.0 Client ID
- `KIOTVIET_CLIENT_SECRET` — KiotViet OAuth 2.0 Client Secret
- `KIOTVIET_RETAILER` — KiotViet retailer/store identifier
- `KIOTVIET_WEBHOOK_SECRET` — HMAC-SHA256 secret for verifying `/api/webhooks/kiotviet`
- `SHIPPING_WEBHOOK_SECRET` — HMAC-SHA256 secret for verifying `/api/webhooks/shipping/:carrier`
- `VITE_GOOGLE_CLIENT_ID` — Optional Google Sign-In Client ID for SuperAdmin OAuth
- `VITE_TURNSTILE_SITE_KEY` — Cloudflare Turnstile public site key
