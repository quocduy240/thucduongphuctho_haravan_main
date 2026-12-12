import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CART_REWARDS,
  evaluateCartRewards,
  formatExpiryBadge,
  getEffectiveCartRewards,
  parseOrderRewardsSnapshot,
  validateCartRewards,
} from './cartRewards';

test('getEffectiveCartRewards falls back to default tiers with custom freeship_threshold', () => {
  const rewards = getEffectiveCartRewards({ freeship_threshold: 450000 });
  assert.equal(rewards.length, 2);
  assert.equal(rewards[0].type, 'gift');
  assert.equal(rewards[0].threshold, 350000);
  assert.equal(rewards[1].type, 'freeship');
  assert.equal(rewards[1].threshold, 450000);
});

test('evaluateCartRewards unlocks gift, freeship, and discount tiers progressively', () => {
  const tiers = [
    ...DEFAULT_CART_REWARDS,
    {
      id: 'discount-30k',
      threshold: 700000,
      type: 'discount_amount' as const,
      label: 'Giảm thêm 30.000₫',
      discount_amount: 30000,
      is_active: true,
    },
  ];

  const below = evaluateCartRewards(200000, tiers);
  assert.equal(below.unlocked.length, 0);
  assert.equal(below.hasFreeship, false);
  assert.equal(below.nextTier?.id, 'gift-tra-la-sen');
  assert.equal(below.amountToNext, 150000);

  const mid = evaluateCartRewards(400000, tiers);
  assert.equal(mid.unlockedGifts.length, 1);
  assert.equal(mid.hasFreeship, false);
  assert.equal(mid.nextTier?.id, 'freeship-toan-quoc');
  assert.equal(mid.amountToNext, 100000);

  const top = evaluateCartRewards(750000, tiers);
  assert.equal(top.unlocked.length, 3);
  assert.equal(top.hasFreeship, true);
  assert.equal(top.discountAmount, 30000);
  assert.equal(top.nextTier, null);
  assert.equal(top.progressPercent, 100);
});

test('validateCartRewards accepts valid config and rejects invalid thresholds or types', () => {
  const good = validateCartRewards(DEFAULT_CART_REWARDS);
  assert.equal(good.ok, true);
  assert.equal(good.rewards.length, 2);

  const badType = validateCartRewards([
    { id: 'x', threshold: 100000, type: 'invalid', label: 'Test', is_active: true },
  ]);
  assert.equal(badType.ok, false);

  const badDiscount = validateCartRewards([
    { id: 'd', threshold: 100000, type: 'discount_amount', label: 'Giảm 0', discount_amount: 0, is_active: true },
  ]);
  assert.equal(badDiscount.ok, false);
});

test('parseOrderRewardsSnapshot safely parses valid JSON and ignores invalid data', () => {
  const parsed = parseOrderRewardsSnapshot(JSON.stringify(DEFAULT_CART_REWARDS));
  assert.equal(parsed.length, 2);
  assert.deepEqual(parseOrderRewardsSnapshot('not-json'), []);
  assert.deepEqual(parseOrderRewardsSnapshot(null), []);
});

test('formatExpiryBadge shows dd/mm/yyyy only when >= 60 days in future', () => {
  const now = Date.UTC(2026, 4, 1); // 2026-05-01
  assert.equal(formatExpiryBadge('2026-09-15', now), 'Lô đang bán: HSD đến 15/09/2026');
  assert.equal(formatExpiryBadge('2026-06-15', now), null); // 45 days < 60
  assert.equal(formatExpiryBadge('2026-04-01', now), null); // expired
  assert.equal(formatExpiryBadge(null, now), null);
});
