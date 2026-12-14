import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCallResult,
  checkFulfillmentTransition,
  needsCallConfirm,
  validateOrderOpsSettings,
} from './orderOps';

describe('orderOps', () => {
  it('chặn chuyển unfulfilled -> packing/shipping/delivered khi pending_call, no_answer hoặc cancel_requested', () => {
    assert.ok(
      checkFulfillmentTransition(
        { confirm_status: 'pending_call', financial_status: 'pending' },
        'packing'
      )
    );
    assert.ok(
      checkFulfillmentTransition(
        { confirm_status: 'no_answer', financial_status: 'pending' },
        'shipping'
      )
    );
    assert.ok(
      checkFulfillmentTransition(
        { confirm_status: 'cancel_requested', financial_status: 'pending' },
        'packing'
      )
    );
    assert.ok(
      checkFulfillmentTransition(
        { confirm_status: 'confirmed', financial_status: 'cancelled' },
        'packing'
      )
    );
  });

  it('cho phép chuyển trạng thái khi confirmed, skipped hoặc NULL', () => {
    assert.equal(
      checkFulfillmentTransition(
        { confirm_status: 'confirmed', financial_status: 'pending' },
        'packing'
      ),
      null
    );
    assert.equal(
      checkFulfillmentTransition(
        { confirm_status: 'skipped', financial_status: 'pending' },
        'shipping'
      ),
      null
    );
    assert.equal(
      checkFulfillmentTransition({ confirm_status: null, financial_status: 'paid' }, 'packing'),
      null
    );
    assert.equal(
      checkFulfillmentTransition(
        { confirm_status: 'pending_call', financial_status: 'pending' },
        'unfulfilled'
      ),
      null
    );
  });

  it('needsCallConfirm nhận diện đúng pending_call và no_answer', () => {
    assert.equal(needsCallConfirm({ confirm_status: 'pending_call' }), true);
    assert.equal(needsCallConfirm({ confirm_status: 'no_answer' }), true);
    assert.equal(needsCallConfirm({ confirm_status: 'confirmed' }), false);
    assert.equal(needsCallConfirm({ confirm_status: null }), false);
  });

  it('applyCallResult đếm số lần gọi không nghe máy và bật suggestCancel ở lần thứ 3', () => {
    const r1 = applyCallResult({ confirm_status: 'pending_call', confirm_attempts: 0 }, 'no_answer', 3);
    assert.deepEqual(r1, { confirm_status: 'no_answer', confirm_attempts: 1, suggestCancel: false });

    const r2 = applyCallResult({ confirm_status: 'no_answer', confirm_attempts: 1 }, 'no_answer', 3);
    assert.deepEqual(r2, { confirm_status: 'no_answer', confirm_attempts: 2, suggestCancel: false });

    const r3 = applyCallResult({ confirm_status: 'no_answer', confirm_attempts: 2 }, 'no_answer', 3);
    assert.deepEqual(r3, { confirm_status: 'no_answer', confirm_attempts: 3, suggestCancel: true });

    const rConfirmed = applyCallResult(
      { confirm_status: 'no_answer', confirm_attempts: 2 },
      'confirmed',
      3
    );
    assert.deepEqual(rConfirmed, {
      confirm_status: 'confirmed',
      confirm_attempts: 2,
      suggestCancel: false,
    });
  });

  it('validateOrderOpsSettings chấp nhận cấu hình chuẩn và chặn giá trị ngoài biên', () => {
    const valid = validateOrderOpsSettings({
      call_confirm_scope: 'cod',
      max_call_attempts: 3,
      abandoned_cart_minutes: 60,
      abandoned_cart_retention_days: 30,
    });
    assert.equal(valid.ok, true);

    assert.equal(validateOrderOpsSettings({ call_confirm_scope: 'vip' }).ok, false);
    assert.equal(validateOrderOpsSettings({ max_call_attempts: 0 }).ok, false);
    assert.equal(validateOrderOpsSettings({ max_call_attempts: 11 }).ok, false);
    assert.equal(validateOrderOpsSettings({ abandoned_cart_minutes: 10 }).ok, false);
    assert.equal(validateOrderOpsSettings({ abandoned_cart_retention_days: 120 }).ok, false);
  });
});
