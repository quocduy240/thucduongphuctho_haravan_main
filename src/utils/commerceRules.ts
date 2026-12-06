import type { Product, Promotion } from '../types/haravan';

export type PriceRangeKey = 'UNDER_100K' | '100K_300K' | '300K_500K' | 'OVER_500K';
export type SortOptionKey =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'title-asc'
  | 'title-desc'
  | 'created-asc'
  | 'created-desc'
  | 'best-selling';

export interface CollectionFilterParams {
  collectionHandle?: string;
  vendors?: string[];
  priceRanges?: PriceRangeKey[];
  weights?: string[];
  volumes?: string[];
  searchQuery?: string;
  onlyDiscounted?: boolean;
  sort?: SortOptionKey;
}

/**
 * Formats an integer VND price to Vietnamese currency notation, e.g., 352000 -> "352,000₫"
 */
export function formatVND(amount: number): string {
  const safeInt = Math.max(0, Math.round(Number(amount) || 0));
  return `${safeInt.toLocaleString('en-US')}₫`;
}

/**
 * Calculates integer discount percentage, e.g., price 2400000 vs compare_at_price 2500000 -> 4 (meaning -4%)
 */
export function calculateDiscountPercent(price: number, compareAtPrice: number | null | undefined): number {
  if (!compareAtPrice || compareAtPrice <= price || compareAtPrice <= 0) {
    return 0;
  }
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

/**
 * Normalizes Vietnamese text for accent-insensitive search matching.
 */
export function normalizeVietnamese(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

/**
 * Checks whether a price falls into any of the selected price filter brackets.
 */
export function matchesPriceRanges(price: number, ranges: PriceRangeKey[]): boolean {
  if (!ranges || ranges.length === 0) return true;
  return ranges.some((range) => {
    switch (range) {
      case 'UNDER_100K':
        return price < 100000;
      case '100K_300K':
        return price >= 100000 && price <= 300000;
      case '300K_500K':
        return price > 300000 && price <= 500000;
      case 'OVER_500K':
        return price > 500000;
      default:
        return false;
    }
  });
}

/**
 * Maps weight in grams or option value to normalized Haravan weight tags:
 * 100gr, 200gr, 450gr, 500gr, 900gr, 1kg, 2kg
 */
export function getProductWeightTags(product: Product): string[] {
  const tags = new Set<string>();
  for (const v of product.variants) {
    if (v.option1_value) {
      tags.add(v.option1_value.toLowerCase());
    }
    const w = v.weight_grams;
    if (w > 0 && w <= 120) tags.add('100gr');
    if (w >= 180 && w <= 220) tags.add('200gr');
    if (w >= 280 && w <= 480) tags.add('450gr');
    if (w >= 490 && w <= 550) tags.add('500gr');
    if (w >= 850 && w <= 950) tags.add('900gr');
    if (w >= 980 && w <= 1100) tags.add('1kg');
    if (w >= 1900 && w <= 2100) tags.add('2kg');
  }
  return Array.from(tags);
}

/**
 * Maps volume in ml to normalized Haravan volume tags.
 */
export function getProductVolumeTags(product: Product): string[] {
  const tags = new Set<string>();
  for (const v of product.variants) {
    if (v.volume_ml > 0) {
      if (v.volume_ml <= 250) tags.add('250ml');
      else if (v.volume_ml <= 500) tags.add('500ml');
      else tags.add('1000ml');
    }
  }
  if (product.collection_handles.includes('thuc-uong-duong-sinh') && tags.size === 0) {
    tags.add('500ml');
  }
  return Array.from(tags);
}

/**
 * Deterministically filters and sorts a list of products according to Haravan collection rules.
 */
export function filterAndSortProducts(products: Product[], params: CollectionFilterParams): Product[] {
  const {
    collectionHandle,
    vendors = [],
    priceRanges = [],
    weights = [],
    volumes = [],
    searchQuery = '',
    onlyDiscounted = false,
    sort = 'featured',
  } = params;

  const normalizedQuery = normalizeVietnamese(searchQuery);

  const filtered = products.filter((product) => {
    if (product.status !== 'active') return false;

    // Collection filter
    if (collectionHandle && collectionHandle !== 'all' && collectionHandle !== 'khuyen-mai') {
      if (!product.collection_handles.includes(collectionHandle)) {
        return false;
      }
    }

    // Special collection "khuyen-mai" or onlyDiscounted flag
    const primaryVariant = product.variants[0];
    const price = primaryVariant ? primaryVariant.price : 0;
    const compareAt = primaryVariant ? primaryVariant.compare_at_price : null;
    const isDiscounted =
      Boolean(compareAt && compareAt > price) ||
      Boolean(product.has_gift_promo) ||
      product.collection_handles.includes('onsale') ||
      product.collection_handles.includes('khuyen-mai-30-04-2026');

    if ((collectionHandle === 'khuyen-mai' || onlyDiscounted) && !isDiscounted) {
      return false;
    }

    // Vendor filter
    if (vendors.length > 0 && !vendors.includes(product.vendor)) {
      return false;
    }

    // Price range filter
    if (!matchesPriceRanges(price, priceRanges)) {
      return false;
    }

    // Weight tag filter
    if (weights.length > 0) {
      const pWeights = getProductWeightTags(product);
      const hasMatch = weights.some((w) => pWeights.includes(w.toLowerCase()));
      if (!hasMatch) return false;
    }

    // Volume tag filter
    if (volumes.length > 0) {
      const pVolumes = getProductVolumeTags(product);
      const hasMatch = volumes.some((vol) => pVolumes.includes(vol.toLowerCase()));
      if (!hasMatch) return false;
    }

    // Search query filter
    if (normalizedQuery) {
      const titleMatch = normalizeVietnamese(product.title).includes(normalizedQuery);
      const vendorMatch = normalizeVietnamese(product.vendor).includes(normalizedQuery);
      const tagsMatch = normalizeVietnamese(product.tags).includes(normalizedQuery);
      const skuMatch = product.variants.some((v) =>
        normalizeVietnamese(v.sku).includes(normalizedQuery)
      );
      if (!titleMatch && !vendorMatch && !tagsMatch && !skuMatch) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    const priceA = a.variants[0]?.price ?? 0;
    const priceB = b.variants[0]?.price ?? 0;

    switch (sort) {
      case 'price-asc':
        return priceA - priceB;
      case 'price-desc':
        return priceB - priceA;
      case 'title-asc':
        return a.title.localeCompare(b.title, 'vi');
      case 'title-desc':
        return b.title.localeCompare(a.title, 'vi');
      case 'created-asc':
        return a.id - b.id;
      case 'created-desc':
        return b.id - a.id;
      case 'best-selling':
        if (b.is_best_seller !== a.is_best_seller) {
          return b.is_best_seller - a.is_best_seller;
        }
        return a.id - b.id;
      case 'featured':
      default:
        return a.id - b.id;
    }
  });

  return sorted;
}

export interface PromoValidationResult {
  eligible: boolean;
  requiresWarningModal: boolean;
  minQuantityRequired: number;
  currentQuantity: number;
  message: string;
  giftDescription?: string;
}

/**
 * Haravan Promotion Engine check when clicking "Mua ngay" or "THÊM VÀO GIỎ" on a product with `has_gift_promo`.
 * Triggers modal: "Số lượng đặt sản phẩm của bạn chưa đủ để được tặng/giảm sản phẩm" when quantity < min_quantity.
 */
export function validateProductPromoRequirement(
  product: Pick<Product, 'has_gift_promo' | 'gift_min_quantity' | 'gift_description'>,
  quantity: number
): PromoValidationResult {
  const minQty = product.gift_min_quantity || 2;
  if (!product.has_gift_promo) {
    return {
      eligible: true,
      requiresWarningModal: false,
      minQuantityRequired: 1,
      currentQuantity: quantity,
      message: '',
    };
  }

  if (quantity < minQty) {
    return {
      eligible: false,
      requiresWarningModal: true,
      minQuantityRequired: minQty,
      currentQuantity: quantity,
      message: 'Số lượng đặt sản phẩm của bạn chưa đủ để được tặng/giảm sản phẩm',
      giftDescription:
        product.gift_description || `Mua từ ${minQty} sản phẩm để nhận quà tặng thực dưỡng đi kèm`,
    };
  }

  return {
    eligible: true,
    requiresWarningModal: false,
    minQuantityRequired: minQty,
    currentQuantity: quantity,
    message: 'Đủ điều kiện nhận quà tặng khuyến mãi!',
    giftDescription: product.gift_description,
  };
}

export interface OrderCalculationInput {
  subtotal: number;
  provinceCode: string;
  promo?: Promotion | null;
}

export interface OrderCalculationResult {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  totalPrice: number;
  appliedPromoCode: string | null;
  promoError: string | null;
}

/**
 * Calculates shipping fee & promotion discount according to Vietnamese E-Commerce rules:
 * - Free shipping if subtotal >= 500,000₫ or FREE_SHIPPING promo applied
 * - 20,000₫ for inner TP. Hồ Chí Minh (provinceCode === '79')
 * - 30,000₫ for other provinces
 */
export function calculateOrderTotals(input: OrderCalculationInput): OrderCalculationResult {
  const subtotal = Math.max(0, Math.round(input.subtotal));
  const isHCM = input.provinceCode === '79' || input.provinceCode.toUpperCase() === 'HCM';

  let shippingFee = subtotal >= 500000 ? 0 : isHCM ? 20000 : 30000;
  let discountAmount = 0;
  let appliedPromoCode: string | null = null;
  let promoError: string | null = null;

  const promo = input.promo;
  if (promo) {
    if (!promo.is_active) {
      promoError = 'Mã khuyến mãi hiện không còn hiệu lực.';
    } else if (promo.usage_limit !== null && promo.usage_count >= promo.usage_limit) {
      promoError = 'Mã khuyến mãi đã hết lượt sử dụng.';
    } else if (subtotal < promo.min_order_amount) {
      promoError = `Đơn hàng tối thiểu ${formatVND(promo.min_order_amount)} để áp dụng mã ${promo.code || promo.name}.`;
    } else {
      appliedPromoCode = promo.code || promo.name;
      if (promo.promo_type === 'PERCENT') {
        discountAmount = Math.round((subtotal * promo.discount_value) / 100);
      } else if (promo.promo_type === 'FIXED_AMOUNT') {
        discountAmount = Math.min(subtotal, promo.discount_value);
      } else if (promo.promo_type === 'FREE_SHIPPING') {
        shippingFee = 0;
      }
    }
  }

  const totalPrice = Math.max(0, subtotal - discountAmount + shippingFee);
  return {
    subtotal,
    shippingFee,
    discountAmount,
    totalPrice,
    appliedPromoCode,
    promoError,
  };
}
