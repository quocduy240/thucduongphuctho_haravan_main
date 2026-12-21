import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { normalizeShippingAddressInput } from './src/utils/address/shippingAddress';
import { vnCurrentDirectory } from './src/utils/address/vnCurrentDirectory';
import {
  INITIAL_STORE_SETTINGS,
  INITIAL_PROMOTIONS,
  INITIAL_ARTICLES,
  INITIAL_PAGES,
  INITIAL_ORDERS,
  INITIAL_LEADS,
  INITIAL_CUSTOMERS,
  INITIAL_REVIEWS,
  INITIAL_INVENTORY_LOGS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PRODUCT_COMBOS,
  makeProductSvgDataUri,
} from './src/data/mockDb';
import {
  CATALOG_COLLECTIONS,
  CATALOG_PRODUCTS,
  IMAGE_MANIFEST,
  resolveProductImageSrc,
  getFallbackAssetPathForMediaKey,
} from './src/data/catalog';
import {
  HOMEPAGE_MEDIA_LIST,
  HOMEPAGE_MEDIA_BY_SLOT,
  applyHomepageMedia,
  type HomepageMediaItem,
} from './src/data/homepageMedia';
import {
  SUPERADMIN_EMAIL,
  normalizeVnPhone,
  getRoleLabel,
  sanitizeAdminUser,
  canAccessAdminModule,
  isFullPrivilegedRole,
  type AdminModuleKey,
  type AdminUserRecord,
} from './src/data/adminUsers';
import { INITIAL_ADMIN_USERS } from './src/server-only/adminSeeds';
import {
  canAdminResetTargetPassword,
  validateAdminPasswordChange,
  validateAdminResetPassword,
} from './src/utils/adminPassword';
import { isVerifiedPurchase } from './src/utils/reviewVerification';
import {
  checkRateLimit,
  createMemoryRateLimitStore,
  formatRateLimitMessage,
} from './src/utils/rateLimit';
import { validateTrackingSettings } from './src/utils/analytics';
import { getEffectiveCartRewards, validateCartRewards } from './src/utils/cartRewards';
import { resolveLegacyProductRedirect } from './src/utils/legacyRedirects';
import {
  filterAndSortProducts,
  validateProductPromoRequirement,
  calculateOrderTotals,
  formatProductTitle,
  type PriceRangeKey,
  type SortOptionKey,
} from './src/utils/commerceRules';
import {
  buildVietQrInfo,
  normalizeBankConfig,
  MACROBIOTIC_PLACEHOLDER_SVG,
  slugifyVietnamese,
  buildAdminAnalyticsOverview,
  VALID_ADMIN_ROLES,
} from './src/utils/vietqr';
import {
  validateOrderOpsSettings,
} from './src/utils/orderOps';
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
import { registerPosWmsKiotVietExpressRoutes } from './src/routes/posWmsExpressRoutes';
import { registerOmniExpressRoutes } from './src/omni/expressRoutes';
import {
  CANONICAL_ORIGIN,
  buildArticleJsonLd,
  buildProductJsonLd,
  buildSitemapXml,
  injectSeoIntoHtml,
  stripHtml,
  type EdgeSeoPayload,
  type SitemapEntry,
} from './src/seo/edgeSeo';
import {
  computeWeakEtag,
  isEtagMatch,
  SECURITY_HEADERS,
} from './src/utils/httpCache';
import type {
  Product,
  ProductVariant,
  ProductImage,
  ProductCombo,
  ProductReview,
  Collection,
  Promotion,
  Article,
  StaticPage,
  StoreSettings,
  Order,
  OrderItem,
  Lead,
  LeadStatus,
  Customer,
  AdminUser,
  AdminRole,
  AdminAuditLog,
  InventoryLog,
  InventoryReason,
  PaymentMethod,
  FinancialStatus,
  FulfillmentStatus,
  ShippingCarrier,
} from './src/types/commerce';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// In-Memory Deterministic Phúc Thọ Enterprise Relational Store (Dev Runtime)
// ============================================================================
let homepageMediaItems: HomepageMediaItem[] = structuredClone(HOMEPAGE_MEDIA_LIST);
const initialHydrated = applyHomepageMedia(
  structuredClone(INITIAL_STORE_SETTINGS),
  structuredClone(CATALOG_COLLECTIONS),
  homepageMediaItems
);
let storeSettings: StoreSettings = initialHydrated.settings;
let collections: Collection[] = initialHydrated.collections;
let products: Product[] = structuredClone(CATALOG_PRODUCTS);
let promotions: Promotion[] = structuredClone(INITIAL_PROMOTIONS);
let articles: Article[] = HEALTH_ARTICLES_20.map(toLegacyArticle);
let healthArticles: HealthArticleRecord[] = structuredClone(HEALTH_ARTICLES_20);
let pages: StaticPage[] = structuredClone(INITIAL_PAGES);
let orders: Order[] = structuredClone(INITIAL_ORDERS);
let leads: Lead[] = structuredClone(INITIAL_LEADS).map((l) => ({
  ...l,
  status: l.status || 'new',
  admin_note: l.admin_note || '',
}));
let customers: Customer[] = structuredClone(INITIAL_CUSTOMERS);
let reviews: ProductReview[] = structuredClone(INITIAL_REVIEWS);
let inventoryLogs: InventoryLog[] = structuredClone(INITIAL_INVENTORY_LOGS);
let auditLogs: AdminAuditLog[] = structuredClone(INITIAL_AUDIT_LOGS);
let productCombos: ProductCombo[] = structuredClone(INITIAL_PRODUCT_COMBOS);
let adminUsers: AdminUserRecord[] = structuredClone(INITIAL_ADMIN_USERS);
let themeSchedulerConfig: ThemeSchedulerConfig = structuredClone(INITIAL_THEME_SCHEDULER_CONFIG);
const themeSseClients = new Set<Response>();
const uploadedMediaStore = new Map<string, { contentType: string; data: Buffer }>();

const ALLOWED_IMAGE_MIME_TO_EXT = new Map<string, string>([
  ['image/webp', 'webp'],
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/avif', 'avif'],
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function recordAudit(
  admin: AdminUser | undefined,
  action: string,
  entityType: string,
  entityId: string | number | null,
  summary: string
): void {
  const nextId = auditLogs.length > 0 ? Math.max(...auditLogs.map((l) => l.id)) + 1 : 1;
  auditLogs.unshift({
    id: nextId,
    admin_email: admin?.email || 'system@thucduongphuctho.net',
    admin_name: admin?.full_name || 'System',
    action,
    entity_type: entityType,
    entity_id: entityId !== null && entityId !== undefined ? String(entityId) : null,
    payload_summary: summary.slice(0, 400),
    created_at: new Date().toISOString(),
  });
  if (auditLogs.length > 500) auditLogs.length = 500;
}

function appendInventoryLog(entry: Omit<InventoryLog, 'id' | 'created_at'>): InventoryLog {
  const nextId = inventoryLogs.length > 0 ? Math.max(...inventoryLogs.map((l) => l.id)) + 1 : 1;
  const created: InventoryLog = {
    ...entry,
    id: nextId,
    created_at: new Date().toISOString(),
  };
  inventoryLogs.unshift(created);
  return created;
}

function restockOrderItemsIfNeeded(order: Order, adminEmail: string | null, reasonNote?: string): boolean {
  if (order.restocked_at) return false;
  for (const item of order.items || []) {
    if (item.is_gift) continue;
    const prod = products.find((p) => p.id === item.product_id);
    const variant = prod?.variants.find((v) => v.id === item.variant_id);
    if (!variant) continue;
    const before = variant.inventory_quantity;
    const after = before + Math.max(1, item.quantity);
    variant.inventory_quantity = after;
    appendInventoryLog({
      variant_id: variant.id,
      sku: variant.sku,
      product_title: prod?.title || item.title_snapshot,
      variant_title: variant.title,
      delta_quantity: after - before,
      quantity_before: before,
      quantity_after: after,
      reason: 'ORDER_CANCELLED_RESTOCK',
      reference_order_code: order.order_code,
      note: reasonNote || `Hoàn kho tự động từ đơn ${order.order_code}`,
      admin_email: adminEmail,
    });
  }
  order.restocked_at = new Date().toISOString();
  return true;
}

function syncCustomerOrderStats(order: Order): void {
  const normPhone = normalizeVnPhone(order.customer_phone);
  const normEmail = (order.customer_email || '').trim().toLowerCase();
  let customer = customers.find(
    (c) =>
      (order.customer_id && c.id === order.customer_id) ||
      (normPhone && normalizeVnPhone(c.phone) === normPhone) ||
      (normEmail && c.email.toLowerCase() === normEmail)
  );
  if (!customer) {
    const nextId = customers.length > 0 ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
    customer = {
      id: nextId,
      email: normEmail || `${normPhone || 'khach'}@khachhang.thucduongphuctho.net`,
      phone: order.customer_phone,
      full_name: order.customer_name,
      accepts_marketing: 1,
      orders_count: 0,
      total_spent: 0,
      created_at: new Date().toISOString(),
    };
    customers.unshift(customer);
  }
  const customerOrders = orders.filter(
    (o) =>
      o.financial_status !== 'cancelled' &&
      ((normPhone && normalizeVnPhone(o.customer_phone) === normPhone) ||
        (normEmail && (o.customer_email || '').toLowerCase() === normEmail))
  );
  customer.orders_count = customerOrders.length;
  customer.total_spent = customerOrders.reduce((s, o) => s + (Number(o.total_price) || 0), 0);
}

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

const ADMIN_SESSION_COOKIE_NAME = 'pt_admin_session';

function extractAdminTokenFromReq(req: Request): string | null {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token && token.length >= 32) return token;
  }
  const cookieHeader = req.headers.cookie || '';
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    if (part.slice(0, idx).trim() === ADMIN_SESSION_COOKIE_NAME) {
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      if (val && val.length >= 32) return val;
    }
  }
  return null;
}

