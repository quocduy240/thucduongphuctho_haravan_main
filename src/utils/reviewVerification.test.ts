import test from 'node:test';
import assert from 'node:assert/strict';
import { isVerifiedPurchase } from './reviewVerification';

const deliveredOrder = {
  order_code: 'PT20260401-001',
  customer_phone: '0767.518.592',
  fulfillment_status: 'delivered',
  financial_status: 'paid',
  items: [{ product_id: 101 }, { product_id: 205 }],
};

test('isVerifiedPurchase returns true when order is delivered, phone matches (+84/0 format), and product matches', () => {
  assert.equal(
    isVerifiedPurchase({
      order: deliveredOrder,
      phone: '+84 767 518 592',
      productId: 101,
    }),
    true
  );
});

test('isVerifiedPurchase returns false when phone does not match', () => {
  assert.equal(
    isVerifiedPurchase({
      order: deliveredOrder,
      phone: '0909123456',
      productId: 101,
    }),
    false
  );
});

test('isVerifiedPurchase returns false when order is not delivered yet', () => {
  assert.equal(
    isVerifiedPurchase({
      order: { ...deliveredOrder, fulfillment_status: 'shipping' },
      phone: '0767518592',
      productId: 101,
    }),
    false
  );
});

test('isVerifiedPurchase returns false when product is not in the order', () => {
  assert.equal(
    isVerifiedPurchase({
      order: deliveredOrder,
      phone: '0767518592',
      productId: 999,
    }),
    false
  );
});

test('isVerifiedPurchase returns true for store-wide review (productId === 0) on delivered order', () => {
  assert.equal(
    isVerifiedPurchase({
      order: deliveredOrder,
      phone: '0767518592',
      productId: 0,
    }),
    true
  );
});

test('isVerifiedPurchase returns false when order is null or cancelled', () => {
  assert.equal(
    isVerifiedPurchase({
      order: null,
      phone: '0767518592',
      productId: 0,
    }),
    false
  );
  assert.equal(
    isVerifiedPurchase({
      order: { ...deliveredOrder, financial_status: 'cancelled' },
      phone: '0767518592',
      productId: 101,
    }),
    false
  );
});
