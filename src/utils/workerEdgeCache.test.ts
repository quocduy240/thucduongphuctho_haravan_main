import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNormalizedCacheKeyUrl,
  withMultiLayerEdgeCache,
  readCachedJsonData,
  bumpStorefrontCacheEpoch,
  getStorefrontCacheEpoch,
  resetCacheStateForTests,
  type CacheKvLike,
  type EdgeCacheEnv,
} from './workerEdgeCache';

function createMemoryKv(): CacheKvLike & { store: Map<string, string>; getCalls: number; putCalls: number } {
  const store = new Map<string, string>();
  const kv = {
    store,
    getCalls: 0,
    putCalls: 0,
    async get(key: string): Promise<string | null> {
      kv.getCalls += 1;
      return store.has(key) ? store.get(key)! : null;
    },
    async put(key: string, value: string): Promise<void> {
      kv.putCalls += 1;
      store.set(key, value);
    },
    async delete(key: string): Promise<void> {
      store.delete(key);
    },
  };
  return kv;
}

function createMemoryEdgeCache(): Cache & { entries: Map<string, Response> } {
  const entries = new Map<string, Response>();
  const cacheObj = {
    entries,
    async match(req: RequestInfo | URL): Promise<Response | undefined> {
      const key = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url;
      const found = entries.get(key);
      return found ? found.clone() : undefined;
    },
    async put(req: RequestInfo | URL, res: Response): Promise<void> {
      const key = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url;
      entries.set(key, res.clone());
    },
    async delete(req: RequestInfo | URL): Promise<boolean> {
      const key = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url;
      return entries.delete(key);
    },
  };
  return cacheObj as unknown as Cache & { entries: Map<string, Response> };
}

function createTestCtx(): { ctx: { waitUntil(p: Promise<unknown>): void }; flush(): Promise<void> } {
  const pending: Promise<unknown>[] = [];
  return {
    ctx: {
      waitUntil(p: Promise<unknown>) {
        pending.push(p);
      },
    },
    async flush() {
      await Promise.allSettled(pending);
      pending.length = 0;
    },
  };
}

