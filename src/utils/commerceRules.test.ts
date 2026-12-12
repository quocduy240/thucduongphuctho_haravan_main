import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatVND,
  calculateDiscountPercent,
  filterAndSortProducts,
  validateProductPromoRequirement,
  calculateOrderTotals,
  pricePerKg,
  extractWeightGrams,
  SHIPPING_FEE_HCM,
  SHIPPING_FEE_PROVINCE,
} from './commerceRules';
import type { Product, Promotion } from '../types/commerce';

const sampleProducts: Product[] = [
  {
    id: 1,
    title: 'Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/H)',
    handle: 'chiet-xuat-rau-cu-hon-hop-canh-duong-sinh-60-goi',
    body_html: '<p>Canh dưỡng sinh</p>',
    vendor: 'Phúc Thọ',
    product_type: 'Thức Uống Dưỡng Sinh',
    tags: 'canh-duong-sinh,thuc-uong',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    is_new: 1,
    is_best_seller: 0,
    status: 'active',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    collection_handles: ['thuc-uong-duong-sinh'],
    variants: [
      {
        id: 101,
        product_id: 1,
        title: 'Hộp 60 gói',
        sku: 'PT-CDS-60',
        price: 2400000,
        compare_at_price: 2500000,
        weight_grams: 900,
        volume_ml: 500,
        option1_label: 'Quy cách',
        option1_value: '900gr',
        inventory_quantity: 20,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [],
  },
  {
    id: 2,
    title: 'Canh rong biển 1,2,3 Ngon 55g',
    handle: 'canh-rong-bien-1-2-3-ngon-55g',
    body_html: '<p>Canh rong biển</p>',
    vendor: '1,2,3 Ngon',
    product_type: 'Thực Phẩm Dinh Dưỡng Ăn Liền',
    tags: 'canh-rong-bien,an-lien',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-01-02T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    collection_handles: ['thuc-pham-dinh-duong-an-lien'],
    variants: [
      {
        id: 102,
        product_id: 2,
        title: 'Gói 55g',
        sku: 'PT-CRB-55',
        price: 46000,
        compare_at_price: 140000,
        weight_grams: 100,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '100gr',
        inventory_quantity: 50,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [],
  },
  {
    id: 3,
    title: 'Gạo Lứt ST25 Export - túi 2kg',
    handle: 'gao-lut-st25-export-tui-2kg',
    body_html: '<p>Gạo lứt ST25</p>',
    vendor: 'Phúc Thọ Export',
    product_type: 'Gạo Sạch Hữu Cơ',
    tags: 'gao-lut,st25,huu-co',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-01-03T00:00:00Z',
    updated_at: '2026-01-03T00:00:00Z',
    collection_handles: ['gao-sach-huu-co'],
    variants: [
      {
        id: 103,
        product_id: 3,
        title: 'Túi 2kg',
        sku: 'PT-ST25-2KG',
        price: 98000,
        compare_at_price: null,
        weight_grams: 2000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '2kg',
        inventory_quantity: 40,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [],
  },
];

test('formatVND formats integer prices with dot separators and ₫ suffix', () => {
  assert.equal(formatVND(352000), '352.000₫');
  assert.equal(formatVND(2400000), '2.400.000₫');
  assert.equal(formatVND(15000), '15.000₫');
});

test('calculateDiscountPercent matches exact spec badges (-4% and -67%)', () => {
  assert.equal(calculateDiscountPercent(2400000, 2500000), 4);
  assert.equal(calculateDiscountPercent(46000, 140000), 67);
  assert.equal(calculateDiscountPercent(98000, null), 0);
});

test('pricePerKg calculates rounded VND per kg and returns null for invalid inputs', () => {
  assert.equal(pricePerKg(98000, 2000), 49000);
  assert.equal(pricePerKg(46000, 200), 230000);
  assert.equal(pricePerKg(98000, 0), null);
  assert.equal(pricePerKg(98000, -500), null);
  assert.equal(pricePerKg(0, 1000), null);
  assert.equal(SHIPPING_FEE_HCM, 20000);
  assert.equal(SHIPPING_FEE_PROVINCE, 30000);
});

test('extractWeightGrams prioritizes net weight in variant/product title over shipping weight_grams', () => {
  assert.equal(extractWeightGrams({ weight_grams: 500 }, 'Bột Nêm Ngưu Báng 1kg'), 1000);
  assert.equal(
    extractWeightGrams({ weight_grams: 1000 }, 'Bột Ngũ Cốc TAMI 900 G (18 G X 50 gói)'),
    900
  );
  assert.equal(
    extractWeightGrams({ weight_grams: 1000, title: '900gr', option1_value: '900gr' }, 'TAMI 900G'),
    900
  );
  assert.equal(extractWeightGrams({ weight_grams: 300, title: 'Hộp 60 gói' }, 'Trà túi lọc'), 300);
  assert.equal(extractWeightGrams({ weight_grams: 0 }, 'Sản phẩm không ghi khối lượng'), 0);
  assert.equal(extractWeightGrams(null, ''), 0);
});

test('filterAndSortProducts filters by collection, price range, weight, and accent-insensitive query', () => {
  const byCollection = filterAndSortProducts(sampleProducts, {
    collectionHandle: 'gao-sach-huu-co',
  });
  assert.equal(byCollection.length, 1);
  assert.equal(byCollection[0].handle, 'gao-lut-st25-export-tui-2kg');

  const under100k = filterAndSortProducts(sampleProducts, {
    priceRanges: ['UNDER_100K'],
    sort: 'price-asc',
  });
  assert.equal(under100k.length, 2);
  assert.equal(under100k[0].variants[0].price, 46000);
  assert.equal(under100k[1].variants[0].price, 98000);

  const byWeight = filterAndSortProducts(sampleProducts, {
    weights: ['2kg'],
  });
  assert.equal(byWeight.length, 1);
  assert.equal(byWeight[0].id, 3);

  const bySearch = filterAndSortProducts(sampleProducts, {
    searchQuery: 'gao lut st25',
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].id, 3);
});

test('validateProductPromoRequirement triggers Phúc Thọ promo warning modal when quantity < min_quantity', () => {
  const warning = validateProductPromoRequirement(
    { has_gift_promo: 1, gift_min_quantity: 2, gift_description: 'Mua 2 tặng 1 trà gạo lứt' },
    1
  );
  assert.equal(warning.eligible, false);
  assert.equal(warning.requiresWarningModal, true);
  assert.equal(
    warning.message,
    'Số lượng đặt sản phẩm của bạn chưa đủ để được tặng/giảm sản phẩm'
  );

  const ok = validateProductPromoRequirement(
    { has_gift_promo: 1, gift_min_quantity: 2 },
    2
  );
  assert.equal(ok.eligible, true);
  assert.equal(ok.requiresWarningModal, false);
});

test('calculateOrderTotals applies Vietnamese 3-level shipping rules and promo discount', () => {
  // Inner TP.HCM (< 500k) -> 20,000₫ shipping
  const hcmOrder = calculateOrderTotals({
    subtotal: 200000,
    provinceCode: '79',
  });
  assert.equal(hcmOrder.shippingFee, 20000);
  assert.equal(hcmOrder.totalPrice, 220000);

  // Outer province (< 500k) -> 30,000₫ shipping
  const hanoiOrder = calculateOrderTotals({
    subtotal: 200000,
    provinceCode: '01',
  });
  assert.equal(hanoiOrder.shippingFee, 30000);
  assert.equal(hanoiOrder.totalPrice, 230000);

  // Order >= 500k -> Free shipping + 10% coupon
  const samplePromo: Promotion = {
    id: 1,
    name: 'Khuyến Mãi 30/04/2026',
    code: 'PHUCTHO304',
    promo_type: 'PERCENT',
    min_order_amount: 300000,
    min_quantity: 1,
    discount_value: 10,
    gift_variant_id: null,
    starts_at: '2026-01-01',
    ends_at: '2026-12-31',
    usage_limit: 100,
    usage_count: 5,
    is_active: 1,
  };

  const freeShipDiscountOrder = calculateOrderTotals({
    subtotal: 600000,
    provinceCode: '01',
    promo: samplePromo,
  });
  assert.equal(freeShipDiscountOrder.shippingFee, 0);
  assert.equal(freeShipDiscountOrder.discountAmount, 60000);
  assert.equal(freeShipDiscountOrder.totalPrice, 540000);

  // Configurable cartRewards: custom freeship at 400k + 25k discount tier
  const customRewardsOrder = calculateOrderTotals({
    subtotal: 420000,
    provinceCode: '01',
    cartRewards: [
      {
        id: 'fs-400',
        threshold: 400000,
        type: 'freeship',
        label: 'Freeship từ 400K',
        is_active: true,
      },
      {
        id: 'disc-25k',
        threshold: 400000,
        type: 'discount_amount',
        label: 'Giảm 25K',
        discount_amount: 25000,
        is_active: true,
      },
    ],
  });
  assert.equal(customRewardsOrder.shippingFee, 0);
  assert.equal(customRewardsOrder.discountAmount, 25000);
  assert.equal(customRewardsOrder.totalPrice, 395000);
  assert.equal(customRewardsOrder.unlockedRewards?.length, 2);
});
