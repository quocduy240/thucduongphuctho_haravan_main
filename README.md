# Thực Dưỡng Hiện Đại PHÚC THỌ — Full-Stack Commerce Architecture Guide

> **Canonical Project Overview (Gemini & Engineering Reference)**
> Production Domain: `https://thucduongphuctho.net` · Admin Portal: `https://thucduongphuctho.net/admin`
> Legal Entity: **Hộ Kinh Doanh Cửa Hàng Phúc Thọ** · GPKD: `089185004882` · Zalo/Hotline: `0767.518.592 - 0858.816.070`

---

## 1. Architectural Invariants (Read First Before Editing)

1. **100% Deterministic Architecture (Zero-LLM Runtime):** All business logic—filtering, pricing, cart evaluation, VietQR generation, order calculations, personalized customer review ranking, smart bundles, inventory auto-restock, and 14-theme scheduling—is implemented deterministically with explicit TypeScript rules. Never introduce AI/LLM API calls into business or storefront flows.
2. **Dual-Runtime Parity (`server.ts` ↔ `worker.ts`):**
   - **Local / AI Studio Preview:** Node.js + Express (`server.ts`, port `3000`) mounting Vite middleware in dev and serving `dist/` in prod, backed by in-memory deterministic state seeded from `src/data/*`.
   - **Cloudflare Workers Production:** `worker.ts` (100% Pure Web Standard — **zero `node:*` imports, zero `fs`/`path`/`Buffer`**) bound to Cloudflare **D1**, **KV**, **R2**, and **Static Assets (`ASSETS`)**.
   - **Rule:** Every API endpoint, response field, and auth contract added to `server.ts` MUST have an identical counterpart in `worker.ts`.
3. **Self-Hosted Media Only (Cloudflare R2 + Local Bundled Assets):** All product, banner, and article images are served through `/media/*` (or `/blog-assets/*` / `/src/assets/*`). Do not link external third-party e-commerce CDNs.
4. **No Blocking Browser Dialogs:** Never use `window.alert`, `window.confirm`, or `window.open`. Use inline UI confirmations and standard `<a href="..." target="_blank" rel="noopener noreferrer">` links.

---

