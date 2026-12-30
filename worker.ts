/**
 * Cloudflare Worker Backend — Thực Dưỡng Hiện Đại PHÚC THỌ (Enterprise Commerce Core)
 * 100% Pure Web Standard Cloudflare Workers Runtime (Zero Node.js fs/path/crypto APIs)
 * Bound Infrastructure:
 * - D1 Database (DB): thucduongphuctho-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
 * - KV Namespace (KV): thucduongphuctho-kv (3e7553792d064b7ea305ba7991d91cfd)
 * - R2 Bucket (R2): thucduongphuctho-r2
 */

import { normalizeShippingAddressInput } from './src/utils/address/shippingAddress';
import type { ShippingAddressInput } from './src/utils/address/addressTypes';
import { vnCurrentDirectory } from './src/utils/address/vnCurrentDirectory';
import {
  INITIAL_STORE_SETTINGS,
  INITIAL_ARTICLES,
  INITIAL_PAGES,
} from './src/data/mockDb';
import {
  CATALOG_PRODUCTS,
  CATALOG_COLLECTIONS,
  CATALOG_PRODUCT_BY_HANDLE,
  CATALOG_COLLECTION_BY_HANDLE,
  IMAGE_MANIFEST,
  resolveProductImageSrc,
  getFallbackAssetPathForMediaKey,
} from './src/data/catalog';
import {
  HOMEPAGE_MEDIA_LIST,
  HOMEPAGE_MEDIA_BY_SLOT,
  toHomepageMediaBySlot,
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
  type AdminUserRecord,
} from './src/data/adminUsers';
import { INITIAL_ADMIN_USERS } from './src/server-only/adminSeeds';
import {
  canAdminResetTargetPassword,
  validateAdminPasswordChange,
  validateAdminResetPassword,
} from './src/utils/adminPassword';
import { isVerifiedPurchase } from './src/utils/reviewVerification';
import { resolveLegacyProductRedirect } from './src/utils/legacyRedirects';
import {
  checkRateLimit,
  createKvRateLimitStore,
  createMemoryRateLimitStore,
  extractClientIp,
  formatRateLimitMessage,
} from './src/utils/rateLimit';
import { validateTrackingSettings } from './src/utils/analytics';
import { getEffectiveCartRewards, validateCartRewards } from './src/utils/cartRewards';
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
  getEffectiveOrderOps,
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
  type HealthArticleRecord,
} from './src/data/healthArticles20';
import {
  handlePosWmsPublicWebhookWorker,
  handlePosWmsAdminWorker,
} from './src/routes/posWmsWorkerRoutes';
import {
  handleOmniPublicAndWebhookWorker,
  handleOmniAdminWorker,
  refreshExpiringOmniTokensD1,
} from './src/omni/routes';
import {
  handleBookLibraryPublicWorker,
  handleBookLibraryAdminWorker,
  autoSyncBookLibraryOnCronD1,
} from './src/routes/bookLibraryWorkerRoutes';
import {
  handleQuickQaPublicWorker,
  handleQuickQaAdminWorker,
} from './src/routes/quickQaWorkerRoutes';
import {
  CANONICAL_ORIGIN,
  buildSitemapXml,
  injectSeoIntoHtml,
} from './src/seo/edgeSeo';
import {
  buildStorefrontSitemapEntries,
  isSeoInjectablePath,
  resolveStorefrontSeoRoute,
} from './src/seo/routeSeo';
import { buildLlmsFullTxt, buildLlmsTxt } from './src/seo/geoLlms';
import { VIDEO_LIBRARY_12 } from './src/data/videoLibrary12';
import { getFreeshipThreshold } from './src/utils/rewardText';
import {
  computeWeakEtag,
  isEtagMatch,
  SECURITY_HEADERS,
  HTML_SECURITY_HEADERS,
} from './src/utils/httpCache';
import {
  resolvePublicOriginContext,
  buildCrossAccountCorsHeaders,
  applyCrossAccountResponseHeaders,
} from './src/utils/crossAccountRouting';
import {
  readCachedJsonData,
  withMultiLayerEdgeCache,
  bumpStorefrontCacheEpoch,
  clearIsolateDataCache,
  getCacheKv,
  getObservedEdgeOrigins,
  getCacheStatusSnapshot,
} from './src/utils/workerEdgeCache';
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
  Customer,
  AdminUser,
  AdminRole,
  AdminAuditLog,
  InventoryLog,
  PaymentMethod,
  FinancialStatus,
  FulfillmentStatus,
  ShippingCarrier,
} from './src/types/commerce';

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number; changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(
    statements: D1PreparedStatement[]
  ): Promise<Array<{ results?: T[]; success?: boolean; meta?: Record<string, unknown> }>>;
}

export interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list?(options?: {
    prefix?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{ keys: Array<{ name: string }>; list_complete: boolean; cursor?: string }>;
}

export interface R2ObjectBody {
  body: ReadableStream | null;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

export interface R2ObjectMeta {
  key: string;
  size: number;
  uploaded?: Date | string;
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }
  ): Promise<unknown>;
  list?(options?: {
    prefix?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{ objects: R2ObjectMeta[]; truncated: boolean; cursor?: string }>;
}

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  CACHE_KV?: KVNamespace;
  R2?: R2Bucket;
  R2_BUCKET?: R2Bucket;
  MEDIA_BUCKET?: R2Bucket;
  BUCKET?: R2Bucket;
  R2_PUBLIC_URL?: string;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  ADMIN_PASSCODE?: string;
  CANONICAL_ORIGIN?: string;
  ALLOWED_PUBLIC_HOSTS?: string;
  ENFORCE_CANONICAL_HOST?: string;
  KIOTVIET_CLIENT_ID?: string;
  KIOTVIET_CLIENT_SECRET?: string;
  KIOTVIET_RETAILER?: string;
  KIOTVIET_WEBHOOK_SECRET?: string;
  SHIPPING_WEBHOOK_SECRET?: string;
  GOOGLE_DRIVE_API_KEY?: string;
}

function getR2Bucket(env: Env): R2Bucket | null {
  return env?.R2 || env?.R2_BUCKET || env?.MEDIA_BUCKET || env?.BUCKET || null;
}

type WorkerExecCtx = { waitUntil?(promise: Promise<unknown>): void } | undefined;

let cachedSpaShellHtml: string | null = null;

function scheduleBg(ctx: WorkerExecCtx, task: Promise<unknown>): void {
  const safe = task.catch(() => undefined);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(safe);
  }
}

function getCloudflareEdgeCache(): Cache | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    return c && typeof c.match === 'function' ? c : null;
  } catch {
    return null;
  }
}

function cachedPayloadResponse(
  request: Request,
  body: string,
  opts: { contentType?: string; cacheControl: string; edgeCacheHeader?: string }
): Response {
  const etag = computeWeakEtag(body);
  const headers: Record<string, string> = {
    ...SECURITY_HEADERS,
    'Content-Type': opts.contentType || 'application/json; charset=utf-8',
    'Cache-Control': opts.cacheControl,
    ETag: etag,
  };
  if (opts.edgeCacheHeader) {
    headers['X-Edge-Cache'] = opts.edgeCacheHeader;
  }
  if (isEtagMatch(request.headers.get('If-None-Match'), etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(body, { status: 200, headers });
}

async function fetchSpaShell(env: Env, origin: string): Promise<string | null> {
  if (cachedSpaShellHtml) return cachedSpaShellHtml;
  if (!env.ASSETS) return null;
  try {
    const res = await env.ASSETS.fetch(
      new Request(new URL('/', origin), {
        method: 'GET',
        headers: { Accept: 'text/html' },
      })
    );
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !contentType.includes('text/html')) {
      console.warn('[edge-seo] shell fetch failed', res.status, contentType);
      return null;
    }
    const html = await res.text();
    if (html) cachedSpaShellHtml = html;
    return html;
  } catch (err) {
    console.error('[edge-seo] shell fetch error', err);
    return null;
  }
}

async function resolveR2Object(
  r2: R2Bucket,
  objectKey: string
): Promise<{ obj: R2ObjectBody; matchedKey: string; source: 'r2-exact' | 'r2-resolved' } | null> {
  // 1. Exact key match (fastest path)
  const exact = await r2.get(objectKey);
  if (exact) return { obj: exact, matchedKey: objectKey, source: 'r2-exact' };

  // 2. Common prefix / stripped prefix variants
  const candidates: string[] = [
    `r2-assets/${objectKey}`,
    `media/${objectKey}`,
    `assets/${objectKey}`,
    `public/${objectKey}`,
  ];
  if (objectKey.startsWith('products/')) {
    candidates.push(objectKey.slice('products/'.length));
  }
  if (objectKey.startsWith('homepage/')) {
    candidates.push(objectKey.slice('homepage/'.length));
  }

  // 3. Extension variants (.webp <-> .jpg / .jpeg / .png / .avif)
  const extMatch = objectKey.match(/^(.+)\.(webp|jpe?g|png|avif)$/i);
  if (extMatch) {
    const base = extMatch[1];
    const currentExt = extMatch[2].toLowerCase();
    for (const altExt of ['webp', 'jpg', 'jpeg', 'png', 'avif']) {
      if (altExt !== currentExt) {
        candidates.push(`${base}.${altExt}`);
        candidates.push(`r2-assets/${base}.${altExt}`);
      }
    }
  }

  for (const key of candidates) {
    try {
      const hit = await r2.get(key);
      if (hit) return { obj: hit, matchedKey: key, source: 'r2-resolved' };
    } catch {
      // continue trying next candidate
    }
  }

  // 4. Folder-level lookup for products/<handle>/<NN>.webp when filename differs in R2
  const prodFolderMatch = objectKey.match(/^(?:r2-assets\/)?products\/([^/]+)\/(\d+)?/);
  if (prodFolderMatch && typeof r2.list === 'function') {
    const handle = prodFolderMatch[1];
    const desiredIdx = Math.max(0, (Number(prodFolderMatch[2]) || 1) - 1);
    for (const folderPrefix of [`products/${handle}/`, `r2-assets/products/${handle}/`, `${handle}/`]) {
      try {
        const listed = await r2.list({ prefix: folderPrefix, limit: 15 });
        const imageObjs = (listed?.objects || []).filter((o) =>
          /\.(webp|jpe?g|png|avif)$/i.test(o.key)
        );
        if (imageObjs.length > 0) {
          const picked = imageObjs[desiredIdx] || imageObjs[0];
          const hit = await r2.get(picked.key);
          if (hit) return { obj: hit, matchedKey: picked.key, source: 'r2-resolved' };
        }
      } catch {
        // ignore list failure
      }
    }
  }

  return null;
}

const HOME_CACHE_KEY = 'cache:storefront:home:v4';
const PRODUCTS_CACHE_KEY = 'cache:storefront:products:v2';
const HOMEPAGE_MEDIA_CACHE_KEY = 'cache:storefront:homepage-media:v1';
const THEME_CONFIG_KV_KEY = 'config:theme_scheduler:v1';
const ADMIN_CLAIMED_HASH_KEY = 'admin_auth:claimed_hash';
const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const CUSTOMER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const ALLOWED_R2_IMAGE_TYPES = new Map<string, string>([
  ['image/webp', 'webp'],
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/avif', 'avif'],
]);

const MAX_R2_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB
const textEncoder = new TextEncoder();

// ============================================================================
// Pure Web Standard Crypto & Helper Utilities (Zero Node.js APIs)
// ============================================================================

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

function randomDigits(count: number): string {
  const bytes = new Uint8Array(count);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < count; i++) {
    out += String(bytes[i] % 10);
  }
  return out;
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function verifyConstantTime(input: string, expected: string): boolean {
  return constantTimeEqualBytes(textEncoder.encode(input), textEncoder.encode(expected));
}

async function hashPasswordPbkdf2(password: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2:${toHex(saltBytes)}:${toHex(new Uint8Array(bits))}`;
}

async function verifyPasswordPbkdf2(password: string, stored: string): Promise<boolean> {
  try {
    if (typeof password !== 'string' || typeof stored !== 'string') return false;
    const parts = stored.split(':');
    if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
    const saltBytes = fromHex(parts[1]);
    const storedKey = fromHex(parts[2]);
    if (!saltBytes || !storedKey) return false;

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      textEncoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return constantTimeEqualBytes(storedKey, new Uint8Array(bits));
  } catch (err) {
    console.error('[Worker PBKDF2 Verify Error]', err);
    return false;
  }
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...(extraHeaders || {}),
    },
  });
}

async function parseJsonBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    const data = await request.json();
    if (!data || typeof data !== 'object') return null;
    return data as T;
  } catch {
    return null;
  }
}

function isSafeR2Key(key: string): boolean {
  if (!key || key.length > 220) return false;
  if (key.startsWith('/') || key.includes('..') || key.includes('\\') || key.includes('\0')) {
    return false;
  }
  return /^[a-zA-Z0-9._/-]+$/.test(key);
}

function safeDecode(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function inferImageContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.avif')) return 'image/avif';
  return 'application/octet-stream';
}

function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice('Bearer '.length).trim();
  if (!token || token.length < 32) return null;
  return token;
}

const ADMIN_SESSION_COOKIE_NAME = 'pt_admin_session';

function extractAdminToken(request: Request): string | null {
  const bearer = extractBearerToken(request);
  if (bearer) return bearer;
  const cookieHeader = request.headers.get('Cookie') || '';
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    if (key === ADMIN_SESSION_COOKIE_NAME) {
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      if (val && val.length >= 32) return val;
    }
  }
  return null;
}

function buildAdminSessionCookie(token: string, isHttps: boolean, maxAgeSeconds: number): string {
  const parts = [
    `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

const memoryAdminSessions = new Map<string, { user: AdminUser; expiresAt: number }>();
const memoryCustomerSessions = new Map<string, { customerId: number; expiresAt: number }>();

const ALLOWED_GOOGLE_OAUTH_AUDIENCES = new Set<string>([
  '565352047306-0k28seq38q39qenbnqp5ra0g6tll3kcb.apps.googleusercontent.com',
  'gen-lang-client-0802097517',
]);

async function ensureAdminSessionsTable(env: Env): Promise<void> {
  if (!env?.DB) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      user_json TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`
  ).run();
}

async function saveAdminSession(env: Env, token: string, sessionUser: AdminUser): Promise<void> {
  const serialized = JSON.stringify(sessionUser);
  const expiresAt = Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000;
  memoryAdminSessions.set(token, { user: sessionUser, expiresAt });

  // Persist to BOTH KV and strongly-consistent D1 so parallel requests right after login never 401
  const writes: Array<Promise<unknown>> = [];
  if (env?.KV) {
    writes.push(
      env.KV.put(`admin_session:${token}`, serialized, {
        expirationTtl: ADMIN_SESSION_TTL_SECONDS,
      }).catch((err) => {
        console.error('[Worker KV saveAdminSession fallback]', err);
      })
    );
  }
  if (env?.DB) {
    writes.push(
      (async () => {
        try {
          await ensureAdminSessionsTable(env);
          await env.DB.prepare(
            'INSERT OR REPLACE INTO admin_sessions (token, user_json, expires_at) VALUES (?, ?, ?)'
          )
            .bind(token, serialized, expiresAt)
            .run();
        } catch (err) {
          console.error('[Worker D1 saveAdminSession fallback]', err);
        }
      })()
    );
  }
  await Promise.all(writes);
}

async function deleteAdminSession(env: Env, token: string): Promise<void> {
  memoryAdminSessions.delete(token);
  if (env?.KV) {
    try {
      await env.KV.delete(`admin_session:${token}`);
    } catch {
      // Ignore KV delete error
    }
  }
  if (env?.DB) {
    try {
      await env.DB.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(token).run();
    } catch {
      // Ignore if admin_sessions table not yet created
    }
  }
}

async function saveCustomerSession(env: Env, token: string, customerId: number): Promise<void> {
  memoryCustomerSessions.set(token, {
    customerId,
    expiresAt: Date.now() + CUSTOMER_SESSION_TTL_SECONDS * 1000,
  });
  if (env?.KV) {
    try {
      await env.KV.put(`customer_session:${token}`, String(customerId), {
        expirationTtl: CUSTOMER_SESSION_TTL_SECONDS,
      });
    } catch (err) {
      console.error('[Worker KV saveCustomerSession fallback]', err);
    }
  }
}

async function ensureCustomersTable(env: Env): Promise<void> {
  if (!env?.DB) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      phone TEXT,
      full_name TEXT NOT NULL,
      password_hash TEXT,
      accepts_marketing INTEGER DEFAULT 0,
      orders_count INTEGER DEFAULT 0,
      total_spent INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  ).run();
}

async function getAdminSession(request: Request, env: Env): Promise<AdminUser | null> {
  const token = extractAdminToken(request);
  if (!token) return null;

  const parseAdmin = (raw: string | null): AdminUser | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as AdminUser;
      if (parsed && typeof parsed.id === 'number' && VALID_ADMIN_ROLES.includes(parsed.role)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  };

  if (env?.KV) {
    try {
      const kvVal = await env.KV.get(`admin_session:${token}`);
      const parsed = parseAdmin(kvVal);
      if (parsed) return parsed;
    } catch (err) {
      console.error('[Worker KV getAdminSession fallback]', err);
    }
  }

  if (env?.DB) {
    try {
      const row = await env.DB.prepare(
        'SELECT user_json, expires_at FROM admin_sessions WHERE token = ?'
      )
        .bind(token)
        .first<{ user_json: string; expires_at: number }>();
      if (row) {
        if (Number(row.expires_at) > Date.now()) {
          const parsed = parseAdmin(row.user_json);
          if (parsed) return parsed;
        } else {
          await env.DB.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(token).run().catch(() => {});
        }
      }
    } catch {
      // Table may not exist yet — continue to memory fallback
    }
  }

  const mem = memoryAdminSessions.get(token);
  if (mem && mem.expiresAt > Date.now()) {
    return mem.user;
  }
  if (mem) memoryAdminSessions.delete(token);
  return null;
}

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
      // Try id_token fallback below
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

async function loadAdminUsers(env: Env): Promise<AdminUserRecord[]> {
  const seedUsers = structuredClone(INITIAL_ADMIN_USERS);
  if (!env?.DB) {
    return seedUsers;
  }
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM admin_users ORDER BY id ASC'
    ).all<AdminUserRecord>();
    if (results && results.length > 0) {
      const normalizedDbUsers = results
        .filter((u) => u && typeof u.email === 'string' && u.email.trim().length > 0)
        .map((u) => {
          const safeRole: AdminRole = VALID_ADMIN_ROLES.includes(u.role as AdminRole)
            ? (u.role as AdminRole)
            : 'admin';
          return {
            ...u,
            email: u.email.trim().toLowerCase(),
            role: safeRole,
            role_label: u.role_label || getRoleLabel(safeRole),
            auth_method: (u.auth_method === 'google' ? 'google' : 'password') as AdminUserRecord['auth_method'],
            is_active: u.is_active === undefined || u.is_active === null ? 1 : Number(u.is_active),
          };
        });

      const existingEmails = new Set(normalizedDbUsers.map((u) => u.email.toLowerCase()));
      for (const seed of seedUsers) {
        if (!existingEmails.has(seed.email.toLowerCase())) {
          normalizedDbUsers.push(seed);
          env.DB.prepare(
            `INSERT OR IGNORE INTO admin_users (
              id, full_name, role, role_label, email, phone, auth_method, password_hash, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              seed.id,
              seed.full_name,
              seed.role,
              seed.role_label,
              seed.email,
              seed.phone,
              seed.auth_method,
              seed.password_hash,
              seed.is_active
            )
            .run()
            .catch(() => {});
        }
      }
      return normalizedDbUsers;
    }
  } catch {
    // Table not migrated yet — fall back to deterministic PBKDF2 seed
  }
  return seedUsers;
}

async function ensureAdminUsersTable(env: Env): Promise<void> {
  if (!env?.DB) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      role_label TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT UNIQUE,
      auth_method TEXT NOT NULL CHECK (auth_method IN ('google', 'password')),
      password_hash TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      avatar_url TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      last_login_at TEXT
    )`
  ).run();
  for (const u of INITIAL_ADMIN_USERS) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO admin_users (
        id, full_name, role, role_label, email, phone, auth_method, password_hash, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        u.id,
        u.full_name,
        u.role,
        u.role_label,
        u.email,
        u.phone,
        u.auth_method,
        u.password_hash,
        u.is_active
      )
      .run();
  }
}

async function ensureEnterpriseTables(env: Env): Promise<void> {
  if (!env?.DB) return;
  await Promise.allSettled([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        admin_email TEXT NOT NULL,
        admin_name TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        payload_summary TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ).run(),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS product_combos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        companion_product_id INTEGER NOT NULL,
        bundle_discount_percent INTEGER DEFAULT 8,
        bundle_label TEXT DEFAULT 'Mua kèm tiết kiệm 8%',
        sort_order INTEGER DEFAULT 1
      )`
    ).run(),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS product_reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        author_name TEXT NOT NULL,
        author_phone TEXT,
        rating INTEGER DEFAULT 5,
        title TEXT,
        content TEXT NOT NULL,
        review_type TEXT DEFAULT 'REVIEW',
        is_verified_buyer INTEGER DEFAULT 0,
        is_approved INTEGER DEFAULT 0,
        is_pinned INTEGER DEFAULT 0,
        admin_reply TEXT,
        replied_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ).run(),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS inventory_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        variant_id INTEGER NOT NULL,
        delta_quantity INTEGER NOT NULL,
        quantity_before INTEGER NOT NULL,
        quantity_after INTEGER NOT NULL,
        reason TEXT NOT NULL,
        reference_order_code TEXT,
        note TEXT,
        admin_email TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ).run(),
  ]);
}

let reviewAndOrderColsEnsured = false;

async function ensureReviewAndOrderColumns(env: Env): Promise<void> {
  if (reviewAndOrderColsEnsured || !env?.DB) return;
  await ensureEnterpriseTables(env);
  const statements = [
    `ALTER TABLE product_reviews ADD COLUMN source TEXT NOT NULL DEFAULT 'website'`,
    `ALTER TABLE product_reviews ADD COLUMN order_code TEXT`,
    `ALTER TABLE product_reviews ADD COLUMN author_location TEXT`,
    `CREATE INDEX IF NOT EXISTS idx_product_reviews_approved ON product_reviews(is_approved, product_id, id)`,
    `ALTER TABLE orders ADD COLUMN rewards_json TEXT`,
    `CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code)`,
  ];
  for (const sql of statements) {
    try {
      await env.DB.prepare(sql).run();
    } catch {
      // Column or index already exists
    }
  }
  reviewAndOrderColsEnsured = true;
}

function sanitizePublicReview(
  row: ProductReview,
  productMap?: Map<number, { title: string; handle: string }>
): ProductReview {
  const prod = row.product_id > 0 ? productMap?.get(Number(row.product_id)) : undefined;
  return {
    id: Number(row.id),
    product_id: Number(row.product_id),
    product_title: row.product_title || prod?.title || undefined,
    product_handle: row.product_handle || prod?.handle || undefined,
    author_name: row.author_name,
    rating: Number(row.rating) || 5,
    title: row.title ?? null,
    content: row.content,
    review_type: row.review_type === 'QA' ? 'QA' : 'REVIEW',
    is_verified_buyer: Number(row.is_verified_buyer) === 1 ? 1 : 0,
    is_approved: Number(row.is_approved) === 1 ? 1 : 0,
    is_pinned: Number(row.is_pinned) === 1 ? 1 : 0,
    source: row.source || 'website',
    author_location: row.author_location ?? null,
    admin_reply: row.admin_reply ?? null,
    replied_at: row.replied_at ?? null,
    created_at: row.created_at,
  };
}