function setAdminSessionCookieExpress(req: Request, res: Response, token: string, maxAgeSeconds: number): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function requireAdminAuth(req: AdminAuthedRequest, res: Response, next: NextFunction): void {
  const token = extractAdminTokenFromReq(req);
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
  if (!req.adminUser || !isFullPrivilegedRole(req.adminUser.role)) {
    res.status(403).json({ error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền thực hiện thao tác này.' });
    return;
  }
  next();
}

function requireModuleAccess(moduleKey: AdminModuleKey) {
  return (req: AdminAuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser || !canAccessAdminModule(req.adminUser.role, moduleKey)) {
      res.status(403).json({ error: 'Tài khoản của bạn không có quyền truy cập phân hệ này.' });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use((_req: Request, res: Response, next: NextFunction) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(k, v);
    }
    next();
  });
  app.use(express.json({ limit: '6mb' }));
  app.use(
    '/api/admin/r2-upload',
    express.raw({ type: ['image/webp', 'image/png', 'image/jpeg', 'image/avif'], limit: '5mb' })
  );

  const sendCachedPayload = (
    req: Request,
    res: Response,
    body: string,
    opts: { contentType?: string; cacheControl: string }
  ) => {
    const etag = computeWeakEtag(body);
    res.setHeader('Content-Type', opts.contentType || 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', opts.cacheControl);
    res.setHeader('ETag', etag);
    if (isEtagMatch(req.headers['if-none-match'] as string | undefined, etag)) {
      res.status(304).end();
      return;
    }
    res.status(200).send(body);
  };

  // Wired once POS/WMS batch routes are registered below
  let getNearestExpiryMap: (variantIds: number[]) => Map<number, string | null> = () => new Map();

  // ==========================================================================
  // 0. R2 MEDIA SERVING ROUTE (GET /media/*, /r2/*, /api/r2/assets/*)
  //    Serves uploaded assets -> local public/src assets -> optional R2_PUBLIC_URL
  //    -> deterministic macrobiotic category photography -> SVG placeholder
  // ==========================================================================
  const inferMimeByExt = (filePath: string): string => {
    const low = filePath.toLowerCase();
    if (low.endsWith('.webp')) return 'image/webp';
    if (low.endsWith('.png')) return 'image/png';
    if (low.endsWith('.jpg') || low.endsWith('.jpeg')) return 'image/jpeg';
    if (low.endsWith('.avif')) return 'image/avif';
    if (low.endsWith('.svg')) return 'image/svg+xml; charset=utf-8';
    return 'application/octet-stream';
  };

  const tryReadLocalSafe = (baseDir: string, relKey: string): { data: Buffer; contentType: string } | null => {
    const resolvedBase = path.resolve(__dirname, baseDir);
    const candidate = path.resolve(resolvedBase, relKey);
    if (!candidate.startsWith(resolvedBase + path.sep)) return null;
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { data: fs.readFileSync(candidate), contentType: inferMimeByExt(candidate) };
      }
    } catch {
      // ignore fs error
    }
    return null;
  };

  const handleMediaPreview = async (req: Request, res: Response, prefix: string) => {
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

    if (key === 'defaults/product-placeholder.svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Media-Source', 'placeholder-svg');
      res.send(MACROBIOTIC_PLACEHOLDER_SVG);
      return;
    }

    // 1. In-memory uploaded R2 preview store
    const uploaded = uploadedMediaStore.get(key);
    if (uploaded) {
      res.setHeader('Content-Type', uploaded.contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Media-Source', 'local-upload');
      res.send(uploaded.data);
      return;
    }

    // 2. Local static files in public/ or src/assets/
    const localPublic =
      tryReadLocalSafe('public', key) ||
      tryReadLocalSafe('public/media', key) ||
      tryReadLocalSafe('src/assets', key);
    if (localPublic) {
      res.setHeader('Content-Type', localPublic.contentType);
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
      res.setHeader('X-Media-Source', 'local-file');
      res.send(localPublic.data);
      return;
    }

    // 3. Optional R2_PUBLIC_URL upstream fetch (when developer configures Cloudflare R2 public URL in .env)
    const r2PublicBase = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    if (r2PublicBase) {
      try {
        const upstreamRes = await fetch(`${r2PublicBase}/${key}`);
        const ct = (upstreamRes.headers.get('content-type') || '').toLowerCase();
        if (upstreamRes.ok && ct.startsWith('image/') && !ct.includes('svg')) {
          const arrBuf = await upstreamRes.arrayBuffer();
          const buf = Buffer.from(arrBuf);
          uploadedMediaStore.set(key, { contentType: ct, data: buf });
          res.setHeader('Content-Type', ct);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.setHeader('X-Media-Source', 'r2-public-url');
          res.send(buf);
          return;
        }
      } catch {
        // fallback cleanly
      }
    }

    // 4. Deterministic thematic macrobiotic photography fallback from local assets
    const fallbackAssetPath = getFallbackAssetPathForMediaKey(key);
    if (fallbackAssetPath) {
      const localFallback = fallbackAssetPath.startsWith('/src/assets/')
        ? tryReadLocalSafe('src/assets', fallbackAssetPath.slice('/src/assets/'.length))
        : tryReadLocalSafe('public', fallbackAssetPath.replace(/^\/+/, ''));
      if (localFallback) {
        res.setHeader('Content-Type', localFallback.contentType);
        res.setHeader('Cache-Control', 'public, max-age=60, must-revalidate');
        res.setHeader('X-Media-Source', 'local-category-fallback');
        res.send(localFallback.data);
        return;
      }
    }

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, must-revalidate');
    res.setHeader('X-Media-Source', 'placeholder-svg');
    res.send(MACROBIOTIC_PLACEHOLDER_SVG);
  };

  app.get('/media/*', (req: Request, res: Response) => {
    void handleMediaPreview(req, res, '/media/');
  });
  app.get('/r2/*', (req: Request, res: Response) => {
    void handleMediaPreview(req, res, '/r2/');
  });
  app.get('/api/r2/assets/*', (req: Request, res: Response) => {
    void handleMediaPreview(req, res, '/api/r2/assets/');
  });

  // ==========================================================================
  // 1. STOREFRONT API ENDPOINTS
  // ==========================================================================

  // GET /api/homepage-media
  app.get('/api/homepage-media', (req: Request, res: Response) => {
    const bySlot = Object.fromEntries(homepageMediaItems.map((i) => [i.slot, i]));
    sendCachedPayload(
      req,
      res,
      JSON.stringify({
        worker: 'thucduongphuctho-commerce',
        items: homepageMediaItems,
        media_by_slot: bySlot,
      }),
      { cacheControl: 'public, max-age=60, stale-while-revalidate=300' }
    );
  });

  // GET /api/products (Primary Phúc Thọ Catalog Endpoint)
  app.get('/api/products', (req: Request, res: Response) => {
    const collectionParam = typeof req.query.collection === 'string' ? req.query.collection.trim() : '';
    const searchParam = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const hasFilters = Boolean(collectionParam || searchParam);
    const activeProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const filtered = hasFilters
      ? filterAndSortProducts(activeProducts, {
          collectionHandle: collectionParam || undefined,
          searchQuery: searchParam || undefined,
          sort: 'featured',
        })
      : activeProducts;

    sendCachedPayload(
      req,
      res,
      JSON.stringify({
        products: filtered,
        collections: collections.filter((c) => c.is_active !== 0 && c.is_public !== 0),
        total: filtered.length,
      }),
      {
        cacheControl: hasFilters
          ? 'public, max-age=30, stale-while-revalidate=120'
          : 'public, max-age=60, stale-while-revalidate=300',
      }
    );
  });

  // GET /api/public/theme-state — Deterministic active theme + next switch timestamp
  app.get('/api/public/theme-state', (req: Request, res: Response) => {
    sendCachedPayload(req, res, JSON.stringify(computeThemeState(themeSchedulerConfig)), {
      cacheControl: 'public, max-age=300, stale-while-revalidate=600',
    });
  });

  // GET /api/public/theme-stream — Legacy SSE endpoint with 1h retry backoff
  app.get('/api/public/theme-stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const initialPayload = JSON.stringify(computeThemeState(themeSchedulerConfig));
    res.write(`retry: 3600000\nevent: theme-update\ndata: ${initialPayload}\n\n`);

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
  app.get('/api/storefront/home', (req: Request, res: Response) => {
    const activeProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const slimProductRef = (p: Product): Product => ({ ...p, body_html: '' });
    const newProducts = activeProducts
      .filter((p) => p.is_new === 1)
      .slice(0, 10)
      .map(slimProductRef);
    const bestSellers = activeProducts
      .filter((p) => p.is_best_seller === 1)
      .slice(0, 10)
      .map(slimProductRef);
    const featuredCollections = collections
      .filter((c) => c.is_featured_banner === 1)
      .sort((a, b) => a.sort_order - b.sort_order);

    sendCachedPayload(
      req,
      res,
      JSON.stringify({
        settings: storeSettings,
        collections,
        homepage_media: homepageMediaItems,
        featured_banners: featuredCollections,
        new_products: newProducts,
        best_selling_products: bestSellers,
        all_products: activeProducts,
        promotions: promotions.filter((p) => p.is_active === 1),
        articles: articles
          .filter((a) => a.is_published === 1)
          .map((a) => ({ ...a, body_html: '' })),
        pages: pages.filter((p) => p.is_published === 1),
      }),
      { cacheControl: 'public, max-age=60, stale-while-revalidate=300' }
    );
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
      (handle === 'khuyen-mai'
        ? {
            id: 99,
            title: 'Chương Trình Khuyến Mãi',
            handle,
            description:
              'Tổng hợp các sản phẩm thực dưỡng giảm giá đặc biệt và có chương trình tặng quà kèm theo tại Thực Dưỡng Phúc Thọ.',
            banner_url: storeSettings.hero_slides[2]?.image_url || storeSettings.hero_slides[0]?.image_url,
            parent_id: null,
            sort_order: 0,
            is_featured_banner: 0,
            allowed_filters_json: JSON.stringify(['vendor', 'price', 'weight', 'health_need']),
            is_active: 1,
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
            allowed_filters_json: JSON.stringify(['vendor', 'price', 'weight', 'volume', 'health_need']),
            is_active: 1,
          });

    const publicProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const filtered = filterAndSortProducts(publicProducts, {
      collectionHandle: handle,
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
    const product = products.find(
      (p) => p.handle === handle && p.status === 'active' && p.is_public !== 0
    );
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const primaryCollection = product.collection_handles[0];
    const related = products
      .filter(
        (p) =>
          p.status === 'active' &&
          p.is_public !== 0 &&
          p.id !== product.id &&
          (p.collection_handles.includes(primaryCollection) || p.is_best_seller === 1)
      )
      .slice(0, 5);

    const activeGiftPromo = promotions.find(
      (pr) => pr.is_active === 1 && pr.promo_type === 'BUY_X_GET_Y'
    );

    const companions = productCombos
      .filter((c) => c.product_id === product.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        ...c,
        companion_product: products.find(
          (p) => p.id === c.companion_product_id && p.status === 'active' && p.is_public !== 0
        ),
      }))
      .filter((c) => Boolean(c.companion_product));

    const approvedReviews = reviews
      .filter((r) => r.product_id === product.id && r.is_approved === 1)
      .sort((a, b) => b.is_pinned - a.is_pinned || b.id - a.id);

    const expMap = getNearestExpiryMap(product.variants.map((v) => v.id));
    const productWithExpiry = {
      ...product,
      variants: product.variants.map((v) => ({
        ...v,
        nearest_expiry_date: expMap.get(v.id) ?? null,
      })),
    };

    res.json({
      product: {
        ...productWithExpiry,
        companions,
        reviews: approvedReviews,
      },
      related_products: related,
      gift_promotion: product.has_gift_promo ? activeGiftPromo || null : null,
      companions,
      reviews: approvedReviews,
    });
  });

  // GET /api/storefront/search?q=
  app.get('/api/storefront/search', (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      res.json({ results: [] });
      return;
    }
    const publicProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const results = filterAndSortProducts(publicProducts, {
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
    const publicProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const goals = getHealthGoalStats(publicProducts);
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

    const publicProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const filtered = filterProductsV2(publicProducts, {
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

    const publicProducts = products.filter((p) => p.status === 'active' && p.is_public !== 0);
    const found = publicProducts.find((p) => p.handle === slug);
    if (!found) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const expMap = getNearestExpiryMap(found.variants.map((v) => v.id));
    const foundWithExpiry = {
      ...found,
      variants: found.variants.map((v) => ({
        ...v,
        nearest_expiry_date: expMap.get(v.id) ?? null,
      })),
    };
    const enriched = enrichProductV2(foundWithExpiry);
    const smartBundle = getSmartBundleForProduct(foundWithExpiry, publicProducts);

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

    const evaluation = evaluateCartV2(verifiedItems, products, storeSettings);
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
      Number.isInteger(rawCluster) && rawCluster >= 1 && rawCluster <= 12 ? rawCluster : null;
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
      freeshipThreshold: storeSettings.freeship_threshold,
      cartRewards: getEffectiveCartRewards(storeSettings),
    });

    res.json({
      ...totals,
      promotion: promo,
    });
  });

  const expressRateLimitStore = createMemoryRateLimitStore();

  function getExpressClientIp(req: Request): string {
    const cfIp = req.header('cf-connecting-ip');
    if (cfIp && cfIp.trim()) return cfIp.trim().slice(0, 64);
    const xff = req.header('x-forwarded-for');
    if (xff && xff.trim()) {
      const first = xff.split(',')[0]?.trim();
      if (first) return first.slice(0, 64);
    }
    return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
  }

  async function enforceExpressRateLimit(
    res: Response,
    key: string,
    max: number,
    windowSec: number
  ): Promise<boolean> {
    const result = await checkRateLimit(expressRateLimitStore, { key, max, windowSec });
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
      res.status(429).json({ error: formatRateLimitMessage(result.retryAfterSec) });
      return false;
    }
    return true;
  }

  // POST /api/storefront/orders
  app.post('/api/storefront/orders', async (req: Request, res: Response) => {
    if (!(await enforceExpressRateLimit(res, `rl:order:ip:${getExpressClientIp(req)}`, 10, 600))) {
      return;
    }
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
    const addressCheck = normalizeShippingAddressInput(shipping_address, vnCurrentDirectory, {
      recipientName: customer_name.trim(),
      phone: customer_phone.trim(),
    });
    if (!addressCheck.ok) {
      res.status(400).json({ error: addressCheck.error });
      return;
    }
    const normalizedAddress = addressCheck.value;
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

    // Decrement inventory atomically after validation & log WMS entry
    const orderCode = `PT2026${String(nextOrderId).padStart(4, '0')}`;
    for (const item of orderItems) {
      if (item.is_gift) continue;
      const p = products.find((prod) => prod.id === item.product_id);
      const v = p?.variants.find((vr) => vr.id === item.variant_id);
      if (v) {
        const before = v.inventory_quantity;
        const after = Math.max(0, before - item.quantity);
        v.inventory_quantity = after;
        appendInventoryLog({
          variant_id: v.id,
          sku: v.sku,
          product_title: p?.title || item.title_snapshot,
          variant_title: v.title,
          delta_quantity: after - before,
          quantity_before: before,
          quantity_after: after,
          reason: 'ORDER_DEDUCT',
          reference_order_code: orderCode,
          note: `Trừ kho tự động khi đặt đơn ${orderCode}`,
          admin_email: null,
        });
      }
    }

    const codeStr = typeof promo_code === 'string' ? promo_code.trim().toUpperCase() : '';
    const promo = codeStr
      ? promotions.find((p) => p.code && p.code.toUpperCase() === codeStr) || null
      : null;

    const calc = calculateOrderTotals({
      subtotal,
      provinceCode: normalizedAddress.province_code,
      promo,
      freeshipThreshold: storeSettings.freeship_threshold,
      cartRewards: getEffectiveCartRewards(storeSettings),
    });
    const rewardsJson =
      calc.unlockedRewards && calc.unlockedRewards.length > 0
        ? JSON.stringify(calc.unlockedRewards)
        : null;

    if (promo && !calc.promoError) {
      promo.usage_count += 1;
    }

    const validPayment: PaymentMethod =
      payment_method === 'BANK_TRANSFER_VIETQR' ? 'BANK_TRANSFER_VIETQR' : 'COD';

    const newOrder: Order = {
      id: nextOrderId,
      order_code: orderCode,
      customer_id: null,
      customer_name: customer_name.trim(),
      customer_phone: customer_phone.trim(),
      customer_email: typeof customer_email === 'string' ? customer_email.trim() : '',
      shipping_address_json: JSON.stringify(normalizedAddress),
      shipping_address: normalizedAddress,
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
      cancelled_reason: '',
      restocked_at: null,
      payment_verified_at: null,
      rewards_json: rewardsJson,
      created_at: new Date().toISOString(),
      items: orderItems,
    };

    if (validPayment === 'BANK_TRANSFER_VIETQR') {
      newOrder.vietqr_info = buildVietQrInfo({
        orderCode,
        customerPhone: customer_phone.trim(),
        amount: calc.totalPrice,
        bankConfig: storeSettings.bank_config,
        qrSvgDataUri: generateVietQrSvg(orderCode, calc.totalPrice),
      });
    }

    orders.unshift(newOrder);
    syncCustomerOrderStats(newOrder);
    res.status(201).json({ order: newOrder });
  });

  // GET /api/storefront/orders/lookup?code=&phone= (Requires matching BOTH code & phone)
  app.get('/api/storefront/orders/lookup', async (req: Request, res: Response) => {
    if (!(await enforceExpressRateLimit(res, `rl:lookup:ip:${getExpressClientIp(req)}`, 20, 600))) {
      return;
    }
    const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    const phone = normalizeVnPhone(typeof req.query.phone === 'string' ? req.query.phone : '');
    if (!code || !phone || phone.length < 9) {
      res.status(400).json({
        error: 'Vui lòng nhập đầy đủ Mã đơn hàng (VD: PT20260001) và Số điện thoại đặt hàng.',
      });
      return;
    }

    const found = orders.find(
      (o) =>
        o.order_code.toUpperCase() === code &&
        normalizeVnPhone(o.customer_phone) === phone
    );

    if (!found) {
      res.status(404).json({
        error: 'Không tìm thấy đơn hàng khớp với Mã đơn và Số điện thoại đã nhập.',
      });
      return;
    }

    const maskedName =
      found.customer_name.length > 4
        ? `${found.customer_name.slice(0, 2)}***${found.customer_name.slice(-2)}`
        : found.customer_name;

    res.json({
      order: {
        order_code: found.order_code,
        customer_name_masked: maskedName,
        subtotal_price: found.subtotal_price,
        discount_amount: found.discount_amount,
        shipping_fee: found.shipping_fee,
        total_price: found.total_price,
        payment_method: found.payment_method,
        financial_status: found.financial_status,
        fulfillment_status: found.fulfillment_status,
        shipping_carrier: found.shipping_carrier,
        tracking_code: found.tracking_code,
        created_at: found.created_at,
        items: found.items,
        vietqr_info:
          found.payment_method === 'BANK_TRANSFER_VIETQR' && found.financial_status === 'pending'
            ? buildVietQrInfo({
                orderCode: found.order_code,
                customerPhone: found.customer_phone,
                amount: found.total_price,
                bankConfig: storeSettings.bank_config,
                qrSvgDataUri: generateVietQrSvg(found.order_code, found.total_price),
              })
            : undefined,
      },
    });
  });

  // GET /api/storefront/reviews?scope=store|product|all&product_id=&page=1&limit=12
  app.get('/api/storefront/reviews', (req: Request, res: Response) => {
    const rawScope = String(req.query.scope || 'all').toLowerCase();
    const scope = rawScope === 'store' || rawScope === 'product' ? rawScope : 'all';
    const prodIdParam = Number(req.query.product_id || 0);
    const page = Math.max(1, Math.floor(Number(req.query.page || 1)));
    const limit = Math.min(24, Math.max(1, Math.floor(Number(req.query.limit || 12))));

    const filtered = reviews
      .filter((r) => {
        if (r.is_approved !== 1 || r.review_type !== 'REVIEW') return false;
        if (scope === 'store') return r.product_id === 0;
        if (scope === 'product' && Number.isFinite(prodIdParam) && prodIdParam > 0) {
          return r.product_id === prodIdParam;
        }
        return true;
      })
      .sort((a, b) => (b.is_pinned - a.is_pinned) || (b.id - a.id));

    const count = filtered.length;
    const average =
      count > 0
        ? Number((filtered.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / count).toFixed(2))
        : 0;
    const verifiedCount = filtered.filter((r) => r.is_verified_buyer === 1).length;

    const offset = (page - 1) * limit;
    const slice = filtered.slice(offset, offset + limit + 1);
    const hasMore = slice.length > limit;
    const pageRows = (hasMore ? slice.slice(0, limit) : slice).map((r) => {
      const prod = r.product_id > 0 ? products.find((p) => p.id === r.product_id) : undefined;
      return {
        id: r.id,
        product_id: r.product_id,
        product_title: r.product_title || prod?.title,
        product_handle: r.product_handle || prod?.handle,
        author_name: r.author_name,
        rating: r.rating,
        title: r.title ?? null,
        content: r.content,
        review_type: r.review_type,
        is_verified_buyer: r.is_verified_buyer,
        is_approved: r.is_approved,
        is_pinned: r.is_pinned,
        source: r.source || 'website',
        author_location: r.author_location ?? null,
        admin_reply: r.admin_reply ?? null,
        replied_at: r.replied_at ?? null,
        created_at: r.created_at,
      };
    });

    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      reviews: pageRows,
      summary: {
        count,
        average,
        verified_count: verifiedCount,
      },
      page,
      has_more: hasMore,
    });
  });

  // POST /api/storefront/reviews (Submit Customer Review or Q&A — pending moderation)
  app.post('/api/storefront/reviews', async (req: Request, res: Response) => {
    if (!(await enforceExpressRateLimit(res, `rl:review:ip:${getExpressClientIp(req)}`, 5, 3600))) {
      return;
    }
    const b = req.body || {};
    const rawAuthor = String(b.author_name ?? b.customer_name ?? '').trim();
    const rawContent = String(b.content ?? b.comment ?? '').trim();
    const prodId = b.product_id === undefined ? 0 : Number(b.product_id);
    if (!Number.isFinite(prodId) || prodId < 0) {
      res.status(400).json({ error: 'Mã sản phẩm không hợp lệ.' });
      return;
    }
    const prod = prodId > 0 ? products.find((p) => p.id === prodId) : undefined;
    if (prodId > 0 && !prod) {
      res.status(404).json({ error: 'Sản phẩm không tồn tại.' });
      return;
    }
    if (!rawAuthor) {
      res.status(400).json({ error: 'Vui lòng nhập họ tên của bạn.' });
      return;
    }
    if (rawContent.length < 6) {
      res.status(400).json({ error: 'Nội dung đánh giá hoặc câu hỏi cần tối thiểu 6 ký tự.' });
      return;
    }

    const cleanPhone = normalizeVnPhone(b.author_phone ?? b.customer_phone);
    const cleanOrderCode = String(b.order_code || '').trim().toUpperCase().slice(0, 64);
    const cleanLocation = String(b.author_location || '').trim().slice(0, 80) || null;
    const matchedOrder =
      cleanOrderCode && cleanPhone
        ? orders.find((o) => o.order_code.toUpperCase() === cleanOrderCode)
        : undefined;
    const isVerifiedBuyer = isVerifiedPurchase({
      order: matchedOrder,
      phone: cleanPhone,
      productId: prodId,
    })
      ? 1
      : 0;

    const nextId = reviews.length > 0 ? Math.max(...reviews.map((r) => r.id)) + 1 : 1;
    const created: ProductReview = {
      id: nextId,
      product_id: prodId,
      product_title: prod?.title,
      product_handle: prod?.handle,
      author_name: rawAuthor.slice(0, 80),
      author_phone: cleanPhone || null,
      author_location: cleanLocation,
      order_code: cleanOrderCode || null,
      source: 'website',
      rating: Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5))),
      title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 140) : null,
      content: rawContent.slice(0, 1200),
      review_type: b.review_type === 'QA' || b.is_question ? 'QA' : 'REVIEW',
      is_verified_buyer: isVerifiedBuyer,
      is_approved: 0,
      is_pinned: 0,
      admin_reply: null,
      replied_at: null,
      created_at: new Date().toISOString(),
    };

    reviews.unshift(created);
    res.status(201).json({
      review: {
        id: created.id,
        product_id: created.product_id,
        product_title: created.product_title,
        product_handle: created.product_handle,
        author_name: created.author_name,
        author_location: created.author_location,
        rating: created.rating,
        content: created.content,
        review_type: created.review_type,
        is_verified_buyer: created.is_verified_buyer,
        is_approved: 0,
        is_pinned: 0,
        source: 'website',
        created_at: created.created_at,
      },
      message: 'Cảm ơn Quý khách! Nội dung đã được ghi nhận và sẽ hiển thị sau khi Phúc Thọ duyệt.',
    });
  });

  // POST /api/storefront/leads
  app.post('/api/storefront/leads', async (req: Request, res: Response) => {
    if (!(await enforceExpressRateLimit(res, `rl:lead:ip:${getExpressClientIp(req)}`, 10, 3600))) {
      return;
    }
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
      status: 'new',
      admin_note: '',
      created_at: new Date().toISOString(),
    };

    leads.unshift(newLead);
    res.status(201).json({ lead: newLead });
  });

  // GET /api/customer/orders — Authenticated customer order history
  app.get('/api/customer/orders', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản khách hàng.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const customerId = activeCustomerTokens.get(token);
    if (!customerId) {
      res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn.' });
      return;
    }
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }
    const normPhone = normalizeVnPhone(customer.phone);
    const normEmail = customer.email.toLowerCase();
    const myOrders = orders.filter(
      (o) =>
        o.customer_id === customer.id ||
        (normPhone && normalizeVnPhone(o.customer_phone) === normPhone) ||
        (normEmail && (o.customer_email || '').toLowerCase() === normEmail)
    );
    res.json({ customer, orders: myOrders });
  });

  // ==========================================================================
  // 2. CUSTOMER AUTH ENDPOINTS
  // ==========================================================================

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    if (!(await enforceExpressRateLimit(res, `rl:register:ip:${getExpressClientIp(req)}`, 5, 3600))) {
      return;
    }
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

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    if (!(await enforceExpressRateLimit(res, `rl:login:ip:${getExpressClientIp(req)}`, 10, 900))) {
      return;
    }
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
      message:
        'Hiện hệ thống chưa gửi email tự động. Quý khách vui lòng nhắn Zalo hoặc gọi Hotline 0767.518.592 kèm SĐT đặt hàng để cửa hàng cấp lại mật khẩu trong 5 phút.',
      zalo_url: storeSettings.zalo_url || 'https://zalo.me/0767518592',
    });
  });

  // ==========================================================================
  // 3. PHÚC THỌ ADMIN PORTAL AUTH & RBAC MANAGEMENT ENDPOINTS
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
    setAdminSessionCookieExpress(req, res, token, 43200);
    res.json({ token, admin: sessionUser });
  });

  app.post('/api/admin/auth/login', async (req: Request, res: Response) => {
    if (
      !(await enforceExpressRateLimit(
        res,
        `rl:adminlogin:ip:${getExpressClientIp(req)}`,
        5,
        900
      ))
    ) {
      return;
    }

    const { identifier, password } = req.body || {};
    const rawIdentifier = typeof identifier === 'string' ? identifier.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!rawIdentifier || !rawPassword) {
      res.status(400).json({ error: 'Vui lòng nhập Email hoặc Số điện thoại và Mật khẩu.' });
      return;
    }

    if (
      !(await enforceExpressRateLimit(
        res,
        `rl:adminlogin:id:${rawIdentifier.toLowerCase().slice(0, 80)}`,
        5,
        900
      ))
    ) {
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

    if (matched.auth_method === 'google' && !matched.password_hash) {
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
    setAdminSessionCookieExpress(req, res, token, 43200);
    res.json({ token, admin: sessionUser });
  });

  app.get('/api/omni/session-status', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const token = extractAdminTokenFromReq(req);
    const session = token ? activeAdminSessions.get(token) || null : null;
    res.json({ authenticated: Boolean(session), admin: session });
  });

  app.get('/api/admin/auth/me', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    const live = adminUsers.find((u) => u.id === req.adminUser?.id);
    res.json({ admin: live ? sanitizeAdminUser(live) : req.adminUser });
  });

  app.get('/api/admin/me', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    const live = adminUsers.find((u) => u.id === req.adminUser?.id);
    res.json({ admin: live ? sanitizeAdminUser(live) : req.adminUser });
  });

  app.post(
    '/api/admin/auth/change-password',
    requireAdminAuth,
    async (req: AdminAuthedRequest, res: Response) => {
      const currentAdmin = req.adminUser!;
      if (
        !(await enforceExpressRateLimit(
          res,
          `rl:adminchgpw:${currentAdmin.id}:${getExpressClientIp(req)}`,
          5,
          900
        ))
      ) {
        return;
      }

      const { current_password, new_password, confirm_password } = req.body || {};
      const record = adminUsers.find((u) => u.id === currentAdmin.id);
      if (!record || record.is_active !== 1) {
        res.status(403).json({ error: 'Tài khoản quản trị không tồn tại hoặc đang bị tạm khóa.' });
        return;
      }

      const hasExistingPassword = Boolean(record.password_hash);
      const validation = validateAdminPasswordChange({
        hasExistingPassword,
        currentPassword: current_password,
        newPassword: new_password,
        confirmPassword: confirm_password,
      });
      if (!validation.ok) {
        res.status(400).json({ error: validation.error || 'Dữ liệu mật khẩu không hợp lệ.' });
        return;
      }

      if (hasExistingPassword) {
        if (!verifyPasswordPbkdf2(String(current_password || ''), record.password_hash!)) {
          res.status(400).json({ error: 'Mật khẩu hiện tại không chính xác.' });
          return;
        }
      }

      record.password_hash = hashPasswordPbkdf2(String(new_password));
      const updatedSession = sanitizeAdminUser(record);
      if (req.adminToken) {
        activeAdminSessions.set(req.adminToken, updatedSession);
      }

      recordAudit(
        currentAdmin,
        'ADMIN_PASSWORD_CHANGE',
        'admin_user',
        record.id,
        hasExistingPassword
          ? `Tự đổi mật khẩu tài khoản ${record.email}`
          : `Thiết lập mật khẩu đăng nhập cho tài khoản ${record.email}`
      );

      res.json({
        ok: true,
        admin: updatedSession,
        message: hasExistingPassword
          ? 'Đổi mật khẩu thành công.'
          : 'Thiết lập mật khẩu đăng nhập thành công.',
      });
    }
  );

  app.post('/api/admin/auth/logout', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    if (req.adminToken) {
      activeAdminSessions.delete(req.adminToken);
    }
    setAdminSessionCookieExpress(req, res, '', 0);
    res.json({ ok: true });
  });

  // SuperAdmin-only Admin Account Management
  app.get('/api/admin/users', requireAdminAuth, requireSuperAdmin, (_req: Request, res: Response) => {
    res.json({ users: adminUsers.map(sanitizeAdminUser) });
  });

  app.post('/api/admin/users', requireAdminAuth, requireSuperAdmin, (req: AdminAuthedRequest, res: Response) => {
    const { full_name, email, phone, password, role } = req.body || {};
    const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = normalizeVnPhone(phone);
    const rawPassword = typeof password === 'string' ? password : '';
    const nextRole: AdminRole =
      typeof role === 'string' && VALID_ADMIN_ROLES.includes(role as AdminRole) && role !== 'superadmin'
        ? (role as AdminRole)
        : 'staff';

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
      role: nextRole,
      role_label: getRoleLabel(nextRole),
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
    recordAudit(req.adminUser, 'ADMIN_USER_CREATE', 'admin_user', nextId, `Tạo tài khoản ${cleanEmail} (${nextRole})`);
    res.status(201).json({ user: sanitizeAdminUser(newRecord) });
  });

  app.patch('/api/admin/users/:id', requireAdminAuth, requireSuperAdmin, (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const target = adminUsers.find((u) => u.id === id);
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản quản trị.' });
      return;
    }
    const { full_name, phone, password, is_active, role } = req.body || {};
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
    if (
      typeof role === 'string' &&
      target.role !== 'superadmin' &&
      VALID_ADMIN_ROLES.includes(role as AdminRole) &&
      role !== 'superadmin'
    ) {
      target.role = role as AdminRole;
      target.role_label = getRoleLabel(target.role);
    }
    if (is_active !== undefined) {
      target.is_active = is_active ? 1 : 0;
    }
    let passwordChanged = false;
    if (typeof password === 'string' && password.length > 0) {
      if (!req.adminUser || !canAdminResetTargetPassword(req.adminUser.role, target.role)) {
        res
          .status(403)
          .json({ error: 'Chỉ SuperAdmin mới có quyền đổi mật khẩu tài khoản SuperAdmin.' });
        return;
      }
      const pwCheck = validateAdminResetPassword({ newPassword: password });
      if (!pwCheck.ok) {
        res.status(400).json({ error: pwCheck.error || 'Mật khẩu mới không hợp lệ.' });
        return;
      }
      target.password_hash = hashPasswordPbkdf2(password);
      passwordChanged = true;
    }
    recordAudit(
      req.adminUser,
      passwordChanged ? 'ADMIN_PASSWORD_RESET' : 'ADMIN_USER_UPDATE',
      'admin_user',
      id,
      passwordChanged
        ? `Đổi mật khẩu tài khoản ${target.email}`
        : `Cập nhật tài khoản ${target.email}`
    );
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
    const removedEmail = adminUsers[idx].email;
    adminUsers.splice(idx, 1);
    recordAudit(req.adminUser, 'ADMIN_USER_DELETE', 'admin_user', id, `Xóa tài khoản ${removedEmail}`);
    res.json({ deleted_id: id });
  });

  // ==========================================================================
  // MODULE 1: ANALYTICS OVERVIEW
  // ==========================================================================
  app.get('/api/admin/analytics/overview', requireAdminAuth, (_req: Request, res: Response) => {
    res.json(buildAdminAnalyticsOverview(orders, products, leads, reviews));
  });

  // ==========================================================================
  // MODULE 2: PRODUCTS PIM, MULTI-VARIANTS, COMBOS & R2 IMAGES
  // ==========================================================================
  app.get('/api/admin/products', requireAdminAuth, requireModuleAccess('products'), (_req: Request, res: Response) => {
    const hydrated = products.map((p) => ({
      ...p,
      companions: productCombos.filter((c) => c.product_id === p.id),
    }));
    res.json({ products: hydrated });
  });

  app.post('/api/admin/products', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const {
      title,
      vendor,
      product_type,
      tags,
      health_needs_tags,
      price,
      compare_at_price,
      cost_price,
      sku,
      weight_grams,
      volume_ml,
      inventory_quantity,
      low_stock_threshold,
      collection_handle,
      collection_handles,
      has_gift_promo,
      gift_min_quantity,
      gift_description,
      is_new,
      is_best_seller,
      body_html,
      macrobiotic_properties_html,
      cooking_guide_html,
      origin_certification_html,
      badge_labels_json,
      seo_title,
      seo_description,
      images,
      variants,
    } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên sản phẩm.' });
      return;
    }
    const numericPrice = Math.max(0, Math.round(Number(price) || 0));
    if (numericPrice <= 0 && (!Array.isArray(variants) || variants.length === 0)) {
      res.status(400).json({ error: 'Giá bán sản phẩm phải lớn hơn 0₫.' });
      return;
    }

    const nextId = products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    const slug = `${slugifyVietnamese(title)}-${nextId}`;
    const weightVal = Math.max(0, Math.round(Number(weight_grams) || 500));
    const weightLabel = weightVal >= 1000 ? `${Math.round(weightVal / 1000)}kg` : `${weightVal}gr`;

    const normalizedVariants: ProductVariant[] =
      Array.isArray(variants) && variants.length > 0
        ? variants.map((v: Partial<ProductVariant>, idx: number) => ({
            id: nextId * 100 + idx + 1,
            product_id: nextId,
            title: String(v.title || weightLabel).trim(),
            sku: String(v.sku || `PT-SKU-${nextId}-${idx + 1}`).trim(),
            price: Math.max(1000, Math.round(Number(v.price) || numericPrice || 50000)),
            compare_at_price:
              v.compare_at_price && Number(v.compare_at_price) > Number(v.price)
                ? Math.round(Number(v.compare_at_price))
                : null,
            cost_price: Math.max(0, Math.round(Number(v.cost_price) || 0)),
            weight_grams: Math.max(0, Math.round(Number(v.weight_grams) || weightVal)),
            volume_ml: Math.max(0, Math.round(Number(v.volume_ml) || 0)),
            option1_label: String(v.option1_label || 'Quy cách'),
            option1_value: String(v.option1_value || v.title || weightLabel),
            inventory_quantity: Math.max(0, Math.round(Number(v.inventory_quantity) ?? 30)),
            low_stock_threshold: Math.max(1, Math.round(Number(v.low_stock_threshold) || 10)),
            inventory_policy: v.inventory_policy === 'continue' ? 'continue' : 'deny',
            position: idx + 1,
          }))
        : [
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
              cost_price: Math.max(0, Math.round(Number(cost_price) || 0)),
              weight_grams: weightVal,
              volume_ml: Math.max(0, Math.round(Number(volume_ml) || 0)),
              option1_label: 'Khối lượng',
              option1_value: weightLabel,
              inventory_quantity: Math.max(0, Math.round(Number(inventory_quantity) ?? 30)),
              low_stock_threshold: Math.max(1, Math.round(Number(low_stock_threshold) || 10)),
              inventory_policy: 'deny',
              position: 1,
            },
          ];

    const normalizedImages: ProductImage[] =
      Array.isArray(images) && images.length > 0
        ? images.map((img: Partial<ProductImage>, idx: number) => ({
            id: nextId * 1000 + idx + 1,
            product_id: nextId,
            variant_id: normalizedVariants[0]?.id ?? null,
            src: String(img.src || '/media/defaults/product-placeholder.svg'),
            r2_key: img.r2_key || null,
            alt: String(img.alt || title.trim()),
            position: idx + 1,
          }))
        : [
            {
              id: nextId * 1000 + 1,
              product_id: nextId,
              variant_id: normalizedVariants[0]?.id ?? null,
              src: makeProductSvgDataUri({
                bgTop: '#2D4A3E',
                bgBottom: '#1B332A',
                accent: '#B8863B',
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
          ];

    const handlesList =
      Array.isArray(collection_handles) && collection_handles.length > 0
        ? collection_handles.map(String)
        : [typeof collection_handle === 'string' && collection_handle ? collection_handle : 'gao-sach-huu-co'];

    const newProduct: Product = {
      id: nextId,
      title: title.trim(),
      handle: slug,
      body_html:
        typeof body_html === 'string' && body_html.trim()
          ? body_html
          : `<p>${title.trim()} chính hãng tại Thực Dưỡng Hiện Đại Phúc Thọ.</p>`,
      vendor: typeof vendor === 'string' && vendor.trim() ? vendor.trim() : 'Phúc Thọ',
      product_type:
        typeof product_type === 'string' && product_type.trim()
          ? product_type.trim()
          : 'Thực Phẩm Thực Dưỡng',
      tags: typeof tags === 'string' && tags.trim() ? tags.trim() : `thuc-duong,${weightLabel}`,
      health_needs_tags: typeof health_needs_tags === 'string' ? health_needs_tags : '',
      macrobiotic_properties_html:
        typeof macrobiotic_properties_html === 'string' ? macrobiotic_properties_html : '',
      cooking_guide_html: typeof cooking_guide_html === 'string' ? cooking_guide_html : '',
      origin_certification_html:
        typeof origin_certification_html === 'string' ? origin_certification_html : '',
      badge_labels_json: typeof badge_labels_json === 'string' ? badge_labels_json : '[]',
      cost_price: Math.max(0, Math.round(Number(cost_price) || 0)),
      rating_avg: 5.0,
      rating_count: 0,
      has_gift_promo: has_gift_promo ? 1 : 0,
      gift_min_quantity: Math.max(1, Math.round(Number(gift_min_quantity) || 2)),
      gift_description: typeof gift_description === 'string' ? gift_description : undefined,
      is_new: is_new !== undefined ? (is_new ? 1 : 0) : 1,
      is_best_seller: is_best_seller ? 1 : 0,
      status: 'active',
      seo_title: typeof seo_title === 'string' ? seo_title : undefined,
      seo_description: typeof seo_description === 'string' ? seo_description : undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      collection_handles: handlesList,
      variants: normalizedVariants,
      images: normalizedImages,
    };

    products.unshift(newProduct);
    recordAudit(req.adminUser, 'PRODUCT_CREATE', 'product', nextId, `Tạo sản phẩm "${newProduct.title}"`);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const product = products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const body = req.body || {};
    if (typeof body.title === 'string' && body.title.trim()) product.title = body.title.trim();
    if (typeof body.vendor === 'string' && body.vendor.trim()) product.vendor = body.vendor.trim();
    if (typeof body.product_type === 'string' && body.product_type.trim()) product.product_type = body.product_type.trim();
    if (typeof body.tags === 'string') product.tags = body.tags;
    if (typeof body.body_html === 'string') product.body_html = body.body_html;
    if (typeof body.health_needs_tags === 'string') product.health_needs_tags = body.health_needs_tags;
    if (typeof body.macrobiotic_properties_html === 'string')
      product.macrobiotic_properties_html = body.macrobiotic_properties_html;
    if (typeof body.cooking_guide_html === 'string') product.cooking_guide_html = body.cooking_guide_html;
    if (typeof body.origin_certification_html === 'string')
      product.origin_certification_html = body.origin_certification_html;
    if (typeof body.badge_labels_json === 'string') product.badge_labels_json = body.badge_labels_json;
    if (body.cost_price !== undefined) product.cost_price = Math.max(0, Math.round(Number(body.cost_price) || 0));
    if (typeof body.seo_title === 'string') product.seo_title = body.seo_title;
    if (typeof body.seo_description === 'string') product.seo_description = body.seo_description;
    if (body.has_gift_promo !== undefined) product.has_gift_promo = body.has_gift_promo ? 1 : 0;
    if (body.gift_min_quantity !== undefined) product.gift_min_quantity = Math.max(1, Math.round(Number(body.gift_min_quantity) || 2));
    if (typeof body.gift_description === 'string') product.gift_description = body.gift_description;
    if (body.is_new !== undefined) product.is_new = body.is_new ? 1 : 0;
    if (body.is_best_seller !== undefined) product.is_best_seller = body.is_best_seller ? 1 : 0;
    if (body.status === 'active' || body.status === 'draft' || body.status === 'archived') {
      product.status = body.status;
    }
    if (Array.isArray(body.collection_handles)) {
      product.collection_handles = body.collection_handles.map(String).filter(Boolean);
    }
    if (Array.isArray(body.images)) {
      product.images = body.images.map((img: Partial<ProductImage>, idx: number) => ({
        id: img.id || id * 1000 + idx + 1,
        product_id: id,
        variant_id: img.variant_id ?? product.variants[0]?.id ?? null,
        src: String(img.src || '/media/defaults/product-placeholder.svg'),
        r2_key: img.r2_key || null,
        alt: String(img.alt || product.title),
        position: idx + 1,
      }));
    }
    if (Array.isArray(body.variants) && body.variants.length > 0) {
      product.variants = body.variants.map((v: Partial<ProductVariant>, idx: number) => ({
        id: v.id || id * 100 + idx + 1,
        product_id: id,
        title: String(v.title || 'Mặc định').trim(),
        sku: String(v.sku || `PT-${id}-${idx + 1}`).trim(),
        price: Math.max(1000, Math.round(Number(v.price) || 50000)),
        compare_at_price:
          v.compare_at_price && Number(v.compare_at_price) > Number(v.price)
            ? Math.round(Number(v.compare_at_price))
            : null,
        cost_price: Math.max(0, Math.round(Number(v.cost_price) || 0)),
        weight_grams: Math.max(0, Math.round(Number(v.weight_grams) || 500)),
        volume_ml: Math.max(0, Math.round(Number(v.volume_ml) || 0)),
        option1_label: String(v.option1_label || 'Quy cách'),
        option1_value: String(v.option1_value || v.title || ''),
        inventory_quantity: Math.max(0, Math.round(Number(v.inventory_quantity) ?? 0)),
        low_stock_threshold: Math.max(1, Math.round(Number(v.low_stock_threshold) || 10)),
        inventory_policy: v.inventory_policy === 'continue' ? 'continue' : 'deny',
        position: idx + 1,
      }));
    } else if (product.variants[0]) {
      if (body.price !== undefined && Number(body.price) > 0) {
        product.variants[0].price = Math.round(Number(body.price));
      }
      if (body.compare_at_price !== undefined) {
        const cmp = Number(body.compare_at_price);
        product.variants[0].compare_at_price = cmp > product.variants[0].price ? Math.round(cmp) : null;
      }
      if (body.inventory_quantity !== undefined) {
        product.variants[0].inventory_quantity = Math.max(0, Math.round(Number(body.inventory_quantity)));
      }
    }

    product.updated_at = new Date().toISOString();
    recordAudit(req.adminUser, 'PRODUCT_UPDATE', 'product', id, `Cập nhật sản phẩm "${product.title}"`);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }
    const deletedTitle = products[idx].title;
    products.splice(idx, 1);
    recordAudit(req.adminUser, 'PRODUCT_DELETE', 'product', id, `Xóa sản phẩm "${deletedTitle}"`);
    res.json({ deleted_id: id });
  });

  // Multi-variant CRUD endpoints
  app.post('/api/admin/products/:id/variants', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const prodId = Number(req.params.id);
    const product = products.find((p) => p.id === prodId);
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }
    const b = req.body || {};
    const nextVarId =
      Math.max(
        prodId * 100,
        ...products.flatMap((p) => p.variants.map((v) => v.id))
      ) + 1;
    const price = Math.max(1000, Math.round(Number(b.price) || 50000));
    const created: ProductVariant = {
      id: nextVarId,
      product_id: prodId,
      title: String(b.title || 'Quy cách mới').trim(),
      sku: String(b.sku || `PT-${prodId}-${nextVarId}`).trim(),
      price,
      compare_at_price:
        b.compare_at_price && Number(b.compare_at_price) > price ? Math.round(Number(b.compare_at_price)) : null,
      cost_price: Math.max(0, Math.round(Number(b.cost_price) || 0)),
      weight_grams: Math.max(0, Math.round(Number(b.weight_grams) || 500)),
      volume_ml: Math.max(0, Math.round(Number(b.volume_ml) || 0)),
      option1_label: String(b.option1_label || 'Quy cách'),
      option1_value: String(b.option1_value || b.title || 'Mới'),
      inventory_quantity: Math.max(0, Math.round(Number(b.inventory_quantity) ?? 20)),
      low_stock_threshold: Math.max(1, Math.round(Number(b.low_stock_threshold) || 10)),
      inventory_policy: b.inventory_policy === 'continue' ? 'continue' : 'deny',
      position: product.variants.length + 1,
    };
    product.variants.push(created);
    recordAudit(req.adminUser, 'VARIANT_CREATE', 'product_variant', created.id, `Thêm biến thể ${created.sku} cho SP #${prodId}`);
    res.status(201).json({ variant: created, product });
  });

  app.put('/api/admin/products/:id/variants/:variantId', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const prodId = Number(req.params.id);
    const varId = Number(req.params.variantId);
    const product = products.find((p) => p.id === prodId);
    const variant = product?.variants.find((v) => v.id === varId);
    if (!product || !variant) {
      res.status(404).json({ error: 'Không tìm thấy biến thể sản phẩm.' });
      return;
    }
    const b = req.body || {};
    if (typeof b.title === 'string' && b.title.trim()) variant.title = b.title.trim();
    if (typeof b.sku === 'string' && b.sku.trim()) variant.sku = b.sku.trim();
    if (b.price !== undefined && Number(b.price) > 0) variant.price = Math.round(Number(b.price));
    if (b.compare_at_price !== undefined) {
      const cmp = Number(b.compare_at_price);
      variant.compare_at_price = cmp > variant.price ? Math.round(cmp) : null;
    }
    if (b.cost_price !== undefined) variant.cost_price = Math.max(0, Math.round(Number(b.cost_price)));
    if (b.weight_grams !== undefined) variant.weight_grams = Math.max(0, Math.round(Number(b.weight_grams)));
    if (b.volume_ml !== undefined) variant.volume_ml = Math.max(0, Math.round(Number(b.volume_ml)));
    if (b.inventory_quantity !== undefined) variant.inventory_quantity = Math.max(0, Math.round(Number(b.inventory_quantity)));
    if (b.low_stock_threshold !== undefined) variant.low_stock_threshold = Math.max(1, Math.round(Number(b.low_stock_threshold)));
    recordAudit(req.adminUser, 'VARIANT_UPDATE', 'product_variant', varId, `Cập nhật biến thể ${variant.sku}`);
    res.json({ variant, product });
  });

  app.delete('/api/admin/products/:id/variants/:variantId', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const prodId = Number(req.params.id);
    const varId = Number(req.params.variantId);
    const product = products.find((p) => p.id === prodId);
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }
    if (product.variants.length <= 1) {
      res.status(400).json({ error: 'Sản phẩm phải có ít nhất 1 biến thể đang hoạt động.' });
      return;
    }
    const idx = product.variants.findIndex((v) => v.id === varId);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy biến thể.' });
      return;
    }
    product.variants.splice(idx, 1);
    recordAudit(req.adminUser, 'VARIANT_DELETE', 'product_variant', varId, `Xóa biến thể #${varId}`);
    res.json({ deleted_id: varId, product });
  });

  // Direct variant update/delete aliases: PUT/DELETE /api/admin/variants/:variantId
  app.put('/api/admin/variants/:variantId', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const varId = Number(req.params.variantId);
    let product: Product | undefined;
    let variant: ProductVariant | undefined;
    for (const p of products) {
      const found = p.variants.find((v) => v.id === varId);
      if (found) {
        product = p;
        variant = found;
        break;
      }
    }
    if (!product || !variant) {
      res.status(404).json({ error: 'Không tìm thấy biến thể sản phẩm.' });
      return;
    }
    const b = req.body || {};
    if (typeof b.title === 'string' && b.title.trim()) variant.title = b.title.trim();
    if (typeof b.sku === 'string' && b.sku.trim()) variant.sku = b.sku.trim();
    if (b.price !== undefined && Number(b.price) > 0) variant.price = Math.round(Number(b.price));
    if (b.compare_at_price !== undefined) {
      const cmp = Number(b.compare_at_price);
      variant.compare_at_price = cmp > variant.price ? Math.round(cmp) : null;
    }
    if (b.cost_price !== undefined) variant.cost_price = Math.max(0, Math.round(Number(b.cost_price)));
    if (b.weight_grams !== undefined) variant.weight_grams = Math.max(0, Math.round(Number(b.weight_grams)));
    if (b.volume_ml !== undefined) variant.volume_ml = Math.max(0, Math.round(Number(b.volume_ml)));
    if (b.inventory_quantity !== undefined) variant.inventory_quantity = Math.max(0, Math.round(Number(b.inventory_quantity)));
    if (b.low_stock_threshold !== undefined) variant.low_stock_threshold = Math.max(1, Math.round(Number(b.low_stock_threshold)));
    recordAudit(req.adminUser, 'VARIANT_UPDATE', 'product_variant', varId, `Cập nhật biến thể ${variant.sku}`);
    res.json({ variant, product });
  });

  app.delete('/api/admin/variants/:variantId', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const varId = Number(req.params.variantId);
    const product = products.find((p) => p.variants.some((v) => v.id === varId));
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy biến thể.' });
      return;
    }
    if (product.variants.length <= 1) {
      res.status(400).json({ error: 'Sản phẩm phải có ít nhất 1 biến thể đang hoạt động.' });
      return;
    }
    const idx = product.variants.findIndex((v) => v.id === varId);
    if (idx !== -1) product.variants.splice(idx, 1);
    recordAudit(req.adminUser, 'VARIANT_DELETE', 'product_variant', varId, `Xóa biến thể #${varId}`);
    res.json({ deleted_id: varId, product });
  });

  // PUT /api/admin/products/:id/combos
  app.put('/api/admin/products/:id/combos', requireAdminAuth, requireModuleAccess('products'), (req: AdminAuthedRequest, res: Response) => {
    const prodId = Number(req.params.id);
    const product = products.find((p) => p.id === prodId);
    if (!product) {
      res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      return;
    }
    const incoming = Array.isArray(req.body?.combos) ? req.body.combos : [];
    productCombos = productCombos.filter((c) => c.product_id !== prodId);
    const saved: ProductCombo[] = [];
    incoming.slice(0, 8).forEach((c: Partial<ProductCombo>, idx: number) => {
      const compId = Number(c.companion_product_id);
      if (!Number.isFinite(compId) || compId === prodId) return;
      const item: ProductCombo = {
        id: Date.now() + idx,
        product_id: prodId,
        companion_product_id: compId,
        bundle_discount_percent: Math.min(50, Math.max(0, Math.round(Number(c.bundle_discount_percent) || 8))),
        bundle_label: String(c.bundle_label || 'Mua kèm tiết kiệm 8%').trim(),
        sort_order: idx + 1,
      };
      productCombos.push(item);
      saved.push(item);
    });
    recordAudit(req.adminUser, 'COMBOS_UPDATE', 'product', prodId, `Cập nhật ${saved.length} sản phẩm mua kèm`);
    res.json({ combos: saved });
  });

  // ==========================================================================
  // MODULE 3: COLLECTIONS CRUD
  // ==========================================================================
  app.get('/api/admin/collections', requireAdminAuth, requireModuleAccess('collections'), (_req: Request, res: Response) => {
    res.json({ collections });
  });

  app.post('/api/admin/collections', requireAdminAuth, requireModuleAccess('collections'), (req: AdminAuthedRequest, res: Response) => {
    const { title, handle, description, banner_url, sort_order, is_featured_banner, allowed_filters_json, is_active } =
      req.body || {};
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên danh mục.' });
      return;
    }
    const cleanHandle = (typeof handle === 'string' && handle.trim() ? slugifyVietnamese(handle) : slugifyVietnamese(title)) || `danh-muc-${Date.now()}`;
    if (collections.some((c) => c.handle === cleanHandle)) {
      res.status(409).json({ error: `Đường dẫn "${cleanHandle}" đã tồn tại.` });
      return;
    }
    const nextId = collections.length > 0 ? Math.max(...collections.map((c) => c.id)) + 1 : 1;
    const created: Collection = {
      id: nextId,
      title: title.trim(),
      handle: cleanHandle,
      description: typeof description === 'string' ? description.trim() : '',
      banner_url: typeof banner_url === 'string' && banner_url.trim() ? banner_url.trim() : '/media/defaults/product-placeholder.svg',
      parent_id: null,
      sort_order: Number(sort_order) || collections.length + 1,
      is_featured_banner: is_featured_banner ? 1 : 0,
      allowed_filters_json:
        typeof allowed_filters_json === 'string'
          ? allowed_filters_json
          : JSON.stringify(['vendor', 'price', 'weight', 'health_need']),
      is_active: is_active === 0 || is_active === false ? 0 : 1,
    };
    collections.push(created);
    recordAudit(req.adminUser, 'COLLECTION_CREATE', 'collection', nextId, `Tạo danh mục "${created.title}"`);
    res.status(201).json({ collection: created });
  });

  app.put('/api/admin/collections/:id', requireAdminAuth, requireModuleAccess('collections'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const col = collections.find((c) => c.id === id);
    if (!col) {
      res.status(404).json({ error: 'Không tìm thấy danh mục.' });
      return;
    }
    const b = req.body || {};
    if (typeof b.title === 'string' && b.title.trim()) col.title = b.title.trim();
    if (typeof b.description === 'string') col.description = b.description.trim();
    if (typeof b.banner_url === 'string' && b.banner_url.trim()) col.banner_url = b.banner_url.trim();
    if (b.sort_order !== undefined) col.sort_order = Math.round(Number(b.sort_order) || 0);
    if (b.is_featured_banner !== undefined) col.is_featured_banner = b.is_featured_banner ? 1 : 0;
    if (typeof b.allowed_filters_json === 'string') col.allowed_filters_json = b.allowed_filters_json;
    if (b.is_active !== undefined) col.is_active = b.is_active ? 1 : 0;
    recordAudit(req.adminUser, 'COLLECTION_UPDATE', 'collection', id, `Cập nhật danh mục "${col.title}"`);
    res.json({ collection: col });
  });

  app.delete('/api/admin/collections/:id', requireAdminAuth, requireModuleAccess('collections'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = collections.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy danh mục.' });
      return;
    }
    const removed = collections[idx];
    collections.splice(idx, 1);
    for (const p of products) {
      p.collection_handles = p.collection_handles.filter((h) => h !== removed.handle);
    }
    recordAudit(req.adminUser, 'COLLECTION_DELETE', 'collection', id, `Xóa danh mục "${removed.title}"`);
    res.json({ deleted_id: id });
  });

  // ==========================================================================
  // MODULE 4: ORDERS OMS & AUTO-RESTOCK
  // ==========================================================================
  app.get('/api/admin/orders', requireAdminAuth, requireModuleAccess('orders'), (_req: Request, res: Response) => {
    res.json({ orders });
  });

  app.patch('/api/admin/orders/:id', requireAdminAuth, requireModuleAccess('orders'), (req: AdminAuthedRequest, res: Response) => {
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
      cancelled_reason,
    } = req.body || {};

    const prevFinancial = order.financial_status;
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
    if (cancelled_reason !== undefined) {
      order.cancelled_reason = cancelled_reason ? String(cancelled_reason).trim() : '';
    }

    if (order.financial_status === 'paid' && prevFinancial !== 'paid' && !order.payment_verified_at) {
      order.payment_verified_at = new Date().toISOString();
    }

    let autoRestocked = false;
    if (order.financial_status === 'cancelled' || order.fulfillment_status === 'returned') {
      autoRestocked = restockOrderItemsIfNeeded(
        order,
        req.adminUser?.email || null,
        order.cancelled_reason || `Hoàn kho khi đơn ${order.order_code} chuyển sang hủy/hoàn`
      );
    }

    syncCustomerOrderStats(order);
    recordAudit(
      req.adminUser,
      'ORDER_UPDATE',
      'order',
      order.order_code,
      `Cập nhật đơn ${order.order_code} (TT: ${order.financial_status}, GH: ${order.fulfillment_status})${autoRestocked ? ' + Hoàn kho tự động' : ''}`
    );
    res.json({ order, auto_restocked: autoRestocked });
  });

  app.post('/api/admin/orders/:id/restock', requireAdminAuth, requireModuleAccess('orders'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const order = orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }
    if (order.restocked_at) {
      res.status(400).json({ error: 'Đơn hàng này đã được hoàn kho trước đó.' });
      return;
    }
    const reason = typeof req.body?.reason === 'string' && req.body.reason.trim() ? req.body.reason.trim() : undefined;
    restockOrderItemsIfNeeded(order, req.adminUser?.email || null, reason);
    recordAudit(req.adminUser, 'ORDER_RESTOCK', 'order', order.order_code, `Hoàn kho thủ công cho đơn ${order.order_code}`);
    res.json({ order, restocked: true });
  });

  // ==========================================================================
  // MODULE 5: INVENTORY WMS
  // ==========================================================================
  app.get('/api/admin/inventory', requireAdminAuth, requireModuleAccess('inventory'), (_req: Request, res: Response) => {
    const items = products.flatMap((p) =>
      p.variants.map((v) => {
        const costPrice = v.cost_price ?? p.cost_price ?? Math.round(v.price * 0.65);
        const qty = Math.max(0, Number(v.inventory_quantity) || 0);
        const threshold = Math.max(1, Number(v.low_stock_threshold) || 10);
        return {
          variant_id: v.id,
          product_id: p.id,
          product_title: p.title,
          product_handle: p.handle,
          product_status: p.status,
          variant_title: v.title,
          sku: v.sku,
          price: v.price,
          cost_price: costPrice,
          inventory_quantity: qty,
          low_stock_threshold: threshold,
          is_low_stock: qty <= threshold,
          retail_value: qty * v.price,
          cost_value: qty * costPrice,
        };
      })
    );
    const summary = {
      total_skus: items.length,
      total_units: items.reduce((s, i) => s + i.inventory_quantity, 0),
      low_stock_count: items.filter((i) => i.is_low_stock).length,
      total_retail_value: items.reduce((s, i) => s + i.retail_value, 0),
      total_cost_value: items.reduce((s, i) => s + i.cost_value, 0),
    };
    res.json({
      items,
      logs: inventoryLogs.slice(0, 120),
      summary,
    });
  });

  app.post('/api/admin/inventory/adjust', requireAdminAuth, requireModuleAccess('inventory'), (req: AdminAuthedRequest, res: Response) => {
    const { variant_id, delta_quantity, change_amount, reason, note, cost_price, low_stock_threshold } = req.body || {};
    const rawDelta = delta_quantity !== undefined ? delta_quantity : change_amount;
    const delta = Math.round(Number(rawDelta) || 0);
    if (delta === 0 && cost_price === undefined && low_stock_threshold === undefined) {
      res.status(400).json({ error: 'Số lượng điều chỉnh phải khác 0.' });
      return;
    }
    const validReasons: InventoryReason[] = [
      'PURCHASE_IN',
      'ORDER_DEDUCT',
      'ORDER_CANCELLED_RESTOCK',
      'MANUAL_ADJUST',
      'DAMAGED',
    ];
    const cleanReason: InventoryReason = validReasons.includes(reason) ? reason : 'MANUAL_ADJUST';

    let targetProd: Product | undefined;
    let targetVar: ProductVariant | undefined;
    for (const p of products) {
      const v = p.variants.find((vr) => vr.id === Number(variant_id));
      if (v) {
        targetProd = p;
        targetVar = v;
        break;
      }
    }
    if (!targetProd || !targetVar) {
      res.status(404).json({ error: 'Không tìm thấy SKU trong kho.' });
      return;
    }

    const before = targetVar.inventory_quantity;
    const after = Math.max(0, before + delta);
    targetVar.inventory_quantity = after;
    if (cost_price !== undefined && Number(cost_price) >= 0) {
      targetVar.cost_price = Math.round(Number(cost_price));
    }
    if (low_stock_threshold !== undefined && Number(low_stock_threshold) >= 1) {
      targetVar.low_stock_threshold = Math.round(Number(low_stock_threshold));
    }

    const log = appendInventoryLog({
      variant_id: targetVar.id,
      sku: targetVar.sku,
      product_title: targetProd.title,
      variant_title: targetVar.title,
      delta_quantity: after - before,
      quantity_before: before,
      quantity_after: after,
      reason: cleanReason,
      reference_order_code: null,
      note: typeof note === 'string' && note.trim() ? note.trim() : typeof reason === 'string' && !validReasons.includes(reason as InventoryReason) ? reason.trim() : `Điều chỉnh kho (${cleanReason})`,
      admin_email: req.adminUser?.email || null,
    });

    recordAudit(
      req.adminUser,
      'INVENTORY_ADJUST',
      'product_variant',
      targetVar.sku,
      `${targetVar.sku}: ${before} -> ${after} (${cleanReason})`
    );
    res.status(201).json({ variant: targetVar, log });
  });

  // ==========================================================================
  // MODULE 6: PROMOTIONS CRUD
  // ==========================================================================
  app.get('/api/admin/promotions', requireAdminAuth, requireModuleAccess('promotions'), (_req: Request, res: Response) => {
    res.json({ promotions });
  });

  app.post('/api/admin/promotions', requireAdminAuth, requireModuleAccess('promotions'), (req: AdminAuthedRequest, res: Response) => {
    const {
      name,
      code,
      promo_type,
      min_order_amount,
      min_quantity,
      discount_value,
      gift_variant_id,
      gift_title,
      usage_limit,
      starts_at,
      ends_at,
    } = req.body || {};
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
      gift_variant_id: gift_variant_id ? Number(gift_variant_id) : null,
      gift_title: typeof gift_title === 'string' ? gift_title.trim() : undefined,
      starts_at: typeof starts_at === 'string' && starts_at ? starts_at : new Date().toISOString(),
      ends_at: typeof ends_at === 'string' && ends_at ? ends_at : '2027-12-31T23:59:59Z',
      usage_limit: usage_limit === null || usage_limit === '' ? null : Math.max(1, Math.round(Number(usage_limit) || 500)),
      usage_count: 0,
      is_active: 1,
    };
    promotions.unshift(newPromo);
    recordAudit(req.adminUser, 'PROMO_CREATE', 'promotion', nextId, `Tạo mã KM "${newPromo.code || newPromo.name}"`);
    res.status(201).json({ promotion: newPromo });
  });

  app.put('/api/admin/promotions/:id', requireAdminAuth, requireModuleAccess('promotions'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const promo = promotions.find((p) => p.id === id);
    if (!promo) {
      res.status(404).json({ error: 'Không tìm thấy chương trình khuyến mãi.' });
      return;
    }
    const b = req.body || {};
    if (b.is_active !== undefined) promo.is_active = b.is_active ? 1 : 0;
    if (typeof b.name === 'string' && b.name.trim()) promo.name = b.name.trim();
    if (b.code !== undefined) promo.code = b.code ? String(b.code).trim().toUpperCase() : null;
    if (b.min_order_amount !== undefined) promo.min_order_amount = Math.max(0, Math.round(Number(b.min_order_amount) || 0));
    if (b.discount_value !== undefined) promo.discount_value = Math.max(0, Math.round(Number(b.discount_value) || 0));
    if (b.gift_variant_id !== undefined) promo.gift_variant_id = b.gift_variant_id ? Number(b.gift_variant_id) : null;
    recordAudit(req.adminUser, 'PROMO_UPDATE', 'promotion', id, `Cập nhật KM "${promo.name}"`);
    res.json({ promotion: promo });
  });

  app.delete('/api/admin/promotions/:id', requireAdminAuth, requireModuleAccess('promotions'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = promotions.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy chương trình khuyến mãi.' });
      return;
    }
    const deletedName = promotions[idx].name;
    promotions.splice(idx, 1);
    recordAudit(req.adminUser, 'PROMO_DELETE', 'promotion', id, `Xóa KM "${deletedName}"`);
    res.json({ deleted_id: id });
  });

  // ==========================================================================
  // MODULE 7: CRM (CUSTOMERS, LEADS, REVIEWS & Q&A)
  // ==========================================================================
  app.get('/api/admin/customers', requireAdminAuth, requireModuleAccess('crm'), (_req: Request, res: Response) => {
    res.json({ customers });
  });

  app.get('/api/admin/leads', requireAdminAuth, requireModuleAccess('crm'), (_req: Request, res: Response) => {
    res.json({ leads });
  });

  app.patch('/api/admin/leads/:id', requireAdminAuth, requireModuleAccess('crm'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const lead = leads.find((l) => l.id === id);
    if (!lead) {
      res.status(404).json({ error: 'Không tìm thấy thông tin tư vấn.' });
      return;
    }
    const validStatuses: LeadStatus[] = ['new', 'contacted', 'converted', 'closed'];
    if (typeof req.body?.status === 'string' && validStatuses.includes(req.body.status as LeadStatus)) {
      lead.status = req.body.status as LeadStatus;
    }
    if (req.body?.admin_note !== undefined) {
      lead.admin_note = String(req.body.admin_note || '').trim();
    }
    recordAudit(req.adminUser, 'LEAD_UPDATE', 'lead', id, `Cập nhật trạng thái tư vấn #${id} -> ${lead.status}`);
    res.json({ lead });
  });

  app.get('/api/admin/reviews', requireAdminAuth, requireModuleAccess('crm'), (_req: Request, res: Response) => {
    res.json({ reviews });
  });

  app.post('/api/admin/reviews/import', requireAdminAuth, requireModuleAccess('crm'), (req: AdminAuthedRequest, res: Response) => {
    const role = req.adminUser?.role || '';
    if (!['superadmin', 'owner', 'admin', 'manager', 'editor'].includes(role)) {
      res.status(403).json({ error: 'Bạn không có quyền nhập đánh giá từ kênh khác.' });
      return;
    }
    const b = req.body || {};
    const allowedSources = ['zalo', 'facebook', 'shopee', 'tiktok', 'lazada', 'google'];
    const source = String(b.source || '').trim().toLowerCase();
    if (!allowedSources.includes(source)) {
      res.status(400).json({
        error: 'Kênh nguồn không hợp lệ (chọn zalo, facebook, shopee, tiktok, lazada hoặc google).',
      });
      return;
    }
    const authorName = String(b.author_name || '').trim();
    const content = String(b.content || '').trim();
    const evidenceNote = String(b.evidence_note || '').trim();
    if (!authorName || content.length < 6) {
      res.status(400).json({ error: 'Vui lòng nhập tên khách hàng và nội dung tối thiểu 6 ký tự.' });
      return;
    }
    if (evidenceNote.length < 10) {
      res.status(400).json({ error: 'Vui lòng nhập ghi chú đối chứng (tối thiểu 10 ký tự).' });
      return;
    }
    const prodId = Math.max(0, Math.floor(Number(b.product_id) || 0));
    const prod = prodId > 0 ? products.find((p) => p.id === prodId) : undefined;
    const nextId = reviews.length > 0 ? Math.max(...reviews.map((r) => r.id)) + 1 : 1;
    const created: ProductReview = {
      id: nextId,
      product_id: prodId,
      product_title: prod?.title,
      product_handle: prod?.handle,
      author_name: authorName.slice(0, 80),
      author_phone: null,
      author_location: String(b.author_location || '').trim().slice(0, 80) || null,
      order_code: null,
      source,
      rating: Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5))),
      title: null,
      content: content.slice(0, 1200),
      review_type: 'REVIEW',
      is_verified_buyer: 0,
      is_approved: 1,
      is_pinned: 0,
      admin_reply: null,
      replied_at: null,
      created_at: new Date().toISOString(),
    };
    reviews.unshift(created);
    recordAudit(
      req.adminUser,
      'REVIEW_IMPORT',
      'review',
      nextId,
      `Nhập đánh giá từ ${source} (${authorName}) · Đối chứng: ${evidenceNote.slice(0, 200)}`
    );
    res.status(201).json({ review: created });
  });

  const handleUpdateReview = (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const review = reviews.find((r) => r.id === id);
    if (!review) {
      res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
      return;
    }
    const b = req.body || {};
    if (b.is_approved !== undefined) review.is_approved = b.is_approved ? 1 : 0;
    if (b.is_pinned !== undefined) review.is_pinned = b.is_pinned ? 1 : 0;
    if (typeof b.admin_reply === 'string') {
      review.admin_reply = b.admin_reply.trim() || null;
      review.replied_at = review.admin_reply ? new Date().toISOString() : null;
    }
    recordAudit(req.adminUser, 'REVIEW_MODERATE', 'review', id, `Duyệt/phản hồi đánh giá #${id}`);
    res.json({ review });
  };
  app.put('/api/admin/reviews/:id', requireAdminAuth, requireModuleAccess('crm'), handleUpdateReview);
  app.patch('/api/admin/reviews/:id', requireAdminAuth, requireModuleAccess('crm'), handleUpdateReview);

  app.delete('/api/admin/reviews/:id', requireAdminAuth, requireModuleAccess('crm'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = reviews.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
      return;
    }
    reviews.splice(idx, 1);
    recordAudit(req.adminUser, 'REVIEW_DELETE', 'review', id, `Xóa đánh giá #${id}`);
    res.json({ deleted_id: id });
  });

  // ==========================================================================
  // MODULE 8: CMS (ARTICLES, STATIC PAGES, R2 UPLOAD & MEDIA SLOTS)
  // ==========================================================================
  app.get('/api/admin/articles', requireAdminAuth, requireModuleAccess('cms'), (_req: Request, res: Response) => {
    res.json({ articles });
  });

  app.post('/api/admin/articles', requireAdminAuth, requireModuleAccess('cms'), (req: AdminAuthedRequest, res: Response) => {
    const { title, handle, blog_handle, excerpt, body_html, cover_image, author, read_time, seo_title, seo_description, is_published } =
      req.body || {};
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tiêu đề bài viết.' });
      return;
    }
    const nextId = articles.length > 0 ? Math.max(...articles.map((a) => a.id)) + 1 : 1;
    const cleanHandle = (typeof handle === 'string' && handle.trim() ? slugifyVietnamese(handle) : slugifyVietnamese(title)) + `-${nextId}`;
    const created: Article = {
      id: nextId,
      blog_handle: typeof blog_handle === 'string' && blog_handle.trim() ? blog_handle.trim() : 'cam-nang-suc-khoe',
      title: title.trim(),
      handle: cleanHandle,
      excerpt: typeof excerpt === 'string' ? excerpt.trim() : '',
      body_html: typeof body_html === 'string' ? body_html : '',
      cover_image: typeof cover_image === 'string' && cover_image.trim() ? cover_image.trim() : '/media/defaults/product-placeholder.svg',
      published_at: new Date().toISOString(),
      is_published: is_published === 0 || is_published === false ? 0 : 1,
      author: typeof author === 'string' && author.trim() ? author.trim() : 'Chuyên gia Thực Dưỡng Phúc Thọ',
      read_time: typeof read_time === 'string' && read_time.trim() ? read_time.trim() : '4 phút đọc',
      seo_title: typeof seo_title === 'string' ? seo_title.trim() : title.trim(),
      seo_description: typeof seo_description === 'string' ? seo_description.trim() : '',
    };
    articles.unshift(created);
    recordAudit(req.adminUser, 'ARTICLE_CREATE', 'article', nextId, `Tạo bài viết "${created.title}"`);
    res.status(201).json({ article: created });
  });

  app.put('/api/admin/articles/:id', requireAdminAuth, requireModuleAccess('cms'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const article = articles.find((a) => a.id === id);
    if (!article) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }
    const b = req.body || {};
    if (typeof b.title === 'string' && b.title.trim()) article.title = b.title.trim();
    if (typeof b.excerpt === 'string') article.excerpt = b.excerpt.trim();
    if (typeof b.body_html === 'string') article.body_html = b.body_html;
    if (typeof b.cover_image === 'string' && b.cover_image.trim()) article.cover_image = b.cover_image.trim();
    if (typeof b.author === 'string') article.author = b.author.trim();
    if (typeof b.read_time === 'string') article.read_time = b.read_time.trim();
    if (typeof b.seo_title === 'string') article.seo_title = b.seo_title.trim();
    if (typeof b.seo_description === 'string') article.seo_description = b.seo_description.trim();
    if (b.is_published !== undefined) article.is_published = b.is_published ? 1 : 0;
    recordAudit(req.adminUser, 'ARTICLE_UPDATE', 'article', id, `Cập nhật bài viết "${article.title}"`);
    res.json({ article });
  });

  app.delete('/api/admin/articles/:id', requireAdminAuth, requireModuleAccess('cms'), (req: AdminAuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = articles.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }
    const removedTitle = articles[idx].title;
    articles.splice(idx, 1);
    recordAudit(req.adminUser, 'ARTICLE_DELETE', 'article', id, `Xóa bài viết "${removedTitle}"`);
    res.json({ deleted_id: id });
  });

  app.get('/api/admin/pages', requireAdminAuth, requireModuleAccess('cms'), (_req: Request, res: Response) => {
    res.json({ pages });
  });

  app.put('/api/admin/pages/:handle', requireAdminAuth, requireModuleAccess('cms'), (req: AdminAuthedRequest, res: Response) => {
    const handle = String(req.params.handle || '').trim();
    const page = pages.find((p) => p.handle === handle);
    if (!page) {
      res.status(404).json({ error: 'Không tìm thấy trang tĩnh.' });
      return;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) page.title = req.body.title.trim();
    const nextHtml = typeof req.body?.body_html === 'string' ? req.body.body_html : typeof req.body?.content_html === 'string' ? req.body.content_html : undefined;
    if (nextHtml !== undefined) page.body_html = nextHtml;
    if (req.body?.is_published !== undefined) page.is_published = req.body.is_published ? 1 : 0;
    recordAudit(req.adminUser, 'PAGE_UPDATE', 'page', handle, `Cập nhật trang chính sách "${page.title}"`);
    res.json({ page });
  });

  // GET /api/admin/r2-list — Browse media library objects
  app.get('/api/admin/r2-list', requireAdminAuth, (req: Request, res: Response) => {
    const prefix = typeof req.query.prefix === 'string' ? req.query.prefix.trim().toLowerCase() : '';
    const map = new Map<string, { key: string; size: number; uploaded: string; public_url: string }>();

    for (const [key, entry] of uploadedMediaStore.entries()) {
      map.set(key, {
        key,
        size: entry.data.length,
        uploaded: new Date().toISOString(),
        public_url: `/media/${key}`,
      });
    }
    for (const item of homepageMediaItems) {
      if (item.r2_key && !map.has(item.r2_key)) {
        map.set(item.r2_key, {
          key: item.r2_key,
          size: 0,
          uploaded: new Date().toISOString(),
          public_url: item.public_url || `/media/${item.r2_key}`,
        });
      }
    }
    for (const entry of IMAGE_MANIFEST) {
      if (entry.r2_key && !map.has(entry.r2_key)) {
        map.set(entry.r2_key, {
          key: entry.r2_key,
          size: 0,
          uploaded: new Date().toISOString(),
          public_url: entry.public_path || `/media/${entry.r2_key}`,
        });
      }
    }

    const allObjects = Array.from(map.values()).filter((o) =>
      prefix ? o.key.toLowerCase().includes(prefix) : true
    );
    res.json({
      bucket_bound: true,
      bucket_name: 'thucduongphuctho-r2 (dev-preview)',
      total_objects: allObjects.length,
      r2_objects_count: allObjects.length,
      truncated: false,
      objects: allObjects.slice(0, 250),
    });
  });

  // POST /api/admin/r2-sync-bundled — Local dev parity endpoint
  app.post('/api/admin/r2-sync-bundled', requireAdminAuth, (req: Request, res: Response) => {
    const total = homepageMediaItems.length + IMAGE_MANIFEST.length;
    res.json({
      total,
      offset: 0,
      next_offset: total,
      done: true,
      uploaded: 0,
      skipped: total,
      failed: 0,
    });
  });

  // POST /api/admin/r2-upload — Validates MIME allowlist & size <= 5MB
  app.post('/api/admin/r2-upload', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    const rawContentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const ext = ALLOWED_IMAGE_MIME_TO_EXT.get(rawContentType);
    if (!ext) {
      res.status(400).json({ error: 'Chỉ chấp nhận ảnh định dạng WebP, PNG, JPEG hoặc AVIF.' });
      return;
    }
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Kích thước ảnh phải từ 1 byte đến 5MB.' });
      return;
    }
    const folderRaw = typeof req.query.folder === 'string' ? req.query.folder.replace(/[^a-z0-9_-]/gi, '') : 'products';
    const folder = ['products', 'banners', 'articles', 'media', 'homepage'].includes(folderRaw) ? folderRaw : 'products';
    const customKeyRaw = typeof req.query.custom_key === 'string' ? req.query.custom_key.trim().replace(/^\/+/, '') : '';
    const key =
      customKeyRaw &&
      customKeyRaw.length <= 200 &&
      !customKeyRaw.includes('..') &&
      /^[a-zA-Z0-9._/-]+$/.test(customKeyRaw)
        ? customKeyRaw
        : `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    uploadedMediaStore.set(key, { contentType: rawContentType, data: buf });
    recordAudit(req.adminUser, 'R2_UPLOAD', 'media', key, `Upload ảnh ${key} (${buf.length} bytes)`);
    res.status(201).json({
      key,
      r2_key: key,
      public_url: `/media/${key}`,
      url: `/media/${key}`,
      content_type: rawContentType,
      size: buf.length,
    });
  });

  app.get('/api/admin/media-slots', requireAdminAuth, requireModuleAccess('cms'), (_req: Request, res: Response) => {
    res.json({
      items: homepageMediaItems,
      hero_slides: storeSettings.hero_slides,
    });
  });

  app.put('/api/admin/media-slots/:slot', requireAdminAuth, requireModuleAccess('cms'), (req: AdminAuthedRequest, res: Response) => {
    const slot = String(req.params.slot || '').trim();
    if (!slot || !/^[a-zA-Z0-9_-]+$/.test(slot)) {
      res.status(400).json({ error: 'Mã vị trí media không hợp lệ.' });
      return;
    }
    const b = req.body || {};
    const idx = homepageMediaItems.findIndex((i) => i.slot === slot);
    const prev = idx >= 0 ? homepageMediaItems[idx] : null;
    const nextItem: HomepageMediaItem = {
      slot,
      title: typeof b.title === 'string' && b.title.trim() ? b.title.trim() : prev?.title || slot,
      section: typeof b.section === 'string' ? b.section : prev?.section || 'homepage',
      target_handle: b.target_handle !== undefined ? b.target_handle : prev?.target_handle ?? null,
      target_link: b.target_link !== undefined ? b.target_link : prev?.target_link ?? null,
      r2_key: typeof b.r2_key === 'string' && b.r2_key.trim() ? b.r2_key.trim() : prev?.r2_key || '',
      public_url: typeof b.public_url === 'string' && b.public_url.trim() ? b.public_url.trim() : prev?.public_url || '/media/defaults/product-placeholder.svg',
      fallback_src: '/media/defaults/product-placeholder.svg',
      alt_text: typeof b.alt_text === 'string' ? b.alt_text.trim() : prev?.alt_text || slot,
      sort_order: b.sort_order !== undefined ? Number(b.sort_order) : prev?.sort_order ?? homepageMediaItems.length + 1,
      is_active: b.is_active === 0 || b.is_active === false ? 0 : 1,
    };
    if (idx >= 0) homepageMediaItems[idx] = nextItem;
    else homepageMediaItems.push(nextItem);

    const rehydrated = applyHomepageMedia(storeSettings, collections, homepageMediaItems);
    storeSettings = rehydrated.settings;
    collections = rehydrated.collections;
    recordAudit(req.adminUser, 'MEDIA_SLOT_UPDATE', 'site_media', slot, `Cập nhật vị trí ảnh "${slot}"`);
    res.json({ item: nextItem, items: homepageMediaItems });
  });

  // ==========================================================================
  // MODULE 9 & 10: SETTINGS, AUDIT LOGS, THEME SCHEDULER & CLOUDFLARE PANEL
  // ==========================================================================
  app.get('/api/admin/settings', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ settings: storeSettings });
  });

  app.put('/api/admin/settings', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    const b = req.body || {};
    const bodyKeys = Object.keys(b);
    const isBannerOnlyUpdate =
      bodyKeys.length > 0 &&
      bodyKeys.every((k) => k === 'hero_slides' || k === 'hero_source');
    const role = req.adminUser?.role;
    if (
      !role ||
      (isBannerOnlyUpdate
        ? !canAccessAdminModule(role, 'cms') && !canAccessAdminModule(role, 'settings')
        : !canAccessAdminModule(role, 'settings'))
    ) {
      res.status(403).json({ error: 'Bạn không có quyền thay đổi cài đặt này.' });
      return;
    }

    if (b.tracking !== undefined) {
      const trackingCheck = validateTrackingSettings(b.tracking);
      if (!trackingCheck.ok) {
        res.status(400).json({ error: trackingCheck.error });
        return;
      }
      storeSettings.tracking = trackingCheck.tracking;
    }
    if (b.cart_rewards !== undefined) {
      const rewardsCheck = validateCartRewards(b.cart_rewards);
      if (!rewardsCheck.ok) {
        res.status(400).json({ error: rewardsCheck.error });
        return;
      }
      storeSettings.cart_rewards = rewardsCheck.rewards;
      const activeFs = rewardsCheck.rewards.find((r) => r.is_active && r.type === 'freeship');
      if (activeFs && b.freeship_threshold === undefined) {
        storeSettings.freeship_threshold = activeFs.threshold;
      }
    }
    if (b.order_ops !== undefined) {
      const opsCheck = validateOrderOpsSettings(b.order_ops);
      if (!opsCheck.ok) {
        res.status(400).json({ error: opsCheck.error });
        return;
      }
      storeSettings.order_ops = opsCheck.value;
    }
    if (b.hero_source !== undefined) {
      if (b.hero_source !== 'code' && b.hero_source !== 'admin') {
        res.status(400).json({ error: 'Nguồn banner trang chủ chỉ chấp nhận "code" hoặc "admin".' });
        return;
      }
      storeSettings.hero_source = b.hero_source;
    }
    if (typeof b.brand_name === 'string' && b.brand_name.trim()) storeSettings.brand_name = b.brand_name.trim();
    if (typeof b.legal_entity === 'string' && b.legal_entity.trim()) storeSettings.legal_entity = b.legal_entity.trim();
    if (typeof b.business_license === 'string' && b.business_license.trim()) storeSettings.business_license = b.business_license.trim();
    if (typeof b.topbar_text === 'string' && b.topbar_text.trim()) storeSettings.topbar_text = b.topbar_text.trim();
    if (typeof b.hotlines === 'string' && b.hotlines.trim()) storeSettings.hotlines = b.hotlines.trim();
    if (typeof b.address === 'string' && b.address.trim()) storeSettings.address = b.address.trim();
    if (typeof b.email === 'string' && b.email.trim()) storeSettings.email = b.email.trim();
    if (typeof b.zalo_url === 'string' && b.zalo_url.trim()) storeSettings.zalo_url = b.zalo_url.trim();
    if (typeof b.messenger_url === 'string' && b.messenger_url.trim()) storeSettings.messenger_url = b.messenger_url.trim();
    if (typeof b.copyright_text === 'string' && b.copyright_text.trim()) storeSettings.copyright_text = b.copyright_text.trim();
    if (b.freeship_threshold !== undefined) {
      storeSettings.freeship_threshold = Math.max(0, Math.round(Number(b.freeship_threshold) || 500000));
    }
    if (b.delivery_estimate_text !== undefined) {
      storeSettings.delivery_estimate_text =
        typeof b.delivery_estimate_text === 'string'
          ? b.delivery_estimate_text.trim().slice(0, 120)
          : '';
    }
    if (b.bank_config && typeof b.bank_config === 'object') {
      storeSettings.bank_config = normalizeBankConfig(b.bank_config);
    }
    if (Array.isArray(b.hero_slides) && b.hero_slides.length > 0) {
      storeSettings.hero_slides = b.hero_slides.slice(0, 6);
    }
    if (typeof b.about_heading === 'string' && b.about_heading.trim()) storeSettings.about_heading = b.about_heading.trim();
    if (Array.isArray(b.about_paragraphs)) storeSettings.about_paragraphs = b.about_paragraphs.map(String);
    recordAudit(req.adminUser, 'SETTINGS_UPDATE', 'settings', 'main', 'Cập nhật cấu hình cửa hàng & VietQR');
    res.json({ settings: storeSettings });
  });

  app.get('/api/admin/audit-logs', requireAdminAuth, requireSuperAdmin, (_req: Request, res: Response) => {
    res.json({ logs: auditLogs.slice(0, 200) });
  });

  // Admin Dynamic Theme Scheduler
  app.get('/api/admin/theme-config', requireAdminAuth, requireModuleAccess('theme-scheduler'), (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      config: themeSchedulerConfig,
      state: computeThemeState(themeSchedulerConfig),
    });
  });

  app.put('/api/admin/theme-config', requireAdminAuth, requireModuleAccess('theme-scheduler'), (req: AdminAuthedRequest, res: Response) => {
    const validation = validateAndNormalizeThemeConfig(req.body, themeSchedulerConfig);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    themeSchedulerConfig = validation.config;
    const liveState = computeThemeState(themeSchedulerConfig);
    broadcastThemeState();
    recordAudit(req.adminUser, 'THEME_UPDATE', 'theme_scheduler', liveState.active_theme, `Cập nhật giao diện: ${liveState.active_theme}`);
    res.json({
      config: themeSchedulerConfig,
      state: liveState,
    });
  });

  // POST /api/admin/articles/import — Bulk upsert Health Guide articles
  app.post('/api/admin/articles/import', requireAdminAuth, requireModuleAccess('cms'), (req: AdminAuthedRequest, res: Response) => {
    const incoming = Array.isArray(req.body?.articles) ? req.body.articles : [];
    if (incoming.length === 0 || incoming.length > 60) {
      res.status(400).json({ error: 'Danh sách bài viết import phải có từ 1 đến 60 bài.' });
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
        cluster_id: ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(Number(raw.cluster_id))
          ? Number(raw.cluster_id)
          : 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12,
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
    recordAudit(req.adminUser, 'ARTICLE_IMPORT', 'article', 'bulk', `Import ${importedCount} bài viết sức khỏe`);
    res.json({ ok: true, imported_count: importedCount, total_articles: healthArticles.length });
  });

  // Register POS, WMS FEFO, Shipping/COD & KiotViet 2-Way Sync deterministic routes
  const posWmsHandle = registerPosWmsKiotVietExpressRoutes(app, {
    getProducts: () => products,
    getCollections: () => collections,
    getOrders: () => orders,
    getCustomers: () => customers,
    getStoreSettings: () => storeSettings,
    storeMirroredMedia: (r2Key, bytes, contentType) => {
      uploadedMediaStore.set(r2Key, { contentType, data: Buffer.from(bytes) });
    },
    appendInventoryLog,
    recordAudit,
    restockOrderItemsIfNeeded,
    requireAdminAuth,
    requireModuleAccess,
  });
  getNearestExpiryMap = posWmsHandle.getNearestExpiryByVariantId;

  // Register 2-Way Omnichannel Consultation & Multi-Platform Comment Routes
  registerOmniExpressRoutes(app, {
    requireAdminAuth,
    recordAudit,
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

    const liveSqlDump = `-- Live D1 SQL Snapshot for thucduongphuctho-db (41721ef3-7398-4204-9ada-43ee8e3bc049)\n-- Generated at ${new Date().toISOString()}\n\n${productInserts}\n\n${orderInserts}`;

    res.json({
      project_dir: './thucduongphuctho-commerce',
      worker_name: 'thucduongphuctho-commerce',
      d1: {
        binding: 'DB',
        database_name: 'thucduongphuctho-db',
        database_id: '41721ef3-7398-4204-9ada-43ee8e3bc049',
        tables_count: 19,
      },
      kv: {
        binding: 'KV',
        namespace_name: 'thucduongphuctho-kv',
        id: '3e7553792d064b7ea305ba7991d91cfd',
      },
      r2: {
        binding: 'R2',
        bucket_name: 'thucduongphuctho-r2',
      },
      live_sql_dump: liveSqlDump,
    });
  });

  // ==========================================================================
  // 4. SITEMAP XML & EDGE-PARITY HTML SEO INJECTION
  // ==========================================================================
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const entries: SitemapEntry[] = [
      { loc: `${CANONICAL_ORIGIN}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${CANONICAL_ORIGIN}/collections/all`, changefreq: 'daily', priority: '0.9' },
      { loc: `${CANONICAL_ORIGIN}/collections/combo-lieu-trinh`, changefreq: 'weekly', priority: '0.8' },
      { loc: `${CANONICAL_ORIGIN}/cam-nang-suc-khoe`, changefreq: 'weekly', priority: '0.9' },
      { loc: `${CANONICAL_ORIGIN}/thu-vien-video-thuc-duong`, changefreq: 'weekly', priority: '0.7' },
      { loc: `${CANONICAL_ORIGIN}/lien-he`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${CANONICAL_ORIGIN}/tra-cuu-don-hang`, changefreq: 'monthly', priority: '0.5' },
    ];

    for (const p of pages) {
      if (p.is_published !== 0 && p.handle) {
        entries.push({
          loc: `${CANONICAL_ORIGIN}/pages/${encodeURIComponent(p.handle)}`,
          changefreq: 'monthly',
          priority: '0.6',
        });
      }
    }

    for (const c of collections) {
      if (c.is_active !== 0 && c.is_public !== 0 && c.handle && c.handle !== 'all') {
        entries.push({
          loc: `${CANONICAL_ORIGIN}/collections/${encodeURIComponent(c.handle)}`,
          changefreq: 'weekly',
          priority: '0.8',
        });
      }
    }

    for (const prod of products) {
      if (prod.status === 'active' && prod.handle) {
        entries.push({
          loc: `${CANONICAL_ORIGIN}/products/${encodeURIComponent(prod.handle)}`,
          changefreq: 'weekly',
          priority: '0.85',
        });
      }
    }

    for (const art of healthArticles) {
      if (art.is_published !== 0 && art.slug) {
        entries.push({
          loc: `${CANONICAL_ORIGIN}/cam-nang-suc-khoe/${encodeURIComponent(art.slug)}`,
          lastmod: art.published_at ? String(art.published_at).slice(0, 10) : undefined,
          changefreq: 'monthly',
          priority: '0.8',
        });
      }
    }

    sendCachedPayload(req, res, buildSitemapXml(entries), {
      contentType: 'application/xml; charset=utf-8',
      cacheControl: 'public, max-age=3600, stale-while-revalidate=600',
    });
  });

  const resolveExpressEdgeSeo = (
    pathname: string
  ): { status: number; payload: EdgeSeoPayload } | null => {
    if (pathname.startsWith('/products/')) {
      const slug = decodeURIComponent(pathname.slice('/products/'.length).split('/')[0] || '').trim();
      if (!slug) return null;
      const prod =
        products.find((p) => p.status === 'active' && p.handle.toLowerCase() === slug.toLowerCase()) ||
        null;
      if (prod) {
        const cleanName = formatProductTitle(prod.title);
        const bodySnippet = stripHtml(prod.body_html || '').slice(0, 155);
        return {
          status: 200,
          payload: {
            title: `${cleanName} | Thực Dưỡng Phúc Thọ`,
            description:
              bodySnippet ||
              `Mua ${cleanName} chính hãng tại Thực Dưỡng Phúc Thọ. Giao nhanh toàn quốc, miễn phí vận chuyển đơn từ 500.000₫.`,
            canonicalUrl: `${CANONICAL_ORIGIN}/products/${encodeURIComponent(prod.handle)}`,
            ogType: 'product',
            ogImage: resolveProductImageSrc(prod.images?.[0]),
            jsonLd: [buildProductJsonLd(prod, CANONICAL_ORIGIN)],
          },
        };
      }
      return {
        status: 404,
        payload: {
          title: 'Không tìm thấy sản phẩm | Thực Dưỡng Phúc Thọ',
          description: 'Sản phẩm bạn tìm kiếm hiện không tồn tại hoặc đã ngừng kinh doanh.',
          canonicalUrl: `${CANONICAL_ORIGIN}/products/${encodeURIComponent(slug)}`,
          noindex: true,
        },
      };
    }

    if (pathname.startsWith('/collections/')) {
      const slug = decodeURIComponent(pathname.slice('/collections/'.length).split('/')[0] || '').trim();
      if (!slug) return null;
      const lower = slug.toLowerCase();
      if (lower === 'all' || lower === 'combo-lieu-trinh' || lower === 'chon-theo-nhu-cau') {
        const virtualTitle =
          lower === 'combo-lieu-trinh'
            ? 'Combo Liệu Trình Thực Dưỡng Tiết Kiệm'
            : lower === 'chon-theo-nhu-cau'
              ? 'Chọn Sản Phẩm Thực Dưỡng Theo Nhu Cầu Sức Khỏe'
              : 'Tất Cả Sản Phẩm Thực Dưỡng';
        return {
          status: 200,
          payload: {
            title: `${virtualTitle} | Thực Dưỡng Phúc Thọ`,
            description: `${virtualTitle} — Tuyển chọn gạo lứt hữu cơ, gia vị ủ tự nhiên, trà dưỡng sinh tại Thực Dưỡng Phúc Thọ.`,
            canonicalUrl: `${CANONICAL_ORIGIN}/collections/${encodeURIComponent(lower)}`,
            ogType: 'website',
            ogImage: '/blog-assets/bai-01-cover.jpg',
          },
        };
      }
      const col = collections.find((c) => c.handle.toLowerCase() === lower && c.is_active !== 0) || null;
      if (col) {
        const desc = stripHtml(col.description || '').slice(0, 160);
        return {
          status: 200,
          payload: {
            title: `${col.title} | Thực Dưỡng Phúc Thọ`,
            description:
              desc ||
              `${col.title} — Tuyển chọn thực phẩm thực dưỡng hiện đại chính hãng tại Thực Dưỡng Phúc Thọ.`,
            canonicalUrl: `${CANONICAL_ORIGIN}/collections/${encodeURIComponent(col.handle)}`,
            ogType: 'website',
            ogImage: col.banner_url || '/blog-assets/bai-01-cover.jpg',
          },
        };
      }
      return {
        status: 404,
        payload: {
          title: 'Không tìm thấy danh mục | Thực Dưỡng Phúc Thọ',
          description: 'Danh mục sản phẩm bạn tìm kiếm không tồn tại.',
          canonicalUrl: `${CANONICAL_ORIGIN}/collections/${encodeURIComponent(slug)}`,
          noindex: true,
        },
      };
    }

    if (
      pathname.startsWith('/cam-nang-suc-khoe/') ||
      pathname.startsWith('/blogs/cam-nang-suc-khoe/')
    ) {
      const prefix = pathname.startsWith('/cam-nang-suc-khoe/')
        ? '/cam-nang-suc-khoe/'
        : '/blogs/cam-nang-suc-khoe/';
      const slug = decodeURIComponent(pathname.slice(prefix.length).split('/')[0] || '').trim();
      if (!slug) return null;
      const art = findHealthArticleBySlug(healthArticles, slug);
      if (art) {
        return {
          status: 200,
          payload: {
            title: art.meta_title || `${art.title} | Thực Dưỡng Phúc Thọ`,
            description: art.meta_description,
            canonicalUrl: `${CANONICAL_ORIGIN}/cam-nang-suc-khoe/${encodeURIComponent(art.slug)}`,
            ogType: 'article',
            ogImage: art.cover_image_url,
            jsonLd: buildArticleJsonLd(art, CANONICAL_ORIGIN),
          },
        };
      }
      return {
        status: 404,
        payload: {
          title: 'Không tìm thấy bài viết | Thực Dưỡng Phúc Thọ',
          description: 'Bài viết Cẩm Nang Sức Khỏe bạn tìm kiếm không tồn tại.',
          canonicalUrl: `${CANONICAL_ORIGIN}/cam-nang-suc-khoe/${encodeURIComponent(slug)}`,
          noindex: true,
        },
      };
    }

    return null;
  };

  // ==========================================================================
  // 5. LEGACY 301 REDIRECTS + VITE DEV MIDDLEWARE OR PRODUCTION STATIC ASSETS
  // ==========================================================================
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const qIdx = req.originalUrl.indexOf('?');
      const search = qIdx >= 0 ? req.originalUrl.slice(qIdx) : '';
      const legacyRedirect = resolveLegacyProductRedirect(req.path, search);
      if (legacyRedirect) {
        res.redirect(301, legacyRedirect);
        return;
      }
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(
      ['/products/:handle', '/collections/:handle', '/cam-nang-suc-khoe/:slug', '/blogs/cam-nang-suc-khoe/:slug'],
      async (req: Request, res: Response, next) => {
        try {
          const resolved = resolveExpressEdgeSeo(req.path);
          if (!resolved) return next();
          const rawHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
          const injected = injectSeoIntoHtml(transformed, resolved.payload);
          res
            .status(resolved.status)
            .setHeader('Content-Type', 'text/html; charset=utf-8')
            .setHeader('Cache-Control', 'no-cache')
            .send(injected);
        } catch {
          next();
        }
      }
    );

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));

    app.get(
      ['/products/:handle', '/collections/:handle', '/cam-nang-suc-khoe/:slug', '/blogs/cam-nang-suc-khoe/:slug'],
      (req: Request, res: Response, next) => {
        try {
          const resolved = resolveExpressEdgeSeo(req.path);
          if (!resolved) return next();
          const rawHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
          const injected = injectSeoIntoHtml(rawHtml, resolved.payload);
          res
            .status(resolved.status)
            .setHeader('Content-Type', 'text/html; charset=utf-8')
            .setHeader('Cache-Control', 'no-cache')
            .send(injected);
        } catch {
          next();
        }
      }
    );

    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Thực Dưỡng Hiện Đại Phúc Thọ Commerce Server running on http://localhost:${PORT}`);
  });
}

startServer();