## 2. Tech Stack & Infrastructure

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@import "tailwindcss";`), `lucide-react`, `motion` |
| **Routing** | Custom SPA client router in `src/App.tsx` (History API + `not_found_handling = "single-page-application"`) |
| **Production Compute** | Cloudflare Workers (`worker.ts`, `wrangler.toml`, `compatibility_date = "2026-04-01"`) |
| **Relational Database** | Cloudflare D1 (`DB` binding → `thucduongphuctho-db`, ID: `41721ef3-7398-4204-9ada-43ee8e3bc049`, 19 tables) |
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
├── migrations/                        # 10 sequential Cloudflare D1 SQL migrations (0001..0010)
│   ├── 0001_initial_phuctho_schema.sql
│   ├── 0002_seed_phuctho_data.sql
│   ├── 0003_seed_settings_and_articles.sql
│   ├── 0004_phuctho_54_products_r2_media.sql
│   ├── 0005_homepage_media_schema_and_seed.sql
│   ├── 0006_admin_users_rbac.sql
│   ├── 0007_add_admin_dunglnt68.sql
│   ├── 0008_v2_health_goals_and_retention.sql
│   ├── 0009_health_blog_20_articles.sql
│   └── 0010_phuctho_enterprise_upgrade.sql
├── public/
│   └── blog-assets/                   # 17 static JPG covers for health articles
└── src/
    ├── main.tsx                       # React root entry
    ├── index.css                      # Tailwind v4 + 14-theme CSS custom properties
    ├── App.tsx                        # Global SPA router, Cart, Auth, Theme, Storefront/Admin shell
    ├── types/
    │   └── commerce.ts                # Core TypeScript domain models (Product, Order, Admin, CMS, etc.)
    ├── services/
    │   └── api.ts                     # PhucThoApi typed client (Storefront, V2, Auth, Admin, R2)
    ├── pages/
    │   ├── HomePage.tsx               # Hero Carousel, Health Goals, Collections, Reviews, Lead Capture
    │   ├── CollectionPage.tsx         # Category catalog + price/diet/prep filters + sorting
    │   ├── ProductDetailPage.tsx      # 4 Macrobiotic tabs, Smart Bundle, 5-No flags, Dual Zalo CTA, Reviews
    │   ├── CartAndCheckoutPages.tsx   # Cart, Checkout, BIDV VietQR payment, Order Lookup, Customer Account
    │   ├── HealthGuidePages.tsx       # 20-article Health Guide hub + article detail with embedded products
    │   ├── VideoLibraryPage.tsx       # 12 curated macrobiotic instructional videos
    │   ├── ContentPages.tsx           # Blog list, static policy pages, Contact, Store Locations
    │   └── AdminPage.tsx              # 10-module Enterprise Admin portal + RBAC login + ErrorBoundary
    ├── components/
    │   ├── Header.tsx / Footer.tsx / MobileBottomBar.tsx
    │   ├── ProductCard.tsx / CartDrawer.tsx / ThemeSwitcher.tsx
    │   ├── CustomerReviewsSection.tsx # Personalized, non-repeating, chronological (2022–2026) reviews
    │   ├── HealthConversionWidgets.tsx / HealthArticleComponents.tsx / ContextualVideoMicroEmbed.tsx
    │   ├── AdminThemeScheduler.tsx    # Module 9: 14-theme seasonal & date-range scheduler
    │   └── admin/
    │       ├── AdminDashboardTab.tsx            # Module 1: KPI, 7-day revenue chart, low-stock alerts
    │       ├── AdminProductsTab.tsx             # Module 2: 5-section PIM, variants, R2 picker, CSV I/O
    │       ├── AdminCollectionsInventoryTab.tsx # Modules 3 & 4: Categories + WMS stock/cost ledger
    │       ├── AdminOrdersTab.tsx               # Module 5: OMS, status workflow, auto-restock, print invoice
    │       ├── AdminPromosCrmTab.tsx            # Modules 6 & 7: Promotions, Customers, Leads, Q&A Reviews
    │       └── AdminCmsSettingsTab.tsx          # Modules 8 & 10: CMS, Live R2 Explorer, VietQR, RBAC, Audit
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
    │   ├── adminUsers.ts              # 6-role RBAC matrix & permission helpers
    │   ├── mockDb.ts                  # Default store settings, promotions, articles, static pages
    │   ├── upgradeContent.ts          # Copywriting & trust strip constants
    │   └── vnLocations.ts             # Vietnam provinces & shipping zones
    ├── utils/
    │   ├── commerceRules.ts           # Deterministic pricing, freeship (>= 500,000₫), promo validation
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

## 5. Database Schema (Cloudflare D1 — 19 Tables)

All migrations live in `/migrations` (`0001` through `0010`):

| Domain | Tables |
| :--- | :--- |
| **Catalog & PIM** | `products`, `product_variants`, `product_images`, `collections`, `product_collections`, `product_combos` |
| **Orders & WMS** | `orders`, `order_items`, `inventory_logs` |
| **Promotions & CRM** | `promotions`, `customers`, `leads`, `product_reviews` |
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

### V2 Macrobiotic Conversion & Health Guide APIs
- `GET /api/v2/health-goals` · `GET /api/v2/products` · `GET /api/v2/products/:slug`
- `POST /api/v2/cart/evaluate` · `GET /api/v2/orders/:idOrCode/reorder-link`
- `GET /api/articles` · `GET /api/articles/:slug` · `GET /api/articles/by-product/:handle`
- `POST /api/cart/add`

### Customer & Admin Authentication
- Customer: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `GET /api/auth/me/orders`
- Admin: `GET /api/admin/auth/status`, `POST /api/admin/auth/login`, `POST /api/admin/auth/google`, `GET /api/admin/auth/me`, `POST /api/admin/auth/logout`

### 10-Module Enterprise Admin APIs (`Authorization: Bearer <token>`)
1. **Analytics:** `GET /api/admin/analytics/overview`
2. **Products (PIM):** `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id`, `POST /api/admin/products/:id/variants`, `PUT/DELETE /api/admin/variants/:id`, `PUT /api/admin/products/:id/combos`
3. **Collections:** `GET/POST /api/admin/collections`, `PUT/DELETE /api/admin/collections/:id`
4. **Inventory (WMS):** `GET /api/admin/inventory` (returns `{ items, logs, summary }`), `POST /api/admin/inventory/adjust`
5. **Orders (OMS):** `GET /api/admin/orders`, `PATCH /api/admin/orders/:id` (triggers auto-restock on cancellation), `POST /api/admin/orders/:id/restock`
6. **Promotions:** `GET/POST /api/admin/promotions`, `PUT/DELETE /api/admin/promotions/:id`
7. **CRM & Reviews:** `GET /api/admin/customers`, `GET /api/admin/leads`, `PATCH /api/admin/leads/:id`, `GET /api/admin/reviews`, `PATCH/DELETE /api/admin/reviews/:id`
8. **CMS & R2 Media:** `GET/POST /api/admin/articles`, `PUT/DELETE /api/admin/articles/:id`, `GET /api/admin/pages`, `PUT /api/admin/pages/:slug`, `GET /api/admin/media-slots`, `PUT /api/admin/media-slots/:slotKey`, `GET /api/admin/r2-list`, `POST /api/admin/r2-upload`
9. **Theme Scheduler:** `GET/PUT /api/admin/theme-config`
10. **Settings, RBAC & Audit:** `PUT /api/admin/settings`, `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id`, `GET /api/admin/audit-logs`, `GET /api/admin/cloudflare/blueprint`

---

## 7. Core Business Rules & RBAC Matrix

- **Free Shipping Threshold:** Orders with `subtotal >= 500,000₫` receive `shipping_fee = 0₫` (configurable in Admin Settings).
- **Payment Methods:** COD & Napas VietQR Bank Transfer — **BIDV (BIN `970418`)**, Account `8610312888`, Holder `LE NGUYEN TUNG DUNG`.
- **Auto-Restock:** Cancelling an order (`fulfillment_status = 'cancelled'`) automatically restores variant quantities and records an `inventory_logs` entry.
- **6-Role RBAC (`src/data/adminUsers.ts`):** `superadmin`, `owner`, `manager`, `admin`, `editor`, `staff`. Storefront link in Admin topbar opens `/` in a **new browser tab** (`target="_blank"`).
- **Personalized Customer Reviews (`src/utils/reviewPersonalization.ts`):** 200 authentic reviews spanning 2022–present; uses visit-counter seeded Fisher-Yates shuffle (zero repetition per cycle) combined with real-time scoring based on viewed products/collections.

---

## 8. Commands & Deployment Workflow

```bash
# 1. Local development (Express + Vite on port 3000)
npm run dev

# 2. TypeScript check & production bundle (copies src/assets into dist/)
npm run lint
npm run build

# 3. Apply Cloudflare D1 migrations (remote production)
npm run cf:migrate:remote

# 4. Deploy Cloudflare Worker + Static Assets to production
npm run cf:deploy
```

### Environment Variables (Cloudflare Secrets / `.env`)
- `ADMIN_PASSCODE` — Optional override passcode for admin login
- `R2_PUBLIC_URL` — Optional public custom R2 domain fallback (e.g., `https://pub-xxx.r2.dev`)
- `VITE_GOOGLE_CLIENT_ID` — Optional Google Sign-In Client ID for SuperAdmin OAuth
- `VITE_TURNSTILE_SITE_KEY` — Cloudflare Turnstile public site key
