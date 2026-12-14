import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Order } from '../types/commerce';
import { buildOrderCreatedSubject, buildOrderCreatedText, maskSecret } from './messages';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1,
    order_code: 'PT2026123456',
    customer_id: null,
    customer_name: 'Nguyễn Văn A',
    customer_phone: '0901234567',
    customer_email: '',
    shipping_address_json: JSON.stringify({
      recipient_name: 'Nguyễn Văn A',
      phone: '0901234567',
      province_code: '79',
      province_name: 'TP. Hồ Chí Minh',
      ward_code: '26734',
      ward_name: 'Phường X',
      street_address: '123 Đường ABC',
    }),
    subtotal_price: 236000,
    discount_amount: 0,
    shipping_fee: 0,
    total_price: 236000,
    payment_method: 'COD',
    financial_status: 'pending',
    fulfillment_status: 'unfulfilled',
    shipping_carrier: null,
    tracking_code: null,
    promo_code: null,
    customer_note: 'Giao giờ hành chính',
    admin_note: null,
    confirm_status: 'pending_call',
    utm_json: JSON.stringify({ utm_source: 'facebook', utm_medium: 'cpc' }),
    created_at: '2026-12-12 14:48:00',
    items: [
      {
        id: 1,
        order_id: 1,
        product_id: 13,
        variant_id: 1013,
        title_snapshot: 'Gạo lứt ST25',
        variant_title_snapshot: '1kg',
        sku_snapshot: 'PT-013-1',
        unit_price: 118000,
        quantity: 2,
        is_gift: 0,
      },
      {
        id: 2,
        order_id: 1,
        product_id: 20,
        variant_id: 1020,
        title_snapshot: 'Cháo gạo lứt ly 45g',
        variant_title_snapshot: '45g',
        sku_snapshot: 'PT-020-1',
        unit_price: 0,
        quantity: 1,
        is_gift: 1,
      },
    ],
    ...overrides,
  };
}

describe('notifications/messages', () => {
  it('tin đơn COD có dòng CẦN GỌI XÁC NHẬN, giờ UTC+7, không chứa undefined/null', () => {
    const text = buildOrderCreatedText(makeOrder());
    assert.match(text, /🛒 ĐƠN MỚI PT2026123456 — 12\/12 21:48/);
    assert.match(text, /⚠️ CẦN GỌI XÁC NHẬN trước khi đóng gói/);
    assert.match(text, /TỔNG 236\.000₫ · COD/);
    assert.match(text, /— \[Quà\] Cháo gạo lứt ly 45g × 1/);
    assert.match(text, /Nguồn: facebook \/ cpc/);
    assert.equal(text.includes('undefined'), false);
    assert.equal(text.includes('null'), false);
    assert.equal(
      buildOrderCreatedSubject(makeOrder()),
      '[Phúc Thọ] Đơn mới PT2026123456 – 236.000₫ – COD'
    );
  });

  it('tin đơn VietQR không có dòng CẦN GỌI XÁC NHẬN khi confirm_status = null và bỏ dòng rỗng', () => {
    const text = buildOrderCreatedText(
      makeOrder({
        payment_method: 'BANK_TRANSFER_VIETQR',
        confirm_status: null,
        customer_note: null,
        utm_json: null,
      })
    );
    assert.equal(text.includes('CẦN GỌI XÁC NHẬN'), false);
    assert.match(text, /Chuyển khoản – chờ đối soát/);
    assert.equal(text.includes('Ghi chú:'), false);
    assert.equal(text.includes('Nguồn:'), false);
    assert.equal(text.includes('undefined'), false);
    assert.equal(text.includes('null'), false);
  });

  it('cắt danh sách ở 10 sản phẩm và in số lượng còn lại', () => {
    const items = Array.from({ length: 13 }, (_, idx) => ({
      id: idx + 1,
      order_id: 1,
      product_id: idx + 1,
      variant_id: 1000 + idx,
      title_snapshot: `Sản phẩm ${idx + 1}`,
      variant_title_snapshot: '500g',
      sku_snapshot: `SKU-${idx + 1}`,
      unit_price: 50000,
      quantity: 1,
      is_gift: 0,
    }));
    const text = buildOrderCreatedText(makeOrder({ items }));
    assert.match(text, /… và 3 sản phẩm khác/);
    assert.equal(text.includes('Sản phẩm 11'), false);
  });

  it('maskSecret che còn 4 ký tự cuối', () => {
    assert.equal(maskSecret('123456789:ABCDEF'), '••••CDEF');
    assert.equal(maskSecret('abc'), '••••');
    assert.equal(maskSecret(''), '');
    assert.equal(maskSecret(null), '');
  });
});
