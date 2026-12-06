/**
 * Cloudflare Worker Backend — Thực Dưỡng Hiện Đại PHÚC THỌ (Haravan Commerce Core)
 * 100% Pure Web Standard Cloudflare Workers Runtime (Zero Node.js fs/path/crypto APIs)
 * Bound Infrastructure:
 * - D1 Database (DB): thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
 * - KV Namespace (KV): thucduongphuctho-haravanbackup-kv (3e7553792d064b7ea305ba7991d91cfd)
 * - R2 Bucket (R2): thucduongphuctho-haravanbackup-r2
 */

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
  IMAGE_MANIFEST_BY_R2_KEY,
  resolveProductImageSrc,
} from './src/data/catalog';
import {
  HOMEPAGE_MEDIA_LIST,
  HOMEPAGE_MEDIA_BY_SLOT,
  HOMEPAGE_MEDIA_BY_R2_KEY,
  toHomepageMediaBySlot,
  applyHomepageMedia,
  type HomepageMediaItem,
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
  type HealthArticleRecord,
} from './src/data/healthArticles20';
import type {
  Product,
  ProductVariant,
  ProductImage,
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

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number; changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

export interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface R2ObjectBody {
  body: ReadableStream | null;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
}

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  ADMIN_PASSCODE?: string;
}

