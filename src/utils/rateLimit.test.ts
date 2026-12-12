import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  createKvRateLimitStore,
  createMemoryRateLimitStore,
  formatRateLimitMessage,
} from './rateLimit';

test('checkRateLimit allows requests up to max and blocks the next with positive retryAfterSec', async () => {
  const store = createMemoryRateLimitStore();
  const baseNow = 1_700_000_000_000;

  for (let i = 1; i <= 5; i++) {
    const res = await checkRateLimit(store, {
      key: 'rl:adminlogin:ip:1.2.3.4',
      max: 5,
      windowSec: 900,
      nowMs: baseNow + i * 1000,
    });
    assert.equal(res.allowed, true);
    assert.equal(res.remaining, 5 - i);
  }

  const blocked = await checkRateLimit(store, {
    key: 'rl:adminlogin:ip:1.2.3.4',
    max: 5,
    windowSec: 900,
    nowMs: baseNow + 10_000,
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 880 && blocked.retryAfterSec <= 900);
});

test('checkRateLimit resets after window expires and keeps independent keys separate', async () => {
  const store = createMemoryRateLimitStore();
  const baseNow = 1_700_000_000_000;

  await checkRateLimit(store, { key: 'rl:k1', max: 1, windowSec: 60, nowMs: baseNow });
  const blocked = await checkRateLimit(store, {
    key: 'rl:k1',
    max: 1,
    windowSec: 60,
    nowMs: baseNow + 10_000,
  });
  assert.equal(blocked.allowed, false);

  const otherKey = await checkRateLimit(store, {
    key: 'rl:k2',
    max: 1,
    windowSec: 60,
    nowMs: baseNow + 10_000,
  });
  assert.equal(otherKey.allowed, true);

  const afterReset = await checkRateLimit(store, {
    key: 'rl:k1',
    max: 1,
    windowSec: 60,
    nowMs: baseNow + 61_000,
  });
  assert.equal(afterReset.allowed, true);
});

test('createKvRateLimitStore enforces KV minimum expirationTtl >= 60 seconds', async () => {
  const puts: Array<{ key: string; ttl: number }> = [];
  const backing = new Map<string, string>();
  const kvStore = createKvRateLimitStore({
    async get(key) {
      return backing.get(key) ?? null;
    },
    async put(key, value, options) {
      backing.set(key, value);
      puts.push({ key, ttl: options?.expirationTtl ?? 0 });
    },
  });

  await checkRateLimit(kvStore, { key: 'rl:short', max: 2, windowSec: 15, nowMs: 1_700_000_000_000 });
  assert.equal(puts.length, 1);
  assert.ok(puts[0].ttl >= 60, `Expected KV TTL >= 60, got ${puts[0].ttl}`);
  assert.match(formatRateLimitMessage(125), /3 phút/);
});
