/**
 * Pure Web Standard Multi-Layer Edge Cache Manager for Cloudflare Workers + D1
 *
 * Hierarchy:
 *   Tier 0 (L0): Short-lived in-isolate memory memo (10-15s) + single-flight deduplication
 *   Tier 1 (L1): Cloudflare Edge Cache API (`caches.default`) per PoP
 *   Tier 2 (L2): Cloudflare KV (`env.CACHE_KV ?? env.KV`) global cache
 *   Tier 3 (L3): Cloudflare D1 SQLite origin loader
 *
 * Instant invalidation across all parameterized routes & multi-host origins is achieved
 * via a monotonic Cache Epoch (`cache:epoch:storefront`) embedded into L1/L2 cache keys.
 */

import { computeWeakEtag, isEtagMatch, SECURITY_HEADERS } from './httpCache';

export interface CacheKvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list?(options?: {
    prefix?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{ keys: Array<{ name: string }>; list_complete: boolean; cursor?: string }>;
}

export interface EdgeCacheEnv {
  CACHE_KV?: CacheKvLike;
  KV?: CacheKvLike;
}

export type WorkerExecCtxLike = { waitUntil?(promise: Promise<unknown>): void } | undefined;

export interface CacheStatusSnapshot {
  epoch: string;
  has_dedicated_cache_kv: boolean;
  has_primary_kv: boolean;
  isolate_data_entries: number;
  observed_origins: string[];
}

export interface MultiLayerHttpCacheOptions {
  /** Logical namespace used for KV key prefixing (e.g. "home", "products", "collection") */
  namespace: string;
  /** Canonical public origin used to normalize L1 caches.default keys */
  publicOrigin: string;
  /** Content-Type header (defaults to application/json; charset=utf-8) */
  contentType?: string;
  /** Browser max-age in seconds */
  browserMaxAgeSec: number;
  /** Cloudflare Edge Cache s-maxage in seconds */
  edgeMaxAgeSec: number;
  /** Stale-while-revalidate window in seconds */
  staleWhileRevalidateSec?: number;
  /** KV expiration TTL in seconds (minimum 60s on Cloudflare KV) */
  kvTtlSec: number;
  /** Explicit allowlist of query params to include in cache key; omit to include all non-tracking params */
  allowedQueryParams?: string[];
  /** Extra security/custom headers to include on cached 200 responses */
  extraHeaders?: Record<string, string>;
  /** Optional custom Cache-Control override */
  cacheControlOverride?: string;
  /** Whether to skip KV read/write and use Edge Cache only */
  skipKv?: boolean;
  /** Optional injected Cache implementation for deterministic unit testing */
  edgeCacheOverride?: Cache | null;
}

export interface CachedLoaderResult {
  body: string;
  status?: number;
  contentType?: string;
  cacheable?: boolean;
  extraHeaders?: Record<string, string>;
}

export const STOREFRONT_EPOCH_KV_KEY = 'cache:epoch:storefront';
const EPOCH_MEMORY_TTL_MS = 10_000; // 10s isolate memo for cache epoch
const MAX_ISOLATE_DATA_ENTRIES = 250;
const MAX_KV_PAYLOAD_BYTES = 4 * 1024 * 1024; // 4 MB safety ceiling

const TRACKING_QUERY_PARAMS = new Set<string>([
  'fbclid',
  'gclid',
  'yclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'srsltid',
  'zarsrc',
  'gidzl',
  'ref',
  '_t',
  '_hsenc',
  '_hsmi',
  'igshid',
]);

interface MemoryEntry<T = unknown> {
  value: T;
  expiresAt: number;
}

let cachedEpoch: { value: string; expiresAt: number } | null = null;
const isolateDataCache = new Map<string, MemoryEntry>();
const inFlightDataLoads = new Map<string, Promise<unknown>>();
const inFlightHttpLoads = new Map<string, Promise<CachedLoaderResult>>();
const observedEdgeOrigins = new Set<string>();

export function getCacheKv(env: EdgeCacheEnv | undefined): CacheKvLike | null {
  return env?.CACHE_KV || env?.KV || null;
}

export function scheduleCacheBg(ctx: WorkerExecCtxLike, task: Promise<unknown>): void {
  const safe = task.catch(() => undefined);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(safe);
  }
}