const HOME_CACHE_KEY = 'cache:storefront:home:v3';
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
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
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

  let persistedToKv = false;
  if (env?.KV) {
    try {
      await env.KV.put(`admin_session:${token}`, serialized, {
        expirationTtl: ADMIN_SESSION_TTL_SECONDS,
      });
      persistedToKv = true;
    } catch (err) {
      console.error('[Worker KV saveAdminSession fallback]', err);
    }
  }

  if (!persistedToKv && env?.DB) {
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
  }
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
  const token = extractBearerToken(request);
  if (!token) return null;

  const parseAdmin = (raw: string | null): AdminUser | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as AdminUser;
      if (parsed && typeof parsed.id === 'number' && (parsed.role === 'superadmin' || parsed.role === 'admin')) {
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
        .map((u) => ({
          ...u,
          email: u.email.trim().toLowerCase(),
          role: (u.role === 'superadmin' ? 'superadmin' : 'admin') as AdminUserRecord['role'],
          role_label: u.role_label || getRoleLabel(u.role === 'superadmin' ? 'superadmin' : 'admin'),
          auth_method: (u.auth_method === 'google' ? 'google' : 'password') as AdminUserRecord['auth_method'],
          is_active: u.is_active === undefined || u.is_active === null ? 1 : Number(u.is_active),
        }));

      // Ensure all built-in seed admins (including dunglnt68@gmail.com) are always available
      // even before manual D1 migration is executed
      const existingEmails = new Set(normalizedDbUsers.map((u) => u.email.toLowerCase()));
      for (const seed of seedUsers) {
        if (!existingEmails.has(seed.email.toLowerCase())) {
          normalizedDbUsers.push(seed);
          // Opportunistically persist missing seed admin into D1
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
      role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin')),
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
// D1 Hydration Layer (D1 Tables -> Real Haravan Products & R2 Media Paths)
// ============================================================================

const FALLBACK_ARTICLE_BY_HANDLE = new Map(INITIAL_ARTICLES.map((a) => [a.handle, a]));

async function loadStoreSettings(env: Env): Promise<StoreSettings> {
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
    };
  } catch {
    return structuredClone(INITIAL_STORE_SETTINGS);
  }
}

async function loadHomepageMedia(env: Env): Promise<HomepageMediaItem[]> {
  try {
    const { results } = await env.DB.prepare('SELECT * FROM site_media').all<Record<string, unknown>>();
    if (!results || results.length === 0) {
      return structuredClone(HOMEPAGE_MEDIA_LIST);
    }

    const mergedBySlot = new Map<string, HomepageMediaItem>(
      HOMEPAGE_MEDIA_LIST.map((item) => [item.slot, { ...item }])
    );

    for (const row of results) {
      const slot = String(row.slot || row.key || '').trim();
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

      // Only accept safe relative /media/* paths or allowlisted Haravan HTTPS URLs
      const safePublicUrl =
        rawUrl.startsWith('/media/') ||
        rawUrl.startsWith('https://theme.hstatic.net/') ||
        rawUrl.startsWith('https://cdn.hstatic.net/')
          ? rawUrl
          : fallback?.public_url || `/media/${rawR2Key}`;

      const rawFallback = String(
        row.fallback_src || row.source_url || row.haravan_src || fallback?.fallback_src || ''
      ).trim();
      const safeFallbackSrc =
        rawFallback.startsWith('https://theme.hstatic.net/') ||
        rawFallback.startsWith('https://cdn.hstatic.net/')
          ? rawFallback
          : fallback?.fallback_src || '';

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
}

async function loadCollections(env: Env): Promise<Collection[]> {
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
}

async function loadHydratedProducts(env: Env, activeOnly = false): Promise<Product[]> {
  try {
    const productQuery = activeOnly
      ? "SELECT * FROM products WHERE status = 'active' ORDER BY id ASC"
      : 'SELECT * FROM products ORDER BY id DESC';

    const [productsRes, variantsRes, imagesRes, prodColsRes, colsRes] = await Promise.all([
      env.DB.prepare(productQuery).all<Record<string, unknown>>(),
      env.DB.prepare('SELECT * FROM product_variants ORDER BY position ASC, id ASC').all<ProductVariant>(),
      env.DB.prepare('SELECT * FROM product_images ORDER BY position ASC, id ASC').all<ProductImage>(),
      env.DB.prepare('SELECT product_id, collection_id FROM product_collections ORDER BY position ASC').all<{
        product_id: number;
        collection_id: number;
      }>(),
      env.DB.prepare('SELECT id, handle FROM collections').all<{ id: number; handle: string }>(),
    ]);

    if (productsRes.results.length === 0) {
      return structuredClone(CATALOG_PRODUCTS);
    }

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
      const manifestEntry = r2Key ? IMAGE_MANIFEST_BY_R2_KEY.get(r2Key) : undefined;
      const normalizedImg: ProductImage = {
        ...img,
        r2_key: r2Key,
        src: resolveProductImageSrc({ ...img, r2_key: r2Key }),
        fallback_src: img.fallback_src || manifestEntry?.haravan_src || null,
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
        variants: dbVariants.length > 0 ? dbVariants : catalogFallback?.variants || [],
        images: finalImages,
      };
    });
  } catch {
    return structuredClone(CATALOG_PRODUCTS);
  }
}

async function loadPromotions(env: Env, activeOnly = false): Promise<Promotion[]> {
  try {
    const query = activeOnly
      ? 'SELECT * FROM promotions WHERE is_active = 1 ORDER BY id DESC'
      : 'SELECT * FROM promotions ORDER BY id DESC';
    const { results } = await env.DB.prepare(query).all<Promotion>();
    return results;
  } catch {
    return [];
  }
}

async function loadArticles(env: Env): Promise<Article[]> {
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM articles WHERE is_published = 1 ORDER BY published_at DESC, id DESC'
    ).all<Article>();

    if (results.length === 0) {
      return structuredClone(INITIAL_ARTICLES);
    }

    return results.map((art) => {
      const fallback = FALLBACK_ARTICLE_BY_HANDLE.get(art.handle);
      return {
        ...art,
        cover_image: art.cover_image || fallback?.cover_image || INITIAL_ARTICLES[0].cover_image,
        author: art.author || fallback?.author || 'Thực Dưỡng Phúc Thọ',
        read_time: art.read_time || fallback?.read_time || '4 phút đọc',
      };
    });
  } catch {
    return structuredClone(INITIAL_ARTICLES);
  }
}

async function loadPages(env: Env): Promise<StaticPage[]> {
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM pages WHERE is_published = 1 ORDER BY id ASC'
    ).all<StaticPage>();
    return results.length > 0 ? results : structuredClone(INITIAL_PAGES);
  } catch {
    return structuredClone(INITIAL_PAGES);
  }
}

async function loadHydratedOrders(env: Env): Promise<Order[]> {
  if (!env?.DB) return [];
  try {
    const [ordersRes, itemsRes] = await Promise.all([
      env.DB.prepare('SELECT * FROM orders ORDER BY id DESC').all<Record<string, unknown>>(),
      env.DB.prepare('SELECT * FROM order_items ORDER BY id ASC').all<OrderItem>(),
    ]);

    const itemsByOrder = new Map<number, OrderItem[]>();
    for (const item of itemsRes.results) {
      const list = itemsByOrder.get(item.order_id) || [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    }

    return ordersRes.results.map((o) => {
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
        created_at: String(o.created_at || new Date().toISOString()),
        items: itemsByOrder.get(id) || [],
      };
    });
  } catch {
    return [];
  }
}

