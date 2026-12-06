import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  INITIAL_STORE_SETTINGS,
  INITIAL_PROMOTIONS,
  INITIAL_ARTICLES,
  INITIAL_PAGES,
  INITIAL_ORDERS,
  INITIAL_LEADS,
  INITIAL_CUSTOMERS,
  makeProductSvgDataUri,
} from './src/data/mockDb';
import {
  CATALOG_COLLECTIONS,
  CATALOG_PRODUCTS,
  IMAGE_MANIFEST_BY_R2_KEY,
  resolveProductImageSrc,
} from './src/data/catalog';
import {
  HOMEPAGE_MEDIA_LIST,
  HOMEPAGE_MEDIA_BY_SLOT,
  HOMEPAGE_MEDIA_BY_R2_KEY,
  applyHomepageMedia,
} from './src/data/homepageMedia';
import {
  INITIAL_ADMIN_USERS,
  SUPERADMIN_EMAIL,
  normalizeVnPhone,
  getRoleLabel,
  sanitizeAdminUser,
  type AdminUserRecord,
} from './src/data/adminUsers';
import {
  filterAndSortProducts,
  validateProductPromoRequirement,
  calculateOrderTotals,
  type PriceRangeKey,
  type SortOptionKey,
} from './src/utils/commerceRules';
import {
  INITIAL_THEME_SCHEDULER_CONFIG,
  computeThemeState,
  validateAndNormalizeThemeConfig,
  type ThemeSchedulerConfig,
} from './src/data/themes';
import {
  enrichProductV2,
  getHealthGoalStats,
  filterProductsV2,
  getSmartBundleForProduct,
  evaluateCartV2,
  computeReorderSchedule,
} from './src/data/v2Catalog';
import {
  HEALTH_ARTICLES_20,
  HEALTH_CLUSTERS,
  filterHealthArticles,
  findHealthArticleBySlug,
  getRelatedArticlesForProductHandle,
  getRelatedHealthArticles,
  extractEmbeddedHandlesFromMarkdown,
  toLegacyArticle,
  type HealthArticleRecord,
} from './src/data/healthArticles20';
import type {
  Product,
  Collection,
  Promotion,
  Article,
  StaticPage,
  StoreSettings,
  Order,
  OrderItem,
  Lead,
  Customer,
  AdminUser,
  PaymentMethod,
  FinancialStatus,
  FulfillmentStatus,
  ShippingCarrier,
} from './src/types/haravan';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// In-Memory Deterministic Haravan Relational Store
// ============================================================================
const initialHydrated = applyHomepageMedia(
  structuredClone(INITIAL_STORE_SETTINGS),
  structuredClone(CATALOG_COLLECTIONS),
  HOMEPAGE_MEDIA_LIST
);
let storeSettings: StoreSettings = initialHydrated.settings;
let collections: Collection[] = initialHydrated.collections;
let products: Product[] = structuredClone(CATALOG_PRODUCTS);
let promotions: Promotion[] = structuredClone(INITIAL_PROMOTIONS);
let articles: Article[] = HEALTH_ARTICLES_20.map(toLegacyArticle);
let healthArticles: HealthArticleRecord[] = structuredClone(HEALTH_ARTICLES_20);
let pages: StaticPage[] = structuredClone(INITIAL_PAGES);
let orders: Order[] = structuredClone(INITIAL_ORDERS);
let leads: Lead[] = structuredClone(INITIAL_LEADS);
let customers: Customer[] = structuredClone(INITIAL_CUSTOMERS);
let adminUsers: AdminUserRecord[] = structuredClone(INITIAL_ADMIN_USERS);
let themeSchedulerConfig: ThemeSchedulerConfig = structuredClone(INITIAL_THEME_SCHEDULER_CONFIG);
const themeSseClients = new Set<Response>();

function broadcastThemeState(): void {
  const payload = JSON.stringify(computeThemeState(themeSchedulerConfig));
  for (const client of themeSseClients) {
    try {
      client.write(`event: theme-update\ndata: ${payload}\n\n`);
    } catch {
      themeSseClients.delete(client);
    }
  }
}

// Customer passwords map: customerId -> "salt:hash"
const customerPasswordHashes = new Map<number, string>();
// Active tokens in server memory (never hardcoded)
const activeCustomerTokens = new Map<string, number>();
const activeAdminSessions = new Map<string, AdminUser>();

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function hashPasswordPbkdf2(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  return `pbkdf2:${salt.toString('hex')}:${derived.toString('hex')}`;
}