describe('workerEdgeCache', () => {
  beforeEach(() => {
    resetCacheStateForTests();
  });

  it('normalizes cache key URLs by stripping tracking params, sorting, and embedding epoch', () => {
    const params = new URLSearchParams(
      'utm_source=fb&fbclid=123&sort=price-asc&page=2&gclid=abc&unused=foo'
    );
    const keyUrl = buildNormalizedCacheKeyUrl(
      'https://thucduongphuctho.net/',
      '/api/storefront/collections/gao-lut',
      params,
      {
        allowedQueryParams: ['sort', 'page'],
        epoch: 'e42',
      }
    );

    assert.equal(
      keyUrl,
      'https://thucduongphuctho.net/api/storefront/collections/gao-lut?page=2&sort=price-asc&_cv=e42'
    );
  });

  it('serves MISS -> EDGE-HIT (L1) -> KV-HIT (L2) and returns 304 when ETag matches', async () => {
    const kv = createMemoryKv();
    const edgeCache = createMemoryEdgeCache();
    const { ctx, flush } = createTestCtx();
    const env: EdgeCacheEnv = { CACHE_KV: kv };

    let d1Calls = 0;
    const loader = async () => {
      d1Calls += 1;
      return { body: JSON.stringify({ items: ['gao-lut-huyet-rong'], version: d1Calls }) };
    };

    const opts = {
      namespace: 'products-all',
      publicOrigin: 'https://thucduongphuctho.net',
      browserMaxAgeSec: 60,
      edgeMaxAgeSec: 120,
      staleWhileRevalidateSec: 300,
      kvTtlSec: 300,
      allowedQueryParams: ['collection'],
      edgeCacheOverride: edgeCache,
    };

    // 1. Cold request -> L3 D1 MISS
    const r1 = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/products?utm_campaign=tet'),
      env,
      ctx,
      opts,
      loader
    );
    await flush();
    assert.equal(r1.status, 200);
    assert.equal(r1.headers.get('X-Edge-Cache'), 'MISS');
    assert.equal(d1Calls, 1);
    const etag = r1.headers.get('ETag');
    assert.ok(etag);

    // 2. Second request with different tracking param -> L1 EDGE-HIT (0 D1 calls)
    const r2 = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/products?fbclid=xyz999'),
      env,
      ctx,
      opts,
      loader
    );
    assert.equal(r2.status, 200);
    assert.equal(r2.headers.get('X-Edge-Cache'), 'EDGE-HIT');
    assert.equal(d1Calls, 1);

    // 3. Conditional request with matching ETag -> 304 Not Modified from L1 Edge Cache
    const r304 = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/products', {
        headers: { 'If-None-Match': etag! },
      }),
      env,
      ctx,
      opts,
      loader
    );
    assert.equal(r304.status, 304);
    assert.equal(d1Calls, 1);

    // 4. Simulate cold Edge PoP (clear L1 Edge Cache) -> L2 KV-HIT (still 0 extra D1 calls)
    edgeCache.entries.clear();
    const rKv = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/products'),
      env,
      ctx,
      opts,
      loader
    );
    await flush();
    assert.equal(rKv.status, 200);
    assert.equal(rKv.headers.get('X-Edge-Cache'), 'KV-HIT');
    assert.equal(d1Calls, 1);
    // L1 should have been re-warmed in background
    assert.equal(edgeCache.entries.size, 1);
  });

  it('instantly invalidates L0, L1, and L2 across all routes when epoch is bumped', async () => {
    const kv = createMemoryKv();
    const edgeCache = createMemoryEdgeCache();
    const { ctx, flush } = createTestCtx();
    const env: EdgeCacheEnv = { KV: kv };

    let version = 0;
    const opts = {
      namespace: 'storefront-home',
      publicOrigin: 'https://thucduongphuctho.net',
      browserMaxAgeSec: 60,
      edgeMaxAgeSec: 60,
      kvTtlSec: 300,
      edgeCacheOverride: edgeCache,
    };

    const r1 = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/storefront/home'),
      env,
      ctx,
      opts,
      async () => {
        version += 1;
        return { body: JSON.stringify({ version }) };
      }
    );
    await flush();
    assert.equal(JSON.parse(await r1.text()).version, 1);

    const prevEpoch = await getStorefrontCacheEpoch(env);
    const nextEpoch = await bumpStorefrontCacheEpoch(env);
    assert.notEqual(nextEpoch, prevEpoch);

    // Next request must miss stale L1/L2 and fetch fresh version 2
    const r2 = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/storefront/home'),
      env,
      ctx,
      opts,
      async () => {
        version += 1;
        return { body: JSON.stringify({ version }) };
      }
    );
    await flush();
    assert.equal(r2.headers.get('X-Edge-Cache'), 'MISS');
    assert.equal(r2.headers.get('X-Cache-Epoch'), nextEpoch);
    assert.equal(JSON.parse(await r2.text()).version, 2);
  });

  it('never caches POST requests, non-200 responses, or responses containing Set-Cookie', async () => {
    const kv = createMemoryKv();
    const edgeCache = createMemoryEdgeCache();
    const { ctx, flush } = createTestCtx();
    const env: EdgeCacheEnv = { CACHE_KV: kv };

    const baseOpts = {
      namespace: 'safety-test',
      publicOrigin: 'https://thucduongphuctho.net',
      browserMaxAgeSec: 60,
      edgeMaxAgeSec: 60,
      kvTtlSec: 300,
      edgeCacheOverride: edgeCache,
    };

    const postResp = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/products', { method: 'POST' }),
      env,
      ctx,
      baseOpts,
      async () => ({ body: '{"ok":true}' })
    );
    assert.equal(postResp.headers.get('X-Edge-Cache'), 'BYPASS');
    assert.equal(postResp.headers.get('Cache-Control'), 'no-store');

    const notFoundResp = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/storefront/products/missing'),
      env,
      ctx,
      baseOpts,
      async () => ({ status: 404, cacheable: false, body: '{"error":"Not found"}' })
    );
    await flush();
    assert.equal(notFoundResp.status, 404);
    assert.equal(notFoundResp.headers.get('Cache-Control'), 'no-store');
    assert.equal(edgeCache.entries.size, 0);

    const cookieResp = await withMultiLayerEdgeCache(
      new Request('https://thucduongphuctho.net/api/storefront/home'),
      env,
      ctx,
      baseOpts,
      async () => ({
        body: '{"sensitive":true}',
        extraHeaders: { 'Set-Cookie': 'session=abc; HttpOnly; Secure' },
      })
    );
    await flush();
    assert.equal(cookieResp.headers.get('X-Edge-Cache'), 'BYPASS');
    assert.equal(cookieResp.headers.get('Cache-Control'), 'no-store');
    assert.equal(edgeCache.entries.size, 0);
  });

  it('deduplicates concurrent L0 data loads and prefers dedicated CACHE_KV over KV', async () => {
    const primaryKv = createMemoryKv();
    const dedicatedCacheKv = createMemoryKv();
    const { ctx, flush } = createTestCtx();
    const env: EdgeCacheEnv = { KV: primaryKv, CACHE_KV: dedicatedCacheKv };

    let loaderRuns = 0;
    const loader = async () => {
      loaderRuns += 1;
      await new Promise((r) => setTimeout(r, 10));
      return [{ id: 1, title: 'Gạo lứt huyết rồng' }];
    };

    // Concurrent calls should collapse into 1 loader run (single-flight)
    const [a, b, c] = await Promise.all([
      readCachedJsonData(env, ctx, { key: 'active_products', loader }),
      readCachedJsonData(env, ctx, { key: 'active_products', loader }),
      readCachedJsonData(env, ctx, { key: 'active_products', loader }),
    ]);
    await flush();

    assert.equal(loaderRuns, 1);
    assert.deepEqual(a, b);
    assert.deepEqual(b, c);
    assert.ok(dedicatedCacheKv.putCalls >= 1);
    assert.equal(primaryKv.putCalls, 0);

    // Subsequent warm isolate read hits L0 memory (0 extra KV or D1 reads)
    const kvReadsBefore = dedicatedCacheKv.getCalls;
    const d = await readCachedJsonData(env, ctx, { key: 'active_products', loader });
    assert.equal(loaderRuns, 1);
    assert.equal(dedicatedCacheKv.getCalls, kvReadsBefore);
    assert.equal(d[0].id, 1);
  });
});