async function invalidateStorefrontCaches(env: Env): Promise<void> {
  if (!env?.KV) return;
  await Promise.allSettled([
    env.KV.delete(HOME_CACHE_KEY),
    env.KV.delete(PRODUCTS_CACHE_KEY),
    env.KV.delete(HOMEPAGE_MEDIA_CACHE_KEY),
    env.KV.delete('v2:health_goals:v1'),
  ]);
}

// ============================================================================
// Worker Fetch Handler
// ============================================================================

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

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

        const obj = await env.R2.get(objectKey);
        if (obj) {
          const headers = new Headers();
          obj.writeHttpMetadata(headers);
          if (!headers.get('Content-Type')) {
            headers.set('Content-Type', inferImageContentType(objectKey));
          }
          headers.set('ETag', obj.httpEtag);
          headers.set('Cache-Control', 'public, max-age=31536000, immutable');
          return new Response(method === 'HEAD' ? null : obj.body, { headers });
        }

        // If R2 bucket doesn't have the uploaded WebP yet, redirect strictly to allowlisted Haravan CDN URL from static manifest
        const manifestEntry = IMAGE_MANIFEST_BY_R2_KEY.get(objectKey);
        if (manifestEntry?.haravan_src?.startsWith('https://cdn.hstatic.net/')) {
          return Response.redirect(manifestEntry.haravan_src, 302);
        }

        const homepageEntry = HOMEPAGE_MEDIA_BY_R2_KEY.get(objectKey);
        if (
          homepageEntry?.fallback_src?.startsWith('https://theme.hstatic.net/') ||
          homepageEntry?.fallback_src?.startsWith('https://cdn.hstatic.net/')
        ) {
          return Response.redirect(homepageEntry.fallback_src, 302);
        }

        return jsonResponse({ error: 'Media asset not found in R2' }, 404);
      }

      // ======================================================================
      // 1B. GET /api/homepage-media — D1 site_media + KV Edge Cache
      // ======================================================================
      if (pathname === '/api/homepage-media' && method === 'GET') {
        const cached = await env.KV.get(HOMEPAGE_MEDIA_CACHE_KEY);
        if (cached) {
          return new Response(cached, {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-Edge-Cache': 'HIT',
            },
          });
        }

        const items = await loadHomepageMedia(env);
        const payload = JSON.stringify({
          worker: 'thucduongphuctho-haravan-main',
          items,
          media_by_slot: toHomepageMediaBySlot(items),
        });

        await env.KV.put(HOMEPAGE_MEDIA_CACHE_KEY, payload, { expirationTtl: 60 });
        return new Response(payload, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'X-Edge-Cache': 'MISS',
          },
        });
      }

      // ======================================================================
      // 2. GET /api/products — Primary D1 Catalog Endpoint (with R2 /media/* URLs)
      // ======================================================================
      if (pathname === '/api/products' && method === 'GET') {
        const collectionParam = (url.searchParams.get('collection') || '').trim();
        const searchParam = (url.searchParams.get('q') || '').trim();
        const hasFilters = Boolean(collectionParam || searchParam);

        if (!hasFilters) {
          const cached = await env.KV.get(PRODUCTS_CACHE_KEY);
          if (cached) {
            return new Response(cached, {
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'X-Edge-Cache': 'HIT',
              },
            });
          }
        }

        const [allProducts, collections] = await Promise.all([
          loadHydratedProducts(env, true),
          loadCollections(env),
        ]);

        const filtered = hasFilters
          ? filterAndSortProducts(allProducts, {
              collectionHandle: collectionParam || undefined,
              searchQuery: searchParam || undefined,
              sort: 'featured',
            })
          : allProducts;

        const payload = JSON.stringify({
          products: filtered,
          collections,
          total: filtered.length,
        });

        if (!hasFilters) {
          await env.KV.put(PRODUCTS_CACHE_KEY, payload, { expirationTtl: 60 });
        }

        return new Response(payload, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'X-Edge-Cache': hasFilters ? 'BYPASS' : 'MISS',
          },
        });
      }

      // ======================================================================
      // 2.5. UPGRADE PLAN V2 — 5 DETERMINISTIC API ROUTES (KV + D1)
      // ======================================================================

      // 2.5.1 GET /api/v2/health-goals (KV cached 3600s)
      if (pathname === '/api/v2/health-goals' && method === 'GET') {
        const kvKey = 'v2:health_goals:v1';
        if (env?.KV) {
          try {
            const cached = await env.KV.get(kvKey);
            if (cached) {
              return new Response(cached, {
                headers: {
                  'Content-Type': 'application/json; charset=utf-8',
                  'Cache-Control': 'public, max-age=3600',
                  'X-Edge-Cache': 'HIT',
                },
              });
            }
          } catch {
            // Continue without cache
          }
        }

        const allProducts = await loadHydratedProducts(env, true);
        const goals = getHealthGoalStats(allProducts);
        const payload = JSON.stringify({
          health_goals: goals,
          total_groups: goals.length,
        });

        if (env?.KV) {
          await env.KV.put(kvKey, payload, { expirationTtl: 3600 }).catch(() => undefined);
        }

        return new Response(payload, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
            'X-Edge-Cache': 'MISS',
          },
        });
      }

      // 2.5.2 GET /api/v2/products?goal=&diet=&max_prep=&q=&collection=
      if (pathname === '/api/v2/products' && method === 'GET') {
        const goal = (url.searchParams.get('goal') || '').trim().slice(0, 64);
        const diet = (url.searchParams.get('diet') || '').trim().slice(0, 64);
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
        const collection = (url.searchParams.get('collection') || '').trim().slice(0, 64);
        const rawMaxPrep = Number(url.searchParams.get('max_prep') || '');
        const maxPrep =
          Number.isFinite(rawMaxPrep) && rawMaxPrep > 0 && rawMaxPrep <= 180
            ? Math.floor(rawMaxPrep)
            : null;

        const allProducts = await loadHydratedProducts(env, true);
        const filtered = filterProductsV2(allProducts, {
          goal,
          diet,
          maxPrep,
          q,
          collection,
        });

        return jsonResponse({
          products: filtered,
          total: filtered.length,
          filters: { goal: goal || null, diet: diet || null, max_prep: maxPrep, q: q || null },
        });
      }

      // 2.5.3 GET /api/v2/products/:slug
      if (pathname.startsWith('/api/v2/products/') && method === 'GET') {
        const rawSlug = pathname.slice('/api/v2/products/'.length);
        const slug = (safeDecode(rawSlug) || '').trim().slice(0, 160);
        if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
          return jsonResponse({ error: 'Đường dẫn sản phẩm không hợp lệ.' }, 400);
        }

        const allProducts = await loadHydratedProducts(env, true);
        const found = allProducts.find((p) => p.handle === slug && p.status === 'active');
        if (!found) {
          return jsonResponse({ error: 'Không tìm thấy sản phẩm.' }, 404);
        }

        const enriched = enrichProductV2(found);
        const smartBundle = getSmartBundleForProduct(found, allProducts);

        return jsonResponse({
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
      }

      // 2.5.4 POST /api/v2/cart/evaluate
      if (pathname === '/api/v2/cart/evaluate' && method === 'POST') {
        const body = await parseJsonBody<{
          items?: Array<{ product_id?: number; variant_id?: number; quantity?: number }>;
        }>(request);
        const rawItems = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
        const allProducts = await loadHydratedProducts(env, true);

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

        const evaluation = evaluateCartV2(verifiedItems, allProducts);
        return jsonResponse(evaluation);
      }

      // 2.5.5 GET /api/v2/orders/:id/reorder-link (non-PII 1-tap cart restore + 21-30 day reminder)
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

        const [allOrders, allProducts] = await Promise.all([
          loadHydratedOrders(env),
          loadHydratedProducts(env, true),
        ]);

        const numericId = Number(orderKey);
        const order = allOrders.find(
          (o) =>
            (Number.isFinite(numericId) && o.id === numericId) ||
            o.order_code.toUpperCase() === orderKey.toUpperCase()
        );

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
      // 2.6 HEALTH GUIDE 20-ARTICLE BLUEPRINT APIs (D1 + KV + R2 Ready)
      // ======================================================================

      // GET /api/articles?cluster=&q=
      if (pathname === '/api/articles' && method === 'GET') {
        const rawCluster = Number(url.searchParams.get('cluster') || '');
        const clusterId =
          Number.isInteger(rawCluster) && rawCluster >= 1 && rawCluster <= 4 ? rawCluster : null;
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);

        const filtered = filterHealthArticles(HEALTH_ARTICLES_20, { clusterId, q });
        const clusterCounts = HEALTH_CLUSTERS.map((c) => ({
          ...c,
          article_count: HEALTH_ARTICLES_20.filter(
            (a) => a.is_published === 1 && a.cluster_id === c.id
          ).length,
        }));

        return new Response(
          JSON.stringify({
            articles: filtered,
            total: filtered.length,
            clusters: clusterCounts,
          }),
          {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=300',
            },
          }
        );
      }

      // GET /api/articles/by-product/:handle
      if (pathname.startsWith('/api/articles/by-product/') && method === 'GET') {
        const handle = (safeDecode(pathname.slice('/api/articles/by-product/'.length)) || '')
          .trim()
          .slice(0, 160);
        if (!handle || !/^[a-zA-Z0-9_-]+$/.test(handle)) {
          return jsonResponse({ error: 'Đường dẫn sản phẩm không hợp lệ.' }, 400);
        }

        const matches = getRelatedArticlesForProductHandle(HEALTH_ARTICLES_20, handle, 3);
        return jsonResponse({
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
      }

      // GET /api/articles/:slug
      if (pathname.startsWith('/api/articles/') && method === 'GET') {
        const slug = (safeDecode(pathname.slice('/api/articles/'.length)) || '').trim().slice(0, 180);
        if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
          return jsonResponse({ error: 'Đường dẫn bài viết không hợp lệ.' }, 400);
        }

        const article = findHealthArticleBySlug(HEALTH_ARTICLES_20, slug);
        if (!article) {
          return jsonResponse({ error: 'Không tìm thấy bài viết sức khỏe.' }, 404);
        }

        const activeProducts = await loadHydratedProducts(env, true);
        const allHandles = new Set<string>([
          ...extractEmbeddedHandlesFromMarkdown(article.content_markdown),
          ...article.product_links.map((l) => l.product_handle),
          ...article.combo_cta.product_handles,
        ]);
        const embeddedProducts = activeProducts.filter((p) => allHandles.has(p.handle));
        const relatedArticles = getRelatedHealthArticles(HEALTH_ARTICLES_20, article, 3);

        return jsonResponse({
          article,
          embedded_products: embeddedProducts,
          related_articles: relatedArticles,
        });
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

        const activeProducts = await loadHydratedProducts(env, true);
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
      // 3. STOREFRONT API ENDPOINTS
      // ======================================================================

      // GET /api/public/theme-state — Deterministic active theme + next_switch_at
      if (pathname === '/api/public/theme-state' && method === 'GET') {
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
              await env.KV.put(THEME_CONFIG_KV_KEY, row.value_json, { expirationTtl: 3600 });
            }
          }
        } catch {
          config = INITIAL_THEME_SCHEDULER_CONFIG;
        }
        return new Response(JSON.stringify(computeThemeState(config)), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }

      // GET /api/public/theme-stream — Pure Web Standard SSE snapshot stream
      if (pathname === '/api/public/theme-stream' && method === 'GET') {
        let config: ThemeSchedulerConfig = INITIAL_THEME_SCHEDULER_CONFIG;
        try {
          const kvVal = await env.KV.get(THEME_CONFIG_KV_KEY);
          if (kvVal) config = JSON.parse(kvVal) as ThemeSchedulerConfig;
        } catch {
          config = INITIAL_THEME_SCHEDULER_CONFIG;
        }
        const payload = JSON.stringify(computeThemeState(config));
        const body = `retry: 10000\nevent: theme-update\ndata: ${payload}\n\n`;
        return new Response(body, {
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
          },
        });
      }

      // GET /api/storefront/home (D1 + KV Edge Cache)
      if (pathname === '/api/storefront/home' && method === 'GET') {
        const cached = await env.KV.get(HOME_CACHE_KEY);
        if (cached) {
          return new Response(cached, {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-Edge-Cache': 'HIT',
            },
          });
        }

        const [
          rawSettings,
          rawCollections,
          homepageMedia,
          activeProducts,
          activePromotions,
          publishedArticles,
          publishedPages,
        ] = await Promise.all([
          loadStoreSettings(env),
          loadCollections(env),
          loadHomepageMedia(env),
          loadHydratedProducts(env, true),
          loadPromotions(env, true),
          loadArticles(env),
          loadPages(env),
        ]);

        const { settings, collections } = applyHomepageMedia(
          rawSettings,
          rawCollections,
          homepageMedia
        );

        const payload = JSON.stringify({
          settings,
          collections,
          homepage_media: homepageMedia,
          featured_banners: collections
            .filter((c) => c.is_featured_banner === 1)
            .sort((a, b) => a.sort_order - b.sort_order),
          new_products: activeProducts.filter((p) => p.is_new === 1).slice(0, 10),
          best_selling_products: activeProducts.filter((p) => p.is_best_seller === 1).slice(0, 10),
          all_products: activeProducts,
          promotions: activePromotions,
          articles: publishedArticles,
          pages: publishedPages,
        });

        await env.KV.put(HOME_CACHE_KEY, payload, { expirationTtl: 60 });
        return new Response(payload, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'X-Edge-Cache': 'MISS',
          },
        });
      }

      // GET /api/storefront/collections/:handle
      if (pathname.startsWith('/api/storefront/collections/') && method === 'GET') {
        const handle = safeDecode(pathname.slice('/api/storefront/collections/'.length));
        if (!handle) return jsonResponse({ error: 'Đường dẫn danh mục không hợp lệ.' }, 400);
        const vendorParam = url.searchParams.get('vendor') || '';
        const priceRangeParam = url.searchParams.get('price_range') || '';
        const weightParam = url.searchParams.get('weight') || '';
        const volumeParam = url.searchParams.get('volume') || '';
        const sortParam = (url.searchParams.get('sort') || 'featured') as SortOptionKey;
        const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
        const limit = Math.max(1, Math.min(50, parseInt(url.searchParams.get('limit') || '12', 10) || 12));

        const [settings, collections, allProducts] = await Promise.all([
          loadStoreSettings(env),
          loadCollections(env),
          loadHydratedProducts(env, true),
        ]);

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
                banner_url: settings.hero_slides[2]?.image_url || settings.hero_slides[0]?.image_url,
                parent_id: null,
                sort_order: 0,
                is_featured_banner: 0,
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
              });

        const filtered = filterAndSortProducts(allProducts, {
          collectionHandle: handle === 'khuyen-mai-30-04-2026' ? 'khuyen-mai-30-04-2026' : handle,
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

        return jsonResponse({
          collection,
          products: items,
          pagination: {
            page,
            limit,
            total,
            total_pages: totalPages,
          },
        });
      }

      // GET /api/storefront/products/:handle
      if (pathname.startsWith('/api/storefront/products/') && method === 'GET') {
        const handle = safeDecode(pathname.slice('/api/storefront/products/'.length));
        if (!handle) return jsonResponse({ error: 'Đường dẫn sản phẩm không hợp lệ.' }, 400);
        const [activeProducts, activePromotions] = await Promise.all([
          loadHydratedProducts(env, true),
          loadPromotions(env, true),
        ]);

        const product = activeProducts.find((p) => p.handle === handle);
        if (!product) {
          return jsonResponse({ error: 'Không tìm thấy sản phẩm.' }, 404);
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

        return jsonResponse({
          product,
          related_products: related,
          gift_promotion: product.has_gift_promo ? activeGiftPromo || null : null,
        });
      }

      // GET /api/storefront/search?q=
      if (pathname === '/api/storefront/search' && method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim();
        if (!q) {
          return jsonResponse({ results: [] });
        }
        const activeProducts = await loadHydratedProducts(env, true);
        const results = filterAndSortProducts(activeProducts, {
          searchQuery: q,
          sort: 'best-selling',
        }).slice(0, 8);
        return jsonResponse({ results });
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

        const totals = calculateOrderTotals({
          subtotal: Number(body.subtotal) || 0,
          provinceCode: String(body.province_code || '79'),
          promo,
        });

        return jsonResponse({ ...totals, promotion: promo });
      }

      // POST /api/storefront/orders (Server-Authoritative Totals + D1 Stock Decrement)
      if (pathname === '/api/storefront/orders' && method === 'POST') {
        const body = await parseJsonBody<{
          customer_name?: string;
          customer_phone?: string;
          customer_email?: string;
          shipping_address?: {
            recipient_name?: string;
            phone?: string;
            province_code?: string;
            province_name?: string;
            district_code?: string;
            district_name?: string;
            ward_code?: string;
            ward_name?: string;
            street_address?: string;
          };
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
        if (
          !shipping_address ||
          !shipping_address.province_code ||
          !shipping_address.district_code ||
          !shipping_address.ward_code ||
          !shipping_address.street_address?.trim()
        ) {
          return jsonResponse(
            {
              error: 'Vui lòng chọn đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã và địa chỉ số nhà, tên đường.',
            },
            400
          );
        }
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

        const calc = calculateOrderTotals({
          subtotal,
          provinceCode: String(shipping_address.province_code),
          promo,
        });

        const validPayment: PaymentMethod =
          payment_method === 'BANK_TRANSFER_VIETQR' ? 'BANK_TRANSFER_VIETQR' : 'COD';
        const orderCode = `PT2026${randomDigits(4)}${Date.now().toString().slice(-2)}`;
        const shippingJson = JSON.stringify(shipping_address);

        const orderInsert = await env.DB.prepare(
          `INSERT INTO orders (
            order_code, customer_name, customer_phone, customer_email,
            shipping_address_json, subtotal_price, discount_amount, shipping_fee,
            total_price, payment_method, financial_status, fulfillment_status,
            promo_code, customer_note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unfulfilled', ?, ?)`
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
            typeof customer_note === 'string' ? customer_note.trim() : null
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
          shipping_address: shipping_address as Order['shipping_address'],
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
          items: preparedItems.map((it, idx) => ({
            ...it,
            id: idx + 1,
            order_id: newOrderId,
          })),
        };

        if (validPayment === 'BANK_TRANSFER_VIETQR') {
          createdOrder.vietqr_info = {
            bank_id: 'VCB',
            bank_name: 'Vietcombank - CN TP. Hồ Chí Minh',
            account_no: '0071008899668',
            account_name: 'HO KINH DOANH CUA HANG PHUC THO',
            amount: calc.totalPrice,
            transfer_content: `${orderCode} ${customer_phone.trim()}`,
            qr_svg_data_uri: await generateVietQrSvg(orderCode, calc.totalPrice),
          };
        }

        return jsonResponse({ order: createdOrder }, 201);
      }

      // POST /api/storefront/leads
      if (pathname === '/api/storefront/leads' && method === 'POST') {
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
        return jsonResponse({
          message: `Hướng dẫn khôi phục mật khẩu đã được gửi tới ${body.email.trim()}. Quý khách cũng có thể liên hệ Hotline 0767.518.592 để được hỗ trợ ngay.`,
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

        return jsonResponse({ token, admin: sessionUser });
      }

      if (pathname === '/api/admin/auth/login' && method === 'POST') {
        const body = await parseJsonBody<{ identifier?: string; password?: string }>(request);
        const rawIdentifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
        const rawPassword = typeof body?.password === 'string' ? body.password : '';

        if (!rawIdentifier || !rawPassword) {
          return jsonResponse(
            { error: 'Vui lòng nhập Email hoặc Số điện thoại và Mật khẩu.' },
            400
          );
        }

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

        if (matched.auth_method === 'google') {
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
        return jsonResponse({ token, admin: sessionUser });
      }

      // ======================================================================
      // 6. PROTECTED ADMIN ROUTES (/api/admin/*)
      // ======================================================================

      if (pathname.startsWith('/api/admin/')) {
        const currentAdmin = await getAdminSession(request, env);
        if (!currentAdmin) {
          return jsonResponse({ error: 'Phiên đăng nhập quản trị không hợp lệ hoặc đã hết hạn.' }, 401);
        }

        // GET /api/admin/auth/me
        if (pathname === '/api/admin/auth/me' && method === 'GET') {
          return jsonResponse({ admin: currentAdmin });
        }

        // POST /api/admin/auth/logout
        if (pathname === '/api/admin/auth/logout' && method === 'POST') {
          const token = extractBearerToken(request);
          if (token) {
            await deleteAdminSession(env, token);
          }
          return jsonResponse({ ok: true });
        }

        // SuperAdmin-only: Manage Admin Accounts (/api/admin/users)
        if (pathname === '/api/admin/users' && method === 'GET') {
          if (currentAdmin.role !== 'superadmin') {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin mới có quyền xem danh sách tài khoản quản trị.' },
              403
            );
          }
          const users = await loadAdminUsers(env);
          return jsonResponse({ users: users.map(sanitizeAdminUser) });
        }

        if (pathname === '/api/admin/users' && method === 'POST') {
          if (currentAdmin.role !== 'superadmin') {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin mới có quyền tạo tài khoản quản trị mới.' },
              403
            );
          }
          const body = await parseJsonBody<{
            full_name?: string;
            email?: string;
            phone?: string;
            password?: string;
          }>(request);

          const fullName = typeof body?.full_name === 'string' ? body.full_name.trim() : '';
          const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
          const phone = normalizeVnPhone(body?.phone);
          const password = typeof body?.password === 'string' ? body.password : '';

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
          const roleLabel = getRoleLabel('admin');
          const insertRes = await env.DB.prepare(
            `INSERT INTO admin_users (full_name, role, role_label, email, phone, auth_method, password_hash, is_active)
             VALUES (?, 'admin', ?, ?, ?, 'password', ?, 1)`
          )
            .bind(fullName, roleLabel, email, phone || null, passwordHash)
            .run();

          const created = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(Number(insertRes.meta.last_row_id || 0))
            .first<AdminUserRecord>();

          return jsonResponse({ user: created ? sanitizeAdminUser(created) : null }, 201);
        }

        const adminUserIdMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
        if (adminUserIdMatch && method === 'PATCH') {
          if (currentAdmin.role !== 'superadmin') {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin mới có quyền chỉnh sửa tài khoản quản trị.' },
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
          }>(request)) || {};

          if (target.role === 'superadmin' && body.is_active === false) {
            return jsonResponse({ error: 'Không thể khóa tài khoản SuperAdmin.' }, 400);
          }

          const nextName = body.full_name?.trim() || target.full_name;
          const nextPhone =
            body.phone !== undefined ? normalizeVnPhone(body.phone) || null : target.phone;
          const nextActive =
            body.is_active !== undefined ? (body.is_active ? 1 : 0) : target.is_active;

          let nextHash = target.password_hash;
          if (typeof body.password === 'string' && body.password.length > 0) {
            if (target.auth_method === 'google') {
              return jsonResponse(
                { error: 'Tài khoản đăng nhập Google không sử dụng mật khẩu nội bộ.' },
                400
              );
            }
            if (body.password.length < 8) {
              return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 8 ký tự.' }, 400);
            }
            nextHash = await hashPasswordPbkdf2(body.password);
          }

          await env.DB.prepare(
            'UPDATE admin_users SET full_name = ?, phone = ?, password_hash = ?, is_active = ? WHERE id = ?'
          )
            .bind(nextName, nextPhone, nextHash, nextActive, targetId)
            .run();

          const updated = await env.DB.prepare('SELECT * FROM admin_users WHERE id = ?')
            .bind(targetId)
            .first<AdminUserRecord>();

          return jsonResponse({ user: updated ? sanitizeAdminUser(updated) : null });
        }

        if (adminUserIdMatch && method === 'DELETE') {
          if (currentAdmin.role !== 'superadmin') {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin mới có quyền xóa tài khoản quản trị.' },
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

            await env.DB.prepare(
              `UPDATE products
               SET title = ?, vendor = ?, has_gift_promo = ?, is_new = ?, is_best_seller = ?, status = ?, updated_at = CURRENT_TIMESTAMP
               WHERE id = ?`
            )
              .bind(nextTitle, nextVendor, nextGift, nextNew, nextBest, nextStatus, prodId)
              .run();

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

          const updated = (await loadHydratedOrders(env)).find((o) => o.id === orderId);
          return jsonResponse({ order: updated });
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
          const updated: StoreSettings = {
            ...current,
            topbar_text: body.topbar_text?.trim() || current.topbar_text,
            hotlines: body.hotlines?.trim() || current.hotlines,
            address: body.address?.trim() || current.address,
            email: body.email?.trim() || current.email,
            zalo_url: body.zalo_url?.trim() || current.zalo_url,
            messenger_url: body.messenger_url?.trim() || current.messenger_url,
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
          if (incoming.length === 0 || incoming.length > 50) {
            return jsonResponse(
              { error: 'Danh sách bài viết import phải có từ 1 đến 50 bài.' },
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
                  [1, 2, 3, 4].includes(Number(raw.cluster_id)) ? Number(raw.cluster_id) : 1,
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

        // POST /api/admin/r2-upload
        if (pathname === '/api/admin/r2-upload' && method === 'POST') {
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

          const key = `products/${Date.now()}-${randomHex(6)}.${ext}`;
          await env.R2.put(key, arrayBuf, {
            httpMetadata: { contentType: rawContentType },
          });
          return jsonResponse({ key, public_url: `/media/${key}` }, 201);
        }

        // GET /api/admin/cloudflare/blueprint (SuperAdmin only)
        if (pathname === '/api/admin/cloudflare/blueprint' && method === 'GET') {
          if (currentAdmin.role !== 'superadmin') {
            return jsonResponse(
              { error: 'Chỉ SuperAdmin mới có quyền xem thông tin hạ tầng Cloudflare.' },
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

          const liveSqlDump = `-- Live D1 SQL Snapshot for thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)\n-- Generated at ${new Date().toISOString()}\n\n${productInserts}\n\n${orderInserts}`;

          return jsonResponse({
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
        }

        return jsonResponse({ error: 'Admin endpoint not found.' }, 404);
      }

      // Unknown /api/* routes return 404 JSON instead of SPA HTML
      if (pathname.startsWith('/api/')) {
        return jsonResponse({ error: 'API route not found.' }, 404);
      }

      // ======================================================================
      // 7. Static SPA Assets Fallback
      // ======================================================================
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }

      return jsonResponse({ status: 'ok', service: 'thucduongphuctho-haravan-main' });
    } catch (err) {
      console.error('[Cloudflare Worker Error]', err);
      return jsonResponse({ error: 'Lỗi hệ thống máy chủ Cloudflare Worker.' }, 500);
    }
  },
};