async function recordAuditD1(
  env: Env,
  admin: AdminUser,
  action: string,
  entityType: string,
  entityId: string | number | null,
  summary: string
): Promise<void> {
  if (!env?.DB) return;
  try {
    await ensureEnterpriseTables(env);
    await env.DB.prepare(
      `INSERT INTO admin_audit_logs (admin_email, admin_name, action, entity_type, entity_id, payload_summary)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(
        admin.email,
        admin.full_name,
        action,
        entityType,
        entityId !== null && entityId !== undefined ? String(entityId) : null,
        summary.slice(0, 400)
      )
      .run();
  } catch {
    // Non-blocking audit log
  }
}

async function getCustomerIdFromSession(request: Request, env: Env): Promise<number | null> {
  const token = extractBearerToken(request);
  if (!token) return null;
  if (env?.KV) {
    try {
      const val = await env.KV.get(`customer_session:${token}`);
      if (val && Number.isFinite(Number(val))) return Number(val);
    } catch {
      // fallback to memory
    }
  }
  const mem = memoryCustomerSessions.get(token);
  if (mem && mem.expiresAt > Date.now()) return mem.customerId;
  return null;
}

async function generateVietQrSvg(orderCode: string, amount: number): Promise<string> {
  const digestBuf = await crypto.subtle.digest(
    'SHA-256',
    textEncoder.encode(`${orderCode}:${amount}`)
  );
  const hash = new Uint8Array(digestBuf);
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

// ============================================================================
// D1 Hydration Layer (D1 Tables -> Native Phúc Thọ Products & R2 Media Paths)
// ============================================================================

const FALLBACK_ARTICLE_BY_HANDLE = new Map(INITIAL_ARTICLES.map((a) => [a.handle, a]));

async function loadStoreSettings(
  env: Env,
  ctx?: WorkerExecCtx,
  bypassCache = false
): Promise<StoreSettings> {
  const fetchFromD1 = async (): Promise<StoreSettings> => {
    try {
      const row = await env.DB.prepare('SELECT value_json FROM store_settings WHERE key = ?')
        .bind('main')
        .first<{ value_json: string }>();

      if (!row?.value_json) {
        return structuredClone(INITIAL_STORE_SETTINGS);
      }

      const parsed = JSON.parse(row.value_json) as Partial<StoreSettings>;
      return {
        ...structuredClone(INITIAL_STORE_SETTINGS),
        ...parsed,
        order_ops: getEffectiveOrderOps(parsed.order_ops),
        hero_source: parsed.hero_source === 'admin' ? 'admin' : 'code',
        bank_config: normalizeBankConfig(parsed.bank_config || INITIAL_STORE_SETTINGS.bank_config),
      };
    } catch {
      return structuredClone(INITIAL_STORE_SETTINGS);
    }
  };

  if (bypassCache) return fetchFromD1();
  return readCachedJsonData(env, ctx, {
    key: 'store_settings',
    memoryTtlMs: 15_000,
    kvTtlSec: 600,
    loader: fetchFromD1,
  });
}

async function loadHomepageMedia(
  env: Env,
  ctx?: WorkerExecCtx,
  bypassCache = false
): Promise<HomepageMediaItem[]> {
  const fetchFromD1 = async (): Promise<HomepageMediaItem[]> => {
    try {
      const { results } = await env.DB.prepare('SELECT * FROM site_media').all<Record<string, unknown>>();
      if (!results || results.length === 0) {
        return structuredClone(HOMEPAGE_MEDIA_LIST);
      }

      const mergedBySlot = new Map<string, HomepageMediaItem>(
        HOMEPAGE_MEDIA_LIST.map((item) => [item.slot, { ...item }])
      );

      for (const row of results) {
        const slot = String(row.slot_key || row.slot || row.key || '').trim();
        if (!slot) continue;
        const fallback = HOMEPAGE_MEDIA_BY_SLOT[slot];
        const rawR2Key = String(row.r2_key || row.object_key || fallback?.r2_key || '').trim();
        const rawUrl = String(
          row.public_url ||
            row.web_url ||
            row.url ||
            row.image_url ||
            row.src ||
            (rawR2Key ? `/media/${rawR2Key}` : fallback?.public_url || '')
        ).trim();

        // Strictly allow safe internal /media/* paths only (zero legacy third-party CDNs)
        const safePublicUrl = rawUrl.startsWith('/media/')
          ? rawUrl
          : fallback?.public_url || (rawR2Key ? `/media/${rawR2Key}` : '/media/defaults/product-placeholder.svg');

        const safeFallbackSrc = '/media/defaults/product-placeholder.svg';

        const isActive = row.is_active !== undefined && row.is_active !== null ? Number(row.is_active) : 1;
        if (isActive === 0) {
          mergedBySlot.delete(slot);
          continue;
        }

        mergedBySlot.set(slot, {
          slot,
          title: String(row.title || row.label || fallback?.title || slot),
          section: String(row.section || fallback?.section || 'homepage'),
          target_handle:
            typeof row.target_handle === 'string'
              ? row.target_handle
              : fallback?.target_handle ?? null,
          target_link:
            typeof row.target_link === 'string'
              ? row.target_link
              : typeof row.link === 'string'
              ? row.link
              : fallback?.target_link ?? null,
          r2_key: rawR2Key,
          public_url: safePublicUrl,
          fallback_src: safeFallbackSrc,
          alt_text: String(row.alt_text || row.alt || row.title || fallback?.alt_text || slot),
          sort_order:
            row.sort_order !== undefined && row.sort_order !== null
              ? Number(row.sort_order)
              : fallback?.sort_order ?? 99,
          is_active: isActive,
        });
      }

      return Array.from(mergedBySlot.values()).sort((a, b) => a.sort_order - b.sort_order);
    } catch {
      return structuredClone(HOMEPAGE_MEDIA_LIST);
    }
  };

  if (bypassCache) return fetchFromD1();
  return readCachedJsonData(env, ctx, {
    key: 'homepage_media',
    memoryTtlMs: 15_000,
    kvTtlSec: 600,
    loader: fetchFromD1,
  });
}

async function loadCollections(
  env: Env,
  ctx?: WorkerExecCtx,
  bypassCache = false
): Promise<Collection[]> {
  const fetchFromD1 = async (): Promise<Collection[]> => {
    try {
      const { results } = await env.DB.prepare(
        'SELECT * FROM collections ORDER BY sort_order ASC, id ASC'
      ).all<Collection>();

      if (results.length === 0) {
        return structuredClone(CATALOG_COLLECTIONS);
      }

      return results.map((col) => {
        const fallback = CATALOG_COLLECTION_BY_HANDLE.get(col.handle);
        return {
          ...col,
          banner_url: col.banner_url || fallback?.banner_url || '',
        };
      });
    } catch {
      return structuredClone(CATALOG_COLLECTIONS);
    }
  };

  if (bypassCache) return fetchFromD1();
  return readCachedJsonData(env, ctx, {
    key: 'collections',
    memoryTtlMs: 15_000,
    kvTtlSec: 600,
    loader: fetchFromD1,
  });
}

async function loadHydratedProducts(
  env: Env,
  activeOnly = false,
  ctx?: WorkerExecCtx
): Promise<Product[]> {
  const fetchFromD1 = async (): Promise<Product[]> => {
    try {
      const productQuery = activeOnly
        ? "SELECT * FROM products WHERE status = 'active' ORDER BY id ASC"
        : 'SELECT * FROM products ORDER BY id DESC';

    const safeAll = async <T,>(primarySql: string, fallbackSql?: string): Promise<T[]> => {
      try {
        const r = await env.DB.prepare(primarySql).all<T>();
        return r.results || [];
      } catch {
        if (!fallbackSql) return [];
        try {
          const r2 = await env.DB.prepare(fallbackSql).all<T>();
          return r2.results || [];
        } catch {
          return [];
        }
      }
    };

    let productsRows: Record<string, unknown>[] = [];
    let variantsRows: ProductVariant[] = [];
    let imagesRows: ProductImage[] = [];
    let prodColsRows: { product_id: number; collection_id: number }[] = [];
    let colsRows: { id: number; handle: string }[] = [];

    // Fast path: execute all 5 D1 catalog reads in 1 single batch round-trip
    try {
      const batchRes = await env.DB.batch([
        env.DB.prepare(productQuery),
        env.DB.prepare('SELECT * FROM product_variants ORDER BY position ASC, id ASC'),
        env.DB.prepare('SELECT * FROM product_images ORDER BY position ASC, id ASC'),
        env.DB.prepare('SELECT product_id, collection_id FROM product_collections ORDER BY position ASC'),
        env.DB.prepare('SELECT id, handle FROM collections'),
      ]);
      productsRows = (batchRes[0]?.results || []) as Record<string, unknown>[];
      variantsRows = (batchRes[1]?.results || []) as ProductVariant[];
      imagesRows = (batchRes[2]?.results || []) as ProductImage[];
      prodColsRows = (batchRes[3]?.results || []) as { product_id: number; collection_id: number }[];
      colsRows = (batchRes[4]?.results || []) as { id: number; handle: string }[];
    } catch {
      // Fallback for older D1 schemas missing position column
      [productsRows, variantsRows, imagesRows, prodColsRows, colsRows] = await Promise.all([
        safeAll<Record<string, unknown>>(productQuery, 'SELECT * FROM products ORDER BY id ASC'),
        safeAll<ProductVariant>(
          'SELECT * FROM product_variants ORDER BY position ASC, id ASC',
          'SELECT * FROM product_variants ORDER BY id ASC'
        ),
        safeAll<ProductImage>(
          'SELECT * FROM product_images ORDER BY position ASC, id ASC',
          'SELECT * FROM product_images ORDER BY id ASC'
        ),
        safeAll<{ product_id: number; collection_id: number }>(
          'SELECT product_id, collection_id FROM product_collections ORDER BY position ASC',
          'SELECT product_id, collection_id FROM product_collections'
        ),
        safeAll<{ id: number; handle: string }>('SELECT id, handle FROM collections'),
      ]);
    }

    if (productsRows.length === 0) {
      return structuredClone(CATALOG_PRODUCTS);
    }

    const productsRes = { results: productsRows };
    const variantsRes = { results: variantsRows };
    const imagesRes = { results: imagesRows };
    const prodColsRes = { results: prodColsRows };
    const colsRes = { results: colsRows };

    const colHandleById = new Map(colsRes.results.map((c) => [c.id, c.handle]));
    const variantsByProduct = new Map<number, ProductVariant[]>();
    for (const v of variantsRes.results) {
      const list = variantsByProduct.get(v.product_id) || [];
      list.push(v);
      variantsByProduct.set(v.product_id, list);
    }

    const imagesByProduct = new Map<number, ProductImage[]>();
    for (const img of imagesRes.results) {
      const r2Key = img.r2_key || (img.src?.startsWith('/media/') ? img.src.slice('/media/'.length) : null);
      const normalizedImg: ProductImage = {
        ...img,
        r2_key: r2Key,
        src: resolveProductImageSrc({ ...img, r2_key: r2Key }),
        fallback_src: '/media/defaults/product-placeholder.svg',
      };
      const list = imagesByProduct.get(img.product_id) || [];
      list.push(normalizedImg);
      imagesByProduct.set(img.product_id, list);
    }

    const colHandlesByProduct = new Map<number, string[]>();
    for (const pc of prodColsRes.results) {
      const handle = colHandleById.get(pc.collection_id);
      if (!handle) continue;
      const list = colHandlesByProduct.get(pc.product_id) || [];
      list.push(handle);
      colHandlesByProduct.set(pc.product_id, list);
    }

    return productsRes.results.map((row) => {
      const id = Number(row.id);
      const handle = String(row.handle || '');
      const title = String(row.title || '');
      const vendor = String(row.vendor || 'Phúc Thọ');
      const catalogFallback = CATALOG_PRODUCT_BY_HANDLE.get(handle);
      const dbVariants = variantsByProduct.get(id) || [];
      const dbImages = imagesByProduct.get(id) || [];
      const dbColHandles = colHandlesByProduct.get(id) || [];

      // Use real D1 images first, or real catalog images (zero SVG placeholders!)
      const finalImages: ProductImage[] =
        dbImages.length > 0 ? dbImages : catalogFallback?.images || [];

      const finalVariants = dbVariants.length > 0 ? dbVariants : catalogFallback?.variants || [];
      const canonicalSku = String(
        (row.sku as string | null) || finalVariants[0]?.sku || ''
      ).trim();
      const isPublic =
        row.is_public === undefined || row.is_public === null ? 1 : Number(row.is_public) === 0 ? 0 : 1;

      return {
        id,
        title,
        handle,
        body_html:
          (row.body_html as string | null) ||
          catalogFallback?.body_html ||
          `<p>${title} chính hãng tại Thực Dưỡng Hiện Đại Phúc Thọ.</p>`,
        vendor,
        product_type: String(row.product_type || 'Thực Phẩm Thực Dưỡng'),
        tags: String(row.tags || ''),
        sku: canonicalSku,
        haravan_product_id: String(row.haravan_product_id || ''),
        haravan_handle: String(row.haravan_handle || ''),
        show_contact_price: Number(row.show_contact_price || 0) === 1 ? 1 : 0,
        is_public: isPublic,
        unit_spec: String(row.unit_spec || ''),
        cost_price: Number(row.cost_price ?? finalVariants[0]?.cost_price ?? 0),
        has_gift_promo: Number(row.has_gift_promo || 0),
        gift_min_quantity: Number(row.gift_min_quantity || 2),
        gift_description: (row.gift_description as string | undefined) || catalogFallback?.gift_description,
        is_new: Number(row.is_new || 0),
        is_best_seller: Number(row.is_best_seller || 0),
        status: (row.status as Product['status']) || 'active',
        created_at: String(row.created_at || new Date().toISOString()),
        updated_at: String(row.updated_at || new Date().toISOString()),
        collection_handles:
          dbColHandles.length > 0
            ? dbColHandles
            : catalogFallback?.collection_handles || ['thuc-pham-thuc-duong'],
        variants: finalVariants,
        images: finalImages,
      };
    }).filter((p) => (!activeOnly ? true : p.status === 'active' && p.is_public !== 0));
    } catch {
      return structuredClone(CATALOG_PRODUCTS);
    }
  };

  if (!activeOnly) return fetchFromD1();
  return readCachedJsonData(env, ctx, {
    key: 'active_products',
    memoryTtlMs: 15_000,
    kvTtlSec: 300,
    loader: fetchFromD1,
  });
}

async function loadPromotions(
  env: Env,
  activeOnly = false,
  ctx?: WorkerExecCtx
): Promise<Promotion[]> {
  const fetchFromD1 = async (): Promise<Promotion[]> => {
    try {
      const query = activeOnly
        ? 'SELECT * FROM promotions WHERE is_active = 1 ORDER BY id DESC'
        : 'SELECT * FROM promotions ORDER BY id DESC';
      const { results } = await env.DB.prepare(query).all<Promotion>();
      return results;
    } catch {
      return [];
    }
  };

  if (!activeOnly) return fetchFromD1();
  return readCachedJsonData(env, ctx, {
    key: 'active_promotions',
    memoryTtlMs: 15_000,
    kvTtlSec: 300,
    loader: fetchFromD1,
  });
}

async function loadArticles(env: Env, ctx?: WorkerExecCtx): Promise<Article[]> {
  const fetchFromD1 = async (): Promise<Article[]> => {
    const canonical40 = HEALTH_ARTICLES_20.filter((a) => a.is_published === 1).map((record) => ({
      id: record.id,
      blog_handle: 'cam-nang-suc-khoe',
      title: record.title,
      handle: record.slug,
      excerpt: record.meta_description,
      body_html: record.content_markdown,
      cover_image: record.cover_image_url,
      author: record.author,
      read_time: `${record.reading_minutes} phút đọc`,
      published_at: record.published_at,
      is_published: record.is_published,
    }));
    try {
      const { results } = await env.DB.prepare(
        'SELECT * FROM articles WHERE is_published = 1 ORDER BY published_at DESC, id DESC'
      ).all<Article>();

      if (results.length === 0) {
        return canonical40;
      }

      const mappedDb = results.map((art) => {
        const fallback = FALLBACK_ARTICLE_BY_HANDLE.get(art.handle);
        return {
          ...art,
          cover_image: art.cover_image || fallback?.cover_image || INITIAL_ARTICLES[0].cover_image,
          author: art.author || fallback?.author || 'Thực Dưỡng Phúc Thọ',
          read_time: art.read_time || fallback?.read_time || '4 phút đọc',
        };
      });

      const seenHandles = new Set(mappedDb.map((a) => a.handle));
      const missingCanonical = canonical40.filter((a) => !seenHandles.has(a.handle));
      return [...missingCanonical, ...mappedDb];
    } catch {
      return canonical40;
    }
  };

  return readCachedJsonData(env, ctx, {
    key: 'published_articles',
    memoryTtlMs: 15_000,
    kvTtlSec: 600,
    loader: fetchFromD1,
  });
}

async function loadPages(env: Env, ctx?: WorkerExecCtx): Promise<StaticPage[]> {
  const fetchFromD1 = async (): Promise<StaticPage[]> => {
    try {
      const { results } = await env.DB.prepare(
        'SELECT * FROM pages WHERE is_published = 1 ORDER BY id ASC'
      ).all<StaticPage>();
      return results.length > 0 ? results : structuredClone(INITIAL_PAGES);
    } catch {
      return structuredClone(INITIAL_PAGES);
    }
  };

  return readCachedJsonData(env, ctx, {
    key: 'published_pages',
    memoryTtlMs: 15_000,
    kvTtlSec: 600,
    loader: fetchFromD1,
  });
}

const workerFallbackRateLimitStore = createMemoryRateLimitStore();

async function enforceWorkerRateLimit(
  env: Env,
  request: Request,
  key: string,
  max: number,
  windowSec: number
): Promise<Response | null> {
  const store = env?.KV ? createKvRateLimitStore(env.KV) : workerFallbackRateLimitStore;
  const res = await checkRateLimit(store, { key, max, windowSec });
  if (!res.allowed) {
    return jsonResponse(
      { error: formatRateLimitMessage(res.retryAfterSec) },
      429,
      { 'Retry-After': String(res.retryAfterSec) }
    );
  }
  return null;
}

async function loadHydratedOrders(
  env: Env,
  filter?: { orderCode?: string; orderId?: number }
): Promise<Order[]> {
  if (!env?.DB) return [];
  try {
    const orderCode = filter?.orderCode?.trim().toUpperCase();
    const orderId =
      typeof filter?.orderId === 'number' && Number.isInteger(filter.orderId) && filter.orderId > 0
        ? filter.orderId
        : null;
    let orderRows: Record<string, unknown>[] = [];
    let itemRows: OrderItem[] = [];

    if (orderId !== null) {
      const one = await env.DB.prepare('SELECT * FROM orders WHERE id = ? LIMIT 1')
        .bind(orderId)
        .first<Record<string, unknown>>();
      if (!one) return [];
      orderRows = [one];
      const itemsRes = await env.DB.prepare(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC'
      )
        .bind(Number(one.id))
        .all<OrderItem>();
      itemRows = itemsRes.results || [];
    } else if (orderCode) {
      const one = await env.DB.prepare(
        'SELECT * FROM orders WHERE UPPER(order_code) = ? LIMIT 1'
      )
        .bind(orderCode)
        .first<Record<string, unknown>>();
      if (!one) return [];
      orderRows = [one];
      const itemsRes = await env.DB.prepare(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC'
      )
        .bind(Number(one.id))
        .all<OrderItem>();
      itemRows = itemsRes.results || [];
    } else {
      const [ordersRes, itemsRes] = await Promise.all([
        env.DB.prepare('SELECT * FROM orders ORDER BY id DESC').all<Record<string, unknown>>(),
        env.DB.prepare('SELECT * FROM order_items ORDER BY id ASC').all<OrderItem>(),
      ]);
      orderRows = ordersRes.results || [];
      itemRows = itemsRes.results || [];
    }

    const itemsByOrder = new Map<number, OrderItem[]>();
    for (const item of itemRows) {
      const list = itemsByOrder.get(item.order_id) || [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    }

    return orderRows.map((o) => {
      const id = Number(o.id);
      const shippingJson = String(o.shipping_address_json || '{}');
      let parsedAddr: Order['shipping_address'];
      try {
        parsedAddr = JSON.parse(shippingJson);
      } catch {
        parsedAddr = undefined;
      }

      return {
        id,
        order_code: String(o.order_code),
        customer_id: o.customer_id !== null ? Number(o.customer_id) : null,
        customer_name: String(o.customer_name),
        customer_phone: String(o.customer_phone),
        customer_email: String(o.customer_email || ''),
        shipping_address_json: shippingJson,
        shipping_address: parsedAddr,
        subtotal_price: Number(o.subtotal_price || 0),
        discount_amount: Number(o.discount_amount || 0),
        shipping_fee: Number(o.shipping_fee || 0),
        total_price: Number(o.total_price || 0),
        payment_method: (o.payment_method as PaymentMethod) || 'COD',
        financial_status: (o.financial_status as FinancialStatus) || 'pending',
        fulfillment_status: (o.fulfillment_status as FulfillmentStatus) || 'unfulfilled',
        shipping_carrier: (o.shipping_carrier as ShippingCarrier | null) || null,
        tracking_code: (o.tracking_code as string | null) || null,
        promo_code: (o.promo_code as string | null) || null,
        customer_note: (o.customer_note as string | null) || null,
        admin_note: (o.admin_note as string | null) || null,
        rewards_json: (o.rewards_json as string | null) || null,
        created_at: String(o.created_at || new Date().toISOString()),
        items: itemsByOrder.get(id) || [],
      };
    });
  } catch {
    return [];
  }
}

async function deleteKvPrefix(env: Env, prefix: string): Promise<void> {
  if (!env?.KV?.list) return;
  try {
    const listed = await env.KV.list({ prefix, limit: 100 });
    if (listed.keys.length > 0) {
      await Promise.allSettled(listed.keys.map((k) => env.KV.delete(k.name)));
    }
  } catch {
    // Non-blocking KV prefix cleanup
  }
}

async function invalidateStorefrontCaches(env: Env): Promise<void> {
  // 1. Immediately clear L0 isolate memory and bump global epoch (instantly invalidates all L1/L2 routes & hosts)
  clearIsolateDataCache();
  const tasks: Promise<unknown>[] = [bumpStorefrontCacheEpoch(env)];

  const cacheKv = getCacheKv(env);
  if (cacheKv) {
    tasks.push(
      cacheKv.delete(HOME_CACHE_KEY),
      cacheKv.delete(PRODUCTS_CACHE_KEY),
      cacheKv.delete(HOMEPAGE_MEDIA_CACHE_KEY),
      cacheKv.delete('v2:health_goals:v1'),
      cacheKv.delete('cache:sitemap:v1'),
      cacheKv.delete('cache:sitemap:v2'),
      cacheKv.delete('cache:llms:v1'),
      cacheKv.delete('cache:llms-full:v1')
    );
  }
  if (env?.KV) {
    if (env.KV !== cacheKv) {
      tasks.push(
        env.KV.delete(HOME_CACHE_KEY),
        env.KV.delete(PRODUCTS_CACHE_KEY),
        env.KV.delete(HOMEPAGE_MEDIA_CACHE_KEY)
      );
    }
    tasks.push(deleteKvPrefix(env, 'cache:reviews:'), deleteKvPrefix(env, 'seo:'));
  }

  const edgeCache = getCloudflareEdgeCache();
  if (edgeCache) {
    for (const origin of getObservedEdgeOrigins()) {
      for (const path of [
        '/api/storefront/home',
        '/api/products',
        '/api/homepage-media',
        '/sitemap.xml',
        '/llms.txt',
        '/llms-full.txt',
      ]) {
        tasks.push(edgeCache.delete(new Request(`${origin}${path}`)));
      }
    }
  }
  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

// ============================================================================
// Worker Fetch Handler
// ============================================================================

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx?: { waitUntil?(promise: Promise<unknown>): void }
  ): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;
    const routingCtx = resolvePublicOriginContext(request, env, CANONICAL_ORIGIN);

    // Handle Cross-Account CORS preflight strictly for allowlisted origins
    if (method === 'OPTIONS' && pathname.startsWith('/api/')) {
      const preflightHeaders = buildCrossAccountCorsHeaders(request, env, CANONICAL_ORIGIN, {
        isPreflight: true,
      });
      return new Response(null, {
        status: 204,
        headers: {
          ...SECURITY_HEADERS,
          ...preflightHeaders,
        },
      });
    }

    // Optional canonical host redirect (only when ENFORCE_CANONICAL_HOST="true")
    if (routingCtx.shouldRedirectToCanonical && routingCtx.redirectUrl) {
      return new Response(null, {
        status: 301,
        headers: {
          ...SECURITY_HEADERS,
          Location: routingCtx.redirectUrl,
          'Cache-Control': 'public, max-age=300',
        },
      });
    }

    const handleRequest = async (): Promise<Response> => {
    try {
      // ======================================================================
      // 1. R2 Media Asset Serving (GET /media/*, /r2/*, /api/r2/assets/*)
      // ======================================================================
      if (
        (method === 'GET' || method === 'HEAD') &&
        (pathname.startsWith('/media/') ||
          pathname.startsWith('/r2/') ||
          pathname.startsWith('/api/r2/assets/'))
      ) {
        const prefix = pathname.startsWith('/media/')
          ? '/media/'
          : pathname.startsWith('/r2/')
          ? '/r2/'
          : '/api/r2/assets/';
        const objectKey = safeDecode(pathname.slice(prefix.length));
        if (!objectKey || !isSafeR2Key(objectKey)) {
          return jsonResponse({ error: 'Invalid media asset key' }, 400);
        }

        if (objectKey === 'defaults/product-placeholder.svg') {
          return new Response(method === 'HEAD' ? null : MACROBIOTIC_PLACEHOLDER_SVG, {
            status: 200,
            headers: {
              'Content-Type': 'image/svg+xml; charset=utf-8',
              'Cache-Control': 'public, max-age=3600',
              'X-Media-Source': 'placeholder-svg',
            },
          });
        }

        // 1. Resolve directly from bound Cloudflare R2 bucket (exact + prefix/ext/folder resolution)
        const r2 = getR2Bucket(env);
        if (r2) {
          const hit = await resolveR2Object(r2, objectKey);
          if (hit) {
            const headers = new Headers();
            hit.obj.writeHttpMetadata(headers);
            if (!headers.get('Content-Type')) {
              headers.set('Content-Type', inferImageContentType(hit.matchedKey));
            }
            headers.set('ETag', hit.obj.httpEtag);
            headers.set('Cache-Control', 'public, max-age=31536000, immutable');
            headers.set('X-Media-Source', hit.source);
            headers.set('X-Content-Type-Options', 'nosniff');
            if (isEtagMatch(request.headers.get('If-None-Match'), hit.obj.httpEtag)) {
              try {
                await hit.obj.body?.cancel?.();
              } catch {
                // ignore stream cancel error
              }
              return new Response(null, { status: 304, headers });
            }
            return new Response(method === 'HEAD' ? null : hit.obj.body, { headers });
          }
        }

        // 2. Optional R2_PUBLIC_URL upstream proxy (when configured via Worker env var)
        const r2PublicBase = (env?.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');
        if (r2PublicBase) {
          try {
            const upstream = await fetch(`${r2PublicBase}/${objectKey}`);
            const ct = (upstream.headers.get('Content-Type') || '').toLowerCase();
            if (upstream.ok && ct.startsWith('image/') && !ct.includes('svg')) {
              const headers = new Headers();
              headers.set('Content-Type', ct);
              headers.set('Cache-Control', 'public, max-age=86400');
              headers.set('X-Media-Source', 'r2-public-url');
              return new Response(method === 'HEAD' ? null : upstream.body, { headers });
            }
          } catch {
            // continue to bundled asset fallback
          }
        }

        // 3. Exact bundled product & homepage assets in dist/media/ (and direct dist/ paths like /blog-assets/*)
        if (env?.ASSETS) {
          for (const assetPathname of [`/media/${objectKey}`, `/${objectKey}`]) {
            try {
              const assetReq = new Request(new URL(assetPathname, request.url), { method });
              const assetRes = await env.ASSETS.fetch(assetReq);
              const ct = (assetRes.headers.get('Content-Type') || '').toLowerCase();
              if (assetRes.ok && ct.startsWith('image/')) {
                const headers = new Headers(assetRes.headers);
                headers.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
                headers.set(
                  'X-Media-Source',
                  assetPathname.startsWith('/media/') ? 'assets-exact' : 'assets-direct'
                );
                return new Response(method === 'HEAD' ? null : assetRes.body, { status: 200, headers });
              }
            } catch {
              // continue trying next asset candidate
            }
          }

          // 4. Thematic bundled macrobiotic photo fallback (short TTL so newly uploaded R2 photos take effect immediately)
          const fallbackAssetPath = getFallbackAssetPathForMediaKey(objectKey);
          if (fallbackAssetPath) {
            try {
              const fbReq = new Request(new URL(fallbackAssetPath, request.url), { method });
              const fbRes = await env.ASSETS.fetch(fbReq);
              const ct = (fbRes.headers.get('Content-Type') || '').toLowerCase();
              if (fbRes.ok && ct.startsWith('image/')) {
                const headers = new Headers(fbRes.headers);
                headers.set('Cache-Control', 'public, max-age=60, must-revalidate');
                headers.set('X-Media-Source', 'category-fallback');
                return new Response(method === 'HEAD' ? null : fbRes.body, { status: 200, headers });
              }
            } catch {
              // ignore
            }
          }
        }

        // 5. Final macrobiotic SVG placeholder (zero legacy third-party CDN redirects)
        return new Response(method === 'HEAD' ? null : MACROBIOTIC_PLACEHOLDER_SVG, {
          status: 200,
          headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=60, must-revalidate',
            'X-Media-Source': 'placeholder-svg',
          },
        });
      }

      // ======================================================================
      // 1B. GET /api/homepage-media — Multi-Layer Edge + KV + D1 Cache
      // ======================================================================
      if (pathname === '/api/homepage-media' && (method === 'GET' || method === 'HEAD')) {
        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'homepage-media',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 120,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 600,
            allowedQueryParams: [],
          },
          async () => {
            const items = await loadHomepageMedia(env, ctx);
            return {
              body: JSON.stringify({
                worker: 'thucduongphuctho-commerce',
                items,
                media_by_slot: toHomepageMediaBySlot(items),
              }),
            };
          }
        );
      }

      // ======================================================================
      // 2. GET /api/products — Primary D1 Catalog Endpoint (Multi-Layer Edge + KV)
      // ======================================================================
      if (pathname === '/api/products' && (method === 'GET' || method === 'HEAD')) {
        const collectionParam = (url.searchParams.get('collection') || '').trim();
        const searchParam = (url.searchParams.get('q') || '').trim();
        const hasFilters = Boolean(collectionParam || searchParam);

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: hasFilters ? 'products-filtered' : 'products-all',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: hasFilters ? 30 : 60,
            edgeMaxAgeSec: hasFilters ? 60 : 120,
            staleWhileRevalidateSec: hasFilters ? 120 : 300,
            kvTtlSec: hasFilters ? 180 : 300,
            allowedQueryParams: ['collection', 'q'],
          },
          async () => {
            const [allProducts, collections] = await Promise.all([
              loadHydratedProducts(env, true, ctx),
              loadCollections(env, ctx),
            ]);

            const filtered = hasFilters
              ? filterAndSortProducts(allProducts, {
                  collectionHandle: collectionParam || undefined,
                  searchQuery: searchParam || undefined,
                  sort: 'featured',
                })
              : allProducts;

            return {
              body: JSON.stringify({
                products: filtered,
                collections,
                total: filtered.length,
              }),
            };
          }
        );
      }

      // ======================================================================
      // 2.5. UPGRADE PLAN V2 — 5 DETERMINISTIC API ROUTES (Edge + KV + D1)
      // ======================================================================

      // 2.5.1 GET /api/v2/health-goals (Edge + KV cached 3600s)
      if (pathname === '/api/v2/health-goals' && (method === 'GET' || method === 'HEAD')) {
        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'v2-health-goals',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 300,
            edgeMaxAgeSec: 600,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 3600,
            allowedQueryParams: [],
          },
          async () => {
            const allProducts = await loadHydratedProducts(env, true, ctx);
            const goals = getHealthGoalStats(allProducts);
            return {
              body: JSON.stringify({
                health_goals: goals,
                total_groups: goals.length,
              }),
            };
          }
        );
      }

      // 2.5.2 GET /api/v2/products?goal=&diet=&max_prep=&q=&collection=
      if (pathname === '/api/v2/products' && (method === 'GET' || method === 'HEAD')) {
        const goal = (url.searchParams.get('goal') || '').trim().slice(0, 64);
        const diet = (url.searchParams.get('diet') || '').trim().slice(0, 64);
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
        const collection = (url.searchParams.get('collection') || '').trim().slice(0, 64);
        const rawMaxPrep = Number(url.searchParams.get('max_prep') || '');
        const maxPrep =
          Number.isFinite(rawMaxPrep) && rawMaxPrep > 0 && rawMaxPrep <= 180
            ? Math.floor(rawMaxPrep)
            : null;

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'v2-products',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 120,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 300,
            allowedQueryParams: ['goal', 'diet', 'max_prep', 'q', 'collection'],
          },
          async () => {
            const allProducts = await loadHydratedProducts(env, true, ctx);
            const filtered = filterProductsV2(allProducts, {
              goal,
              diet,
              maxPrep,
              q,
              collection,
            });
            return {
              body: JSON.stringify({
                products: filtered,
                total: filtered.length,
                filters: { goal: goal || null, diet: diet || null, max_prep: maxPrep, q: q || null },
              }),
            };
          }
        );
      }

      // 2.5.3 GET /api/v2/products/:slug
      if (pathname.startsWith('/api/v2/products/') && (method === 'GET' || method === 'HEAD')) {
        const rawSlug = pathname.slice('/api/v2/products/'.length);
        const slug = (safeDecode(rawSlug) || '').trim().slice(0, 160);
        if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
          return jsonResponse({ error: 'Đường dẫn sản phẩm không hợp lệ.' }, 400);
        }

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'v2-product-detail',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 120,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 300,
            allowedQueryParams: [],
          },
          async () => {
            const allProducts = await loadHydratedProducts(env, true, ctx);
            const found = allProducts.find((p) => p.handle === slug && p.status === 'active');
            if (!found) {
              return {
                status: 404,
                cacheable: false,
                body: JSON.stringify({ error: 'Không tìm thấy sản phẩm.' }),
              };
            }

            let productWithExpiry = found;
            if (env?.DB && found.variants.length > 0) {
              try {
                const vIds = found.variants.map((v) => v.id);
                const placeholders = vIds.map(() => '?').join(',');
                const batchRows = await env.DB.prepare(
                  `SELECT variant_id, MIN(expiry_date) AS nearest_expiry_date
                   FROM inventory_batches
                   WHERE status = 'active'
                     AND (on_hand_qty - reserved_qty) > 0
                     AND expiry_date IS NOT NULL
                     AND expiry_date > date('now')
                     AND variant_id IN (${placeholders})
                   GROUP BY variant_id`
                )
                  .bind(...vIds)
                  .all<{ variant_id: number; nearest_expiry_date: string | null }>();
                const expMap = new Map<number, string | null>();
                for (const row of batchRows.results || []) {
                  expMap.set(Number(row.variant_id), row.nearest_expiry_date || null);
                }
                productWithExpiry = {
                  ...found,
                  variants: found.variants.map((v) => ({
                    ...v,
                    nearest_expiry_date: expMap.get(v.id) ?? null,
                  })),
                };
              } catch {
                // Optional inventory_batches table before WMS migration
              }
            }

            const enriched = enrichProductV2(productWithExpiry);
            const smartBundle = getSmartBundleForProduct(productWithExpiry, allProducts);

            return {
              body: JSON.stringify({
                product: enriched,
                five_no_flags: enriched.v2.five_no_flags,
                prep_steps: enriched.v2.prep_steps,
                yin_yang_nature: enriched.v2.yin_yang_nature,
                yin_yang_note: enriched.v2.yin_yang_note,
                prep_minutes: enriched.v2.prep_minutes,
                diet_tags: enriched.v2.diet_tags,
                clean_ingredients: enriched.v2.clean_ingredients,
                smart_bundle: smartBundle,
              }),
            };
          }
        );
      }

      // 2.5.4 POST /api/v2/cart/evaluate
      if (pathname === '/api/v2/cart/evaluate' && method === 'POST') {
        const body = await parseJsonBody<{
          items?: Array<{ product_id?: number; variant_id?: number; quantity?: number }>;
        }>(request);
        const rawItems = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
        const [allProducts, storeSettings] = await Promise.all([
          loadHydratedProducts(env, true, ctx),
          loadStoreSettings(env, ctx),
        ]);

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

          const prod = allProducts.find((p) => p.id === productId && p.status === 'active');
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

        const evaluation = evaluateCartV2(verifiedItems, allProducts, storeSettings);
        return jsonResponse(evaluation);
      }

      // 2.5.5 GET /api/v2/orders/:id/reorder-link (Indexed 1-row D1 lookup + cached catalog)
      if (
        pathname.startsWith('/api/v2/orders/') &&
        pathname.endsWith('/reorder-link') &&
        method === 'GET'
      ) {
        const rawSegment = pathname
          .slice('/api/v2/orders/'.length, pathname.length - '/reorder-link'.length)
          .replace(/\/+$/, '');
        const orderKey = (safeDecode(rawSegment) || '').trim().slice(0, 40);
        if (!orderKey || !/^[a-zA-Z0-9_-]+$/.test(orderKey)) {
          return jsonResponse({ error: 'Mã đơn hàng không hợp lệ.' }, 400);
        }

        const isNumericId = /^\d+$/.test(orderKey);
        const numericId = isNumericId ? Number(orderKey) : null;
        const [matchedOrders, allProducts] = await Promise.all([
          numericId !== null
            ? loadHydratedOrders(env, { orderId: numericId })
            : loadHydratedOrders(env, { orderCode: orderKey }),
          loadHydratedProducts(env, true, ctx),
        ]);

        let order = matchedOrders[0];
        if (!order && numericId !== null) {
          const fallbackByCode = await loadHydratedOrders(env, { orderCode: orderKey });
          order = fallbackByCode[0];
        }

        if (!order) {
          return jsonResponse(
            { error: 'Không tìm thấy đơn hàng để tạo liên kết mua lại.' },
            404
          );
        }

        const schedule = computeReorderSchedule(order.items, allProducts, order.created_at);
        const restoreItems = order.items
          .filter((item) => !item.is_gift)
          .map((item) => {
            const prod = allProducts.find((p) => p.id === item.product_id);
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

        return jsonResponse({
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
      }

      // ======================================================================
      // 2.6 HEALTH GUIDE ARTICLE APIs (Multi-Layer Edge + KV + Cached Catalog)
      // ======================================================================

      // GET /api/articles?cluster=&q=
      if (pathname === '/api/articles' && (method === 'GET' || method === 'HEAD')) {
        const rawCluster = Number(url.searchParams.get('cluster') || '');
        const clusterId =
          Number.isInteger(rawCluster) && rawCluster >= 1 && rawCluster <= 12 ? rawCluster : null;
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'articles-list',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 120,
            edgeMaxAgeSec: 300,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 600,
            allowedQueryParams: ['cluster', 'q'],
          },
          async () => {
            const filtered = filterHealthArticles(HEALTH_ARTICLES_20, { clusterId, q });
            const clusterCounts = HEALTH_CLUSTERS.map((c) => ({
              ...c,
              article_count: HEALTH_ARTICLES_20.filter(
                (a) => a.is_published === 1 && a.cluster_id === c.id
              ).length,
            }));

            return {
              body: JSON.stringify({
                articles: filtered,
                total: filtered.length,
                clusters: clusterCounts,
              }),
            };
          }
        );
      }

      // GET /api/articles/by-product/:handle
      if (pathname.startsWith('/api/articles/by-product/') && (method === 'GET' || method === 'HEAD')) {
        const handle = (safeDecode(pathname.slice('/api/articles/by-product/'.length)) || '')
          .trim()
          .slice(0, 160);
        if (!handle || !/^[a-zA-Z0-9_-]+$/.test(handle)) {
          return jsonResponse({ error: 'Đường dẫn sản phẩm không hợp lệ.' }, 400);
        }

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'articles-by-product',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 120,
            edgeMaxAgeSec: 300,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 600,
            allowedQueryParams: [],
          },
          async () => {
            const matches = getRelatedArticlesForProductHandle(HEALTH_ARTICLES_20, handle, 3);
            return {
              body: JSON.stringify({
                product_handle: handle,
                articles: matches.map((m) => ({
                  id: m.article.id,
                  slug: m.article.slug,
                  title: m.article.title,
                  meta_description: m.article.meta_description,
                  cluster_id: m.article.cluster_id,
                  cluster_name: m.article.cluster_name,
                  cover_image_url: m.article.cover_image_url,
                  fallback_cover_url: m.article.fallback_cover_url || null,
                  cover_image_alt: m.article.cover_image_alt,
                  reading_minutes: m.article.reading_minutes,
                  custom_badge: m.custom_badge || null,
                  embed_position: m.embed_position,
                })),
              }),
            };
          }
        );
      }

      // GET /api/articles/:slug
      if (pathname.startsWith('/api/articles/') && (method === 'GET' || method === 'HEAD')) {
        const slug = (safeDecode(pathname.slice('/api/articles/'.length)) || '').trim().slice(0, 180);
        if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
          return jsonResponse({ error: 'Đường dẫn bài viết không hợp lệ.' }, 400);
        }

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'article-detail',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 120,
            edgeMaxAgeSec: 300,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 600,
            allowedQueryParams: [],
          },
          async () => {
            const article = findHealthArticleBySlug(HEALTH_ARTICLES_20, slug);
            if (!article) {
              return {
                status: 404,
                cacheable: false,
                body: JSON.stringify({ error: 'Không tìm thấy bài viết sức khỏe.' }),
              };
            }

            const activeProducts = await loadHydratedProducts(env, true, ctx);
            const allHandles = new Set<string>([
              ...extractEmbeddedHandlesFromMarkdown(article.content_markdown),
              ...article.product_links.map((l) => l.product_handle),
              ...article.combo_cta.product_handles,
            ]);
            const embeddedProducts = activeProducts.filter((p) => allHandles.has(p.handle));
            const relatedArticles = getRelatedHealthArticles(HEALTH_ARTICLES_20, article, 3);

            return {
              body: JSON.stringify({
                article,
                embedded_products: embeddedProducts,
                related_articles: relatedArticles,
              }),
            };
          }
        );
      }

      // POST /api/cart/add — Authoritative 1-click Add-to-Cart validation
      if (pathname === '/api/cart/add' && method === 'POST') {
        const body = await parseJsonBody<{
          product_id?: number;
          variant_id?: number;
          handle?: string;
          quantity?: number;
        }>(request);
        if (!body) {
          return jsonResponse({ error: 'Dữ liệu giỏ hàng không hợp lệ.' }, 400);
        }

        const activeProducts = await loadHydratedProducts(env, true, ctx);
        const rawHandle = typeof body.handle === 'string' ? body.handle.trim() : '';
        const productId = Number(body.product_id);
        const variantId = Number(body.variant_id);
        const quantity = Math.min(99, Math.max(1, Math.floor(Number(body.quantity) || 1)));

        const product = activeProducts.find(
          (p) =>
            (Number.isFinite(productId) && p.id === productId) ||
            (rawHandle && p.handle === rawHandle)
        );
        if (!product) {
          return jsonResponse({ error: 'Không tìm thấy sản phẩm để thêm vào giỏ.' }, 404);
        }
        const variant =
          product.variants.find((v) => Number.isFinite(variantId) && v.id === variantId) ||
          product.variants[0];
        if (!variant) {
          return jsonResponse({ error: 'Sản phẩm chưa có quy cách hợp lệ.' }, 400);
        }

        return jsonResponse({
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
      }

      // ======================================================================
      // 3. STOREFRONT API ENDPOINTS (Multi-Layer Edge + KV + D1)
      // ======================================================================

      // GET /api/public/theme-state — Deterministic active theme + next_switch_at
      if (pathname === '/api/public/theme-state' && (method === 'GET' || method === 'HEAD')) {
        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'theme-state',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 120,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 300,
            allowedQueryParams: [],
          },
          async () => {
            let config: ThemeSchedulerConfig = INITIAL_THEME_SCHEDULER_CONFIG;
            try {
              const kvVal = await env.KV.get(THEME_CONFIG_KV_KEY);
              if (kvVal) {
                config = JSON.parse(kvVal) as ThemeSchedulerConfig;
              } else {
                const row = await env.DB.prepare(
                  'SELECT value_json FROM store_settings WHERE key = ?'
                )
                  .bind('theme_scheduler_config')
                  .first<{ value_json: string }>();
                if (row?.value_json) {
                  config = JSON.parse(row.value_json) as ThemeSchedulerConfig;
                  scheduleBg(
                    ctx,
                    env.KV.put(THEME_CONFIG_KV_KEY, row.value_json, { expirationTtl: 3600 })
                  );
                }
              }
            } catch {
              config = INITIAL_THEME_SCHEDULER_CONFIG;
            }
            return {
              body: JSON.stringify(computeThemeState(config)),
            };
          }
        );
      }

      // GET /api/public/theme-stream — Deprecated SSE snapshot with 1h retry for legacy cached clients
      if (pathname === '/api/public/theme-stream' && method === 'GET') {
        let config: ThemeSchedulerConfig = INITIAL_THEME_SCHEDULER_CONFIG;
        try {
          const kvVal = await env.KV.get(THEME_CONFIG_KV_KEY);
          if (kvVal) config = JSON.parse(kvVal) as ThemeSchedulerConfig;
        } catch {
          config = INITIAL_THEME_SCHEDULER_CONFIG;
        }
        const payload = JSON.stringify(computeThemeState(config));
        const body = `retry: 3600000\nevent: theme-update\ndata: ${payload}\n\n`;
        return new Response(body, {
          headers: {
            ...SECURITY_HEADERS,
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
          },
        });
      }

      // GET /api/storefront/home (L0 Memory -> L1 Edge Cache -> L2 KV -> L3 D1 Batch)
      if (pathname === '/api/storefront/home' && (method === 'GET' || method === 'HEAD')) {
        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'storefront-home',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 60,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 300,
            allowedQueryParams: [],
          },
          async () => {
            const [
              rawSettings,
              rawCollections,
              homepageMedia,
              activeProducts,
              activePromotions,
              publishedArticles,
              publishedPages,
            ] = await Promise.all([
              loadStoreSettings(env, ctx),
              loadCollections(env, ctx),
              loadHomepageMedia(env, ctx),
              loadHydratedProducts(env, true, ctx),
              loadPromotions(env, true, ctx),
              loadArticles(env, ctx),
              loadPages(env, ctx),
            ]);

            const { settings, collections } = applyHomepageMedia(
              rawSettings,
              rawCollections,
              homepageMedia
            );

            // Slim duplicate HTML fields in subset arrays & article summaries to reduce initial payload by ~60%
            const slimProductRef = (p: Product): Product => ({ ...p, body_html: '' });
            const slimArticles = publishedArticles.map((a) => ({ ...a, body_html: '' }));

            return {
              body: JSON.stringify({
                settings,
                collections,
                homepage_media: homepageMedia,
                featured_banners: collections
                  .filter((c) => c.is_featured_banner === 1)
                  .sort((a, b) => a.sort_order - b.sort_order),
                new_products: activeProducts
                  .filter((p) => p.is_new === 1)
                  .slice(0, 10)
                  .map(slimProductRef),
                best_selling_products: activeProducts
                  .filter((p) => p.is_best_seller === 1)
                  .slice(0, 10)
                  .map(slimProductRef),
                all_products: activeProducts,
                promotions: activePromotions,
                articles: slimArticles,
                pages: publishedPages,
              }),
            };
          }
        );
      }

      // GET /api/storefront/collections/:handle (Multi-Layer Edge + KV + Cached Catalog)
      if (pathname.startsWith('/api/storefront/collections/') && (method === 'GET' || method === 'HEAD')) {
        const handle = safeDecode(pathname.slice('/api/storefront/collections/'.length));
        if (!handle) return jsonResponse({ error: 'Đường dẫn danh mục không hợp lệ.' }, 400);
        const vendorParam = url.searchParams.get('vendor') || '';
        const priceRangeParam = url.searchParams.get('price_range') || '';
        const weightParam = url.searchParams.get('weight') || '';
        const volumeParam = url.searchParams.get('volume') || '';
        const sortParam = (url.searchParams.get('sort') || 'featured') as SortOptionKey;
        const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
        const limit = Math.max(1, Math.min(50, parseInt(url.searchParams.get('limit') || '12', 10) || 12));

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'storefront-collection',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 120,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 300,
            allowedQueryParams: [
              'vendor',
              'price_range',
              'weight',
              'volume',
              'sort',
              'page',
              'limit',
            ],
          },
          async () => {
            const [settings, collections, allProducts] = await Promise.all([
              loadStoreSettings(env, ctx),
              loadCollections(env, ctx),
              loadHydratedProducts(env, true, ctx),
            ]);

            const collection =
              collections.find((c) => c.handle === handle) ||
              (handle === 'khuyen-mai'
                ? {
                    id: 99,
                    title: 'Chương Trình Khuyến Mãi',
                    handle,
                    description:
                      'Tổng hợp các sản phẩm thực dưỡng giảm giá đặc biệt và có chương trình tặng quà kèm theo tại Thực Dưỡng Phúc Thọ.',
                    banner_url: settings.hero_slides[2]?.image_url || settings.hero_slides[0]?.image_url,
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
                    banner_url: settings.hero_slides[0]?.image_url,
                    parent_id: null,
                    sort_order: 0,
                    is_featured_banner: 0,
                    allowed_filters_json: JSON.stringify(['vendor', 'price', 'weight', 'volume', 'health_need']),
                    is_active: 1,
                  });

            const filtered = filterAndSortProducts(allProducts, {
              collectionHandle: handle,
              vendors: vendorParam ? vendorParam.split(',').filter(Boolean) : [],
              priceRanges: priceRangeParam
                ? (priceRangeParam.split(',').filter(Boolean) as PriceRangeKey[])
                : [],
              weights: weightParam ? weightParam.split(',').filter(Boolean) : [],
              volumes: volumeParam ? volumeParam.split(',').filter(Boolean) : [],
              sort: sortParam,
            });

            const total = filtered.length;
            const totalPages = Math.max(1, Math.ceil(total / limit));
            const items = filtered.slice((page - 1) * limit, page * limit);

            return {
              body: JSON.stringify({
                collection,
                products: items,
                pagination: {
                  page,
                  limit,
                  total,
                  total_pages: totalPages,
                },
              }),
            };
          }
        );
      }

      // GET /api/storefront/products/:handle (Multi-Layer Edge + KV + Cached Catalog)
      if (pathname.startsWith('/api/storefront/products/') && (method === 'GET' || method === 'HEAD')) {
        const handle = safeDecode(pathname.slice('/api/storefront/products/'.length));
        if (!handle) return jsonResponse({ error: 'Đường dẫn sản phẩm không hợp lệ.' }, 400);

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'storefront-product',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 60,
            edgeMaxAgeSec: 120,
            staleWhileRevalidateSec: 300,
            kvTtlSec: 180,
            allowedQueryParams: [],
          },
          async () => {
            const [activeProducts, activePromotions] = await Promise.all([
              loadHydratedProducts(env, true, ctx),
              loadPromotions(env, true, ctx),
            ]);

            const product = activeProducts.find((p) => p.handle === handle);
            if (!product) {
              return {
                status: 404,
                cacheable: false,
                body: JSON.stringify({ error: 'Không tìm thấy sản phẩm.' }),
              };
            }

            const primaryCollection = product.collection_handles[0];
            const related = activeProducts
              .filter(
                (p) =>
                  p.id !== product.id &&
                  (p.collection_handles.includes(primaryCollection) || p.is_best_seller === 1)
              )
              .slice(0, 5);

            const activeGiftPromo = activePromotions.find((pr) => pr.promo_type === 'BUY_X_GET_Y');

            let companions: ProductCombo[] = [];
            let approvedReviews: ProductReview[] = [];
            if (env?.DB) {
              try {
                const [comboRes, reviewRes] = await Promise.all([
                  env.DB.prepare(
                    'SELECT id, product_id, companion_product_id, custom_note, sort_order FROM product_combos WHERE product_id = ? ORDER BY sort_order ASC'
                  )
                    .bind(product.id)
                    .all<ProductCombo>(),
                  env.DB.prepare(
                    'SELECT id, product_id, author_name, rating, title, content, review_type, is_verified_buyer, is_approved, is_pinned, source, author_location, admin_reply, replied_at, created_at FROM product_reviews WHERE product_id = ? AND is_approved = 1 ORDER BY is_pinned DESC, id DESC LIMIT 50'
                  )
                    .bind(product.id)
                    .all<ProductReview>(),
                ]);
                companions = (comboRes.results || [])
                  .map((c) => ({
                    ...c,
                    companion_product: activeProducts.find((p) => p.id === c.companion_product_id),
                  }))
                  .filter((c) => Boolean(c.companion_product));
                approvedReviews = (reviewRes.results || []).map((r) => sanitizePublicReview(r));
              } catch {
                // Tables optional before migration
              }
            }

            let productWithExpiry = product;
            if (env?.DB && product.variants.length > 0) {
              try {
                const vIds = product.variants.map((v) => v.id);
                const placeholders = vIds.map(() => '?').join(',');
                const batchRows = await env.DB.prepare(
                  `SELECT variant_id, MIN(expiry_date) AS nearest_expiry_date
                   FROM inventory_batches
                   WHERE status = 'active'
                     AND (on_hand_qty - reserved_qty) > 0
                     AND expiry_date IS NOT NULL
                     AND expiry_date > date('now')
                     AND variant_id IN (${placeholders})
                   GROUP BY variant_id`
                )
                  .bind(...vIds)
                  .all<{ variant_id: number; nearest_expiry_date: string | null }>();
                const expMap = new Map<number, string | null>();
                for (const row of batchRows.results || []) {
                  expMap.set(Number(row.variant_id), row.nearest_expiry_date || null);
                }
                productWithExpiry = {
                  ...product,
                  variants: product.variants.map((v) => ({
                    ...v,
                    nearest_expiry_date: expMap.get(v.id) ?? null,
                  })),
                };
              } catch {
                // Optional inventory_batches table before WMS migration
              }
            }

            return {
              body: JSON.stringify({
                product: { ...productWithExpiry, companions, reviews: approvedReviews },
                related_products: related,
                gift_promotion: product.has_gift_promo ? activeGiftPromo || null : null,
                companions,
                reviews: approvedReviews,
              }),
            };
          }
        );
      }

      // GET /api/storefront/search?q= (Multi-Layer Edge + KV + Cached Catalog)
      if (pathname === '/api/storefront/search' && (method === 'GET' || method === 'HEAD')) {
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
        if (!q) {
          return cachedPayloadResponse(request, JSON.stringify({ results: [] }), {
            cacheControl: 'public, max-age=60, s-maxage=120',
            edgeCacheHeader: 'STATIC',
          });
        }

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'storefront-search',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 30,
            edgeMaxAgeSec: 60,
            staleWhileRevalidateSec: 120,
            kvTtlSec: 180,
            allowedQueryParams: ['q'],
          },
          async () => {
            const activeProducts = await loadHydratedProducts(env, true, ctx);
            const results = filterAndSortProducts(activeProducts, {
              searchQuery: q,
              sort: 'best-selling',
            }).slice(0, 8);
            return {
              body: JSON.stringify({ results }),
            };
          }
        );
      }

      // POST /api/storefront/cart/validate-promo
      if (pathname === '/api/storefront/cart/validate-promo' && method === 'POST') {
        const body = await parseJsonBody<{
          product_id?: number;
          quantity?: number;
          subtotal?: number;
          province_code?: string;
          promo_code?: string;
        }>(request);
        if (!body) {
          return jsonResponse({ error: 'Dữ liệu yêu cầu không hợp lệ.' }, 400);
        }

        if (body.product_id !== undefined) {
          const allProducts = await loadHydratedProducts(env, true);
          const product = allProducts.find((p) => p.id === Number(body.product_id));
          if (!product) {
            return jsonResponse({ error: 'Sản phẩm không tồn tại.' }, 404);
          }
          return jsonResponse(validateProductPromoRequirement(product, Number(body.quantity) || 1));
        }

        const codeStr = typeof body.promo_code === 'string' ? body.promo_code.trim().toUpperCase() : '';
        let promo: Promotion | null = null;
        if (codeStr) {
          promo = await env.DB.prepare('SELECT * FROM promotions WHERE UPPER(code) = ?')
            .bind(codeStr)
            .first<Promotion>();
          if (!promo) {
            return jsonResponse({ error: `Mã khuyến mãi "${codeStr}" không tồn tại.` }, 400);
          }
        }

        const settings = await loadStoreSettings(env);
        const totals = calculateOrderTotals({
          subtotal: Number(body.subtotal) || 0,
          provinceCode: String(body.province_code || '79'),
          promo,
          freeshipThreshold: settings.freeship_threshold,
          cartRewards: getEffectiveCartRewards(settings),
        });

        return jsonResponse({ ...totals, promotion: promo });
      }

      // POST /api/storefront/orders (Server-Authoritative Totals + D1 Stock Decrement)
      if (pathname === '/api/storefront/orders' && method === 'POST') {
        const rlOrder = await enforceWorkerRateLimit(
          env,
          request,
          `rl:order:ip:${extractClientIp(request.headers)}`,
          10,
          600
        );
        if (rlOrder) return rlOrder;
        const body = await parseJsonBody<{
          customer_name?: string;
          customer_phone?: string;
          customer_email?: string;
          shipping_address?: ShippingAddressInput;
          payment_method?: string;
          promo_code?: string | null;
          customer_note?: string;
          items?: Array<{ product_id: number; variant_id: number; quantity: number }>;
        }>(request);

        if (!body) {
          return jsonResponse({ error: 'Dữ liệu đơn hàng không hợp lệ.' }, 400);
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
        } = body;

        if (!customer_name || typeof customer_name !== 'string' || !customer_name.trim()) {
          return jsonResponse({ error: 'Vui lòng nhập họ và tên người nhận.' }, 400);
        }
        if (
          !customer_phone ||
          typeof customer_phone !== 'string' ||
          !/^[0-9+.\-\s]{9,15}$/.test(customer_phone.trim())
        ) {
          return jsonResponse({ error: 'Vui lòng nhập số điện thoại hợp lệ (9-15 chữ số).' }, 400);
        }
        const addressCheck = normalizeShippingAddressInput(shipping_address, vnCurrentDirectory, {
          recipientName: customer_name.trim(),
          phone: customer_phone.trim(),
        });
        if (!addressCheck.ok) {
          return jsonResponse({ error: addressCheck.error }, 400);
        }
        const normalizedAddress = addressCheck.value;
        if (!Array.isArray(items) || items.length === 0) {
          return jsonResponse({ error: 'Giỏ hàng đang trống, không thể tạo đơn hàng.' }, 400);
        }

        const activeProducts = await loadHydratedProducts(env, true);
        let subtotal = 0;
        const preparedItems: Array<Omit<OrderItem, 'id' | 'order_id'>> = [];
        const stockDecrements: Array<{ variantId: number; qty: number }> = [];

        for (const reqItem of items) {
          const product = activeProducts.find((p) => p.id === Number(reqItem.product_id));
          const variant =
            product?.variants.find((v) => v.id === Number(reqItem.variant_id)) || product?.variants[0];
          const qty = Math.max(1, Math.min(999, Math.round(Number(reqItem.quantity) || 1)));

          if (!product || !variant) {
            return jsonResponse({ error: 'Một sản phẩm trong giỏ hàng không còn tồn tại.' }, 400);
          }
          if (variant.inventory_policy === 'deny' && variant.inventory_quantity < qty) {
            return jsonResponse(
              {
                error: `Sản phẩm "${product.title}" chỉ còn ${variant.inventory_quantity} sản phẩm trong kho.`,
              },
              400
            );
          }

          subtotal += variant.price * qty;
          stockDecrements.push({ variantId: variant.id, qty });
          preparedItems.push({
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

          if (product.has_gift_promo && qty >= (product.gift_min_quantity || 2)) {
            preparedItems.push({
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

        const codeStr = typeof promo_code === 'string' ? promo_code.trim().toUpperCase() : '';
        const promo = codeStr
          ? await env.DB.prepare('SELECT * FROM promotions WHERE UPPER(code) = ?')
              .bind(codeStr)
              .first<Promotion>()
          : null;

        const settings = await loadStoreSettings(env);
        const effectiveRewards = getEffectiveCartRewards(settings);
        const calc = calculateOrderTotals({
          subtotal,
          provinceCode: normalizedAddress.province_code,
          promo,
          freeshipThreshold: settings.freeship_threshold,
          cartRewards: effectiveRewards,
        });
        const rewardsJson =
          calc.unlockedRewards && calc.unlockedRewards.length > 0
            ? JSON.stringify(calc.unlockedRewards)
            : null;

        const validPayment: PaymentMethod =
          payment_method === 'BANK_TRANSFER_VIETQR' ? 'BANK_TRANSFER_VIETQR' : 'COD';
        const orderCode = `PT2026${randomDigits(4)}${Date.now().toString().slice(-2)}`;
        const shippingJson = JSON.stringify(normalizedAddress);

        const orderInsert = await env.DB.prepare(
          `INSERT INTO orders (
            order_code, customer_name, customer_phone, customer_email,
            shipping_address_json, subtotal_price, discount_amount, shipping_fee,
            total_price, payment_method, financial_status, fulfillment_status,
            promo_code, customer_note, rewards_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unfulfilled', ?, ?, ?)`
        )
          .bind(
            orderCode,
            customer_name.trim(),
            customer_phone.trim(),
            typeof customer_email === 'string' ? customer_email.trim() : '',
            shippingJson,
            calc.subtotal,
            calc.discountAmount,
            calc.shippingFee,
            calc.totalPrice,
            validPayment,
            calc.appliedPromoCode,
            typeof customer_note === 'string' ? customer_note.trim() : null,
            rewardsJson
          )
          .run();

        const newOrderId = Number(orderInsert.meta.last_row_id || 0);
        const batchStatements: D1PreparedStatement[] = [];

        for (const item of preparedItems) {
          batchStatements.push(
            env.DB.prepare(
              `INSERT INTO order_items (
                order_id, product_id, variant_id, title_snapshot, variant_title_snapshot,
                sku_snapshot, unit_price, quantity, is_gift
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              newOrderId,
              item.product_id,
              item.variant_id,
              item.title_snapshot,
              item.variant_title_snapshot,
              item.sku_snapshot,
              item.unit_price,
              item.quantity,
              item.is_gift
            )
          );
        }

        for (const dec of stockDecrements) {
          batchStatements.push(
            env.DB.prepare(
              'UPDATE product_variants SET inventory_quantity = MAX(0, inventory_quantity - ?) WHERE id = ?'
            ).bind(dec.qty, dec.variantId)
          );
        }

        if (promo && !calc.promoError) {
          batchStatements.push(
            env.DB.prepare('UPDATE promotions SET usage_count = usage_count + 1 WHERE id = ?').bind(
              promo.id
            )
          );
        }

        if (batchStatements.length > 0) {
          await env.DB.batch(batchStatements);
        }
        await invalidateStorefrontCaches(env);

        const createdOrder: Order = {
          id: newOrderId,
          order_code: orderCode,
          customer_id: null,
          customer_name: customer_name.trim(),
          customer_phone: customer_phone.trim(),
          customer_email: typeof customer_email === 'string' ? customer_email.trim() : '',
          shipping_address_json: shippingJson,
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
          rewards_json: rewardsJson,
          created_at: new Date().toISOString(),
          items: preparedItems.map((it, idx) => ({
            ...it,
            id: idx + 1,
            order_id: newOrderId,
          })),
        };

        if (validPayment === 'BANK_TRANSFER_VIETQR') {
          createdOrder.vietqr_info = buildVietQrInfo({
            orderCode,
            customerPhone: customer_phone.trim(),
            amount: calc.totalPrice,
            bankConfig: settings.bank_config,
            qrSvgDataUri: await generateVietQrSvg(orderCode, calc.totalPrice),
          });
        }

        return jsonResponse({ order: createdOrder }, 201);
      }

      // GET /api/storefront/orders/lookup?code=&phone=
      if (pathname === '/api/storefront/orders/lookup' && method === 'GET') {
        const rlLookup = await enforceWorkerRateLimit(
          env,
          request,
          `rl:lookup:ip:${extractClientIp(request.headers)}`,
          20,
          600
        );
        if (rlLookup) return rlLookup;

        const code = (url.searchParams.get('code') || '').trim().toUpperCase();
        const phone = normalizeVnPhone(url.searchParams.get('phone') || '');
        if (!code || !phone || phone.length < 9) {
          return jsonResponse(
            { error: 'Vui lòng nhập đầy đủ Mã đơn hàng (VD: PT20260001) và Số điện thoại đặt hàng.' },
            400
          );
        }

        const [matchedOrders, settings] = await Promise.all([
          loadHydratedOrders(env, { orderCode: code }),
          loadStoreSettings(env),
        ]);
        const found = matchedOrders.find(
          (o) => o.order_code.toUpperCase() === code && normalizeVnPhone(o.customer_phone) === phone
        );
        if (!found) {
          return jsonResponse(
            { error: 'Không tìm thấy đơn hàng khớp với Mã đơn và Số điện thoại đã nhập.' },
            404
          );
        }

        const maskedName =
          found.customer_name.length > 4
            ? `${found.customer_name.slice(0, 2)}***${found.customer_name.slice(-2)}`
            : found.customer_name;

        return jsonResponse({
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
                    bankConfig: settings.bank_config,
                    qrSvgDataUri: await generateVietQrSvg(found.order_code, found.total_price),
                  })
                : undefined,
          },
        });
      }

      // GET /api/storefront/reviews?scope=store|product|all&product_id=&page=1&limit=12
      if (pathname === '/api/storefront/reviews' && (method === 'GET' || method === 'HEAD')) {
        const rawScope = (url.searchParams.get('scope') || 'all').toLowerCase();
        const scope =
          rawScope === 'store' || rawScope === 'product' ? rawScope : 'all';
        const prodIdParam = Number(url.searchParams.get('product_id') || 0);
        const page = Math.max(1, Math.floor(Number(url.searchParams.get('page') || 1)));
        const limit = Math.min(24, Math.max(1, Math.floor(Number(url.searchParams.get('limit') || 12))));

        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'storefront-reviews',
            publicOrigin: routingCtx.publicOrigin,
            browserMaxAgeSec: 120,
            edgeMaxAgeSec: 300,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 300,
            allowedQueryParams: ['scope', 'product_id', 'page', 'limit'],
          },
          async () => {
            await ensureReviewAndOrderColumns(env);
            let whereClause = `WHERE is_approved = 1 AND review_type = 'REVIEW'`;
            const binds: unknown[] = [];
            if (scope === 'store') {
              whereClause += ` AND product_id = 0`;
            } else if (scope === 'product' && Number.isFinite(prodIdParam) && prodIdParam > 0) {
              whereClause += ` AND product_id = ?`;
              binds.push(prodIdParam);
            }

            const offset = (page - 1) * limit;
            const summaryStmt = env.DB.prepare(
              `SELECT COUNT(*) AS cnt, AVG(rating) AS avg_rating, SUM(CASE WHEN is_verified_buyer = 1 THEN 1 ELSE 0 END) AS verified_cnt
               FROM product_reviews ${whereClause}`
            ).bind(...binds);
            const rowsStmt = env.DB.prepare(
              `SELECT id, product_id, author_name, rating, title, content, review_type, is_verified_buyer, is_approved, is_pinned, source, author_location, admin_reply, replied_at, created_at
               FROM product_reviews ${whereClause}
               ORDER BY is_pinned DESC, id DESC
               LIMIT ? OFFSET ?`
            ).bind(...binds, limit + 1, offset);

            const [[summaryBatch, rowsBatch], cachedActiveProducts] = await Promise.all([
              env.DB.batch([summaryStmt, rowsStmt]),
              loadHydratedProducts(env, true, ctx),
            ]);

            const summaryRow = (summaryBatch?.results?.[0] || null) as {
              cnt: number;
              avg_rating: number | null;
              verified_cnt: number | null;
            } | null;
            const allRows = (rowsBatch?.results || []) as ProductReview[];
            const hasMore = allRows.length > limit;
            const pageRows = hasMore ? allRows.slice(0, limit) : allRows;

            const productMap = new Map<number, { title: string; handle: string }>();
            for (const p of CATALOG_PRODUCTS) {
              productMap.set(p.id, { title: p.title, handle: p.handle });
            }
            for (const pr of cachedActiveProducts) {
              productMap.set(Number(pr.id), { title: pr.title, handle: pr.handle });
            }

            return {
              body: JSON.stringify({
                reviews: pageRows.map((r) => sanitizePublicReview(r, productMap)),
                summary: {
                  count: Number(summaryRow?.cnt || 0),
                  average:
                    summaryRow?.avg_rating !== null && summaryRow?.avg_rating !== undefined
                      ? Number(Number(summaryRow.avg_rating).toFixed(2))
                      : 0,
                  verified_count: Number(summaryRow?.verified_cnt || 0),
                },
                page,
                has_more: hasMore,
              }),
            };
          }
        );
      }

      // POST /api/storefront/reviews
      if (pathname === '/api/storefront/reviews' && method === 'POST') {
        const rlReview = await enforceWorkerRateLimit(
          env,
          request,
          `rl:review:ip:${extractClientIp(request.headers)}`,
          5,
          3600
        );
        if (rlReview) return rlReview;
        const body = await parseJsonBody<{
          product_id?: number;
          author_name?: string;
          customer_name?: string;
          author_phone?: string;
          customer_phone?: string;
          author_location?: string;
          order_code?: string;
          rating?: number;
          title?: string;
          content?: string;
          comment?: string;
          review_type?: string;
          is_question?: boolean;
        }>(request);
        const rawAuthor = (body?.author_name ?? body?.customer_name ?? '').trim();
        const rawContent = (body?.content ?? body?.comment ?? '').trim();
        if (!rawAuthor || !rawContent || rawContent.length < 6) {
          return jsonResponse({ error: 'Vui lòng nhập họ tên và nội dung tối thiểu 6 ký tự.' }, 400);
        }
        const prodId = body?.product_id === undefined ? 0 : Number(body.product_id);
        if (!Number.isFinite(prodId) || prodId < 0) {
          return jsonResponse({ error: 'Mã sản phẩm không hợp lệ.' }, 400);
        }

        await ensureReviewAndOrderColumns(env);
        if (prodId > 0) {
          const existsInCatalog = CATALOG_PRODUCTS.some((p) => p.id === prodId);
          if (!existsInCatalog) {
            const existsInDb = await env.DB.prepare('SELECT id FROM products WHERE id = ?')
              .bind(prodId)
              .first<{ id: number }>();
            if (!existsInDb) {
              return jsonResponse({ error: 'Sản phẩm không tồn tại.' }, 404);
            }
          }
        }

        const cleanPhone = normalizeVnPhone(body?.author_phone ?? body?.customer_phone);
        const cleanOrderCode = (body?.order_code || '').trim().toUpperCase().slice(0, 64);
        const cleanLocation = (body?.author_location || '').trim().slice(0, 80) || null;
        const reviewType =
          body?.review_type === 'QA' || body?.is_question ? 'QA' : 'REVIEW';
        const safeRating = Math.min(5, Math.max(1, Math.round(Number(body?.rating) || 5)));

        let verifiedBuyer = 0;
        if (cleanOrderCode && cleanPhone) {
          try {
            const orderRow = await env.DB.prepare(
              'SELECT id, order_code, customer_phone, fulfillment_status, financial_status FROM orders WHERE UPPER(order_code) = ? LIMIT 1'
            )
              .bind(cleanOrderCode)
              .first<{
                id: number;
                order_code: string;
                customer_phone: string;
                fulfillment_status: string;
                financial_status: string;
              }>();
            if (orderRow) {
              const itemsRes = await env.DB.prepare(
                'SELECT product_id FROM order_items WHERE order_id = ?'
              )
                .bind(orderRow.id)
                .all<{ product_id: number }>();
              if (
                isVerifiedPurchase({
                  order: { ...orderRow, items: itemsRes.results || [] },
                  phone: cleanPhone,
                  productId: prodId,
                })
              ) {
                verifiedBuyer = 1;
              }
            }
          } catch {
            verifiedBuyer = 0;
          }
        }

        const insertRes = await env.DB.prepare(
          `INSERT INTO product_reviews (product_id, author_name, author_phone, rating, title, content, review_type, is_verified_buyer, is_approved, is_pinned, source, order_code, author_location)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'website', ?, ?)`
        )
          .bind(
            prodId,
            rawAuthor.slice(0, 80),
            cleanPhone || null,
            safeRating,
            body?.title?.trim().slice(0, 140) || null,
            rawContent.slice(0, 1200),
            reviewType,
            verifiedBuyer,
            cleanOrderCode || null,
            cleanLocation
          )
          .run();

        return jsonResponse(
          {
            review: {
              id: Number(insertRes.meta.last_row_id || 0),
              product_id: prodId,
              author_name: rawAuthor.slice(0, 80),
              author_location: cleanLocation,
              rating: safeRating,
              content: rawContent.slice(0, 1200),
              review_type: reviewType,
              is_verified_buyer: verifiedBuyer,
              is_approved: 0,
              is_pinned: 0,
              source: 'website',
              created_at: new Date().toISOString(),
            },
            message: 'Cảm ơn Quý khách! Nội dung đã được ghi nhận và sẽ hiển thị sau khi Phúc Thọ duyệt.',
          },
          201
        );
      }

      // GET /api/customer/orders
      if (pathname === '/api/customer/orders' && method === 'GET') {
        const customerId = await getCustomerIdFromSession(request, env);
        if (!customerId) {
          return jsonResponse({ error: 'Vui lòng đăng nhập tài khoản khách hàng.' }, 401);
        }
        const customer = await env.DB.prepare(
          'SELECT id, email, phone, full_name, accepts_marketing, orders_count, total_spent, created_at FROM customers WHERE id = ?'
        )
          .bind(customerId)
          .first<Customer>();
        if (!customer) {
          return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404);
        }
        const allOrders = await loadHydratedOrders(env);
        const normPhone = normalizeVnPhone(customer.phone);
        const myOrders = allOrders.filter(
          (o) =>
            o.customer_id === customer.id ||
            (normPhone && normalizeVnPhone(o.customer_phone) === normPhone) ||
            (customer.email && (o.customer_email || '').toLowerCase() === customer.email.toLowerCase())
        );
        return jsonResponse({ customer, orders: myOrders });
      }

      // POST /api/storefront/leads
      if (pathname === '/api/storefront/leads' && method === 'POST') {
        const rlLead = await enforceWorkerRateLimit(
          env,
          request,
          `rl:lead:ip:${extractClientIp(request.headers)}`,
          10,
          3600
        );
        if (rlLead) return rlLead;
        const body = await parseJsonBody<{
          lead_type?: string;
          full_name?: string;
          email?: string;
          phone?: string;
          message?: string;
          interests?: string[];
        }>(request);
        if (!body) {
          return jsonResponse({ error: 'Dữ liệu liên hệ không hợp lệ.' }, 400);
        }

        const { lead_type, full_name, email, phone, message, interests } = body;
        if (lead_type === 'NEWSLETTER') {
          if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return jsonResponse({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' }, 400);
          }
        } else if (lead_type === 'CONTACT_MESSAGE') {
          if (!full_name?.trim()) return jsonResponse({ error: 'Vui lòng nhập họ và tên của bạn.' }, 400);
          if (!phone?.trim()) return jsonResponse({ error: 'Vui lòng nhập số điện thoại liên hệ.' }, 400);
          if (!message?.trim()) return jsonResponse({ error: 'Vui lòng nhập nội dung lời nhắn.' }, 400);
        } else {
          return jsonResponse({ error: 'Loại thông tin liên hệ không hợp lệ.' }, 400);
        }

        const interestsJson = Array.isArray(interests) ? JSON.stringify(interests) : null;
        const result = await env.DB.prepare(
          `INSERT INTO leads (lead_type, full_name, email, phone, message, interests_json)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(
            lead_type,
            typeof full_name === 'string' ? full_name.trim() : null,
            typeof email === 'string' ? email.trim() : null,
            typeof phone === 'string' ? phone.trim() : null,
            typeof message === 'string' ? message.trim() : null,
            interestsJson
          )
          .run();

        const lead: Lead = {
          id: Number(result.meta.last_row_id || 0),
          lead_type: lead_type as Lead['lead_type'],
          full_name: typeof full_name === 'string' ? full_name.trim() : null,
          email: typeof email === 'string' ? email.trim() : null,
          phone: typeof phone === 'string' ? phone.trim() : null,
          message: typeof message === 'string' ? message.trim() : null,
          interests_json: interestsJson,
          created_at: new Date().toISOString(),
        };

        return jsonResponse({ lead }, 201);
      }

      // ======================================================================
      // 4. CUSTOMER AUTH ENDPOINTS (D1 customers + KV customer_session)
      // ======================================================================

      if (pathname === '/api/auth/register' && method === 'POST') {
        const rlReg = await enforceWorkerRateLimit(
          env,
          request,
          `rl:register:ip:${extractClientIp(request.headers)}`,
          5,
          3600
        );
        if (rlReg) return rlReg;
        const body = await parseJsonBody<{
          full_name?: string;
          email?: string;
          phone?: string;
          password?: string;
        }>(request);
        if (!body) return jsonResponse({ error: 'Dữ liệu đăng ký không hợp lệ.' }, 400);

        const { full_name, email, phone, password } = body;
        if (!full_name?.trim()) return jsonResponse({ error: 'Vui lòng nhập họ và tên.' }, 400);
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          return jsonResponse({ error: 'Vui lòng nhập email hợp lệ.' }, 400);
        }
        if (!password || password.length < 6) {
          return jsonResponse({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' }, 400);
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!env?.DB) {
          return jsonResponse({ error: 'Cơ sở dữ liệu khách hàng tạm thời chưa sẵn sàng.' }, 503);
        }
        await ensureCustomersTable(env);
        const existing = await env.DB.prepare('SELECT id FROM customers WHERE LOWER(email) = ?')
          .bind(normalizedEmail)
          .first<{ id: number }>();
        if (existing) {
          return jsonResponse({ error: 'Email này đã được đăng ký tài khoản.' }, 409);
        }

        const passwordHash = await hashPasswordPbkdf2(password);
        const insertRes = await env.DB.prepare(
          `INSERT INTO customers (email, phone, full_name, password_hash, accepts_marketing)
           VALUES (?, ?, ?, ?, 1)`
        )
          .bind(normalizedEmail, typeof phone === 'string' ? phone.trim() : '', full_name.trim(), passwordHash)
          .run();

        const customerId = Number(insertRes.meta.last_row_id || 0);
        const token = randomHex(24);
        await saveCustomerSession(env, token, customerId);

        const customer: Customer = {
          id: customerId,
          email: normalizedEmail,
          phone: typeof phone === 'string' ? phone.trim() : '',
          full_name: full_name.trim(),
          accepts_marketing: 1,
          orders_count: 0,
          total_spent: 0,
          created_at: new Date().toISOString(),
        };

        return jsonResponse({ customer, token }, 201);
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        const rlLogin = await enforceWorkerRateLimit(
          env,
          request,
          `rl:login:ip:${extractClientIp(request.headers)}`,
          10,
          900
        );
        if (rlLogin) return rlLogin;
        const body = await parseJsonBody<{ email?: string; password?: string }>(request);
        if (!body?.email || !body?.password) {
          return jsonResponse({ error: 'Vui lòng nhập email và mật khẩu.' }, 400);
        }

        if (!env?.DB) {
          return jsonResponse({ error: 'Email hoặc mật khẩu không chính xác.' }, 401);
        }

        let row: (Customer & { password_hash: string | null }) | null = null;
        try {
          await ensureCustomersTable(env);
          row = await env.DB.prepare(
            'SELECT id, email, phone, full_name, password_hash, accepts_marketing, orders_count, total_spent, created_at FROM customers WHERE LOWER(email) = ?'
          )
            .bind(body.email.trim().toLowerCase())
            .first<Customer & { password_hash: string | null }>();
        } catch {
          row = null;
        }

        if (!row || !row.password_hash || !(await verifyPasswordPbkdf2(body.password, row.password_hash))) {
          return jsonResponse({ error: 'Email hoặc mật khẩu không chính xác.' }, 401);
        }

        const token = randomHex(24);
        await saveCustomerSession(env, token, row.id);

        const customer: Customer = {
          id: row.id,
          email: row.email,
          phone: row.phone,
          full_name: row.full_name,
          accepts_marketing: row.accepts_marketing,
          orders_count: row.orders_count,
          total_spent: row.total_spent,
          created_at: row.created_at,
        };

        return jsonResponse({ customer, token });
      }

      if (pathname === '/api/auth/forgot-password' && method === 'POST') {
        const body = await parseJsonBody<{ email?: string }>(request);
        if (!body?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
          return jsonResponse({ error: 'Vui lòng nhập địa chỉ email đã đăng ký.' }, 400);
        }
        const settings = await loadStoreSettings(env);
        const zaloUrl = settings.zalo_url || 'https://zalo.me/0767518592';
        return jsonResponse({
          message:
            'Hiện hệ thống chưa gửi email tự động. Quý khách vui lòng nhắn Zalo hoặc gọi Hotline 0767.518.592 kèm SĐT đặt hàng để cửa hàng cấp lại mật khẩu trong 5 phút.',
          zalo_url: zaloUrl,
        });
      }

      // ======================================================================
      // 5. ADMIN AUTH ENDPOINTS (SuperAdmin Google Mail + Store Admin Email/Phone)
      // ======================================================================

      if (pathname === '/api/admin/auth/status' && method === 'GET') {
        return jsonResponse({
          configured: true,
          uses_env_passcode: false,
          google_enabled: true,
          superadmin_email: SUPERADMIN_EMAIL,
          methods: ['password', 'google'],
        });
      }

      if (pathname === '/api/admin/auth/google' && method === 'POST') {
        const body = await parseJsonBody<{ access_token?: string; id_token?: string }>(request);
        const accessToken = typeof body?.access_token === 'string' ? body.access_token.trim() : '';
        const idToken = typeof body?.id_token === 'string' ? body.id_token.trim() : '';
        if (!accessToken && !idToken) {
          return jsonResponse({ error: 'Thiếu mã xác thực Google.' }, 400);
        }

        const googleProfile = await verifyGoogleCredential(accessToken, idToken);
        if (!googleProfile) {
          return jsonResponse(
            { error: 'Không thể xác thực tài khoản Google. Vui lòng đăng nhập lại.' },
            401
          );
        }

        const adminUsers = await loadAdminUsers(env);
        const matched = adminUsers.find(
          (u) => (u.email || '').toLowerCase() === googleProfile.email
        );

        if (!matched) {
          return jsonResponse(
            {
              error: `Tài khoản Google (${googleProfile.email}) không có quyền đăng nhập quản trị.`,
            },
            403
          );
        }

        if (matched.is_active !== 1) {
          return jsonResponse({ error: 'Tài khoản quản trị này đang bị tạm khóa.' }, 403);
        }

        const nowIso = new Date().toISOString();
        if (env?.DB) {
          try {
            await env.DB.prepare(
              'UPDATE admin_users SET last_login_at = ?, avatar_url = ? WHERE id = ?'
            )
              .bind(nowIso, googleProfile.picture, matched.id)
              .run();
          } catch {
            // Ignore if table not yet created in D1
          }
        }

        const sessionUser: AdminUser = sanitizeAdminUser({
          ...matched,
          full_name: matched.full_name || googleProfile.name,
          avatar_url: googleProfile.picture || matched.avatar_url,
          last_login_at: nowIso,
        });

        const token = randomHex(32);
        await saveAdminSession(env, token, sessionUser);

        return jsonResponse({ token, admin: sessionUser }, 200, {
          'Set-Cookie': buildAdminSessionCookie(token, routingCtx.isHttps, ADMIN_SESSION_TTL_SECONDS),
        });
      }

      if (pathname === '/api/admin/auth/login' && method === 'POST') {
        const clientIp = extractClientIp(request.headers);
        const rlAdminIp = await enforceWorkerRateLimit(
          env,
          request,
          `rl:adminlogin:ip:${clientIp}`,
          5,
          900
        );
        if (rlAdminIp) return rlAdminIp;

        const body = await parseJsonBody<{ identifier?: string; password?: string }>(request);
        const rawIdentifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
        const rawPassword = typeof body?.password === 'string' ? body.password : '';

        if (!rawIdentifier || !rawPassword) {
          return jsonResponse(
            { error: 'Vui lòng nhập Email hoặc Số điện thoại và Mật khẩu.' },
            400
          );
        }

        const rlAdminId = await enforceWorkerRateLimit(
          env,
          request,
          `rl:adminlogin:id:${rawIdentifier.toLowerCase().slice(0, 80)}`,
          5,
          900
        );
        if (rlAdminId) return rlAdminId;

        const normalizedEmail = rawIdentifier.toLowerCase();
        const normalizedPhone = normalizeVnPhone(rawIdentifier);
        const adminUsers = await loadAdminUsers(env);

        const matched = adminUsers.find((u) => {
          if ((u.email || '').toLowerCase() === normalizedEmail) return true;
          if (u.phone && normalizedPhone && normalizeVnPhone(u.phone) === normalizedPhone) {
            return true;
          }
          return false;
        });

        if (!matched) {
          return jsonResponse({ error: 'Email/Số điện thoại hoặc mật khẩu không chính xác.' }, 401);
        }

        if (matched.is_active !== 1) {
          return jsonResponse({ error: 'Tài khoản quản trị này đang bị tạm khóa.' }, 403);
        }

        if (matched.auth_method === 'google' && !matched.password_hash) {
          return jsonResponse(
            {
              error:
                'Tài khoản này đăng nhập qua Google Mail. Vui lòng nhấn "Đăng nhập bằng Google".',
            },
            403
          );
        }

        if (!matched.password_hash || !(await verifyPasswordPbkdf2(rawPassword, matched.password_hash))) {
          return jsonResponse({ error: 'Email/Số điện thoại hoặc mật khẩu không chính xác.' }, 401);
        }

        const nowIso = new Date().toISOString();
        if (env?.DB) {
          try {
            await env.DB.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?')
              .bind(nowIso, matched.id)
              .run();
          } catch {
            // Ignore if table not yet created in D1
          }
        }

        const sessionUser: AdminUser = sanitizeAdminUser({
          ...matched,
          last_login_at: nowIso,
        });

        const token = randomHex(32);
        await saveAdminSession(env, token, sessionUser);
        return jsonResponse({ token, admin: sessionUser }, 200, {
          'Set-Cookie': buildAdminSessionCookie(token, routingCtx.isHttps, ADMIN_SESSION_TTL_SECONDS),
        });
      }

      // ======================================================================
      // 5.5 PUBLIC WEBHOOKS (Shipping Carriers & KiotViet 2-Way Sync)
      // ======================================================================
      if (pathname.startsWith('/api/webhooks/')) {
        const webhookRes = await handlePosWmsPublicWebhookWorker({
          env,
          request,
          url,
          pathname,
          method,
          currentAdmin: null,
          jsonResponse,
          parseJsonBody,
          loadProducts: () => loadHydratedProducts(env, false),
          loadOrders: () => loadHydratedOrders(env),
          loadStoreSettings: () => loadStoreSettings(env),
          recordAudit: async (admin, action, entityType, entityId, summary) => {
            if (admin) await recordAuditD1(env, admin, action, entityType, entityId, summary);
          },
        });
        if (webhookRes) return webhookRes;
      }

      // Safe non-401 session check for Storefront Admin Overlay across tabs
      if (pathname === '/api/omni/session-status' && method === 'GET') {
        const activeAdmin = await getAdminSession(request, env);
        return jsonResponse(
          { authenticated: Boolean(activeAdmin), admin: activeAdmin },
          200,
          { 'Cache-Control': 'no-store' }
        );
      }

      // Omnichannel Public Storefront API & Multi-Platform Webhooks
      if (pathname.startsWith('/api/omni/') || pathname.startsWith('/api/webhooks/')) {
        const omniPublicRes = await handleOmniPublicAndWebhookWorker({
          env,
          ctx,
          request,
          url,
          pathname,
          method,
          currentAdmin: null,
          jsonResponse,
        });
        if (omniPublicRes) return omniPublicRes;
      }

      // Public PDF Book Library & Google Drive Auto-Sync Routes (/api/library/*)
      if (pathname.startsWith('/api/library')) {
        const libraryPublicRes = await handleBookLibraryPublicWorker({
          request,
          url,
          pathname,
          method,
          env,
          ctx,
          publicOrigin: routingCtx.publicOrigin,
          invalidateCache: () => invalidateStorefrontCaches(env),
        });
        if (libraryPublicRes) return libraryPublicRes;
      }

      // Public Quick Q&A ("Hỏi nhanh") KV + Google Sheets Routes (/api/quick-qa/*)
      if (pathname.startsWith('/api/quick-qa')) {
        const quickQaPublicRes = await handleQuickQaPublicWorker({
          request,
          pathname,
          method,
          env,
          ctx,
        });
        if (quickQaPublicRes) return quickQaPublicRes;
      }

      // ======================================================================
      // 6. PROTECTED ADMIN ROUTES (/api/admin/*)
      // ======================================================================

      if (pathname.startsWith('/api/admin/')) {
        const currentAdmin = await getAdminSession(request, env);
        if (!currentAdmin) {
          return jsonResponse({ error: 'Phiên đăng nhập quản trị không hợp lệ hoặc đã hết hạn.' }, 401);
        }

        // GET /api/admin/auth/me (and /api/admin/me alias)
        if ((pathname === '/api/admin/auth/me' || pathname === '/api/admin/me') && method === 'GET') {
          let freshAdmin: AdminUser = currentAdmin;
          if (env?.DB) {
            try {
              await ensureAdminUsersTable(env);
              const liveRecord = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
                .bind(currentAdmin.id)
                .first<AdminUserRecord>();
              if (liveRecord) {
                freshAdmin = sanitizeAdminUser(liveRecord);
              }
            } catch {
              // Fall back to cached session user
            }
          }
          return jsonResponse({ admin: freshAdmin });
        }

        // POST /api/admin/auth/change-password (any authenticated admin: superadmin, owner, admin, manager, editor, staff)
        if (pathname === '/api/admin/auth/change-password' && method === 'POST') {
          const clientIp = extractClientIp(request.headers);
          const rlChgPw = await enforceWorkerRateLimit(
            env,
            request,
            `rl:adminchgpw:${currentAdmin.id}:${clientIp}`,
            5,
            900
          );
          if (rlChgPw) return rlChgPw;

          const body = await parseJsonBody<{
            current_password?: string;
            new_password?: string;
            confirm_password?: string;
          }>(request);

          await ensureAdminUsersTable(env);
          const record = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(currentAdmin.id)
            .first<AdminUserRecord>();

          if (!record || record.is_active !== 1) {
            return jsonResponse({ error: 'Tài khoản quản trị không tồn tại hoặc đang bị tạm khóa.' }, 403);
          }

          const hasExistingPassword = Boolean(record.password_hash);
          const validation = validateAdminPasswordChange({
            hasExistingPassword,
            currentPassword: body?.current_password,
            newPassword: body?.new_password,
            confirmPassword: body?.confirm_password,
          });
          if (!validation.ok) {
            return jsonResponse({ error: validation.error || 'Dữ liệu mật khẩu không hợp lệ.' }, 400);
          }

          if (hasExistingPassword) {
            const verified = await verifyPasswordPbkdf2(
              body?.current_password || '',
              record.password_hash!
            );
            if (!verified) {
              return jsonResponse({ error: 'Mật khẩu hiện tại không chính xác.' }, 400);
            }
          }

          const nextHash = await hashPasswordPbkdf2(body!.new_password!);
          await env.DB.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')
            .bind(nextHash, record.id)
            .run();

          const updatedSession = sanitizeAdminUser({
            ...record,
            password_hash: nextHash,
          });
          const token = extractAdminToken(request);
          if (token) {
            await saveAdminSession(env, token, updatedSession);
          }

          await recordAuditD1(
            env,
            currentAdmin,
            'ADMIN_PASSWORD_CHANGE',
            'admin_user',
            record.email,
            hasExistingPassword
              ? `Tự đổi mật khẩu tài khoản ${record.email}`
              : `Thiết lập mật khẩu đăng nhập cho tài khoản ${record.email}`
          );

          return jsonResponse({
            ok: true,
            admin: updatedSession,
            message: hasExistingPassword
              ? 'Đổi mật khẩu thành công.'
              : 'Thiết lập mật khẩu đăng nhập thành công.',
          });
        }

        // POST /api/admin/auth/logout
        if (pathname === '/api/admin/auth/logout' && method === 'POST') {
          const token = extractAdminToken(request);
          if (token) {
            await deleteAdminSession(env, token);
          }
          return jsonResponse({ ok: true }, 200, {
            'Set-Cookie': buildAdminSessionCookie('', routingCtx.isHttps, 0),
          });
        }

        // POS, WMS FEFO, Shipments/COD, Customer Debt & KiotViet 2-Way Sync Admin Routes
        const posWmsRes = await handlePosWmsAdminWorker({
          env,
          request,
          url,
          pathname,
          method,
          currentAdmin,
          jsonResponse,
          parseJsonBody,
          loadProducts: () => loadHydratedProducts(env, false),
          loadCollections: () => loadCollections(env),
          loadOrders: () => loadHydratedOrders(env),
          loadStoreSettings: () => loadStoreSettings(env),
          invalidateCache: () => invalidateStorefrontCaches(env),
          recordAudit: async (admin, action, entityType, entityId, summary) => {
            if (admin) await recordAuditD1(env, admin, action, entityType, entityId, summary);
          },
        });
        if (posWmsRes) return posWmsRes;

        // Omnichannel 2-Way Consultation & Multi-Platform Comment Admin Routes (/api/admin/omni/*)
        const omniAdminRes = await handleOmniAdminWorker({
          env,
          ctx,
          request,
          url,
          pathname,
          method,
          currentAdmin,
          jsonResponse,
          recordAudit: async (admin, action, entityType, entityId, summary) => {
            if (admin) await recordAuditD1(env, admin, action, entityType, entityId, summary);
          },
        });
        if (omniAdminRes) return omniAdminRes;

        // PDF Book Library Admin Routes (/api/admin/library/*)
        const libraryAdminRes = await handleBookLibraryAdminWorker({
          request,
          pathname,
          method,
          env,
          currentAdmin,
          invalidateCache: () => invalidateStorefrontCaches(env),
          recordAudit: async (action, targetId, summary) => {
            await recordAuditD1(env, currentAdmin, action, 'library', targetId, summary);
          },
        });
        if (libraryAdminRes) return libraryAdminRes;

        // Quick Q&A ("Hỏi nhanh") Admin Routes (/api/admin/quick-qa/*)
        const quickQaAdminRes = await handleQuickQaAdminWorker({
          request,
          pathname,
          method,
          env,
          currentAdmin,
          recordAudit: async (action, targetId, summary) => {
            await recordAuditD1(env, currentAdmin, action, 'quick_qa', targetId, summary);
          },
        });
        if (quickQaAdminRes) return quickQaAdminRes;

        // SuperAdmin / Owner: Manage Admin Accounts (/api/admin/users)
        if (pathname === '/api/admin/users' && method === 'GET') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền xem danh sách tài khoản quản trị.' },
              403
            );
          }
          const users = await loadAdminUsers(env);
          return jsonResponse({ users: users.map(sanitizeAdminUser) });
        }

        if (pathname === '/api/admin/users' && method === 'POST') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền tạo tài khoản quản trị mới.' },
              403
            );
          }
          const body = await parseJsonBody<{
            full_name?: string;
            email?: string;
            phone?: string;
            password?: string;
            role?: string;
          }>(request);

          const fullName = typeof body?.full_name === 'string' ? body.full_name.trim() : '';
          const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
          const phone = normalizeVnPhone(body?.phone);
          const password = typeof body?.password === 'string' ? body.password : '';
          const nextRole: AdminRole =
            typeof body?.role === 'string' &&
            VALID_ADMIN_ROLES.includes(body.role as AdminRole) &&
            body.role !== 'superadmin'
              ? (body.role as AdminRole)
              : 'staff';

          if (!fullName) {
            return jsonResponse({ error: 'Vui lòng nhập họ tên quản trị viên.' }, 400);
          }
          if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return jsonResponse({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' }, 400);
          }
          if (password.length < 8) {
            return jsonResponse({ error: 'Mật khẩu tài khoản quản trị phải có ít nhất 8 ký tự.' }, 400);
          }

          await ensureAdminUsersTable(env);
          const existing = await env.DB.prepare(
            'SELECT id FROM admin_users WHERE LOWER(email) = ? OR (phone IS NOT NULL AND phone = ?)'
          )
            .bind(email, phone || '__NO_PHONE__')
            .first<{ id: number }>();

          if (existing) {
            return jsonResponse({ error: 'Email hoặc số điện thoại này đã được sử dụng.' }, 409);
          }

          const passwordHash = await hashPasswordPbkdf2(password);
          const roleLabel = getRoleLabel(nextRole);
          const insertRes = await env.DB.prepare(
            `INSERT INTO admin_users (full_name, role, role_label, email, phone, auth_method, password_hash, is_active)
             VALUES (?, ?, ?, ?, ?, 'password', ?, 1)`
          )
            .bind(fullName, nextRole, roleLabel, email, phone || null, passwordHash)
            .run();

          const created = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(Number(insertRes.meta.last_row_id || 0))
            .first<AdminUserRecord>();

          await recordAuditD1(env, currentAdmin, 'ADMIN_USER_CREATE', 'admin_user', email, `Tạo tài khoản ${email} (${nextRole})`);
          return jsonResponse({ user: created ? sanitizeAdminUser(created) : null }, 201);
        }

        const adminUserIdMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
        if (adminUserIdMatch && method === 'PATCH') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền chỉnh sửa tài khoản quản trị.' },
              403
            );
          }
          const targetId = Number(adminUserIdMatch[1]);
          await ensureAdminUsersTable(env);
          const target = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(targetId)
            .first<AdminUserRecord>();
          if (!target) {
            return jsonResponse({ error: 'Không tìm thấy tài khoản quản trị.' }, 404);
          }

          const body = (await parseJsonBody<{
            full_name?: string;
            phone?: string;
            password?: string;
            is_active?: boolean;
            role?: string;
          }>(request)) || {};

          if (target.role === 'superadmin' && body.is_active === false) {
            return jsonResponse({ error: 'Không thể khóa tài khoản SuperAdmin.' }, 400);
          }

          const nextName = body.full_name?.trim() || target.full_name;
          const nextPhone =
            body.phone !== undefined ? normalizeVnPhone(body.phone) || null : target.phone;
          const nextActive =
            body.is_active !== undefined ? (body.is_active ? 1 : 0) : target.is_active;
          let nextRole: AdminRole = target.role;
          let nextRoleLabel = target.role_label;
          if (
            target.role !== 'superadmin' &&
            typeof body.role === 'string' &&
            VALID_ADMIN_ROLES.includes(body.role as AdminRole) &&
            body.role !== 'superadmin'
          ) {
            nextRole = body.role as AdminRole;
            nextRoleLabel = getRoleLabel(nextRole);
          }

          let nextHash = target.password_hash;
          let passwordChanged = false;
          if (typeof body.password === 'string' && body.password.length > 0) {
            if (!canAdminResetTargetPassword(currentAdmin.role, target.role)) {
              return jsonResponse(
                { error: 'Chỉ SuperAdmin mới có quyền đổi mật khẩu tài khoản SuperAdmin.' },
                403
              );
            }
            const pwCheck = validateAdminResetPassword({ newPassword: body.password });
            if (!pwCheck.ok) {
              return jsonResponse({ error: pwCheck.error || 'Mật khẩu mới không hợp lệ.' }, 400);
            }
            nextHash = await hashPasswordPbkdf2(body.password);
            passwordChanged = true;
          }

          await env.DB.prepare(
            'UPDATE admin_users SET full_name = ?, phone = ?, role = ?, role_label = ?, password_hash = ?, is_active = ? WHERE id = ?'
          )
            .bind(nextName, nextPhone, nextRole, nextRoleLabel, nextHash, nextActive, targetId)
            .run();

          const updated = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(targetId)
            .first<AdminUserRecord>();

          await recordAuditD1(
            env,
            currentAdmin,
            passwordChanged ? 'ADMIN_PASSWORD_RESET' : 'ADMIN_USER_UPDATE',
            'admin_user',
            target.email,
            passwordChanged
              ? `Đổi mật khẩu tài khoản ${target.email} (${nextRole})`
              : `Cập nhật ${target.email} (${nextRole})`
          );
          return jsonResponse({ user: updated ? sanitizeAdminUser(updated) : null });
        }

        if (adminUserIdMatch && method === 'DELETE') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền xóa tài khoản quản trị.' },
              403
            );
          }
          const targetId = Number(adminUserIdMatch[1]);
          await ensureAdminUsersTable(env);
          const target = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(targetId)
            .first<AdminUserRecord>();
          if (!target) {
            return jsonResponse({ error: 'Không tìm thấy tài khoản quản trị.' }, 404);
          }
          if (target.role === 'superadmin' || target.id === currentAdmin.id) {
            return jsonResponse({ error: 'Không thể xóa tài khoản SuperAdmin.' }, 400);
          }
          await env.DB.prepare('DELETE FROM admin_users WHERE id = ?').bind(targetId).run();
          await recordAuditD1(env, currentAdmin, 'ADMIN_USER_DELETE', 'admin_user', target.email, `Xóa tài khoản ${target.email}`);
          return jsonResponse({ deleted_id: targetId });
        }

        // GET /api/admin/products
        if (pathname === '/api/admin/products' && method === 'GET') {
          const allProducts = await loadHydratedProducts(env, false);
          return jsonResponse({ products: allProducts });
        }

        // POST /api/admin/products
        if (pathname === '/api/admin/products' && method === 'POST') {
          const body = await parseJsonBody<{
            title?: string;
            vendor?: string;
            price?: number;
            compare_at_price?: number | null;
            sku?: string;
            weight_grams?: number;
            inventory_quantity?: number;
            collection_handle?: string;
            has_gift_promo?: boolean;
            is_new?: boolean;
            is_best_seller?: boolean;
            body_html?: string;
          }>(request);

          if (!body?.title?.trim()) {
            return jsonResponse({ error: 'Vui lòng nhập tên sản phẩm.' }, 400);
          }
          const numericPrice = Math.max(0, Math.round(Number(body.price) || 0));
          if (numericPrice <= 0) {
            return jsonResponse({ error: 'Giá bán sản phẩm phải lớn hơn 0₫.' }, 400);
          }

          const title = body.title.trim();
          const vendor = body.vendor?.trim() || 'Phúc Thọ';
          const weightVal = Math.max(0, Math.round(Number(body.weight_grams) || 500));
          const weightLabel = weightVal >= 1000 ? `${Math.round(weightVal / 1000)}kg` : `${weightVal}gr`;
          const slugBase = title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
          const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;
          const htmlBody =
            body.body_html?.trim() || `<p>${title} chính hãng tại Thực Dưỡng Hiện Đại Phúc Thọ.</p>`;

          const insertProd = await env.DB.prepare(
            `INSERT INTO products (
              title, handle, body_html, vendor, product_type, tags,
              has_gift_promo, gift_min_quantity, is_new, is_best_seller, status
            ) VALUES (?, ?, ?, ?, 'Thực Phẩm Thực Dưỡng', ?, ?, 2, ?, ?, 'active')`
          )
            .bind(
              title,
              slug,
              htmlBody,
              vendor,
              `thuc-duong,${weightLabel}`,
              body.has_gift_promo ? 1 : 0,
              body.is_new !== undefined ? (body.is_new ? 1 : 0) : 1,
              body.is_best_seller ? 1 : 0
            )
            .run();

          const newProdId = Number(insertProd.meta.last_row_id || 0);
          const sku = body.sku?.trim() || `PT-SKU-${newProdId}`;
          const cmpPrice =
            body.compare_at_price && Number(body.compare_at_price) > numericPrice
              ? Math.round(Number(body.compare_at_price))
              : null;
          const invQty = Math.max(0, Math.round(Number(body.inventory_quantity) ?? 30));

          const insertVar = await env.DB.prepare(
            `INSERT INTO product_variants (
              product_id, title, sku, price, compare_at_price, weight_grams,
              volume_ml, option1_label, option1_value, inventory_quantity, inventory_policy, position
            ) VALUES (?, ?, ?, ?, ?, ?, 0, 'Khối lượng', ?, ?, 'deny', 1)`
          )
            .bind(newProdId, weightLabel, sku, numericPrice, cmpPrice, weightVal, weightLabel, invQty)
            .run();

          const colHandle = body.collection_handle || 'gao-sach-huu-co';
          const colRow = await env.DB.prepare('SELECT id FROM collections WHERE handle = ?')
            .bind(colHandle)
            .first<{ id: number }>();
          if (colRow) {
            await env.DB.prepare(
              'INSERT OR IGNORE INTO product_collections (product_id, collection_id, position) VALUES (?, ?, 0)'
            )
              .bind(newProdId, colRow.id)
              .run();
          }

          await invalidateStorefrontCaches(env);
          const hydrated = (await loadHydratedProducts(env, false)).find((p) => p.id === newProdId);
          return jsonResponse(
            {
              product: hydrated || {
                id: newProdId,
                title,
                handle: slug,
                variant_id: insertVar.meta.last_row_id,
              },
            },
            201
          );
        }

        // PUT / DELETE /api/admin/products/:id
        const productIdMatch = pathname.match(/^\/api\/admin\/products\/(\d+)$/);
        if (productIdMatch) {
          const prodId = Number(productIdMatch[1]);
          if (method === 'DELETE') {
            const delRes = await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(prodId).run();
            if (!delRes.meta.changes) {
              return jsonResponse({ error: 'Không tìm thấy sản phẩm.' }, 404);
            }
            await invalidateStorefrontCaches(env);
            return jsonResponse({ deleted_id: prodId });
          }

          if (method === 'PUT') {
            const existing = await env.DB.prepare('SELECT * FROM products WHERE id = ?')
              .bind(prodId)
              .first<Record<string, unknown>>();
            if (!existing) {
              return jsonResponse({ error: 'Không tìm thấy sản phẩm.' }, 404);
            }
            const body = (await parseJsonBody<Record<string, unknown>>(request)) || {};

            const nextTitle =
              typeof body.title === 'string' && body.title.trim()
                ? body.title.trim()
                : String(existing.title);
            const nextVendor =
              typeof body.vendor === 'string' && body.vendor.trim()
                ? body.vendor.trim()
                : String(existing.vendor || 'Phúc Thọ');
            const nextGift =
              body.has_gift_promo !== undefined
                ? body.has_gift_promo
                  ? 1
                  : 0
                : Number(existing.has_gift_promo || 0);
            const nextNew =
              body.is_new !== undefined ? (body.is_new ? 1 : 0) : Number(existing.is_new || 0);
            const nextBest =
              body.is_best_seller !== undefined
                ? body.is_best_seller
                  ? 1
                  : 0
                : Number(existing.is_best_seller || 0);
            const nextStatus =
              body.status === 'active' || body.status === 'draft' || body.status === 'archived'
                ? body.status
                : String(existing.status || 'active');
            const nextBodyHtml =
              typeof body.body_html === 'string' ? body.body_html : String(existing.body_html || '');
            const nextTags =
              typeof body.tags === 'string' ? body.tags : String(existing.tags || '');
            const nextProductType =
              typeof body.product_type === 'string' && body.product_type.trim()
                ? body.product_type.trim()
                : String(existing.product_type || 'Thực Phẩm Thực Dưỡng');
            const nextGiftMin =
              body.gift_min_quantity !== undefined
                ? Math.max(1, Math.round(Number(body.gift_min_quantity) || 2))
                : Number(existing.gift_min_quantity || 2);

            await env.DB.prepare(
              `UPDATE products
               SET title = ?, vendor = ?, product_type = ?, body_html = ?, tags = ?, has_gift_promo = ?, gift_min_quantity = ?, is_new = ?, is_best_seller = ?, status = ?, updated_at = CURRENT_TIMESTAMP
               WHERE id = ?`
            )
              .bind(
                nextTitle,
                nextVendor,
                nextProductType,
                nextBodyHtml,
                nextTags,
                nextGift,
                nextGiftMin,
                nextNew,
                nextBest,
                nextStatus,
                prodId
              )
              .run();

            // Optional enterprise columns (migration 0010)
            try {
              const fields: string[] = [];
              const binds: unknown[] = [];
              const optionalCols = [
                'tab_ingredients_html',
                'tab_usage_html',
                'tab_benefits_html',
                'tab_preservation_html',
                'health_needs',
                'seo_title',
                'seo_description',
              ] as const;
              for (const col of optionalCols) {
                if (typeof body[col] === 'string') {
                  fields.push(`${col} = ?`);
                  binds.push(body[col]);
                }
              }
              if (fields.length > 0) {
                binds.push(prodId);
                await env.DB.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`)
                  .bind(...binds)
                  .run();
              }
            } catch {
              // Columns not yet migrated
            }

            if (Array.isArray(body.collection_handles)) {
              try {
                await env.DB.prepare('DELETE FROM product_collections WHERE product_id = ?').bind(prodId).run();
                for (let idx = 0; idx < body.collection_handles.length; idx++) {
                  const handle = String(body.collection_handles[idx] || '').trim();
                  if (!handle) continue;
                  const cRow = await env.DB.prepare('SELECT id FROM collections WHERE handle = ?')
                    .bind(handle)
                    .first<{ id: number }>();
                  if (cRow) {
                    await env.DB.prepare(
                      'INSERT OR IGNORE INTO product_collections (product_id, collection_id, position) VALUES (?, ?, ?)'
                    )
                      .bind(prodId, cRow.id, idx)
                      .run();
                  }
                }
              } catch {
                // ignore collection sync error
              }
            }

            if (Array.isArray(body.images)) {
              try {
                await env.DB.prepare('DELETE FROM product_images WHERE product_id = ?').bind(prodId).run();
                for (let idx = 0; idx < body.images.length; idx++) {
                  const img = body.images[idx] as { src?: string; alt_text?: string };
                  if (!img?.src) continue;
                  await env.DB.prepare(
                    'INSERT INTO product_images (product_id, src, alt_text, position) VALUES (?, ?, ?, ?)'
                  )
                    .bind(prodId, String(img.src), String(img.alt_text || nextTitle), idx + 1)
                    .run();
                }
              } catch {
                // ignore image sync error
              }
            }

            const firstVar = await env.DB.prepare(
              'SELECT * FROM product_variants WHERE product_id = ? ORDER BY position ASC, id ASC LIMIT 1'
            )
              .bind(prodId)
              .first<ProductVariant>();

            if (firstVar) {
              const nextPrice =
                body.price !== undefined && Number(body.price) > 0
                  ? Math.round(Number(body.price))
                  : firstVar.price;
              const nextCompare =
                body.compare_at_price !== undefined
                  ? Number(body.compare_at_price) > nextPrice
                    ? Math.round(Number(body.compare_at_price))
                    : null
                  : firstVar.compare_at_price;
              const nextQty =
                body.inventory_quantity !== undefined
                  ? Math.max(0, Math.round(Number(body.inventory_quantity)))
                  : firstVar.inventory_quantity;

              await env.DB.prepare(
                'UPDATE product_variants SET price = ?, compare_at_price = ?, inventory_quantity = ? WHERE id = ?'
              )
                .bind(nextPrice, nextCompare, nextQty, firstVar.id)
                .run();
            }

            await recordAuditD1(env, currentAdmin, 'PRODUCT_UPDATE', 'product', String(prodId), `Cập nhật SP: ${nextTitle}`);
            await invalidateStorefrontCaches(env);
            const updated = (await loadHydratedProducts(env, false)).find((p) => p.id === prodId);
            return jsonResponse({ product: updated });
          }
        }

        // GET /api/admin/orders
        if (pathname === '/api/admin/orders' && method === 'GET') {
          const allOrders = await loadHydratedOrders(env);
          return jsonResponse({ orders: allOrders });
        }

        // PATCH /api/admin/orders/:id
        const orderIdMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
        if (orderIdMatch && method === 'PATCH') {
          const orderId = Number(orderIdMatch[1]);
          const existing = await env.DB.prepare('SELECT * FROM orders WHERE id = ?')
            .bind(orderId)
            .first<Record<string, unknown>>();
          if (!existing) {
            return jsonResponse({ error: 'Không tìm thấy đơn hàng.' }, 404);
          }

          const body = (await parseJsonBody<Record<string, unknown>>(request)) || {};
          const nextFinancial =
            typeof body.financial_status === 'string' && body.financial_status
              ? body.financial_status
              : String(existing.financial_status);
          const nextFulfillment =
            typeof body.fulfillment_status === 'string' && body.fulfillment_status
              ? body.fulfillment_status
              : String(existing.fulfillment_status);
          const nextCarrier =
            body.shipping_carrier !== undefined
              ? body.shipping_carrier
                ? String(body.shipping_carrier)
                : null
              : (existing.shipping_carrier as string | null);
          const nextTracking =
            body.tracking_code !== undefined
              ? body.tracking_code
                ? String(body.tracking_code).trim()
                : null
              : (existing.tracking_code as string | null);
          const nextAdminNote =
            body.admin_note !== undefined
              ? body.admin_note
                ? String(body.admin_note).trim()
                : null
              : (existing.admin_note as string | null);

          await env.DB.prepare(
            `UPDATE orders
             SET financial_status = ?, fulfillment_status = ?, shipping_carrier = ?, tracking_code = ?, admin_note = ?
             WHERE id = ?`
          )
            .bind(nextFinancial, nextFulfillment, nextCarrier, nextTracking, nextAdminNote, orderId)
            .run();

          // Auto-Restock on cancelled / returned if not already restocked
          let restockedCount = 0;
          const alreadyRestocked = Number(existing.is_restocked || 0) === 1;
          const shouldAutoRestock =
            !alreadyRestocked &&
            (nextFinancial === 'cancelled' || nextFulfillment === 'returned');

          if (shouldAutoRestock) {
            const { results: orderItems } = await env.DB.prepare(
              'SELECT * FROM order_items WHERE order_id = ?'
            )
              .bind(orderId)
              .all<OrderItem>();

            for (const item of orderItems) {
              if (item.is_gift === 1 || !item.variant_id) continue;
              const vRow = await env.DB.prepare(
                'SELECT id, inventory_quantity, sku, title FROM product_variants WHERE id = ?'
              )
                .bind(item.variant_id)
                .first<{ id: number; inventory_quantity: number; sku: string; title: string }>();
              if (!vRow) continue;
              const beforeQty = Number(vRow.inventory_quantity || 0);
              const afterQty = beforeQty + item.quantity;
              await env.DB.prepare('UPDATE product_variants SET inventory_quantity = ? WHERE id = ?')
                .bind(afterQty, vRow.id)
                .run();
              restockedCount += item.quantity;
              try {
                await ensureEnterpriseTables(env);
                await env.DB.prepare(
                  `INSERT INTO inventory_logs (product_id, variant_id, sku, product_title, variant_title, change_amount, quantity_before, quantity_after, reason, reference_order_code, admin_name)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                )
                  .bind(
                    item.product_id || null,
                    vRow.id,
                    vRow.sku || '',
                    item.title_snapshot || '',
                    vRow.title || item.variant_title_snapshot || '',
                    item.quantity,
                    beforeQty,
                    afterQty,
                    `Tự động hoàn kho do đơn ${String(existing.order_code)} chuyển trạng thái ${nextFinancial}/${nextFulfillment}`,
                    String(existing.order_code || ''),
                    currentAdmin.full_name
                  )
                  .run();
              } catch {
                // ignore optional table error
              }
            }
            try {
              await env.DB.prepare('UPDATE orders SET is_restocked = 1 WHERE id = ?').bind(orderId).run();
            } catch {
              // column may not exist before migration 0010
            }
            await invalidateStorefrontCaches(env);
          }

          await recordAuditD1(
            env,
            currentAdmin,
            'ORDER_UPDATE',
            'order',
            String(existing.order_code || orderId),
            `Cập nhật đơn ${String(existing.order_code)}: ${nextFinancial} / ${nextFulfillment}${restockedCount > 0 ? ` (Tự hoàn kho +${restockedCount})` : ''}`
          );

          const updated = (await loadHydratedOrders(env, { orderId }))[0];
          return jsonResponse({ order: updated, auto_restocked_units: restockedCount });
        }

        // GET & POST /api/admin/promotions
        if (pathname === '/api/admin/promotions' && method === 'GET') {
          const allPromos = await loadPromotions(env, false);
          return jsonResponse({ promotions: allPromos });
        }

        if (pathname === '/api/admin/promotions' && method === 'POST') {
          const body = await parseJsonBody<{
            name?: string;
            code?: string;
            promo_type?: string;
            min_order_amount?: number;
            min_quantity?: number;
            discount_value?: number;
          }>(request);

          if (!body?.name?.trim()) {
            return jsonResponse({ error: 'Vui lòng nhập tên chương trình khuyến mãi.' }, 400);
          }

          const code = body.code?.trim() ? body.code.trim().toUpperCase() : null;
          const promoType = body.promo_type || 'PERCENT';
          const minOrder = Math.max(0, Math.round(Number(body.min_order_amount) || 0));
          const minQty = Math.max(1, Math.round(Number(body.min_quantity) || 1));
          const discountVal = Math.max(0, Math.round(Number(body.discount_value) || 0));

          const insertRes = await env.DB.prepare(
            `INSERT INTO promotions (
              name, code, promo_type, min_order_amount, min_quantity, discount_value,
              starts_at, ends_at, usage_limit, usage_count, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, '2026-12-31T23:59:59Z', 500, 0, 1)`
          )
            .bind(body.name.trim(), code, promoType, minOrder, minQty, discountVal)
            .run();

          await invalidateStorefrontCaches(env);
          const created = await env.DB.prepare('SELECT * FROM promotions WHERE id = ?')
            .bind(Number(insertRes.meta.last_row_id || 0))
            .first<Promotion>();
          return jsonResponse({ promotion: created }, 201);
        }

        // PUT /api/admin/promotions/:id
        const promoIdMatch = pathname.match(/^\/api\/admin\/promotions\/(\d+)$/);
        if (promoIdMatch && method === 'PUT') {
          const promoId = Number(promoIdMatch[1]);
          const existing = await env.DB.prepare('SELECT * FROM promotions WHERE id = ?')
            .bind(promoId)
            .first<Promotion>();
          if (!existing) {
            return jsonResponse({ error: 'Không tìm thấy chương trình khuyến mãi.' }, 404);
          }

          const body = (await parseJsonBody<{ is_active?: boolean; name?: string }>(request)) || {};
          const nextActive =
            body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active;
          const nextName = body.name?.trim() || existing.name;

          await env.DB.prepare('UPDATE promotions SET is_active = ?, name = ? WHERE id = ?')
            .bind(nextActive, nextName, promoId)
            .run();

          await invalidateStorefrontCaches(env);
          const updated = await env.DB.prepare('SELECT * FROM promotions WHERE id = ?')
            .bind(promoId)
            .first<Promotion>();
          return jsonResponse({ promotion: updated });
        }

        // GET /api/admin/leads
        if (pathname === '/api/admin/leads' && method === 'GET') {
          try {
            const { results } = env?.DB
              ? await env.DB.prepare('SELECT * FROM leads ORDER BY id DESC').all<Lead>()
              : { results: [] as Lead[] };
            return jsonResponse({ leads: results });
          } catch {
            return jsonResponse({ leads: [] });
          }
        }

        // GET & PUT /api/admin/settings
        if (pathname === '/api/admin/settings' && method === 'GET') {
          const settings = await loadStoreSettings(env);
          return jsonResponse({ settings });
        }

        if (pathname === '/api/admin/settings' && method === 'PUT') {
          const current = await loadStoreSettings(env);
          const body = (await parseJsonBody<Partial<StoreSettings>>(request)) || {};
          const bodyKeys = Object.keys(body);
          const isBannerOnlyUpdate =
            bodyKeys.length > 0 &&
            bodyKeys.every((k) => k === 'hero_slides' || k === 'hero_source');
          if (
            isBannerOnlyUpdate
              ? !canAccessAdminModule(currentAdmin.role, 'cms') &&
                !canAccessAdminModule(currentAdmin.role, 'settings')
              : !canAccessAdminModule(currentAdmin.role, 'settings')
          ) {
            return jsonResponse({ error: 'Bạn không có quyền thay đổi cài đặt này.' }, 403);
          }

          let nextTracking = current.tracking;
          if (body.tracking !== undefined) {
            const trackingCheck = validateTrackingSettings(body.tracking);
            if (!trackingCheck.ok) {
              return jsonResponse({ error: trackingCheck.error }, 400);
            }
            nextTracking = trackingCheck.tracking;
          }
          let nextCartRewards = current.cart_rewards;
          if (body.cart_rewards !== undefined) {
            const rewardsCheck = validateCartRewards(body.cart_rewards);
            if (!rewardsCheck.ok) {
              return jsonResponse({ error: rewardsCheck.error }, 400);
            }
            nextCartRewards = rewardsCheck.rewards;
          }
          let nextOrderOps = getEffectiveOrderOps(current.order_ops);
          if (body.order_ops !== undefined) {
            const opsCheck = validateOrderOpsSettings(body.order_ops);
            if (!opsCheck.ok) {
              return jsonResponse({ error: opsCheck.error }, 400);
            }
            nextOrderOps = opsCheck.value;
          }
          let nextHeroSource: 'code' | 'admin' = current.hero_source === 'admin' ? 'admin' : 'code';
          if (body.hero_source !== undefined) {
            if (body.hero_source !== 'code' && body.hero_source !== 'admin') {
              return jsonResponse(
                { error: 'Nguồn banner trang chủ chỉ chấp nhận "code" hoặc "admin".' },
                400
              );
            }
            nextHeroSource = body.hero_source;
          }
          const activeFreeshipTier = nextCartRewards?.find((r) => r.is_active && r.type === 'freeship');
          const nextFreeshipThreshold =
            body.freeship_threshold !== undefined
              ? Math.max(0, Math.round(Number(body.freeship_threshold) || 500000))
              : activeFreeshipTier
                ? activeFreeshipTier.threshold
                : current.freeship_threshold ?? 500000;
          const updated: StoreSettings = {
            ...current,
            brand_name: body.brand_name?.trim() || current.brand_name,
            legal_entity: body.legal_entity?.trim() || current.legal_entity,
            business_license: body.business_license?.trim() || current.business_license,
            topbar_text: body.topbar_text?.trim() || current.topbar_text,
            hotlines: body.hotlines?.trim() || current.hotlines,
            address: body.address?.trim() || current.address,
            email: body.email?.trim() || current.email,
            zalo_url: body.zalo_url?.trim() || current.zalo_url,
            messenger_url: body.messenger_url?.trim() || current.messenger_url,
            copyright_text: body.copyright_text?.trim() || current.copyright_text,
            freeship_threshold: nextFreeshipThreshold,
            delivery_estimate_text:
              body.delivery_estimate_text !== undefined
                ? typeof body.delivery_estimate_text === 'string'
                  ? body.delivery_estimate_text.trim().slice(0, 120)
                  : ''
                : current.delivery_estimate_text,
            bank_config: body.bank_config
              ? normalizeBankConfig(body.bank_config)
              : current.bank_config,
            hero_slides:
              Array.isArray(body.hero_slides) && body.hero_slides.length > 0
                ? body.hero_slides
                : current.hero_slides,
            hero_source: nextHeroSource,
            order_ops: nextOrderOps,
            tracking: nextTracking,
            cart_rewards: nextCartRewards,
          };

          if (env?.DB) {
            await env.DB.prepare(
              'CREATE TABLE IF NOT EXISTS store_settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL)'
            ).run();
            await env.DB.prepare(
              'INSERT OR REPLACE INTO store_settings (key, value_json) VALUES (?, ?)'
            )
              .bind('main', JSON.stringify(updated))
              .run();
          }

          await recordAuditD1(env, currentAdmin, 'SETTINGS_UPDATE', 'settings', 'main', 'Cập nhật cấu hình cửa hàng & VietQR');
          await invalidateStorefrontCaches(env);
          return jsonResponse({ settings: updated });
        }

        // GET & PUT /api/admin/theme-config (RBAC Protected)
        if (pathname === '/api/admin/theme-config' && method === 'GET') {
          let config: ThemeSchedulerConfig = INITIAL_THEME_SCHEDULER_CONFIG;
          try {
            const kvVal = env?.KV ? await env.KV.get(THEME_CONFIG_KV_KEY) : null;
            if (kvVal) {
              config = JSON.parse(kvVal) as ThemeSchedulerConfig;
            } else if (env?.DB) {
              const row = await env.DB.prepare(
                'SELECT value_json FROM store_settings WHERE key = ?'
              )
                .bind('theme_scheduler_config')
                .first<{ value_json: string }>();
              if (row?.value_json) config = JSON.parse(row.value_json) as ThemeSchedulerConfig;
            }
          } catch {
            config = INITIAL_THEME_SCHEDULER_CONFIG;
          }
          return jsonResponse({
            config,
            state: computeThemeState(config),
          });
        }

        if (pathname === '/api/admin/theme-config' && method === 'PUT') {
          let current: ThemeSchedulerConfig = INITIAL_THEME_SCHEDULER_CONFIG;
          try {
            const kvVal = env?.KV ? await env.KV.get(THEME_CONFIG_KV_KEY) : null;
            if (kvVal) current = JSON.parse(kvVal) as ThemeSchedulerConfig;
          } catch {
            current = INITIAL_THEME_SCHEDULER_CONFIG;
          }
          const body = await parseJsonBody<unknown>(request);
          const validation = validateAndNormalizeThemeConfig(body, current);
          if (!validation.ok) {
            return jsonResponse({ error: validation.error }, 400);
          }
          const serialized = JSON.stringify(validation.config);
          await Promise.allSettled([
            env?.DB
              ? env.DB.prepare(
                  'CREATE TABLE IF NOT EXISTS store_settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL)'
                )
                  .run()
                  .then(() =>
                    env.DB.prepare(
                      'INSERT OR REPLACE INTO store_settings (key, value_json) VALUES (?, ?)'
                    )
                      .bind('theme_scheduler_config', serialized)
                      .run()
                  )
              : Promise.resolve(),
            env?.KV
              ? env.KV.put(THEME_CONFIG_KV_KEY, serialized, { expirationTtl: 3600 })
              : Promise.resolve(),
          ]);
          return jsonResponse({
            config: validation.config,
            state: computeThemeState(validation.config),
          });
        }

        // POST /api/admin/articles/import — Admin bulk sync articles & article_products into D1
        if (pathname === '/api/admin/articles/import' && method === 'POST') {
          const body = await parseJsonBody<{ articles?: Array<Partial<HealthArticleRecord>> }>(
            request
          );
          const incoming = Array.isArray(body?.articles) ? body.articles : [];
          if (incoming.length === 0 || incoming.length > 60) {
            return jsonResponse(
              { error: 'Danh sách bài viết import phải có từ 1 đến 60 bài.' },
              400
            );
          }

          let importedCount = 0;
          if (env?.DB) {
            await env.DB.prepare(
              `CREATE TABLE IF NOT EXISTS health_articles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT UNIQUE NOT NULL,
                title TEXT NOT NULL,
                meta_title TEXT NOT NULL,
                meta_description TEXT NOT NULL,
                primary_keyword TEXT NOT NULL,
                cluster_id INTEGER NOT NULL,
                cluster_name TEXT NOT NULL,
                cover_image_r2_key TEXT NOT NULL,
                cover_image_alt TEXT NOT NULL,
                infographic_r2_key TEXT,
                infographic_alt TEXT,
                summary_points_json TEXT NOT NULL,
                content_markdown TEXT NOT NULL,
                medical_disclaimer TEXT NOT NULL,
                reading_minutes INTEGER DEFAULT 5,
                published_at TEXT DEFAULT CURRENT_TIMESTAMP,
                is_published INTEGER DEFAULT 1
              )`
            ).run();

            for (const raw of incoming) {
              if (!raw || typeof raw.slug !== 'string' || typeof raw.title !== 'string') continue;
              const cleanSlug = raw.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
              if (!cleanSlug) continue;
              await env.DB.prepare(
                `INSERT OR REPLACE INTO health_articles
                 (slug, title, meta_title, meta_description, primary_keyword, cluster_id, cluster_name, cover_image_r2_key, cover_image_alt, infographic_r2_key, infographic_alt, summary_points_json, content_markdown, medical_disclaimer, reading_minutes, is_published)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
                .bind(
                  cleanSlug,
                  String(raw.title).trim().slice(0, 240),
                  String(raw.meta_title || raw.title).trim().slice(0, 240),
                  String(raw.meta_description || '').trim().slice(0, 320),
                  String(raw.primary_keyword || cleanSlug).trim().slice(0, 120),
                  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(Number(raw.cluster_id)) ? Number(raw.cluster_id) : 1,
                  String(raw.cluster_name || 'Nền Tảng Thực Dưỡng Khoa Học').trim(),
                  String(raw.cover_image_r2_key || 'blog-assets/bai-01-cover.webp').trim(),
                  String(raw.cover_image_alt || raw.title).trim(),
                  raw.infographic_r2_key ? String(raw.infographic_r2_key).trim() : null,
                  raw.infographic_alt ? String(raw.infographic_alt).trim() : null,
                  JSON.stringify(Array.isArray(raw.summary_points) ? raw.summary_points : []),
                  String(raw.content_markdown || ''),
                  String(raw.medical_disclaimer || ''),
                  Math.max(1, Math.min(30, Number(raw.reading_minutes) || 5)),
                  raw.is_published === 0 ? 0 : 1
                )
                .run();
              importedCount += 1;
            }
          }

          return jsonResponse({ ok: true, imported_count: importedCount });
        }

        // GET /api/admin/analytics/overview
        if (pathname === '/api/admin/analytics/overview' && method === 'GET') {
          const [allOrders, allProducts] = await Promise.all([
            loadHydratedOrders(env),
            loadHydratedProducts(env, false),
          ]);
          let allLeads: Lead[] = [];
          let allReviews: ProductReview[] = [];
          try {
            const [lRes, rRes] = await Promise.all([
              env.DB.prepare('SELECT * FROM leads').all<Lead>(),
              env.DB.prepare('SELECT * FROM product_reviews').all<ProductReview>(),
            ]);
            allLeads = lRes.results || [];
            allReviews = rRes.results || [];
          } catch {
            // optional tables
          }
          return jsonResponse(buildAdminAnalyticsOverview(allOrders, allProducts, allLeads, allReviews));
        }

        // Multi-variant CRUD: POST /api/admin/products/:id/variants
        const variantCreateMatch = pathname.match(/^\/api\/admin\/products\/(\d+)\/variants$/);
        if (variantCreateMatch && method === 'POST') {
          if (!canAccessAdminModule(currentAdmin.role, 'products')) {
            return jsonResponse({ error: 'Không có quyền quản lý sản phẩm.' }, 403);
          }
          const prodId = Number(variantCreateMatch[1]);
          const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
          const price = Math.max(1000, Math.round(Number(b.price) || 50000));
          const title = String(b.title || 'Quy cách mới').trim();
          const sku = String(b.sku || `PT-${prodId}-${Date.now().toString().slice(-4)}`).trim();
          const cmp = b.compare_at_price && Number(b.compare_at_price) > price ? Math.round(Number(b.compare_at_price)) : null;
          const weight = Math.max(0, Math.round(Number(b.weight_grams) || 500));
          const vol = Math.max(0, Math.round(Number(b.volume_ml) || 0));
          const qty = Math.max(0, Math.round(Number(b.inventory_quantity) ?? 20));

          const ins = await env.DB.prepare(
            `INSERT INTO product_variants (product_id, title, sku, price, compare_at_price, weight_grams, volume_ml, option1_label, option1_value, inventory_quantity, inventory_policy, position)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Quy cách', ?, ?, 'deny', 2)`
          )
            .bind(prodId, title, sku, price, cmp, weight, vol, title, qty)
            .run();
          await invalidateStorefrontCaches(env);
          await recordAuditD1(env, currentAdmin, 'VARIANT_CREATE', 'product_variant', ins.meta.last_row_id ?? sku, `Thêm biến thể ${sku}`);
          const product = (await loadHydratedProducts(env, false)).find((p) => p.id === prodId);
          return jsonResponse({ product }, 201);
        }

        const variantItemMatch = pathname.match(/^\/api\/admin\/products\/(\d+)\/variants\/(\d+)$/);
        if (variantItemMatch) {
          if (!canAccessAdminModule(currentAdmin.role, 'products')) {
            return jsonResponse({ error: 'Không có quyền quản lý sản phẩm.' }, 403);
          }
          const prodId = Number(variantItemMatch[1]);
          const varId = Number(variantItemMatch[2]);
          if (method === 'DELETE') {
            await env.DB.prepare('DELETE FROM product_variants WHERE id = ? AND product_id = ?')
              .bind(varId, prodId)
              .run();
            await invalidateStorefrontCaches(env);
            const product = (await loadHydratedProducts(env, false)).find((p) => p.id === prodId);
            return jsonResponse({ deleted_id: varId, product });
          }
          if (method === 'PUT') {
            const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
            const existing = await env.DB.prepare('SELECT * FROM product_variants WHERE id = ? AND product_id = ?')
              .bind(varId, prodId)
              .first<ProductVariant>();
            if (!existing) return jsonResponse({ error: 'Không tìm thấy biến thể.' }, 404);
            const nextPrice = b.price !== undefined && Number(b.price) > 0 ? Math.round(Number(b.price)) : existing.price;
            await env.DB.prepare(
              `UPDATE product_variants SET title = ?, sku = ?, price = ?, compare_at_price = ?, weight_grams = ?, volume_ml = ?, inventory_quantity = ? WHERE id = ?`
            )
              .bind(
                typeof b.title === 'string' && b.title.trim() ? b.title.trim() : existing.title,
                typeof b.sku === 'string' && b.sku.trim() ? b.sku.trim() : existing.sku,
                nextPrice,
                b.compare_at_price !== undefined ? (Number(b.compare_at_price) > nextPrice ? Math.round(Number(b.compare_at_price)) : null) : existing.compare_at_price,
                b.weight_grams !== undefined ? Math.max(0, Math.round(Number(b.weight_grams))) : existing.weight_grams,
                b.volume_ml !== undefined ? Math.max(0, Math.round(Number(b.volume_ml))) : existing.volume_ml,
                b.inventory_quantity !== undefined ? Math.max(0, Math.round(Number(b.inventory_quantity))) : existing.inventory_quantity,
                varId
              )
              .run();
            await invalidateStorefrontCaches(env);
            const product = (await loadHydratedProducts(env, false)).find((p) => p.id === prodId);
            return jsonResponse({ product });
          }
        }

        // Direct variant route alias: PUT / DELETE /api/admin/variants/:variantId
        const directVariantMatch = pathname.match(/^\/api\/admin\/variants\/(\d+)$/);
        if (directVariantMatch) {
          if (!canAccessAdminModule(currentAdmin.role, 'products')) {
            return jsonResponse({ error: 'Không có quyền quản lý sản phẩm.' }, 403);
          }
          const varId = Number(directVariantMatch[1]);
          if (method === 'DELETE') {
            await env.DB.prepare('DELETE FROM product_variants WHERE id = ?').bind(varId).run();
            await invalidateStorefrontCaches(env);
            return jsonResponse({ deleted_id: varId });
          }
          if (method === 'PUT') {
            const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
            const existing = await env.DB.prepare('SELECT * FROM product_variants WHERE id = ?')
              .bind(varId)
              .first<ProductVariant>();
            if (!existing) return jsonResponse({ error: 'Không tìm thấy biến thể.' }, 404);
            const nextPrice = b.price !== undefined && Number(b.price) > 0 ? Math.round(Number(b.price)) : existing.price;
            await env.DB.prepare(
              `UPDATE product_variants SET title = ?, sku = ?, price = ?, compare_at_price = ?, weight_grams = ?, volume_ml = ?, inventory_quantity = ? WHERE id = ?`
            )
              .bind(
                typeof b.title === 'string' && b.title.trim() ? b.title.trim() : existing.title,
                typeof b.sku === 'string' && b.sku.trim() ? b.sku.trim() : existing.sku,
                nextPrice,
                b.compare_at_price !== undefined ? (Number(b.compare_at_price) > nextPrice ? Math.round(Number(b.compare_at_price)) : null) : existing.compare_at_price,
                b.weight_grams !== undefined ? Math.max(0, Math.round(Number(b.weight_grams))) : existing.weight_grams,
                b.volume_ml !== undefined ? Math.max(0, Math.round(Number(b.volume_ml))) : existing.volume_ml,
                b.inventory_quantity !== undefined ? Math.max(0, Math.round(Number(b.inventory_quantity))) : existing.inventory_quantity,
                varId
              )
              .run();
            await invalidateStorefrontCaches(env);
            const updated = await env.DB.prepare('SELECT * FROM product_variants WHERE id = ?')
              .bind(varId)
              .first<ProductVariant>();
            return jsonResponse({ variant: updated });
          }
        }

        // PUT /api/admin/products/:id/combos
        const prodCombosMatch = pathname.match(/^\/api\/admin\/products\/(\d+)\/combos$/);
        if (prodCombosMatch && method === 'PUT') {
          const prodId = Number(prodCombosMatch[1]);
          const body = (await parseJsonBody<{ combos?: Partial<ProductCombo>[] }>(request)) || {};
          await ensureEnterpriseTables(env);
          await env.DB.prepare('DELETE FROM product_combos WHERE product_id = ?').bind(prodId).run();
          const list = Array.isArray(body.combos) ? body.combos.slice(0, 8) : [];
          for (let i = 0; i < list.length; i++) {
            const c = list[i];
            const compId = Number(c.companion_product_id);
            if (!Number.isFinite(compId) || compId === prodId) continue;
            await env.DB.prepare(
              'INSERT INTO product_combos (product_id, companion_product_id, bundle_discount_percent, bundle_label, sort_order) VALUES (?, ?, ?, ?, ?)'
            )
              .bind(prodId, compId, Math.min(50, Math.max(0, Math.round(Number(c.bundle_discount_percent) || 8))), String(c.bundle_label || 'Mua kèm tiết kiệm 8%'), i + 1)
              .run();
          }
          await invalidateStorefrontCaches(env);
          return jsonResponse({ ok: true, count: list.length });
        }

        // Collections CRUD: /api/admin/collections
        if (pathname === '/api/admin/collections' && method === 'GET') {
          const cols = await loadCollections(env);
          return jsonResponse({ collections: cols });
        }
        if (pathname === '/api/admin/collections' && method === 'POST') {
          const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
          const title = typeof b.title === 'string' ? b.title.trim() : '';
          if (!title) return jsonResponse({ error: 'Vui lòng nhập tên danh mục.' }, 400);
          const handle = (typeof b.handle === 'string' && b.handle.trim() ? slugifyVietnamese(b.handle) : slugifyVietnamese(title)) || `danh-muc-${Date.now()}`;
          const ins = await env.DB.prepare(
            `INSERT INTO collections (title, handle, description, banner_url, sort_order, is_featured_banner)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
            .bind(
              title,
              handle,
              typeof b.description === 'string' ? b.description.trim() : '',
              typeof b.banner_url === 'string' && b.banner_url.trim() ? b.banner_url.trim() : '/media/defaults/product-placeholder.svg',
              Number(b.sort_order) || 10,
              b.is_featured_banner ? 1 : 0
            )
            .run();
          await invalidateStorefrontCaches(env);
          await recordAuditD1(env, currentAdmin, 'COLLECTION_CREATE', 'collection', ins.meta.last_row_id ?? handle, `Tạo danh mục "${title}"`);
          const created = await env.DB.prepare('SELECT * FROM collections WHERE id = ?')
            .bind(Number(ins.meta.last_row_id || 0))
            .first<Collection>();
          return jsonResponse({ collection: created }, 201);
        }
        const colIdMatch = pathname.match(/^\/api\/admin\/collections\/(\d+)$/);
        if (colIdMatch) {
          const colId = Number(colIdMatch[1]);
          if (method === 'DELETE') {
            await env.DB.prepare('DELETE FROM collections WHERE id = ?').bind(colId).run();
            await invalidateStorefrontCaches(env);
            return jsonResponse({ deleted_id: colId });
          }
          if (method === 'PUT') {
            const existing = await env.DB.prepare('SELECT * FROM collections WHERE id = ?').bind(colId).first<Collection>();
            if (!existing) return jsonResponse({ error: 'Không tìm thấy danh mục.' }, 404);
            const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
            await env.DB.prepare(
              'UPDATE collections SET title = ?, description = ?, banner_url = ?, sort_order = ?, is_featured_banner = ? WHERE id = ?'
            )
              .bind(
                typeof b.title === 'string' && b.title.trim() ? b.title.trim() : existing.title,
                typeof b.description === 'string' ? b.description.trim() : existing.description,
                typeof b.banner_url === 'string' && b.banner_url.trim() ? b.banner_url.trim() : existing.banner_url,
                b.sort_order !== undefined ? Math.round(Number(b.sort_order) || 0) : existing.sort_order,
                b.is_featured_banner !== undefined ? (b.is_featured_banner ? 1 : 0) : existing.is_featured_banner,
                colId
              )
              .run();
            await invalidateStorefrontCaches(env);
            const updated = await env.DB.prepare('SELECT * FROM collections WHERE id = ?').bind(colId).first<Collection>();
            return jsonResponse({ collection: updated });
          }
        }

        // POST /api/admin/orders/:id/restock
        const orderRestockMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)\/restock$/);
        if (orderRestockMatch && method === 'POST') {
          const orderId = Number(orderRestockMatch[1]);
          const allOrders = await loadHydratedOrders(env);
          const order = allOrders.find((o) => o.id === orderId);
          if (!order) return jsonResponse({ error: 'Không tìm thấy đơn hàng.' }, 404);
          await ensureEnterpriseTables(env);
          for (const item of order.items) {
            if (item.is_gift) continue;
            const v = await env.DB.prepare('SELECT inventory_quantity FROM product_variants WHERE id = ?')
              .bind(item.variant_id)
              .first<{ inventory_quantity: number }>();
            if (!v) continue;
            const before = Number(v.inventory_quantity || 0);
            const after = before + Math.max(1, item.quantity);
            await env.DB.prepare('UPDATE product_variants SET inventory_quantity = ? WHERE id = ?')
              .bind(after, item.variant_id)
              .run();
            await env.DB.prepare(
              `INSERT INTO inventory_logs (variant_id, delta_quantity, quantity_before, quantity_after, reason, reference_order_code, note, admin_email)
               VALUES (?, ?, ?, ?, 'ORDER_CANCELLED_RESTOCK', ?, ?, ?)`
            )
              .bind(item.variant_id, item.quantity, before, after, order.order_code, `Hoàn kho đơn ${order.order_code}`, currentAdmin.email)
              .run();
          }
          await invalidateStorefrontCaches(env);
          await recordAuditD1(env, currentAdmin, 'ORDER_RESTOCK', 'order', order.order_code, `Hoàn kho đơn ${order.order_code}`);
          return jsonResponse({ order, restocked: true });
        }

        // GET /api/admin/inventory & POST /api/admin/inventory/adjust
        if (pathname === '/api/admin/inventory' && method === 'GET') {
          await ensureEnterpriseTables(env);
          const [allProducts, logsRes] = await Promise.all([
            loadHydratedProducts(env, false),
            env.DB.prepare('SELECT * FROM inventory_logs ORDER BY id DESC LIMIT 120').all<InventoryLog>(),
          ]);
          const items = allProducts.flatMap((p) =>
            p.variants.map((v) => {
              const costPrice = v.cost_price ?? Math.round(v.price * 0.65);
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
          return jsonResponse({ items, logs: logsRes.results || [], summary });
        }

        if (pathname === '/api/admin/inventory/adjust' && method === 'POST') {
          const b = (await parseJsonBody<{
            variant_id?: number;
            delta_quantity?: number;
            change_amount?: number;
            reason?: string;
            note?: string;
            cost_price?: number;
            low_stock_threshold?: number;
          }>(request)) || {};
          const varId = Number(b.variant_id);
          const rawDelta = b.delta_quantity !== undefined ? b.delta_quantity : b.change_amount;
          const delta = Math.round(Number(rawDelta) || 0);
          if (!Number.isFinite(varId) || (delta === 0 && b.cost_price === undefined && b.low_stock_threshold === undefined)) {
            return jsonResponse({ error: 'Vui lòng chọn SKU và số lượng điều chỉnh khác 0.' }, 400);
          }
          await ensureEnterpriseTables(env);
          const variant = await env.DB.prepare('SELECT * FROM product_variants WHERE id = ?')
            .bind(varId)
            .first<ProductVariant>();
          if (!variant) return jsonResponse({ error: 'Không tìm thấy SKU.' }, 404);
          const before = Number(variant.inventory_quantity || 0);
          const after = Math.max(0, before + delta);
          await env.DB.prepare('UPDATE product_variants SET inventory_quantity = ? WHERE id = ?')
            .bind(after, varId)
            .run();
          if (b.cost_price !== undefined || b.low_stock_threshold !== undefined) {
            try {
              await env.DB.prepare(
                'UPDATE product_variants SET cost_price = COALESCE(?, cost_price), low_stock_threshold = COALESCE(?, low_stock_threshold) WHERE id = ?'
              )
                .bind(
                  b.cost_price !== undefined ? Math.max(0, Math.round(Number(b.cost_price))) : null,
                  b.low_stock_threshold !== undefined ? Math.max(1, Math.round(Number(b.low_stock_threshold))) : null,
                  varId
                )
                .run();
            } catch {
              // optional columns
            }
          }
          const validReasons = ['PURCHASE_IN', 'ORDER_DEDUCT', 'ORDER_CANCELLED_RESTOCK', 'MANUAL_ADJUST', 'DAMAGED'];
          const reason = b.reason && validReasons.includes(b.reason) ? b.reason : 'MANUAL_ADJUST';
          const noteText = b.note || (b.reason && !validReasons.includes(b.reason) ? b.reason : '');
          await env.DB.prepare(
            `INSERT INTO inventory_logs (variant_id, delta_quantity, quantity_before, quantity_after, reason, note, admin_email)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(varId, after - before, before, after, reason, String(noteText), currentAdmin.email)
            .run();
          await invalidateStorefrontCaches(env);
          await recordAuditD1(env, currentAdmin, 'INVENTORY_ADJUST', 'product_variant', variant.sku, `${variant.sku}: ${before} -> ${after}`);
          return jsonResponse({ variant: { ...variant, inventory_quantity: after } }, 201);
        }

        // DELETE /api/admin/promotions/:id
        const promoDeleteMatch = pathname.match(/^\/api\/admin\/promotions\/(\d+)$/);
        if (promoDeleteMatch && method === 'DELETE') {
          const promoId = Number(promoDeleteMatch[1]);
          await env.DB.prepare('DELETE FROM promotions WHERE id = ?').bind(promoId).run();
          await invalidateStorefrontCaches(env);
          return jsonResponse({ deleted_id: promoId });
        }

        // GET /api/admin/customers
        if (pathname === '/api/admin/customers' && method === 'GET') {
          await ensureCustomersTable(env);
          const { results } = await env.DB.prepare(
            'SELECT id, email, phone, full_name, accepts_marketing, orders_count, total_spent, created_at FROM customers ORDER BY id DESC'
          ).all<Customer>();
          return jsonResponse({ customers: results || [] });
        }

        // PATCH /api/admin/leads/:id
        const leadIdMatch = pathname.match(/^\/api\/admin\/leads\/(\d+)$/);
        if (leadIdMatch && method === 'PATCH') {
          const leadId = Number(leadIdMatch[1]);
          const b = (await parseJsonBody<{ status?: string; admin_note?: string }>(request)) || {};
          try {
            await env.DB.prepare('UPDATE leads SET status = ?, admin_note = ? WHERE id = ?')
              .bind(String(b.status || 'contacted'), String(b.admin_note || ''), leadId)
              .run();
          } catch {
            // columns added by 0010 migration
          }
          const updated = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(leadId).first<Lead>();
          return jsonResponse({ lead: updated });
        }

        // Reviews Moderation: GET / POST import / PUT / DELETE /api/admin/reviews
        if (pathname === '/api/admin/reviews' && method === 'GET') {
          await ensureReviewAndOrderColumns(env);
          const { results } = await env.DB.prepare('SELECT * FROM product_reviews ORDER BY id DESC').all<ProductReview>();
          return jsonResponse({ reviews: results || [] });
        }
        if (pathname === '/api/admin/reviews/import' && method === 'POST') {
          if (!['superadmin', 'owner', 'admin', 'manager', 'editor'].includes(currentAdmin.role)) {
            return jsonResponse({ error: 'Bạn không có quyền nhập đánh giá từ kênh khác.' }, 403);
          }
          await ensureReviewAndOrderColumns(env);
          const b = (await parseJsonBody<{
            source?: string;
            author_name?: string;
            author_location?: string;
            product_id?: number;
            rating?: number;
            content?: string;
            evidence_note?: string;
          }>(request)) || {};
          const allowedSources = ['zalo', 'facebook', 'shopee', 'tiktok', 'lazada', 'google'];
          const source = String(b.source || '').trim().toLowerCase();
          if (!allowedSources.includes(source)) {
            return jsonResponse(
              { error: 'Kênh nguồn không hợp lệ (chọn zalo, facebook, shopee, tiktok, lazada hoặc google).' },
              400
            );
          }
          const authorName = String(b.author_name || '').trim();
          const content = String(b.content || '').trim();
          const evidenceNote = String(b.evidence_note || '').trim();
          if (!authorName || content.length < 6) {
            return jsonResponse({ error: 'Vui lòng nhập tên khách hàng và nội dung tối thiểu 6 ký tự.' }, 400);
          }
          if (evidenceNote.length < 10) {
            return jsonResponse({ error: 'Vui lòng nhập ghi chú đối chứng (tối thiểu 10 ký tự).' }, 400);
          }
          const prodId = Math.max(0, Math.floor(Number(b.product_id) || 0));
          const safeRating = Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5)));
          const authorLocation = String(b.author_location || '').trim().slice(0, 80) || null;

          const ins = await env.DB.prepare(
            `INSERT INTO product_reviews (product_id, author_name, author_phone, rating, title, content, review_type, is_verified_buyer, is_approved, is_pinned, source, order_code, author_location)
             VALUES (?, ?, NULL, ?, NULL, ?, 'REVIEW', 0, 1, 0, ?, NULL, ?)`
          )
            .bind(
              prodId,
              authorName.slice(0, 80),
              safeRating,
              content.slice(0, 1200),
              source,
              authorLocation
            )
            .run();
          const newId = Number(ins.meta.last_row_id || 0);
          await recordAuditD1(
            env,
            currentAdmin,
            'REVIEW_IMPORT',
            'review',
            String(newId),
            `Nhập đánh giá từ ${source} (${authorName}) · Đối chứng: ${evidenceNote.slice(0, 200)}`
          );
          await invalidateStorefrontCaches(env);
          const created = await env.DB.prepare('SELECT * FROM product_reviews WHERE id = ?')
            .bind(newId)
            .first<ProductReview>();
          return jsonResponse({ review: created }, 201);
        }
        const reviewIdMatch = pathname.match(/^\/api\/admin\/reviews\/(\d+)$/);
        if (reviewIdMatch) {
          const revId = Number(reviewIdMatch[1]);
          await ensureReviewAndOrderColumns(env);
          if (method === 'DELETE') {
            await env.DB.prepare('DELETE FROM product_reviews WHERE id = ?').bind(revId).run();
            await invalidateStorefrontCaches(env);
            return jsonResponse({ deleted_id: revId });
          }
          if (method === 'PUT' || method === 'PATCH') {
            const existing = await env.DB.prepare('SELECT * FROM product_reviews WHERE id = ?').bind(revId).first<ProductReview>();
            if (!existing) return jsonResponse({ error: 'Không tìm thấy đánh giá.' }, 404);
            const b = (await parseJsonBody<{ is_approved?: boolean | number; is_pinned?: boolean | number; admin_reply?: string | null }>(request)) || {};
            const nextApp = b.is_approved !== undefined ? (b.is_approved ? 1 : 0) : existing.is_approved;
            const nextPin = b.is_pinned !== undefined ? (b.is_pinned ? 1 : 0) : existing.is_pinned;
            const nextReply = b.admin_reply !== undefined ? (b.admin_reply ? b.admin_reply.trim() : null) : existing.admin_reply || null;
            await env.DB.prepare(
              'UPDATE product_reviews SET is_approved = ?, is_pinned = ?, admin_reply = ?, replied_at = CASE WHEN ? IS NOT NULL THEN CURRENT_TIMESTAMP ELSE replied_at END WHERE id = ?'
            )
              .bind(nextApp, nextPin, nextReply, nextReply, revId)
              .run();
            await invalidateStorefrontCaches(env);
            const updated = await env.DB.prepare('SELECT * FROM product_reviews WHERE id = ?').bind(revId).first<ProductReview>();
            return jsonResponse({ review: updated });
          }
        }

        // CMS Articles & Static Pages & Media Slots
        if (pathname === '/api/admin/articles' && method === 'GET') {
          const arts = await loadArticles(env);
          return jsonResponse({ articles: arts });
        }
        if (pathname === '/api/admin/articles' && method === 'POST') {
          const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
          const title = typeof b.title === 'string' ? b.title.trim() : '';
          if (!title) return jsonResponse({ error: 'Vui lòng nhập tiêu đề bài viết.' }, 400);
          const handle = `${slugifyVietnamese(title)}-${Date.now().toString().slice(-4)}`;
          const ins = await env.DB.prepare(
            `INSERT INTO articles (blog_handle, title, handle, excerpt, body_html, cover_image, published_at, is_published)
             VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)`
          )
            .bind(
              String(b.blog_handle || 'cam-nang-suc-khoe'),
              title,
              handle,
              String(b.excerpt || ''),
              String(b.body_html || ''),
              String(b.cover_image || '/media/defaults/product-placeholder.svg'),
              b.is_published === false || b.is_published === 0 ? 0 : 1
            )
            .run();
          await invalidateStorefrontCaches(env);
          const created = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(Number(ins.meta.last_row_id || 0)).first<Article>();
          return jsonResponse({ article: created }, 201);
        }
        const artIdMatch = pathname.match(/^\/api\/admin\/articles\/(\d+)$/);
        if (artIdMatch) {
          const artId = Number(artIdMatch[1]);
          if (method === 'DELETE') {
            await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(artId).run();
            await invalidateStorefrontCaches(env);
            return jsonResponse({ deleted_id: artId });
          }
          if (method === 'PUT') {
            const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
            const ex = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(artId).first<Article>();
            if (!ex) return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
            await env.DB.prepare(
              'UPDATE articles SET title = ?, excerpt = ?, body_html = ?, cover_image = ?, is_published = ? WHERE id = ?'
            )
              .bind(
                typeof b.title === 'string' && b.title.trim() ? b.title.trim() : ex.title,
                typeof b.excerpt === 'string' ? b.excerpt : ex.excerpt,
                typeof b.body_html === 'string' ? b.body_html : ex.body_html,
                typeof b.cover_image === 'string' && b.cover_image.trim() ? b.cover_image.trim() : ex.cover_image,
                b.is_published !== undefined ? (b.is_published ? 1 : 0) : ex.is_published,
                artId
              )
              .run();
            await invalidateStorefrontCaches(env);
            const updated = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(artId).first<Article>();
            return jsonResponse({ article: updated });
          }
        }

        if (pathname === '/api/admin/pages' && method === 'GET') {
          const allPages = await loadPages(env);
          return jsonResponse({ pages: allPages });
        }
        if (pathname.startsWith('/api/admin/pages/') && method === 'PUT') {
          const handle = (safeDecode(pathname.slice('/api/admin/pages/'.length)) || '').trim();
          const b = (await parseJsonBody<{ title?: string; body_html?: string; content_html?: string; is_published?: boolean }>(request)) || {};
          const nextHtml = b.body_html ?? b.content_html ?? null;
          await env.DB.prepare('UPDATE pages SET title = COALESCE(?, title), body_html = COALESCE(?, body_html), is_published = COALESCE(?, is_published) WHERE handle = ?')
            .bind(b.title?.trim() || null, nextHtml, b.is_published !== undefined ? (b.is_published ? 1 : 0) : null, handle)
            .run();
          await invalidateStorefrontCaches(env);
          const updated = await env.DB.prepare('SELECT * FROM pages WHERE handle = ?').bind(handle).first<StaticPage>();
          return jsonResponse({ page: updated });
        }

        if (pathname === '/api/admin/media-slots' && method === 'GET') {
          const [items, settings] = await Promise.all([loadHomepageMedia(env), loadStoreSettings(env)]);
          return jsonResponse({ items, hero_slides: settings.hero_slides });
        }
        if (pathname.startsWith('/api/admin/media-slots/') && method === 'PUT') {
          const slot = (safeDecode(pathname.slice('/api/admin/media-slots/'.length)) || '').trim();
          const b = (await parseJsonBody<Record<string, unknown>>(request)) || {};
          await env.DB.prepare(
            `CREATE TABLE IF NOT EXISTS site_media (
              slot_key TEXT PRIMARY KEY,
              title TEXT NOT NULL,
              r2_key TEXT NOT NULL,
              public_url TEXT NOT NULL,
              link_url TEXT,
              alt_text TEXT,
              sort_order INTEGER DEFAULT 0,
              is_active INTEGER DEFAULT 1,
              updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`
          ).run();
          await env.DB.prepare(
            `INSERT OR REPLACE INTO site_media (slot_key, title, r2_key, public_url, link_url, alt_text, sort_order, is_active, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
          )
            .bind(
              slot,
              String(b.title || slot),
              String(b.r2_key || ''),
              String(b.public_url || '/media/defaults/product-placeholder.svg'),
              typeof b.target_link === 'string' ? b.target_link : null,
              String(b.alt_text || slot),
              Number(b.sort_order) || 1,
              b.is_active === false || b.is_active === 0 ? 0 : 1
            )
            .run();
          await invalidateStorefrontCaches(env);
          const items = await loadHomepageMedia(env);
          return jsonResponse({ items });
        }

        // GET /api/admin/audit-logs
        if (pathname === '/api/admin/audit-logs' && method === 'GET') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse({ error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền xem nhật ký hệ thống.' }, 403);
          }
          await ensureEnterpriseTables(env);
          const { results } = await env.DB.prepare('SELECT * FROM admin_audit_logs ORDER BY id DESC LIMIT 200').all<AdminAuditLog>();
          return jsonResponse({ logs: results || [] });
        }

        // GET /api/admin/r2-list — List live R2 objects merged with bundled exact media catalog
        if (pathname === '/api/admin/r2-list' && method === 'GET') {
          const r2 = getR2Bucket(env);
          const prefix = (url.searchParams.get('prefix') || '').trim().replace(/^\/+/, '');
          const map = new Map<
            string,
            { key: string; size: number; uploaded: string; public_url: string; in_r2?: boolean }
          >();
          let r2Count = 0;
          let truncated = false;

          if (r2 && typeof r2.list === 'function') {
            const listed = await r2.list({ prefix: prefix || undefined, limit: 250 });
            truncated = Boolean(listed?.truncated);
            for (const o of listed?.objects || []) {
              r2Count++;
              map.set(o.key, {
                key: o.key,
                size: Number(o.size || 0),
                uploaded: o.uploaded ? new Date(o.uploaded).toISOString() : new Date().toISOString(),
                public_url: `/media/${o.key}`,
                in_r2: true,
              });
            }
          }

          const prefixLower = prefix.toLowerCase();
          for (const item of HOMEPAGE_MEDIA_LIST) {
            if (item.r2_key && !map.has(item.r2_key)) {
              if (!prefixLower || item.r2_key.toLowerCase().includes(prefixLower)) {
                map.set(item.r2_key, {
                  key: item.r2_key,
                  size: 0,
                  uploaded: new Date().toISOString(),
                  public_url: `/media/${item.r2_key}`,
                  in_r2: false,
                });
              }
            }
          }
          for (const entry of IMAGE_MANIFEST) {
            if (entry.r2_key && !map.has(entry.r2_key)) {
              if (!prefixLower || entry.r2_key.toLowerCase().includes(prefixLower)) {
                map.set(entry.r2_key, {
                  key: entry.r2_key,
                  size: 0,
                  uploaded: new Date().toISOString(),
                  public_url: `/media/${entry.r2_key}`,
                  in_r2: false,
                });
              }
            }
          }

          const objects = Array.from(map.values());
          return jsonResponse({
            bucket_bound: Boolean(r2),
            bucket_name: 'thucduongphuctho-r2',
            total_objects: objects.length,
            r2_objects_count: r2Count,
            truncated,
            objects: objects.slice(0, 250),
          });
        }

        // POST /api/admin/r2-sync-bundled — Copy bundled dist/media/* assets into Cloudflare R2 in batches
        if (pathname === '/api/admin/r2-sync-bundled' && method === 'POST') {
          const r2 = getR2Bucket(env);
          if (!r2) {
            return jsonResponse({ error: 'Cloudflare R2 bucket chưa được gắn vào Worker.' }, 503);
          }
          if (!env?.ASSETS) {
            return jsonResponse({ error: 'Không tìm thấy nguồn ảnh tĩnh ASSETS.' }, 503);
          }
          const body = await parseJsonBody<{ offset?: number; limit?: number }>(request);
          const offset = Math.max(0, Number(body?.offset || 0));
          const limit = Math.min(30, Math.max(1, Number(body?.limit || 20)));

          const allKeys: string[] = [];
          const seen = new Set<string>();
          for (const item of HOMEPAGE_MEDIA_LIST) {
            if (item.r2_key && !seen.has(item.r2_key)) {
              seen.add(item.r2_key);
              allKeys.push(item.r2_key);
            }
          }
          for (const entry of IMAGE_MANIFEST) {
            if (entry.r2_key && !seen.has(entry.r2_key)) {
              seen.add(entry.r2_key);
              allKeys.push(entry.r2_key);
            }
          }

          const slice = allKeys.slice(offset, offset + limit);
          let uploaded = 0;
          let skipped = 0;
          let failed = 0;

          for (const key of slice) {
            try {
              const existing = await r2.get(key);
              if (existing) {
                skipped++;
                continue;
              }
              const assetRes = await env.ASSETS.fetch(new Request(new URL(`/media/${key}`, request.url)));
              const ct = (assetRes.headers.get('Content-Type') || '').toLowerCase();
              if (!assetRes.ok || !ct.startsWith('image/')) {
                failed++;
                continue;
              }
              const buf = await assetRes.arrayBuffer();
              await r2.put(key, buf, {
                httpMetadata: { contentType: ct || inferImageContentType(key) },
              });
              uploaded++;
            } catch {
              failed++;
            }
          }

          const nextOffset = offset + slice.length;
          const done = nextOffset >= allKeys.length;
          if (uploaded > 0) {
            await recordAuditD1(
              env,
              currentAdmin,
              'R2_SYNC_BUNDLED',
              'media',
              `${offset}-${nextOffset}`,
              `Đồng bộ ${uploaded} ảnh lên R2 (bỏ qua ${skipped}, lỗi ${failed})`
            );
          }

          return jsonResponse({
            total: allKeys.length,
            offset,
            next_offset: nextOffset,
            done,
            uploaded,
            skipped,
            failed,
          });
        }

        // POST /api/admin/r2-upload
        if (pathname === '/api/admin/r2-upload' && method === 'POST') {
          const r2 = getR2Bucket(env);
          if (!r2) {
            return jsonResponse({ error: 'Cloudflare R2 bucket chưa được gắn vào Worker.' }, 503);
          }
          const rawContentType = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
          const ext = ALLOWED_R2_IMAGE_TYPES.get(rawContentType);
          if (!ext) {
            return jsonResponse(
              { error: 'Định dạng ảnh không được hỗ trợ. Chỉ chấp nhận WebP, PNG, JPEG hoặc AVIF.' },
              400
            );
          }
          const arrayBuf = await request.arrayBuffer();
          if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_R2_UPLOAD_BYTES) {
            return jsonResponse({ error: 'Kích thước ảnh phải từ 1 byte đến 5MB.' }, 400);
          }

          const folderRaw = (url.searchParams.get('folder') || 'products').replace(/[^a-z0-9_-]/gi, '');
          const folder = ['products', 'banners', 'articles', 'media', 'homepage'].includes(folderRaw) ? folderRaw : 'products';
          const customKeyRaw = (url.searchParams.get('custom_key') || '').trim().replace(/^\/+/, '');
          const key =
            customKeyRaw && isSafeR2Key(customKeyRaw)
              ? customKeyRaw
              : `${folder}/${Date.now()}-${randomHex(6)}.${ext}`;
          await r2.put(key, arrayBuf, {
            httpMetadata: { contentType: rawContentType },
          });
          await recordAuditD1(env, currentAdmin, 'R2_UPLOAD', 'media', key, `Upload ảnh ${key}`);
          return jsonResponse(
            {
              key,
              r2_key: key,
              public_url: `/media/${key}`,
              url: `/media/${key}`,
              content_type: rawContentType,
              size: arrayBuf.byteLength,
            },
            201
          );
        }

        // GET /api/admin/cloudflare/blueprint (SuperAdmin / Owner only)
        if (pathname === '/api/admin/cloudflare/blueprint' && method === 'GET') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền xem thông tin hạ tầng Cloudflare.' },
              403
            );
          }
          const [allProducts, allOrders] = await Promise.all([
            loadHydratedProducts(env, false),
            loadHydratedOrders(env),
          ]);
          const escSql = (val: string | null | undefined) =>
            val === null || val === undefined ? 'NULL' : `'${String(val).replace(/'/g, "''")}'`;

          const productInserts = allProducts
            .map(
              (p) =>
                `INSERT OR REPLACE INTO products (id, title, handle, vendor, product_type, tags, has_gift_promo, gift_min_quantity, is_new, is_best_seller, status) VALUES (${p.id}, ${escSql(p.title)}, ${escSql(p.handle)}, ${escSql(p.vendor)}, ${escSql(p.product_type)}, ${escSql(p.tags)}, ${p.has_gift_promo}, ${p.gift_min_quantity || 2}, ${p.is_new}, ${p.is_best_seller}, ${escSql(p.status)});`
            )
            .join('\n');

          const orderInserts = allOrders
            .map(
              (o) =>
                `INSERT OR REPLACE INTO orders (id, order_code, customer_name, customer_phone, customer_email, shipping_address_json, subtotal_price, discount_amount, shipping_fee, total_price, payment_method, financial_status, fulfillment_status, shipping_carrier, tracking_code, promo_code) VALUES (${o.id}, ${escSql(o.order_code)}, ${escSql(o.customer_name)}, ${escSql(o.customer_phone)}, ${escSql(o.customer_email)}, ${escSql(o.shipping_address_json)}, ${o.subtotal_price}, ${o.discount_amount}, ${o.shipping_fee}, ${o.total_price}, ${escSql(o.payment_method)}, ${escSql(o.financial_status)}, ${escSql(o.fulfillment_status)}, ${escSql(o.shipping_carrier)}, ${escSql(o.tracking_code)}, ${escSql(o.promo_code)});`
            )
            .join('\n');

          const liveSqlDump = `-- Live D1 SQL Snapshot for thucduongphuctho-db (41721ef3-7398-4204-9ada-43ee8e3bc049)\n-- Generated at ${new Date().toISOString()}\n\n${productInserts}\n\n${orderInserts}`;

          return jsonResponse({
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
              dedicated_cache_kv: Boolean(env.CACHE_KV),
            },
            r2: {
              binding: 'R2',
              bucket_name: 'thucduongphuctho-r2',
            },
            cache_status: await getCacheStatusSnapshot(env),
            cross_account_routing: {
              public_origin: routingCtx.publicOrigin,
              public_host: routingCtx.publicHost,
              worker_host: routingCtx.workerHost,
              canonical_origin: routingCtx.canonicalOrigin,
              is_cross_account_proxy: routingCtx.isCrossAccountProxy,
              is_https: routingCtx.isHttps,
            },
            live_sql_dump: liveSqlDump,
          });
        }

        // GET /api/admin/cache/status — Multi-layer Cache & Cross-Account Routing diagnostics
        if (pathname === '/api/admin/cache/status' && method === 'GET') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền xem trạng thái bộ nhớ đệm.' },
              403
            );
          }
          const cacheStatus = await getCacheStatusSnapshot(env);
          return jsonResponse({
            cache: cacheStatus,
            routing: {
              public_origin: routingCtx.publicOrigin,
              public_host: routingCtx.publicHost,
              worker_host: routingCtx.workerHost,
              canonical_origin: routingCtx.canonicalOrigin,
              is_cross_account_proxy: routingCtx.isCrossAccountProxy,
              is_https: routingCtx.isHttps,
            },
          });
        }

        // POST /api/admin/cache/purge — Instant global invalidation across L0/L1/L2 & all hosts
        if (pathname === '/api/admin/cache/purge' && method === 'POST') {
          if (!isFullPrivilegedRole(currentAdmin.role)) {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin hoặc Chủ cửa hàng mới có quyền xóa bộ nhớ đệm toàn hệ thống.' },
              403
            );
          }
          await invalidateStorefrontCaches(env);
          const nextStatus = await getCacheStatusSnapshot(env);
          await recordAuditD1(
            env,
            currentAdmin,
            'CACHE_PURGE',
            'system',
            nextStatus.epoch,
            `Xóa toàn bộ bộ nhớ đệm Edge/KV (epoch mới: ${nextStatus.epoch})`
          );
          return jsonResponse({
            ok: true,
            message: 'Đã làm mới toàn bộ bộ nhớ đệm Edge & KV thành công.',
            cache: nextStatus,
          });
        }

        return jsonResponse({ error: 'Admin endpoint not found.' }, 404);
      }

      // Unknown /api/* routes return 404 JSON instead of SPA HTML
      if (pathname.startsWith('/api/')) {
        return jsonResponse({ error: 'API route not found.' }, 404);
      }

      // ======================================================================
      // 7. Edge Sitemap XML, GEO llms.txt & Full-Route HTML SEO/GEO Injection
      // ======================================================================
      if (pathname === '/sitemap.xml' && (method === 'GET' || method === 'HEAD')) {
        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: 'sitemap-xml',
            publicOrigin: routingCtx.publicOrigin,
            contentType: 'application/xml; charset=utf-8',
            browserMaxAgeSec: 600,
            edgeMaxAgeSec: 1800,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 3600,
            allowedQueryParams: [],
          },
          async () => {
            const [sitemapCols, sitemapProds, sitemapPages] = await Promise.all([
              loadCollections(env, ctx),
              loadHydratedProducts(env, true, ctx),
              loadPages(env, ctx),
            ]);

            const entries = buildStorefrontSitemapEntries({
              collections: sitemapCols,
              products: sitemapProds,
              pages: sitemapPages,
              articles: HEALTH_ARTICLES_20,
              canonicalOrigin: routingCtx.canonicalOrigin,
            });

            return {
              body: buildSitemapXml(entries),
            };
          }
        );
      }

      if ((pathname === '/llms.txt' || pathname === '/llms-full.txt') && (method === 'GET' || method === 'HEAD')) {
        const isFull = pathname === '/llms-full.txt';
        return withMultiLayerEdgeCache(
          request,
          env,
          ctx,
          {
            namespace: isFull ? 'llms-full' : 'llms-short',
            publicOrigin: routingCtx.publicOrigin,
            contentType: 'text/markdown; charset=utf-8',
            browserMaxAgeSec: 600,
            edgeMaxAgeSec: 1800,
            staleWhileRevalidateSec: 600,
            kvTtlSec: 3600,
            allowedQueryParams: [],
          },
          async () => {
            const [llmsCols, llmsProds, llmsPages, llmsSettings] = await Promise.all([
              loadCollections(env, ctx),
              loadHydratedProducts(env, true, ctx),
              loadPages(env, ctx),
              loadStoreSettings(env, ctx),
            ]);

            const geoCtx = {
              collections: llmsCols,
              products: llmsProds,
              pages: llmsPages,
              articles: HEALTH_ARTICLES_20,
              videos: VIDEO_LIBRARY_12,
              freeshipThreshold: getFreeshipThreshold(llmsSettings) ?? 500000,
              canonicalOrigin: routingCtx.canonicalOrigin,
            };
            return {
              body: isFull ? buildLlmsFullTxt(geoCtx) : buildLlmsTxt(geoCtx),
            };
          }
        );
      }

      if (method === 'GET' || method === 'HEAD') {
        const legacyRedirect = resolveLegacyProductRedirect(pathname, url.search);
        if (legacyRedirect) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: legacyRedirect,
              'Cache-Control': 'public, max-age=86400',
            },
          });
        }
      }

      if ((method === 'GET' || method === 'HEAD') && isSeoInjectablePath(pathname) && env.ASSETS) {
        try {
          const baseHtml = await fetchSpaShell(env, url.origin);
          if (baseHtml) {
            return await withMultiLayerEdgeCache(
              request,
              env,
              ctx,
              {
                namespace: 'edge-seo-html',
                publicOrigin: routingCtx.publicOrigin,
                contentType: 'text/html; charset=utf-8',
                browserMaxAgeSec: 60,
                edgeMaxAgeSec: 120,
                staleWhileRevalidateSec: 300,
                kvTtlSec: 600,
                allowedQueryParams: [],
                extraHeaders: HTML_SECURITY_HEADERS,
              },
              async () => {
                const [seoCols, seoProds, seoPages, seoSettings] = await Promise.all([
                  loadCollections(env, ctx),
                  loadHydratedProducts(env, true, ctx),
                  loadPages(env, ctx),
                  loadStoreSettings(env, ctx),
                ]);
                const resolved = resolveStorefrontSeoRoute(pathname, {
                  collections: seoCols,
                  products: seoProds,
                  pages: seoPages,
                  articles: HEALTH_ARTICLES_20,
                  videos: VIDEO_LIBRARY_12,
                  freeshipThreshold: getFreeshipThreshold(seoSettings) ?? 500000,
                  canonicalOrigin: routingCtx.canonicalOrigin,
                });

                if (!resolved) {
                  return {
                    status: 200,
                    cacheable: false,
                    body: baseHtml,
                  };
                }

                const { status, payload } = resolved;
                const injected = injectSeoIntoHtml(baseHtml, payload);
                const extra: Record<string, string> = {};
                if (payload.noindex) {
                  extra['X-Robots-Tag'] = 'noindex, nofollow';
                }
                return {
                  status,
                  cacheable: status === 200 && !payload.noindex,
                  body: injected,
                  extraHeaders: extra,
                };
              }
            );
          }
        } catch {
          // Graceful fallback to raw SPA asset on any edge SEO error
        }
      }

      // ======================================================================
      // 8. Static SPA Assets Fallback
      // ======================================================================
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }

      return jsonResponse({ status: 'ok', service: 'thucduongphuctho-commerce' });
    } catch (err) {
      console.error('[Cloudflare Worker Error]', err);
      return jsonResponse({ error: 'Lỗi hệ thống máy chủ Cloudflare Worker.' }, 500);
    }
    };

    const response = await handleRequest();
    return applyCrossAccountResponseHeaders(
      response,
      request,
      env,
      CANONICAL_ORIGIN,
      routingCtx
    );
  },

  async scheduled(_controller: unknown, env: Env): Promise<void> {
    try {
      await Promise.allSettled([
        refreshExpiringOmniTokensD1(env),
        autoSyncBookLibraryOnCronD1(env, () => invalidateStorefrontCaches(env)),
      ]);
    } catch (err) {
      console.error('[Cloudflare Worker Cron Error]', err);
    }
  },
};
