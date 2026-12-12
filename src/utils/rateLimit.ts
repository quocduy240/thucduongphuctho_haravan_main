export interface RateLimitWindowRecord {
  count: number;
  resetAt: number;
}

export interface RateLimitStore {
  get(key: string, nowMs?: number): Promise<RateLimitWindowRecord | null>;
  set(key: string, value: RateLimitWindowRecord, ttlSec: number): Promise<void>;
}

export interface RateLimitOptions {
  key: string;
  max: number;
  windowSec: number;
  nowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface KvLikeNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

/**
 * In-memory fixed-window store for Node.js Express dev server & fallback.
 */
export function createMemoryRateLimitStore(): RateLimitStore {
  const map = new Map<string, RateLimitWindowRecord>();
  return {
    async get(key: string, nowMs?: number): Promise<RateLimitWindowRecord | null> {
      const entry = map.get(key);
      if (!entry) return null;
      const now = nowMs ?? Date.now();
      if (now >= entry.resetAt) {
        map.delete(key);
        return null;
      }
      return entry;
    },
    async set(key: string, value: RateLimitWindowRecord): Promise<void> {
      if (map.size > 5000) {
        const now = Date.now();
        for (const [k, v] of map.entries()) {
          if (now >= v.resetAt) map.delete(k);
        }
      }
      map.set(key, value);
    },
  };
}

/**
 * Cloudflare KV fixed-window store (always enforces expirationTtl >= 60s per KV requirement).
 */
export function createKvRateLimitStore(kv: KvLikeNamespace): RateLimitStore {
  return {
    async get(key: string): Promise<RateLimitWindowRecord | null> {
      try {
        const raw = await kv.get(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<RateLimitWindowRecord>;
        if (typeof parsed.count === 'number' && typeof parsed.resetAt === 'number') {
          return { count: parsed.count, resetAt: parsed.resetAt };
        }
        return null;
      } catch {
        return null;
      }
    },
    async set(key: string, value: RateLimitWindowRecord, ttlSec: number): Promise<void> {
      try {
        await kv.put(key, JSON.stringify(value), {
          expirationTtl: Math.max(60, Math.ceil(ttlSec)),
        });
      } catch {
        // Non-blocking KV failure
      }
    },
  };
}

/**
 * Deterministic fixed-window rate limiter shared between Cloudflare Worker and Express.
 */
export async function checkRateLimit(
  store: RateLimitStore,
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const now = options.nowMs ?? Date.now();
  const windowMs = Math.max(1, options.windowSec) * 1000;
  const existing = await store.get(options.key, now);

  if (!existing || now >= existing.resetAt) {
    const resetAt = now + windowMs;
    await store.set(options.key, { count: 1, resetAt }, options.windowSec);
    return {
      allowed: true,
      remaining: Math.max(0, options.max - 1),
      retryAfterSec: 0,
    };
  }

  if (existing.count >= options.max) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  const nextCount = existing.count + 1;
  const remainingWindowSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  await store.set(options.key, { count: nextCount, resetAt: existing.resetAt }, remainingWindowSec);
  return {
    allowed: true,
    remaining: Math.max(0, options.max - nextCount),
    retryAfterSec: 0,
  };
}

export function extractClientIp(headers: {
  get(name: string): string | null | undefined;
}): string {
  const cfIp = headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim().slice(0, 64);
  const xff = headers.get('x-forwarded-for');
  if (xff && xff.trim()) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim().slice(0, 64);
  return 'unknown';
}

export function formatRateLimitMessage(retryAfterSec: number): string {
  const mins = Math.ceil(retryAfterSec / 60);
  if (mins >= 2) {
    return `Bạn thao tác quá nhanh. Vui lòng thử lại sau khoảng ${mins} phút.`;
  }
  return `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${Math.max(1, retryAfterSec)} giây.`;
}
