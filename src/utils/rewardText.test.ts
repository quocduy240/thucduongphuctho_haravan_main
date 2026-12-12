import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFreeshipThreshold,
  getGiftReward,
  formatShortK,
  buildRewardsSummaryLine,
} from './rewardText.ts';

test('getFreeshipThreshold falls back to default 500000 when settings are missing', () => {
  assert.equal(getFreeshipThreshold(null), 500000);
  assert.equal(getFreeshipThreshold(undefined), 500000);
});

test('getFreeshipThreshold uses custom freeship_threshold when cart_rewards is empty', () => {
  assert.equal(getFreeshipThreshold({ freeship_threshold: 400000 }), 400000);
});

test('getFreeshipThreshold picks lowest active freeship tier and returns null when disabled', () => {
  assert.equal(
    getFreeshipThreshold({
      cart_rewards: [
        {
          id: 'fs-high',
          threshold: 650000,
          type: 'freeship',
          label: 'Freeship cao',
          is_active: true,
        },
        {
          id: 'fs-low',
          threshold: 400000,
          type: 'freeship',
          label: 'Freeship thấp',
          is_active: true,
        },
      ],
    }),
    400000
  );

  assert.equal(
    getFreeshipThreshold({
      cart_rewards: [
        {
          id: 'fs-off',
          threshold: 400000,
          type: 'freeship',
          label: 'Freeship tắt',
          is_active: false,
        },
        {
          id: 'gift-1',
          threshold: 300000,
          type: 'gift',
          label: 'Tặng Trà Gạo Lứt',
          is_active: true,
        },
      ],
    }),
    null
  );
});

test('getGiftReward returns custom active gift tier and null when all gift tiers are disabled', () => {
  const custom = getGiftReward({
    cart_rewards: [
      {
        id: 'gift-custom',
        threshold: 320000,
        type: 'gift',
        label: 'Tặng Trà Gạo Lứt Rang',
        is_active: true,
      },
    ],
  });
  assert.ok(custom);
  assert.equal(custom.threshold, 320000);
  assert.equal(custom.label, 'Tặng Trà Gạo Lứt Rang');

  const disabled = getGiftReward({
    cart_rewards: [
      {
        id: 'gift-off',
        threshold: 320000,
        type: 'gift',
        label: 'Quà tắt',
        is_active: false,
      },
    ],
  });
  assert.equal(disabled, null);
});

test('formatShortK and buildRewardsSummaryLine format dynamic thresholds cleanly', () => {
  assert.equal(formatShortK(400000), '400K');
  assert.equal(
    buildRewardsSummaryLine(
      {
        cart_rewards: [
          {
            id: 'g1',
            threshold: 300000,
            type: 'gift',
            label: 'Tặng Trà Gạo Lứt',
            is_active: true,
          },
          {
            id: 'f1',
            threshold: 450000,
            type: 'freeship',
            label: 'Freeship',
            is_active: true,
          },
        ],
      },
      'short'
    ),
    'Tặng Trà Gạo Lứt từ 300K · Freeship từ 450K'
  );
});