function verifyPasswordPbkdf2(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const saltBuf = Buffer.from(parts[1], 'hex');
  const keyBuf = Buffer.from(parts[2], 'hex');
  if (saltBuf.length !== 16 || keyBuf.length !== 32) return false;
  const derivedBuf = crypto.pbkdf2Sync(password, saltBuf, 100000, 32, 'sha256');
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

const ALLOWED_GOOGLE_OAUTH_AUDIENCES = new Set<string>([
  '565352047306-0k28seq38q39qenbnqp5ra0g6tll3kcb.apps.googleusercontent.com',
  'gen-lang-client-0802097517',
]);

async function verifyGoogleCredential(
  accessToken?: string,
  idToken?: string
): Promise<{ email: string; name: string; picture: string | null } | null> {
  if (accessToken && accessToken.length >= 20 && accessToken.length <= 4096) {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          email?: string;
          email_verified?: boolean;
          name?: string;
          picture?: string;
        };
        if (data.email && data.email_verified === true) {
          return {
            email: data.email.trim().toLowerCase(),
            name: (data.name || 'Quản trị viên').trim(),
            picture: typeof data.picture === 'string' ? data.picture : null,
          };
        }
      }
    } catch {
      // Fall back to id_token verification below
    }
  }

  if (idToken && idToken.length >= 40 && idToken.length <= 8192) {
    try {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          email?: string;
          email_verified?: string | boolean;
          aud?: string;
          name?: string;
          picture?: string;
        };
        const isVerified = data.email_verified === true || data.email_verified === 'true';
        const validAud = typeof data.aud === 'string' && ALLOWED_GOOGLE_OAUTH_AUDIENCES.has(data.aud);
        if (data.email && isVerified && validAud) {
          return {
            email: data.email.trim().toLowerCase(),
            name: (data.name || 'Quản trị viên').trim(),
            picture: typeof data.picture === 'string' ? data.picture : null,
          };
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

function generateVietQrSvg(orderCode: string, amount: number): string {
  // Deterministic patterned matrix representing VietQR for orderCode + amount
  const hash = crypto.createHash('sha256').update(`${orderCode}:${amount}`).digest();
  let cells = '';
  const gridSize = 21;
  const cellPx = 8;
  const offset = 26;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const isTopLeft = r < 7 && c < 7;
      const isTopRight = r < 7 && c >= gridSize - 7;
      const isBottomLeft = r >= gridSize - 7 && c < 7;
      if (isTopLeft || isTopRight || isBottomLeft) continue;
      const bitIndex = (r * gridSize + c) % (hash.length * 8);
      const byte = hash[Math.floor(bitIndex / 8)];
      const bit = (byte >> (bitIndex % 8)) & 1;
      if (bit === 1) {
        cells += `<rect x="${offset + c * cellPx}" y="${offset + r * cellPx}" width="${cellPx}" height="${cellPx}" fill="#1E3A5F"/>`;
      }
    }
  }

  const finder = (x: number, y: number) => `
    <rect x="${x}" y="${y}" width="${7 * cellPx}" height="${7 * cellPx}" fill="none" stroke="#1E3A5F" stroke-width="${cellPx}"/>
    <rect x="${x + 2 * cellPx}" y="${y + 2 * cellPx}" width="${3 * cellPx}" height="${3 * cellPx}" fill="#00A63F"/>
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
    <rect width="220" height="220" rx="12" fill="#FFFFFF" stroke="#E5E5E5" stroke-width="2"/>
    ${finder(offset + 0.5 * cellPx, offset + 0.5 * cellPx)}
    ${finder(offset + (gridSize - 6.5) * cellPx, offset + 0.5 * cellPx)}
    ${finder(offset + 0.5 * cellPx, offset + (gridSize - 6.5) * cellPx)}
    ${cells}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface AdminAuthedRequest extends Request {
  adminUser?: AdminUser;
  adminToken?: string;
}

function requireAdminAuth(req: AdminAuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Yêu cầu xác thực quản trị viên (Missing Bearer token).' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = token ? activeAdminSessions.get(token) : undefined;
  if (!token || !session) {
    res.status(401).json({ error: 'Phiên đăng nhập quản trị không hợp lệ hoặc đã hết hạn.' });
    return;
  }
  req.adminUser = session;
  req.adminToken = token;
  next();
}

function requireSuperAdmin(req: AdminAuthedRequest, res: Response, next: NextFunction): void {
  if (!req.adminUser || req.adminUser.role !== 'superadmin') {
    res.status(403).json({ error: 'Chỉ SuperAdmin mới có quyền thực hiện thao tác này.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ==========================================================================
  // 0. R2 MEDIA PREVIEW ROUTE (GET /media/*, /r2/*, /api/r2/assets/*)
  // ==========================================================================
  const handleMediaPreview = (req: Request, res: Response, prefix: string) => {
    let key = '';
    try {
      key = decodeURIComponent(req.path.slice(prefix.length));
    } catch {
      res.status(400).json({ error: 'Invalid media asset key' });
      return;
    }
    if (!key || key.length > 220 || key.startsWith('/') || key.includes('..') || !/^[a-zA-Z0-9._/-]+$/.test(key)) {
      res.status(400).json({ error: 'Invalid media asset key' });
      return;
    }
    const entry = IMAGE_MANIFEST_BY_R2_KEY.get(key);
    if (entry?.haravan_src?.startsWith('https://cdn.hstatic.net/')) {
      res.redirect(302, entry.haravan_src);
      return;
    }
    const homepageEntry = HOMEPAGE_MEDIA_BY_R2_KEY.get(key);
    if (
      homepageEntry?.fallback_src?.startsWith('https://theme.hstatic.net/') ||
      homepageEntry?.fallback_src?.startsWith('https://cdn.hstatic.net/')
    ) {
      res.redirect(302, homepageEntry.fallback_src);
      return;
    }
    res.status(404).json({ error: 'Media asset not found' });
  };

  app.get('/media/*', (req: Request, res: Response) => handleMediaPreview(req, res, '/media/'));
  app.get('/r2/*', (req: Request, res: Response) => handleMediaPreview(req, res, '/r2/'));
  app.get('/api/r2/assets/*', (req: Request, res: Response) =>
    handleMediaPreview(req, res, '/api/r2/assets/')
  );

  // ==========================================================================
  // 1. STOREFRONT API ENDPOINTS
  // ==========================================================================

  // GET /api/homepage-media (Matches Cloudflare Worker D1 site_media route)
  app.get('/api/homepage-media', (_req: Request, res: Response) => {
    res.json({
      worker: 'thucduongphuctho-haravan-main',
      items: HOMEPAGE_MEDIA_LIST,
      media_by_slot: HOMEPAGE_MEDIA_BY_SLOT,
    });
  });

  // GET /api/products (Primary Haravan Catalog Endpoint matching Worker D1 route)
  app.get('/api/products', (req: Request, res: Response) => {
    const collectionParam = typeof req.query.collection === 'string' ? req.query.collection.trim() : '';
    const searchParam = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const activeProducts = products.filter((p) => p.status === 'active');
    const filtered =
      collectionParam || searchParam
        ? filterAndSortProducts(activeProducts, {
            collectionHandle: collectionParam || undefined,
            searchQuery: searchParam || undefined,
            sort: 'featured',
          })
        : activeProducts;

    res.json({
      products: filtered,
      collections,
      total: filtered.length,
    });
  });

  // GET /api/public/theme-state — Deterministic active theme + next switch timestamp
  app.get('/api/public/theme-state', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(computeThemeState(themeSchedulerConfig));
  });

  // GET /api/public/theme-stream — Real-time SSE sync for live theme switches
  app.get('/api/public/theme-stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const initialPayload = JSON.stringify(computeThemeState(themeSchedulerConfig));
    res.write(`retry: 5000\nevent: theme-update\ndata: ${initialPayload}\n\n`);

    themeSseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        themeSseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      themeSseClients.delete(res);
    });
  });

  // GET /api/storefront/home
  app.get('/api/storefront/home', (_req: Request, res: Response) => {
    const activeProducts = products.filter((p) => p.status === 'active');
    const newProducts = activeProducts.filter((p) => p.is_new === 1).slice(0, 10);
    const bestSellers = activeProducts.filter((p) => p.is_best_seller === 1).slice(0, 10);
    const featuredCollections = collections
      .filter((c) => c.is_featured_banner === 1)
      .sort((a, b) => a.sort_order - b.sort_order);

    res.json({
      settings: storeSettings,
      collections,
      featured_banners: featuredCollections,
      new_products: newProducts,
      best_selling_products: bestSellers,
      all_products: activeProducts,
      promotions: promotions.filter((p) => p.is_active === 1),
      articles: articles.filter((a) => a.is_published === 1),
      pages: pages.filter((p) => p.is_published === 1),
    });
  });

  // GET /api/storefront/collections/:handle
  app.get('/api/storefront/collections/:handle', (req: Request, res: Response) => {
    const handle = String(req.params.handle || 'all');
    const vendorParam = typeof req.query.vendor === 'string' ? req.query.vendor : '';
    const priceRangeParam = typeof req.query.price_range === 'string' ? req.query.price_range : '';
    const weightParam = typeof req.query.weight === 'string' ? req.query.weight : '';
    const volumeParam = typeof req.query.volume === 'string' ? req.query.volume : '';
    const sortParam = (typeof req.query.sort === 'string' ? req.query.sort : 'featured') as SortOptionKey;
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.max(1, Math.min(50, parseInt(String(req.query.limit || '12'), 10) || 12));

    const vendors = vendorParam ? vendorParam.split(',').filter(Boolean) : [];
    const priceRanges = priceRangeParam
      ? (priceRangeParam.split(',').filter(Boolean) as PriceRangeKey[])
      : [];
    const weights = weightParam ? weightParam.split(',').filter(Boolean) : [];
    const volumes = volumeParam ? volumeParam.split(',').filter(Boolean) : [];

    const collection =
      collections.find((c) => c.handle === handle) ||
      (handle === 'khuyen-mai' || handle === 'khuyen-mai-30-04-2026'
        ? {
            id: 99,
            title:
              handle === 'khuyen-mai-30-04-2026'
                ? 'Khuyến Mãi 30/04/2026'
                : 'Chương Trình Khuyến Mãi',
            handle,
            description:
              'Tổng hợp các sản phẩm thực dưỡng giảm giá đặc biệt và có chương trình tặng quà kèm theo tại Thực Dưỡng Phúc Thọ.',
            banner_url: storeSettings.hero_slides[2]?.image_url || storeSettings.hero_slides[0]?.image_url,
            parent_id: null,
            sort_order: 0,
            is_featured_banner: 0,
          }
        : {
            id: 0,
            title: 'Tất Cả Sản Phẩm Thực Dưỡng',
            handle: 'all',
            description: 'Toàn bộ sản phẩm thực dưỡng hiện đại chính hãng tại cửa hàng Phúc Thọ.',
            banner_url: storeSettings.hero_slides[0]?.image_url,
            parent_id: null,
            sort_order: 0,
            is_featured_banner: 0,
          });

    const filtered = filterAndSortProducts(products, {
      collectionHandle: handle === 'khuyen-mai-30-04-2026' ? 'khuyen-mai' : handle,
      vendors,
      priceRanges,
      weights,
      volumes,
      sort: sortParam,
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = filtered.slice((page - 1) * limit, page * limit);

    res.json({
      collection,
      products: items,
      pagination: {
        page,
        limit,
        total,
        total_pages: totalPages,
      },
    });
  });

  // GET /api/storefront/products/:handle
  app.get('/api/storefront/products/:handle', (req: Request, res: Response) => {
    const handle = String(req.params.handle || '');
    const product = products.find((p) => p.handle === handle && p.status === 'active');
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const primaryCollection = product.collection_handles[0];
    const related = products
      .filter(
        (p) =>
          p.status === 'active' &&
          p.id !== product.id &&
          (p.collection_handles.includes(primaryCollection) || p.is_best_seller === 1)
      )
      .slice(0, 5);

    const activeGiftPromo = promotions.find(
      (pr) => pr.is_active === 1 && pr.promo_type === 'BUY_X_GET_Y'
    );

    res.json({
      product,
      related_products: related,
      gift_promotion: product.has_gift_promo ? activeGiftPromo || null : null,
    });
  });

  // GET /api/storefront/search?q=
  app.get('/api/storefront/search', (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      res.json({ results: [] });
      return;
    }
    const results = filterAndSortProducts(products, {
      searchQuery: q,
      sort: 'best-selling',
    }).slice(0, 8);
    res.json({ results });
  });

  // ============================================================================
  // UPGRADE PLAN V2 — 5 DETERMINISTIC API ROUTES (ZERO-LLM)
  // ============================================================================

  // 1. GET /api/v2/health-goals — 6 health_goal groups with active SKU counts
  app.get('/api/v2/health-goals', (_req: Request, res: Response) => {
    const goals = getHealthGoalStats(products);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      health_goals: goals,
      total_groups: goals.length,
    });
  });

  // 2. GET /api/v2/products?goal=&diet=&max_prep=&q=&collection= (is_primary DESC)
  app.get('/api/v2/products', (req: Request, res: Response) => {
    const goal =
      typeof req.query.goal === 'string' ? req.query.goal.trim().slice(0, 64) : '';
    const diet =
      typeof req.query.diet === 'string' ? req.query.diet.trim().slice(0, 64) : '';
    const q =
      typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    const collection =
      typeof req.query.collection === 'string' ? req.query.collection.trim().slice(0, 64) : '';
    const rawMaxPrep =
      typeof req.query.max_prep === 'string' ? Number(req.query.max_prep) : NaN;
    const maxPrep =
      Number.isFinite(rawMaxPrep) && rawMaxPrep > 0 && rawMaxPrep <= 180
        ? Math.floor(rawMaxPrep)
        : null;

    const filtered = filterProductsV2(products, {
      goal,
      diet,
      maxPrep,
      q,
      collection,
    });

    res.json({
      products: filtered,
      total: filtered.length,
      filters: { goal: goal || null, diet: diet || null, max_prep: maxPrep, q: q || null },
    });
  });

  // 3. GET /api/v2/products/:slug — Product detail + v2 attributes + 3 Smart Bundle items
  app.get('/api/v2/products/:slug', (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').trim().slice(0, 160);
    if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
      res.status(400).json({ error: 'Đường dẫn sản phẩm không hợp lệ.' });
      return;
    }

    const found = products.find((p) => p.handle === slug && p.status === 'active');
    if (!found) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const enriched = enrichProductV2(found);
    const smartBundle = getSmartBundleForProduct(found, products);

    res.json({
      product: enriched,
      five_no_flags: enriched.v2.five_no_flags,
      prep_steps: enriched.v2.prep_steps,
      yin_yang_nature: enriched.v2.yin_yang_nature,
      yin_yang_note: enriched.v2.yin_yang_note,
      prep_minutes: enriched.v2.prep_minutes,
      diet_tags: enriched.v2.diet_tags,
      clean_ingredients: enriched.v2.clean_ingredients,
      smart_bundle: smartBundle,
    });
  });

  // 4. POST /api/v2/cart/evaluate — Authoritative cart totals + Freeship/Gift progress + 2 small-ticket upsells
  app.post('/api/v2/cart/evaluate', (req: Request, res: Response) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    const verifiedItems: Array<{
      product_id: number;
      variant_id: number;
      price: number;
      quantity: number;
    }> = [];

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') continue;
      const productId = Number(entry.product_id);
      const variantId = Number(entry.variant_id);
      const quantity = Math.min(99, Math.max(1, Math.floor(Number(entry.quantity) || 0)));
      if (!Number.isFinite(productId) || quantity <= 0) continue;

      const prod = products.find((p) => p.id === productId && p.status === 'active');
      if (!prod) continue;
      const variant = prod.variants.find((v) => v.id === variantId) || prod.variants[0];
      if (!variant) continue;

      verifiedItems.push({
        product_id: prod.id,
        variant_id: variant.id,
        price: variant.price,
        quantity,
      });
    }

    const evaluation = evaluateCartV2(verifiedItems, products);
    res.json(evaluation);
  });

  // 5. GET /api/v2/orders/:id/reorder-link — 1-tap reorder URL + 21-30 day reminder schedule (no PII exposed)
  app.get('/api/v2/orders/:id/reorder-link', (req: Request, res: Response) => {
    const rawId = String(req.params.id || '').trim().slice(0, 40);
    if (!rawId || !/^[a-zA-Z0-9_-]+$/.test(rawId)) {
      res.status(400).json({ error: 'Mã đơn hàng không hợp lệ.' });
      return;
    }

    const numericId = Number(rawId);
    const order = orders.find(
      (o) =>
        (Number.isFinite(numericId) && o.id === numericId) ||
        o.order_code.toUpperCase() === rawId.toUpperCase()
    );

    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng để tạo liên kết mua lại.' });
      return;
    }

    const schedule = computeReorderSchedule(order.items, products, order.created_at);
    const restoreItems = order.items
      .filter((item) => !item.is_gift)
      .map((item) => {
        const prod = products.find((p) => p.id === item.product_id);
        const variant =
          prod?.variants.find((v) => v.id === item.variant_id) || prod?.variants[0];
        if (!prod || !variant) return null;
        return {
          product_id: prod.id,
          variant_id: variant.id,
          handle: prod.handle,
          title: prod.title,
          variant_title: variant.title,
          sku: variant.sku,
          price: variant.price,
          compare_at_price: variant.compare_at_price,
          quantity: Math.max(1, item.quantity),
          image_src: resolveProductImageSrc(prod.images[0]),
          weight_grams: variant.weight_grams,
          has_gift_promo: prod.has_gift_promo,
          gift_min_quantity: prod.gift_min_quantity,
          gift_description: prod.gift_description,
        };
      })
      .filter(Boolean);

    res.json({
      order_id: order.id,
      order_code: order.order_code,
      reorder_path: `/?reorder=${encodeURIComponent(order.order_code)}`,
      reorder_cycle_days: schedule.reorder_cycle_days,
      next_reorder_date: schedule.next_reorder_date,
      next_reorder_display: schedule.next_reorder_display,
      recommended_goal_name: schedule.recommended_goal_name,
      items: restoreItems,
      reminder_message: `Chào Quý khách! Đã đến chu kỳ ${schedule.reorder_cycle_days} ngày bổ sung thực dưỡng (${schedule.recommended_goal_name}). Chạm vào link để đặt lại đơn ${order.order_code} chỉ trong 1 bước.`,
    });
  });

  // ============================================================================
  // HEALTH GUIDE 20-ARTICLE BLUEPRINT APIs (Articles, Bidirectional Embeds, Cart Add)
  // ============================================================================

  // GET /api/articles?cluster=&q=
  app.get('/api/articles', (req: Request, res: Response) => {
    const rawCluster = typeof req.query.cluster === 'string' ? Number(req.query.cluster) : NaN;
    const clusterId =
      Number.isInteger(rawCluster) && rawCluster >= 1 && rawCluster <= 4 ? rawCluster : null;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';

    const filtered = filterHealthArticles(healthArticles, { clusterId, q });
    const clusterCounts = HEALTH_CLUSTERS.map((c) => ({
      ...c,
      article_count: healthArticles.filter((a) => a.is_published === 1 && a.cluster_id === c.id)
        .length,
    }));

    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      articles: filtered,
      total: filtered.length,
      clusters: clusterCounts,
    });
  });

  // GET /api/articles/by-product/:handle — Bidirectional reverse lookup for /products/:handle
  app.get('/api/articles/by-product/:handle', (req: Request, res: Response) => {
    const handle = String(req.params.handle || '').trim().slice(0, 160);
    if (!handle || !/^[a-zA-Z0-9_-]+$/.test(handle)) {
      res.status(400).json({ error: 'Đường dẫn sản phẩm không hợp lệ.' });
      return;
    }

    const matches = getRelatedArticlesForProductHandle(healthArticles, handle, 3);
    res.json({
      product_handle: handle,
      articles: matches.map((m) => ({
        id: m.article.id,
        slug: m.article.slug,
        title: m.article.title,
        meta_description: m.article.meta_description,
        cluster_id: m.article.cluster_id,
        cluster_name: m.article.cluster_name,
        cover_image_url: m.article.cover_image_url,
        cover_image_alt: m.article.cover_image_alt,
        reading_minutes: m.article.reading_minutes,
        custom_badge: m.custom_badge || null,
        embed_position: m.embed_position,
      })),
    });
  });

  // GET /api/articles/:slug — Full scientific article + live embedded products + related articles
  app.get('/api/articles/:slug', (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').trim().slice(0, 180);
    if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
      res.status(400).json({ error: 'Đường dẫn bài viết không hợp lệ.' });
      return;
    }

    const article = findHealthArticleBySlug(healthArticles, slug);
    if (!article) {
      res.status(404).json({ error: 'Không tìm thấy bài viết sức khỏe.' });
      return;
    }

    const allHandles = new Set<string>([
      ...extractEmbeddedHandlesFromMarkdown(article.content_markdown),
      ...article.product_links.map((l) => l.product_handle),
      ...article.combo_cta.product_handles,
    ]);
    const embeddedProducts = products.filter(
      (p) => p.status === 'active' && allHandles.has(p.handle)
    );
    const relatedArticles = getRelatedHealthArticles(healthArticles, article, 3);

    res.json({
      article,
      embedded_products: embeddedProducts,
      related_articles: relatedArticles,
    });
  });

  // POST /api/cart/add — Authoritative 1-click Add-to-Cart validation for embedded article cards
  app.post('/api/cart/add', (req: Request, res: Response) => {
    const rawHandle = typeof req.body?.handle === 'string' ? req.body.handle.trim() : '';
    const productId = Number(req.body?.product_id);
    const variantId = Number(req.body?.variant_id);
    const quantity = Math.min(99, Math.max(1, Math.floor(Number(req.body?.quantity) || 1)));

    const product = products.find(
      (p) =>
        p.status === 'active' &&
        ((Number.isFinite(productId) && p.id === productId) ||
          (rawHandle && p.handle === rawHandle))
    );
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm để thêm vào giỏ.' });
      return;
    }

    const variant =
      product.variants.find((v) => Number.isFinite(variantId) && v.id === variantId) ||
      product.variants[0];
    if (!variant) {
      res.status(400).json({ error: 'Sản phẩm chưa có quy cách hợp lệ.' });
      return;
    }

    res.json({
      ok: true,
      item: {
        product_id: product.id,
        variant_id: variant.id,
        handle: product.handle,
        title: product.title,
        variant_title: variant.title,
        sku: variant.sku,
        price: variant.price,
        compare_at_price: variant.compare_at_price,
        quantity,
        image_src: resolveProductImageSrc(product.images[0]),
        weight_grams: variant.weight_grams,
        has_gift_promo: product.has_gift_promo,
        gift_min_quantity: product.gift_min_quantity,
        gift_description: product.gift_description,
      },
    });
  });

  // POST /api/storefront/cart/validate-promo
  app.post('/api/storefront/cart/validate-promo', (req: Request, res: Response) => {
    const { product_id, quantity, subtotal, province_code, promo_code } = req.body || {};

    if (product_id !== undefined) {
      const product = products.find((p) => p.id === Number(product_id));
      if (!product) {
        res.status(404).json({ error: 'Sản phẩm không tồn tại.' });
        return;
      }
      const check = validateProductPromoRequirement(product, Number(quantity) || 1);
      res.json(check);
      return;
    }

    // Order-level coupon check
    const codeStr = typeof promo_code === 'string' ? promo_code.trim().toUpperCase() : '';
    const promo = codeStr
      ? promotions.find((p) => p.code && p.code.toUpperCase() === codeStr) || null
      : null;

    if (codeStr && !promo) {
      res.status(400).json({ error: `Mã khuyến mãi "${codeStr}" không tồn tại.` });
      return;
    }

    const totals = calculateOrderTotals({
      subtotal: Number(subtotal) || 0,
      provinceCode: String(province_code || '79'),
      promo,
    });

    res.json({
      ...totals,
      promotion: promo,
    });
  });

  // POST /api/storefront/orders
  app.post('/api/storefront/orders', (req: Request, res: Response) => {
    const {
      customer_name,
      customer_phone,
      customer_email,
      shipping_address,
      payment_method,
      promo_code,
      customer_note,
      items,
    } = req.body || {};

    if (!customer_name || typeof customer_name !== 'string' || !customer_name.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập họ và tên người nhận.' });
      return;
    }
    if (!customer_phone || typeof customer_phone !== 'string' || !/^[0-9+.\-\s]{9,15}$/.test(customer_phone.trim())) {
      res.status(400).json({ error: 'Vui lòng nhập số điện thoại hợp lệ (9-15 chữ số).' });
      return;
    }
    if (
      !shipping_address ||
      !shipping_address.province_code ||
      !shipping_address.district_code ||
      !shipping_address.ward_code ||
      !shipping_address.street_address?.trim()
    ) {
      res.status(400).json({
        error: 'Vui lòng chọn đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã và địa chỉ số nhà, tên đường.',
      });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Giỏ hàng đang trống, không thể tạo đơn hàng.' });
      return;
    }

    // Verify stock and build order items
    let subtotal = 0;
    const orderItems: OrderItem[] = [];
    const nextOrderId = orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1;

    for (let i = 0; i < items.length; i++) {
      const reqItem = items[i];
      const product = products.find((p) => p.id === Number(reqItem.product_id));
      const variant = product?.variants.find((v) => v.id === Number(reqItem.variant_id)) || product?.variants[0];
      const qty = Math.max(1, Number(reqItem.quantity) || 1);

      if (!product || !variant) {
        res.status(400).json({ error: 'Một sản phẩm trong giỏ hàng không còn tồn tại.' });
        return;
      }

      if (variant.inventory_policy === 'deny' && variant.inventory_quantity < qty) {
        res.status(400).json({
          error: `Sản phẩm "${product.title}" chỉ còn ${variant.inventory_quantity} sản phẩm trong kho.`,
        });
        return;
      }

      subtotal += variant.price * qty;
      orderItems.push({
        id: Date.now() + i,
        order_id: nextOrderId,
        product_id: product.id,
        variant_id: variant.id,
        title_snapshot: product.title,
        variant_title_snapshot: variant.title,
        sku_snapshot: variant.sku,
        unit_price: variant.price,
        quantity: qty,
        is_gift: 0,
        image_src: resolveProductImageSrc(product.images[0]),
      });

      // If eligible for gift promotion, append gift line item automatically
      if (product.has_gift_promo && qty >= (product.gift_min_quantity || 2)) {
        orderItems.push({
          id: Date.now() + 100 + i,
          order_id: nextOrderId,
          product_id: 10,
          variant_id: 110,
          title_snapshot: '[Quà tặng] Cháo Gạo Lứt Rong Biển - Ly 45gr',
          variant_title_snapshot: 'Quà tặng khuyến mãi',
          sku_snapshot: 'GIFT-PT-CGL-45G',
          unit_price: 0,
          quantity: 1,
          is_gift: 1,
        });
      }
    }

    // Decrement inventory atomically after validation
    for (const item of orderItems) {
      if (item.is_gift) continue;
      const p = products.find((prod) => prod.id === item.product_id);
      const v = p?.variants.find((vr) => vr.id === item.variant_id);
      if (v) {
        v.inventory_quantity = Math.max(0, v.inventory_quantity - item.quantity);
      }
    }

    const codeStr = typeof promo_code === 'string' ? promo_code.trim().toUpperCase() : '';
    const promo = codeStr
      ? promotions.find((p) => p.code && p.code.toUpperCase() === codeStr) || null
      : null;

    const calc = calculateOrderTotals({
      subtotal,
      provinceCode: String(shipping_address.province_code),
      promo,
    });

    if (promo && !calc.promoError) {
      promo.usage_count += 1;
    }

    const orderCode = `PT2026${String(nextOrderId).padStart(4, '0')}`;
    const validPayment: PaymentMethod =
      payment_method === 'BANK_TRANSFER_VIETQR' ? 'BANK_TRANSFER_VIETQR' : 'COD';

    const newOrder: Order = {
      id: nextOrderId,
      order_code: orderCode,
      customer_id: null,
      customer_name: customer_name.trim(),
      customer_phone: customer_phone.trim(),
      customer_email: typeof customer_email === 'string' ? customer_email.trim() : '',
      shipping_address_json: JSON.stringify(shipping_address),
      shipping_address,
      subtotal_price: calc.subtotal,
      discount_amount: calc.discountAmount,
      shipping_fee: calc.shippingFee,
      total_price: calc.totalPrice,
      payment_method: validPayment,
      financial_status: 'pending',
      fulfillment_status: 'unfulfilled',
      shipping_carrier: null,
      tracking_code: null,
      promo_code: calc.appliedPromoCode,
      customer_note: typeof customer_note === 'string' ? customer_note.trim() : null,
      admin_note: null,
      created_at: new Date().toISOString(),
      items: orderItems,
    };

    if (validPayment === 'BANK_TRANSFER_VIETQR') {
      newOrder.vietqr_info = {
        bank_id: 'VCB',
        bank_name: 'Vietcombank - CN TP. Hồ Chí Minh',
        account_no: '0071008899668',
        account_name: 'HO KINH DOANH CUA HANG PHUC THO',
        amount: calc.totalPrice,
        transfer_content: `${orderCode} ${customer_phone.trim()}`,
        qr_svg_data_uri: generateVietQrSvg(orderCode, calc.totalPrice),
      };
    }

    orders.unshift(newOrder);
    res.status(201).json({ order: newOrder });
  });

  // POST /api/storefront/leads
  app.post('/api/storefront/leads', (req: Request, res: Response) => {
    const { lead_type, full_name, email, phone, message, interests } = req.body || {};

    if (lead_type === 'NEWSLETTER') {
      if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
        return;
      }
    } else if (lead_type === 'CONTACT_MESSAGE') {
      if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập họ và tên của bạn.' });
        return;
      }
      if (!phone || typeof phone !== 'string' || !phone.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập số điện thoại liên hệ.' });
        return;
      }
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập nội dung lời nhắn.' });
        return;
      }
    } else {
      res.status(400).json({ error: 'Loại thông tin liên hệ không hợp lệ.' });
      return;
    }

    const newLead: Lead = {
      id: leads.length > 0 ? Math.max(...leads.map((l) => l.id)) + 1 : 1,
      lead_type,
      full_name: typeof full_name === 'string' ? full_name.trim() : null,
      email: typeof email === 'string' ? email.trim() : null,
      phone: typeof phone === 'string' ? phone.trim() : null,
      message: typeof message === 'string' ? message.trim() : null,
      interests_json: Array.isArray(interests) ? JSON.stringify(interests) : null,
      created_at: new Date().toISOString(),
    };

    leads.unshift(newLead);
    res.status(201).json({ lead: newLead });
  });

  // ==========================================================================
  // 2. CUSTOMER AUTH ENDPOINTS
  // ==========================================================================

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { full_name, email, phone, password } = req.body || {};
    if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập họ và tên.' });
      return;
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Vui lòng nhập email hợp lệ.' });
      return;
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (customers.some((c) => c.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'Email này đã được đăng ký tài khoản.' });
      return;
    }

    const nextId = customers.length > 0 ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
    const customer: Customer = {
      id: nextId,
      email: normalizedEmail,
      phone: typeof phone === 'string' ? phone.trim() : '',
      full_name: full_name.trim(),
      accepts_marketing: 1,
      orders_count: 0,
      total_spent: 0,
      created_at: new Date().toISOString(),
    };

    customers.push(customer);
    customerPasswordHashes.set(nextId, hashPasswordScrypt(password));
    const token = crypto.randomBytes(24).toString('hex');
    activeCustomerTokens.set(token, nextId);

    res.status(201).json({ customer, token });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body || {};
    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
      return;
    }

    const customer = customers.find((c) => c.email.toLowerCase() === email.trim().toLowerCase());
    if (!customer) {
      res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
      return;
    }

    const storedHash = customerPasswordHashes.get(customer.id);
    if (storedHash && !verifyPasswordScrypt(password, storedHash)) {
      res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    activeCustomerTokens.set(token, customer.id);
    res.json({ customer, token });
  });

  app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email đã đăng ký.' });
      return;
    }
    res.json({
      message: `Hướng dẫn khôi phục mật khẩu đã được gửi tới ${email.trim()}. Quý khách cũng có thể liên hệ Hotline 0767.518.592 để được hỗ trợ ngay.`,
    });
  });

  // ==========================================================================
  // 3. HARAVAN ADMIN PORTAL AUTH & RBAC MANAGEMENT ENDPOINTS
  // ==========================================================================

  app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
    res.json({
      configured: true,
      uses_env_passcode: false,
      google_enabled: true,
      superadmin_email: SUPERADMIN_EMAIL,
      methods: ['password', 'google'],
    });
  });

  app.post('/api/admin/auth/google', async (req: Request, res: Response) => {
    const { access_token, id_token } = req.body || {};
    const accessToken = typeof access_token === 'string' ? access_token.trim() : '';
    const idToken = typeof id_token === 'string' ? id_token.trim() : '';
    if (!accessToken && !idToken) {
      res.status(400).json({ error: 'Thiếu mã xác thực Google.' });
      return;
    }

    const googleProfile = await verifyGoogleCredential(accessToken, idToken);
    if (!googleProfile) {
      res.status(401).json({ error: 'Không thể xác thực tài khoản Google. Vui lòng đăng nhập lại.' });
      return;
    }

    const matched = adminUsers.find((u) => (u.email || '').toLowerCase() === googleProfile.email);
    if (!matched) {
      res.status(403).json({
        error: `Tài khoản Google (${googleProfile.email}) không có quyền đăng nhập quản trị.`,
      });
      return;
    }

    if (matched.is_active !== 1) {
      res.status(403).json({ error: 'Tài khoản quản trị này đang bị tạm khóa.' });
      return;
    }

    matched.last_login_at = new Date().toISOString();
    if (googleProfile.picture) {
      matched.avatar_url = googleProfile.picture;
    }

    const sessionUser = sanitizeAdminUser(matched);
    const token = crypto.randomBytes(32).toString('hex');
    activeAdminSessions.set(token, sessionUser);
    res.json({ token, admin: sessionUser });
  });

  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    const { identifier, password } = req.body || {};
    const rawIdentifier = typeof identifier === 'string' ? identifier.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!rawIdentifier || !rawPassword) {
      res.status(400).json({ error: 'Vui lòng nhập Email hoặc Số điện thoại và Mật khẩu.' });
      return;
    }

    const normalizedEmail = rawIdentifier.toLowerCase();
    const normalizedPhone = normalizeVnPhone(rawIdentifier);

    const matched = adminUsers.find((u) => {
      if ((u.email || '').toLowerCase() === normalizedEmail) return true;
      if (u.phone && normalizedPhone && normalizeVnPhone(u.phone) === normalizedPhone) {
        return true;
      }
      return false;
    });

    if (!matched) {
      res.status(401).json({ error: 'Email/Số điện thoại hoặc mật khẩu không chính xác.' });
      return;
    }

    if (matched.is_active !== 1) {
      res.status(403).json({ error: 'Tài khoản quản trị này đang bị tạm khóa.' });
      return;
    }

    if (matched.auth_method === 'google') {
      res.status(403).json({
        error:
          'Tài khoản này đăng nhập qua Google Mail. Vui lòng nhấn "Đăng nhập bằng Google".',
      });
      return;
    }

    if (!matched.password_hash || !verifyPasswordPbkdf2(rawPassword, matched.password_hash)) {
      res.status(401).json({ error: 'Email/Số điện thoại hoặc mật khẩu không chính xác.' });
      return;
    }

    matched.last_login_at = new Date().toISOString();
    const sessionUser = sanitizeAdminUser(matched);
    const token = crypto.randomBytes(32).toString('hex');
    activeAdminSessions.set(token, sessionUser);
    res.json({ token, admin: sessionUser });
  });

  app.get('/api/admin/auth/me', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    res.json({ admin: req.adminUser });
  });

  app.post('/api/admin/auth/logout', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    if (req.adminToken) {
      activeAdminSessions.delete(req.adminToken);
    }
    res.json({ ok: true });
  });

  // SuperAdmin-only Admin Account Management
  app.get('/api/admin/users', requireAdminAuth, requireSuperAdmin, (_req: Request, res: Response) => {
    res.json({ users: adminUsers.map(sanitizeAdminUser) });
  });

  app.post('/api/admin/users', requireAdminAuth, requireSuperAdmin, (req: Request, res: Response) => {
    const { full_name, email, phone, password } = req.body || {};
    const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = normalizeVnPhone(phone);
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanName) {
      res.status(400).json({ error: 'Vui lòng nhập họ tên quản trị viên.' });
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
      return;
    }
    if (rawPassword.length < 8) {
      res.status(400).json({ error: 'Mật khẩu tài khoản quản trị phải có ít nhất 8 ký tự.' });
      return;
    }
    if (
      adminUsers.some(
        (u) =>
          u.email.toLowerCase() === cleanEmail ||
          (cleanPhone && u.phone && normalizeVnPhone(u.phone) === cleanPhone)
      )
    ) {
      res.status(409).json({ error: 'Email hoặc số điện thoại này đã được sử dụng.' });
      return;
    }

    const nextId = adminUsers.length > 0 ? Math.max(...adminUsers.map((u) => u.id)) + 1 : 1;
    const newRecord: AdminUserRecord = {
      id: nextId,
      full_name: cleanName,
      role: 'admin',
      role_label: getRoleLabel('admin'),
      email: cleanEmail,
      phone: cleanPhone || null,
      auth_method: 'password',
      password_hash: hashPasswordPbkdf2(rawPassword),
      is_active: 1,
      avatar_url: null,
      created_at: new Date().toISOString(),
      last_login_at: null,
    };
    adminUsers.push(newRecord);
    res.status(201).json({ user: sanitizeAdminUser(newRecord) });
  });

  app.patch('/api/admin/users/:id', requireAdminAuth, requireSuperAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const target = adminUsers.find((u) => u.id === id);
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản quản trị.' });
      return;
    }
    const { full_name, phone, password, is_active } = req.body || {};
    if (target.role === 'superadmin' && is_active === false) {
      res.status(400).json({ error: 'Không thể khóa tài khoản SuperAdmin.' });
      return;
    }
    if (typeof full_name === 'string' && full_name.trim()) {
      target.full_name = full_name.trim();
    }
    if (phone !== undefined) {
      target.phone = normalizeVnPhone(phone) || null;
    }
    if (is_active !== undefined) {
      target.is_active = is_active ? 1 : 0;
    }
    if (typeof password === 'string' && password.length > 0) {
      if (target.auth_method === 'google') {
        res.status(400).json({ error: 'Tài khoản đăng nhập Google không sử dụng mật khẩu nội bộ.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 8 ký tự.' });
        return;
      }
      target.password_hash = hashPasswordPbkdf2(password);
    }
    res.json({ user: sanitizeAdminUser(target) });
  });

  app.delete('/api/admin/users/:id', requireAdminAuth, requireSuperAdmin, (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = adminUsers.findIndex((u) => u.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản quản trị.' });
      return;
    }
    if (adminUsers[idx].role === 'superadmin' || adminUsers[idx].id === req.adminUser?.id) {
      res.status(400).json({ error: 'Không thể xóa tài khoản SuperAdmin.' });
      return;
    }
    adminUsers.splice(idx, 1);
    res.json({ deleted_id: id });
  });

  // Protected Admin Routes
  app.get('/api/admin/products', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ products });
  });

  app.post('/api/admin/products', requireAdminAuth, (req: Request, res: Response) => {
    const {
      title,
      vendor,
      price,
      compare_at_price,
      sku,
      weight_grams,
      inventory_quantity,
      collection_handle,
      has_gift_promo,
      is_new,
      is_best_seller,
      body_html,
    } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên sản phẩm.' });
      return;
    }
    const numericPrice = Math.max(0, Math.round(Number(price) || 0));
    if (numericPrice <= 0) {
      res.status(400).json({ error: 'Giá bán sản phẩm phải lớn hơn 0₫.' });
      return;
    }

    const nextId = products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    const slug =
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') + `-${nextId}`;

    const weightVal = Math.max(0, Math.round(Number(weight_grams) || 500));
    const weightLabel = weightVal >= 1000 ? `${Math.round(weightVal / 1000)}kg` : `${weightVal}gr`;

    const newProduct: Product = {
      id: nextId,
      title: title.trim(),
      handle: slug,
      body_html:
        typeof body_html === 'string' && body_html.trim()
          ? body_html
          : `<p>${title.trim()} chính hãng tại Thực Dưỡng Hiện Đại Phúc Thọ.</p>`,
      vendor: typeof vendor === 'string' && vendor.trim() ? vendor.trim() : 'Phúc Thọ',
      product_type: 'Thực Phẩm Thực Dưỡng',
      tags: `thuc-duong,${weightLabel}`,
      has_gift_promo: has_gift_promo ? 1 : 0,
      gift_min_quantity: 2,
      is_new: is_new !== undefined ? (is_new ? 1 : 0) : 1,
      is_best_seller: is_best_seller ? 1 : 0,
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      collection_handles: [
        typeof collection_handle === 'string' && collection_handle
          ? collection_handle
          : 'gao-sach-huu-co',
      ],
      variants: [
        {
          id: nextId * 100 + 1,
          product_id: nextId,
          title: weightLabel,
          sku: typeof sku === 'string' && sku.trim() ? sku.trim() : `PT-SKU-${nextId}`,
          price: numericPrice,
          compare_at_price:
            compare_at_price && Number(compare_at_price) > numericPrice
              ? Math.round(Number(compare_at_price))
              : null,
          weight_grams: weightVal,
          volume_ml: 0,
          option1_label: 'Khối lượng',
          option1_value: weightLabel,
          inventory_quantity: Math.max(0, Math.round(Number(inventory_quantity) ?? 30)),
          inventory_policy: 'deny',
          position: 1,
        },
      ],
      images: [
        {
          id: nextId * 1000 + 1,
          product_id: nextId,
          variant_id: nextId * 100 + 1,
          src: makeProductSvgDataUri({
            bgTop: '#00A63F',
            bgBottom: '#14532D',
            accent: '#1E3A5F',
            badge: 'THỰC DƯỠNG SẠCH',
            brand: (typeof vendor === 'string' && vendor.trim() ? vendor : 'PHÚC THỌ').toUpperCase(),
            nameLine1: title.trim().slice(0, 18).toUpperCase(),
            nameLine2: weightLabel.toUpperCase(),
            weightText: `KHỐI LƯỢNG: ${weightLabel.toUpperCase()}`,
            packStyle: 'pouch',
          }),
          alt: title.trim(),
          position: 1,
        },
      ],
    };

    products.unshift(newProduct);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const product = products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const {
      title,
      vendor,
      price,
      compare_at_price,
      inventory_quantity,
      has_gift_promo,
      is_new,
      is_best_seller,
      status,
    } = req.body || {};

    if (typeof title === 'string' && title.trim()) product.title = title.trim();
    if (typeof vendor === 'string' && vendor.trim()) product.vendor = vendor.trim();
    if (has_gift_promo !== undefined) product.has_gift_promo = has_gift_promo ? 1 : 0;
    if (is_new !== undefined) product.is_new = is_new ? 1 : 0;
    if (is_best_seller !== undefined) product.is_best_seller = is_best_seller ? 1 : 0;
    if (status === 'active' || status === 'draft' || status === 'archived') {
      product.status = status;
    }

    if (product.variants[0]) {
      if (price !== undefined && Number(price) > 0) {
        product.variants[0].price = Math.round(Number(price));
      }
      if (compare_at_price !== undefined) {
        const cmp = Number(compare_at_price);
        product.variants[0].compare_at_price =
          cmp > product.variants[0].price ? Math.round(cmp) : null;
      }
      if (inventory_quantity !== undefined) {
        product.variants[0].inventory_quantity = Math.max(0, Math.round(Number(inventory_quantity)));
      }
    }

    product.updated_at = new Date().toISOString();
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }
    products.splice(idx, 1);
    res.json({ deleted_id: id });
  });

  // Admin Orders
  app.get('/api/admin/orders', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ orders });
  });

  app.patch('/api/admin/orders/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const order = orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }

    const {
      financial_status,
      fulfillment_status,
      shipping_carrier,
      tracking_code,
      admin_note,
    } = req.body || {};

    if (financial_status) order.financial_status = financial_status as FinancialStatus;
    if (fulfillment_status) order.fulfillment_status = fulfillment_status as FulfillmentStatus;
    if (shipping_carrier !== undefined) {
      order.shipping_carrier = (shipping_carrier || null) as ShippingCarrier | null;
    }
    if (tracking_code !== undefined) {
      order.tracking_code = tracking_code ? String(tracking_code).trim() : null;
    }
    if (admin_note !== undefined) {
      order.admin_note = admin_note ? String(admin_note).trim() : null;
    }

    res.json({ order });
  });

  // Admin Promotions
  app.get('/api/admin/promotions', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ promotions });
  });

  app.post('/api/admin/promotions', requireAdminAuth, (req: Request, res: Response) => {
    const { name, code, promo_type, min_order_amount, min_quantity, discount_value } = req.body || {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên chương trình khuyến mãi.' });
      return;
    }
    const nextId = promotions.length > 0 ? Math.max(...promotions.map((p) => p.id)) + 1 : 1;
    const newPromo: Promotion = {
      id: nextId,
      name: name.trim(),
      code: typeof code === 'string' && code.trim() ? code.trim().toUpperCase() : null,
      promo_type: promo_type || 'PERCENT',
      min_order_amount: Math.max(0, Math.round(Number(min_order_amount) || 0)),
      min_quantity: Math.max(1, Math.round(Number(min_quantity) || 1)),
      discount_value: Math.max(0, Math.round(Number(discount_value) || 0)),
      gift_variant_id: null,
      starts_at: new Date().toISOString(),
      ends_at: '2026-12-31T23:59:59Z',
      usage_limit: 500,
      usage_count: 0,
      is_active: 1,
    };
    promotions.unshift(newPromo);
    res.status(201).json({ promotion: newPromo });
  });

  app.put('/api/admin/promotions/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const promo = promotions.find((p) => p.id === id);
    if (!promo) {
      res.status(404).json({ error: 'Không tìm thấy chương trình khuyến mãi.' });
      return;
    }
    if (req.body.is_active !== undefined) {
      promo.is_active = req.body.is_active ? 1 : 0;
    }
    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      promo.name = req.body.name.trim();
    }
    res.json({ promotion: promo });
  });

  // Admin Leads & Settings
  app.get('/api/admin/leads', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ leads });
  });

  app.get('/api/admin/settings', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ settings: storeSettings });
  });

  app.put('/api/admin/settings', requireAdminAuth, (req: Request, res: Response) => {
    const { topbar_text, hotlines, address, email, zalo_url, messenger_url } = req.body || {};
    if (typeof topbar_text === 'string' && topbar_text.trim()) {
      storeSettings.topbar_text = topbar_text.trim();
    }
    if (typeof hotlines === 'string' && hotlines.trim()) {
      storeSettings.hotlines = hotlines.trim();
    }
    if (typeof address === 'string' && address.trim()) {
      storeSettings.address = address.trim();
    }
    if (typeof email === 'string' && email.trim()) {
      storeSettings.email = email.trim();
    }
    if (typeof zalo_url === 'string' && zalo_url.trim()) {
      storeSettings.zalo_url = zalo_url.trim();
    }
    if (typeof messenger_url === 'string' && messenger_url.trim()) {
      storeSettings.messenger_url = messenger_url.trim();
    }
    res.json({ settings: storeSettings });
  });

  // Admin Dynamic Theme Scheduler (Protected by requireAdminAuth)
  app.get('/api/admin/theme-config', requireAdminAuth, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      config: themeSchedulerConfig,
      state: computeThemeState(themeSchedulerConfig),
    });
  });

  app.put('/api/admin/theme-config', requireAdminAuth, (req: Request, res: Response) => {
    const validation = validateAndNormalizeThemeConfig(req.body, themeSchedulerConfig);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    themeSchedulerConfig = validation.config;
    const liveState = computeThemeState(themeSchedulerConfig);
    broadcastThemeState();
    res.json({
      config: themeSchedulerConfig,
      state: liveState,
    });
  });

  // Admin Cloudflare Infrastructure & Live D1 SQL Export (SuperAdmin only)
  // POST /api/admin/articles/import — Bulk upsert Health Guide articles & article_products
  app.post('/api/admin/articles/import', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    const incoming = Array.isArray(req.body?.articles) ? req.body.articles : [];
    if (incoming.length === 0 || incoming.length > 50) {
      res.status(400).json({ error: 'Danh sách bài viết import phải có từ 1 đến 50 bài.' });
      return;
    }

    let importedCount = 0;
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object' || typeof raw.slug !== 'string' || typeof raw.title !== 'string') {
        continue;
      }
      const cleanSlug = raw.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!cleanSlug) continue;
      const idx = healthArticles.findIndex((a) => a.slug === cleanSlug);
      const base = idx >= 0 ? healthArticles[idx] : HEALTH_ARTICLES_20[0];
      const nextRecord: HealthArticleRecord = {
        ...base,
        id: idx >= 0 ? healthArticles[idx].id : healthArticles.length + 1,
        slug: cleanSlug,
        title: String(raw.title).trim().slice(0, 240),
        meta_title: String(raw.meta_title || raw.title).trim().slice(0, 240),
        meta_description: String(raw.meta_description || base.meta_description).trim().slice(0, 320),
        primary_keyword: String(raw.primary_keyword || base.primary_keyword).trim().slice(0, 120),
        cluster_id: ([1, 2, 3, 4].includes(Number(raw.cluster_id)) ? Number(raw.cluster_id) : 1) as 1 | 2 | 3 | 4,
        cluster_name: String(raw.cluster_name || base.cluster_name).trim(),
        cover_image_r2_key: String(raw.cover_image_r2_key || base.cover_image_r2_key).trim(),
        cover_image_alt: String(raw.cover_image_alt || raw.title).trim(),
        content_markdown: String(raw.content_markdown || base.content_markdown),
        medical_disclaimer: String(raw.medical_disclaimer || base.medical_disclaimer),
        reading_minutes: Math.max(1, Math.min(30, Number(raw.reading_minutes) || 5)),
        is_published: raw.is_published === 0 ? 0 : 1,
      };
      if (idx >= 0) {
        healthArticles[idx] = nextRecord;
      } else {
        healthArticles.push(nextRecord);
      }
      importedCount += 1;
    }

    articles = healthArticles.filter((a) => a.is_published === 1).map(toLegacyArticle);
    res.json({ ok: true, imported_count: importedCount, total_articles: healthArticles.length });
  });

  app.get('/api/admin/cloudflare/blueprint', requireAdminAuth, requireSuperAdmin, (_req: Request, res: Response) => {
    const escSql = (val: string | null | undefined) =>
      val === null || val === undefined ? 'NULL' : `'${String(val).replace(/'/g, "''")}'`;

    const productInserts = products
      .map(
        (p) =>
          `INSERT OR REPLACE INTO products (id, title, handle, vendor, product_type, tags, has_gift_promo, gift_min_quantity, is_new, is_best_seller, status) VALUES (${p.id}, ${escSql(p.title)}, ${escSql(p.handle)}, ${escSql(p.vendor)}, ${escSql(p.product_type)}, ${escSql(p.tags)}, ${p.has_gift_promo}, ${p.gift_min_quantity || 2}, ${p.is_new}, ${p.is_best_seller}, ${escSql(p.status)});`
      )
      .join('\n');

    const orderInserts = orders
      .map(
        (o) =>
          `INSERT OR REPLACE INTO orders (id, order_code, customer_name, customer_phone, customer_email, shipping_address_json, subtotal_price, discount_amount, shipping_fee, total_price, payment_method, financial_status, fulfillment_status, shipping_carrier, tracking_code, promo_code) VALUES (${o.id}, ${escSql(o.order_code)}, ${escSql(o.customer_name)}, ${escSql(o.customer_phone)}, ${escSql(o.customer_email)}, ${escSql(o.shipping_address_json)}, ${o.subtotal_price}, ${o.discount_amount}, ${o.shipping_fee}, ${o.total_price}, ${escSql(o.payment_method)}, ${escSql(o.financial_status)}, ${escSql(o.fulfillment_status)}, ${escSql(o.shipping_carrier)}, ${escSql(o.tracking_code)}, ${escSql(o.promo_code)});`
      )
      .join('\n');

    const liveSqlDump = `-- Live D1 SQL Snapshot for thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)\n-- Generated at ${new Date().toISOString()}\n\n${productInserts}\n\n${orderInserts}`;

    res.json({
      project_dir: './thucduongphuctho_haravan_main',
      worker_name: 'thucduongphuctho-haravan-main',
      d1: {
        binding: 'DB',
        database_name: 'thucduongphuctho-haravanbackup-db',
        database_id: '41721ef3-7398-4204-9ada-43ee8e3bc049',
        tables_count: 15,
      },
      kv: {
        binding: 'KV',
        namespace_name: 'thucduongphuctho-haravanbackup-kv',
        id: '3e7553792d064b7ea305ba7991d91cfd',
      },
      r2: {
        binding: 'R2',
        bucket_name: 'thucduongphuctho-haravanbackup-r2',
      },
      live_sql_dump: liveSqlDump,
    });
  });

  // ==========================================================================
  // 4. VITE DEV MIDDLEWARE OR PRODUCTION STATIC ASSETS
  // ==========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Haravan Backend & Storefront server running on http://localhost:${PORT}`);
  });
}

startServer();