export function getDefaultEdgeCache(): Cache | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    return c && typeof c.match === 'function' && typeof c.put === 'function' ? c : null;
  } catch {
    return null;
  }
}

export function registerObservedEdgeOrigin(origin: string): void {
  if (origin && observedEdgeOrigins.size < 20) {
    observedEdgeOrigins.add(origin);
  }
}

export function getObservedEdgeOrigins(): string[] {
  return Array.from(observedEdgeOrigins);
}

/**
 * Clears the L0 in-isolate memory cache immediately (called on any write/mutation).
 */
export function clearIsolateDataCache(): void {
  isolateDataCache.clear();
  inFlightDataLoads.clear();
}

/**
 * Resets all module-level in-isolate state (intended for unit tests).
 */
export function resetCacheStateForTests(): void {
  cachedEpoch = null;
  isolateDataCache.clear();
  inFlightDataLoads.clear();
  inFlightHttpLoads.clear();
  observedEdgeOrigins.clear();
}

/**
 * Reads the current global storefront cache epoch (L0 10s memo -> L2 KV -> default '1').
 */
export async function getStorefrontCacheEpoch(env: EdgeCacheEnv | undefined): Promise<string> {
  const now = Date.now();
  if (cachedEpoch && cachedEpoch.expiresAt > now) {
    return cachedEpoch.value;
  }

  const kv = getCacheKv(env);
  if (kv) {
    try {
      const stored = await kv.get(STOREFRONT_EPOCH_KV_KEY);
      if (stored && /^[a-zA-Z0-9_-]{1,32}$/.test(stored)) {
        cachedEpoch = { value: stored, expiresAt: now + EPOCH_MEMORY_TTL_MS };
        return stored;
      }
    } catch {
      // Fallback to default epoch on transient KV read error
    }
  }

  cachedEpoch = { value: '1', expiresAt: now + EPOCH_MEMORY_TTL_MS };
  return '1';
}

/**
 * Bumps the global storefront cache epoch so all L0, L1, and L2 entries across all routes
 * and hostnames are immediately invalidated on the next read.
 */
export async function bumpStorefrontCacheEpoch(env: EdgeCacheEnv | undefined): Promise<string> {
  let randSuffix = '';
  try {
    const bytes = new Uint8Array(2);
    crypto.getRandomValues(bytes);
    randSuffix = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    randSuffix = Math.floor(Math.random() * 0xffff)
      .toString(16)
      .padStart(4, '0');
  }

  const nextEpoch = `${Date.now().toString(36)}_${randSuffix}`;
  cachedEpoch = { value: nextEpoch, expiresAt: Date.now() + EPOCH_MEMORY_TTL_MS };
  clearIsolateDataCache();

  const writes: Promise<unknown>[] = [];
  if (env?.CACHE_KV) {
    writes.push(env.CACHE_KV.put(STOREFRONT_EPOCH_KV_KEY, nextEpoch));
  }
  if (env?.KV && env.KV !== env.CACHE_KV) {
    writes.push(env.KV.put(STOREFRONT_EPOCH_KV_KEY, nextEpoch));
  }
  if (writes.length > 0) {
    await Promise.allSettled(writes);
  }
  return nextEpoch;
}

/**
 * Deterministic short hash (FNV-1a 32-bit + length) for compact KV keys.
 */
function shortKeyHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${input.length.toString(36)}-${(h >>> 0).toString(36)}`;
}

/**
 * Normalizes a request URL for deterministic caching:
 * - Strips tracking params (utm_*, fbclid, gclid, etc.)
 * - Filters to allowedQueryParams if provided
 * - Sorts query parameters alphabetically
 * - Embeds cache epoch (`_cv`) so epoch bumps guarantee zero stale Edge hits
 */
export function buildNormalizedCacheKeyUrl(
  origin: string,
  pathname: string,
  searchParams: URLSearchParams,
  options?: { allowedQueryParams?: string[]; epoch?: string }
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const allowedSet = options?.allowedQueryParams
    ? new Set(options.allowedQueryParams.map((k) => k.toLowerCase()))
    : null;

  const entries: Array<[string, string]> = [];
  searchParams.forEach((value, key) => {
    const lowerKey = key.toLowerCase();
    if (lowerKey.startsWith('utm_') || TRACKING_QUERY_PARAMS.has(lowerKey) || lowerKey === '_cv') {
      return;
    }
    if (allowedSet && !allowedSet.has(lowerKey)) {
      return;
    }
    const trimmed = value.trim();
    if (trimmed !== '') {
      entries.push([lowerKey, trimmed]);
    }
  });

  entries.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));

  const normalized = new URLSearchParams();
  for (const [k, v] of entries) {
    normalized.append(k, v);
  }
  if (options?.epoch) {
    normalized.set('_cv', options.epoch);
  }

  const qs = normalized.toString();
  return qs ? `${cleanOrigin}${cleanPath}?${qs}` : `${cleanOrigin}${cleanPath}`;
}

function setIsolateEntry<T>(key: string, value: T, ttlMs: number): void {
  if (isolateDataCache.size >= MAX_ISOLATE_DATA_ENTRIES) {
    const oldestKey = isolateDataCache.keys().next().value;
    if (oldestKey !== undefined) {
      isolateDataCache.delete(oldestKey);
    }
  }
  isolateDataCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Tier 0 (L0 Isolate Memory) -> Tier 2 (L2 KV) -> Tier 3 (D1 Loader) for shared domain data
 * such as active products catalog, collections, homepage media, store settings, and promotions.
 * Includes single-flight deduplication to prevent D1 thundering herds.
 */
export async function readCachedJsonData<T>(
  env: EdgeCacheEnv | undefined,
  ctx: WorkerExecCtxLike,
  options: {
    key: string;
    memoryTtlMs?: number;
    kvTtlSec?: number;
    loader: () => Promise<T>;
  }
): Promise<T> {
  const epoch = await getStorefrontCacheEpoch(env);
  const fullKey = `data:v1:e${epoch}:${options.key}`;
  const memoryTtlMs = options.memoryTtlMs ?? 15_000;
  const kvTtlSec = Math.max(60, options.kvTtlSec ?? 300);

  // L0: Isolate memory cache
  const now = Date.now();
  const memHit = isolateDataCache.get(fullKey);
  if (memHit && memHit.expiresAt > now) {
    return memHit.value as T;
  }

  // Single-flight deduplication for concurrent requests in the same isolate
  const existingFlight = inFlightDataLoads.get(fullKey);
  if (existingFlight) {
    return existingFlight as Promise<T>;
  }

  const loadPromise = (async (): Promise<T> => {
    const kv = getCacheKv(env);
    if (kv) {
      try {
        const kvRaw = await kv.get(fullKey);
        if (kvRaw) {
          const parsed = JSON.parse(kvRaw) as T;
          setIsolateEntry(fullKey, parsed, memoryTtlMs);
          return parsed;
        }
      } catch {
        // Ignore corrupt/failed KV read and fall through to D1 loader
      }
    }

    const fresh = await options.loader();
    setIsolateEntry(fullKey, fresh, memoryTtlMs);

    if (kv) {
      try {
        const serialized = JSON.stringify(fresh);
        if (serialized.length <= MAX_KV_PAYLOAD_BYTES) {
          scheduleCacheBg(ctx, kv.put(fullKey, serialized, { expirationTtl: kvTtlSec }));
        }
      } catch {
        // Ignore serialization/KV write error
      }
    }

    return fresh;
  })();

  inFlightDataLoads.set(fullKey, loadPromise);
  try {
    return await loadPromise;
  } finally {
    inFlightDataLoads.delete(fullKey);
  }
}

export function buildCacheControlHeader(options: {
  browserMaxAgeSec: number;
  edgeMaxAgeSec: number;
  staleWhileRevalidateSec?: number;
  cacheControlOverride?: string;
}): string {
  if (options.cacheControlOverride) return options.cacheControlOverride;
  const parts = [
    'public',
    `max-age=${Math.max(0, Math.floor(options.browserMaxAgeSec))}`,
    `s-maxage=${Math.max(0, Math.floor(options.edgeMaxAgeSec))}`,
  ];
  if (options.staleWhileRevalidateSec && options.staleWhileRevalidateSec > 0) {
    parts.push(`stale-while-revalidate=${Math.floor(options.staleWhileRevalidateSec)}`);
  }
  return parts.join(', ');
}

function buildHttpPayloadResponse(
  request: Request,
  body: string,
  options: {
    status: number;
    contentType: string;
    cacheControl: string;
    cacheStatus: 'EDGE-HIT' | 'KV-HIT' | 'MISS' | 'BYPASS';
    epoch: string;
    extraHeaders?: Record<string, string>;
  }
): Response {
  const etag = computeWeakEtag(body);
  const headers: Record<string, string> = {
    ...SECURITY_HEADERS,
    'Content-Type': options.contentType,
    'Cache-Control': options.cacheControl,
    ETag: etag,
    'X-Edge-Cache': options.cacheStatus,
    'X-Cache-Epoch': options.epoch,
    ...(options.extraHeaders || {}),
  };

  if (options.status === 200 && isEtagMatch(request.headers.get('If-None-Match'), etag)) {
    return new Response(null, { status: 304, headers });
  }
  if (request.method.toUpperCase() === 'HEAD') {
    return new Response(null, { status: options.status, headers });
  }
  return new Response(body, { status: options.status, headers });
}

function isResponseSafeToCache(result: CachedLoaderResult): boolean {
  if (result.cacheable === false) return false;
  if ((result.status ?? 200) !== 200) return false;
  if (result.extraHeaders) {
    for (const [k, v] of Object.entries(result.extraHeaders)) {
      const lk = k.toLowerCase();
      if (lk === 'set-cookie') return false;
      if (lk === 'cache-control' && /no-store|private/i.test(v)) return false;
    }
  }
  return true;
}

/**
 * Full 3-tier HTTP response caching wrapper for public GET/HEAD storefront endpoints:
 *   L1: Cloudflare Edge Cache API (`caches.default`)
 *   L2: Cloudflare KV (`env.CACHE_KV ?? env.KV`)
 *   L3: Origin loader (backed by L0/L2 D1 hydrators)
 */
export async function withMultiLayerEdgeCache(
  request: Request,
  env: EdgeCacheEnv | undefined,
  ctx: WorkerExecCtxLike,
  options: MultiLayerHttpCacheOptions,
  loader: () => Promise<CachedLoaderResult>
): Promise<Response> {
  const method = request.method.toUpperCase();
  const isReadMethod = method === 'GET' || method === 'HEAD';
  const defaultContentType = options.contentType || 'application/json; charset=utf-8';
  const cacheControl = buildCacheControlHeader(options);

  if (!isReadMethod) {
    const result = await loader();
    return buildHttpPayloadResponse(request, result.body, {
      status: result.status ?? 200,
      contentType: result.contentType || defaultContentType,
      cacheControl: 'no-store',
      cacheStatus: 'BYPASS',
      epoch: '0',
      extraHeaders: { ...(options.extraHeaders || {}), ...(result.extraHeaders || {}) },
    });
  }

  registerObservedEdgeOrigin(options.publicOrigin);
  const url = new URL(request.url);
  const epoch = await getStorefrontCacheEpoch(env);
  const normalizedUrl = buildNormalizedCacheKeyUrl(
    options.publicOrigin,
    url.pathname,
    url.searchParams,
    { allowedQueryParams: options.allowedQueryParams, epoch }
  );
  const edgeCacheKey = new Request(normalizedUrl, { method: 'GET' });
  const kvKey = `http:v2:e${epoch}:${options.namespace}:${shortKeyHash(normalizedUrl)}`;

  const edgeCache =
    options.edgeCacheOverride !== undefined ? options.edgeCacheOverride : getDefaultEdgeCache();

  // Tier 1: Cloudflare Edge Cache API (`caches.default`)
  if (edgeCache) {
    try {
      const edgeHit = await edgeCache.match(edgeCacheKey);
      if (edgeHit) {
        const hitHeaders = new Headers(edgeHit.headers);
        hitHeaders.set('X-Edge-Cache', 'EDGE-HIT');
        hitHeaders.set('X-Cache-Epoch', epoch);
        const etag = hitHeaders.get('ETag') || '';
        if (etag && isEtagMatch(request.headers.get('If-None-Match'), etag)) {
          return new Response(null, { status: 304, headers: hitHeaders });
        }
        if (method === 'HEAD') {
          return new Response(null, { status: edgeHit.status, headers: hitHeaders });
        }
        return new Response(edgeHit.body, { status: edgeHit.status, headers: hitHeaders });
      }
    } catch {
      // Fall through cleanly to KV / D1
    }
  }

  // Tier 2: Cloudflare KV (`CACHE_KV ?? KV`)
  const kv = options.skipKv ? null : getCacheKv(env);
  if (kv) {
    try {
      const kvBody = await kv.get(kvKey);
      if (kvBody !== null) {
        const resp = buildHttpPayloadResponse(request, kvBody, {
          status: 200,
          contentType: defaultContentType,
          cacheControl,
          cacheStatus: 'KV-HIT',
          epoch,
          extraHeaders: options.extraHeaders,
        });
        if (edgeCache && method === 'GET' && resp.status === 200) {
          scheduleCacheBg(ctx, edgeCache.put(edgeCacheKey, resp.clone()));
        } else if (edgeCache && resp.status === 304) {
          // Warm L1 Edge Cache with full 200 body in background even if client sent If-None-Match
          const fullResp = buildHttpPayloadResponse(
            new Request(normalizedUrl, { method: 'GET' }),
            kvBody,
            {
              status: 200,
              contentType: defaultContentType,
              cacheControl,
              cacheStatus: 'KV-HIT',
              epoch,
              extraHeaders: options.extraHeaders,
            }
          );
          scheduleCacheBg(ctx, edgeCache.put(edgeCacheKey, fullResp));
        }
        return resp;
      }
    } catch {
      // Ignore KV read error and fall through to origin loader
    }
  }

  // Tier 3: Origin loader with single-flight deduplication
  let flight = inFlightHttpLoads.get(kvKey);
  if (!flight) {
    flight = loader();
    inFlightHttpLoads.set(kvKey, flight);
  }

  let result: CachedLoaderResult;
  try {
    result = await flight;
  } finally {
    inFlightHttpLoads.delete(kvKey);
  }

  const status = result.status ?? 200;
  const contentType = result.contentType || defaultContentType;
  const mergedExtraHeaders = { ...(options.extraHeaders || {}), ...(result.extraHeaders || {}) };
  const safeToCache = isResponseSafeToCache(result);

  const response = buildHttpPayloadResponse(request, result.body, {
    status,
    contentType,
    cacheControl: safeToCache ? cacheControl : 'no-store',
    cacheStatus: safeToCache ? 'MISS' : 'BYPASS',
    epoch,
    extraHeaders: mergedExtraHeaders,
  });

  if (safeToCache) {
    if (kv && result.body.length <= MAX_KV_PAYLOAD_BYTES) {
      const kvTtl = Math.max(60, Math.floor(options.kvTtlSec));
      scheduleCacheBg(ctx, kv.put(kvKey, result.body, { expirationTtl: kvTtl }));
    }
    if (edgeCache) {
      if (method === 'GET' && response.status === 200) {
        scheduleCacheBg(ctx, edgeCache.put(edgeCacheKey, response.clone()));
      } else {
        const cacheableResp = buildHttpPayloadResponse(
          new Request(normalizedUrl, { method: 'GET' }),
          result.body,
          {
            status: 200,
            contentType,
            cacheControl,
            cacheStatus: 'MISS',
            epoch,
            extraHeaders: mergedExtraHeaders,
          }
        );
        scheduleCacheBg(ctx, edgeCache.put(edgeCacheKey, cacheableResp));
      }
    }
  }

  return response;
}

export async function getCacheStatusSnapshot(
  env: EdgeCacheEnv | undefined
): Promise<CacheStatusSnapshot> {
  const epoch = await getStorefrontCacheEpoch(env);
  return {
    epoch,
    has_dedicated_cache_kv: Boolean(env?.CACHE_KV),
    has_primary_kv: Boolean(env?.KV),
    isolate_data_entries: isolateDataCache.size,
    observed_origins: getObservedEdgeOrigins(),
  };
}
