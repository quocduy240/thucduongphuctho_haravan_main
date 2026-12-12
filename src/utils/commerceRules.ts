import type { CartReward, Collection, Product, Promotion } from '../types/commerce';
import { evaluateCartRewards } from './cartRewards';

export type PriceRangeKey = 'UNDER_100K' | '100K_300K' | '300K_500K' | 'OVER_500K';
export type HealthNeedKey =
  | 'nguoi-moi'
  | 'duong-huyet-tim-mach'
  | 'thanh-loc-duong-sinh'
  | 'gia-vi-tu-nhien';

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
  healthNeeds?: HealthNeedKey[];
  searchQuery?: string;
  onlyDiscounted?: boolean;
  sort?: SortOptionKey;
}

export interface DynamicFilterOptions {
  availableVendors: string[];
  availableWeights: string[];
  availableVolumes: string[];
  showVolumeFilter: boolean;
  showWeightFilter: boolean;
}

const ORDERED_WEIGHTS = ['100gr', '200gr', '450gr', '500gr', '900gr', '1kg', '2kg'];
const ORDERED_VOLUMES = ['250ml', '500ml', '1000ml'];

export const SHIPPING_FEE_HCM = 20000;
export const SHIPPING_FEE_PROVINCE = 30000;

/**
 * Computes rounded VND price per 1 kilogram (1000g), or null if price/grams are invalid or <= 0.
 */
export function pricePerKg(price: number, grams: number): number | null {
  if (!Number.isFinite(price) || !Number.isFinite(grams) || price <= 0 || grams <= 0) {
    return null;
  }
  return Math.round((price * 1000) / grams);
}

function parseFirstWeightGrams(rawText?: string | null): number {
  if (!rawText) return 0;
  const match = rawText.match(/(\d+(?:[.,]\d+)?)\s*(kg|gr|gam|g)(?!\p{L})/iu);
  if (!match) return 0;
  const val = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(val) || val <= 0) return 0;
  const unit = match[2].toLowerCase();
  return unit === 'kg' ? Math.round(val * 1000) : Math.round(val);
}

/**
 * Extracts net gram weight for price-per-kg display (not shipping weight).
 * Priority: (1) variant title / option1_value, (2) product title, (3) variant.weight_grams fallback.
 */
export function extractWeightGrams(
  variant?: { weight_grams?: number; title?: string; option1_value?: string } | null,
  fallbackTitle?: string
): number {
  const fromVariantText =
    parseFirstWeightGrams(variant?.title) || parseFirstWeightGrams(variant?.option1_value);
  if (fromVariantText > 0) return fromVariantText;

  const fromProductTitle = parseFirstWeightGrams(fallbackTitle);
  if (fromProductTitle > 0) return fromProductTitle;

  if (variant && typeof variant.weight_grams === 'number' && variant.weight_grams > 0) {
    return variant.weight_grams;
  }
  return 0;
}

/**
 * True when a product belongs to a dry bulk/grain/bean/seed/powder category where price-per-kg helps shoppers compare value.
 */
export function isWeightPricedProduct(
  product: Pick<Product, 'title' | 'product_type' | 'collection_handles'>
): boolean {
  const handles = product.collection_handles || [];
  if (
    handles.includes('gao-sach-huu-co') ||
    handles.includes('ngu-coc-dau-hat-sach-huu-co')
  ) {
    return true;
  }
  const norm = normalizeVietnamese(`${product.title} ${product.product_type}`);
  if (/\b\d+\s*ml\b|\blit\b|\bchai\b|\bgoi\s*tra\b|\btui\s*loc\b/.test(norm)) {
    return false;
  }
  return /\b(gao|dau|hat|ngu coc|bot|yen mach|me|vung|quinoa|diem mach|ke)\b/.test(norm);
}

/**
 * Formats an integer VND price to Vietnamese dot-separated notation, e.g., 110000 -> "110.000₫"
 */
export function formatVND(amount: number): string {
  const safeInt = Math.max(0, Math.round(Number(amount) || 0));
  return `${safeInt.toLocaleString('vi-VN')}₫`;
}

/**
 * Calculates integer discount percentage, e.g., price 2400000 vs compare_at_price 2500000 -> 4
 */
export function calculateDiscountPercent(
  price: number,
  compareAtPrice: number | null | undefined
): number {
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

const PRESERVED_TOKENS: Record<string, string> = {
  ST25: 'ST25',
  ST24: 'ST24',
  TAMI: 'TAMI',
  MARKAL: 'Markal',
  'NON-GMO': 'Non-GMO',
  BRC: 'BRC',
  EU: 'EU',
  USDA: 'USDA',
  USA: 'USA',
  BIO: 'Bio',
  OM: 'OM',
  VIETGAP: 'VietGAP',
  OCOP: 'OCOP',
  OHSAWA: 'Ohsawa',
  TAMARI: 'Tamari',
  MISO: 'Miso',
  TEKKA: 'Tekka',
  NATTO: 'Natto',
  KOMBU: 'Kombu',
  WAKAME: 'Wakame',
  BANCHA: 'Bancha',
  EXPORT: 'Export',
  GREEN: 'Green',
};

/**
 * Converts shouting ALL-CAPS product titles into clean, readable Vietnamese Title Case
 * while keeping standard acronyms (ST25, TAMI, Export) and units (2kg, 500g, 250ml) crisp.
 */
export function formatProductTitle(rawTitle: string): string {
  const collapsed = (rawTitle || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';

  // Check if the title is predominantly uppercase (>65% uppercase letters)
  const letters = collapsed.match(/\p{L}/gu) || [];
  const upperLetters = letters.filter((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase());
  const isAllCaps = letters.length >= 6 && upperLetters.length / letters.length >= 0.65;

  if (!isAllCaps) {
    return collapsed;
  }

  return collapsed
    .split(' ')
    .map((word) => {
      const cleanUpper = word.replace(/^[([{"']+|[)\]}"'.,;:!?]+$/g, '').toUpperCase();
      if (PRESERVED_TOKENS[cleanUpper]) {
        return word.replace(new RegExp(cleanUpper, 'i'), PRESERVED_TOKENS[cleanUpper]);
      }
      // Units like (2KG), 500G, 450GR, 250ML
      if (/^[(\[]?\d+([.,]\d+)?(kg|g|gr|ml|l|gói|hộp|ly|túi)[)\]]?$/i.test(word)) {
        return word.toLowerCase();
      }
      // Standard Vietnamese Title Case per word
      const lower = word.toLocaleLowerCase('vi-VN');
      return lower.replace(/\p{L}/u, (firstChar) => firstChar.toLocaleUpperCase('vi-VN'));
    })
    .join(' ');
}

/**
 * Cleans and deduplicates navigation collections for the Sản Phẩm mega-menu & footer:
 * - Removes expired "khuyen-mai-30-04-2026"
 * - Removes redundant "trang-chu" / "frontpage" / "thuc-pham-thuc-duong" self-entries
 * - Normalizes whitespace in titles
 */
export function cleanNavCollections(collections: Collection[]): Collection[] {
  const excludedHandles = new Set([
    'khuyen-mai-30-04-2026',
    'trang-chu',
    'frontpage',
    'thuc-pham-thuc-duong',
    'all',
    'onsale',
    'hot-products',
    'san-pham-noi-bat',
    'san-pham-moi',
  ]);

  const seenHandles = new Set<string>();
  const cleaned: Collection[] = [];

  for (const col of collections) {
    const handle = (col.handle || '').trim().toLowerCase();
    const normTitle = normalizeVietnamese(col.title || '');
    if (
      !handle ||
      excludedHandles.has(handle) ||
      seenHandles.has(handle) ||
      normTitle === 'trang chu' ||
      normTitle === 'thuc pham thuc duong' ||
      normTitle.includes('30/04/2026') ||
      normTitle.includes('30-04-2026')
    ) {
      continue;
    }
    seenHandles.add(handle);
    cleaned.push({
      ...col,
      title: col.title.replace(/\s+/g, ' ').replace(/\s+\(/g, ' (').trim(),
    });
  }

  return cleaned.sort((a, b) => a.sort_order - b.sort_order);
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
 * Deterministic rule-based mapping from product attributes to Health Need solutions.
 */
export function matchesHealthNeed(product: Product, need: HealthNeedKey): boolean {
  const hay = normalizeVietnamese(
    `${product.title} ${product.product_type} ${product.tags} ${product.collection_handles.join(' ')}`
  );

  switch (need) {
    case 'nguoi-moi':
      return (
        hay.includes('st25') ||
        hay.includes('gao lut nau') ||
        hay.includes('chao') ||
        hay.includes('canh rong bien') ||
        hay.includes('ngu coc') ||
        hay.includes('muoi me') ||
        hay.includes('bun') ||
        hay.includes('pho') ||
        product.is_best_seller === 1
      );
    case 'duong-huyet-tim-mach':
      return (
        hay.includes('gao lut') ||
        hay.includes('khong duong') ||
        hay.includes('tim than') ||
        hay.includes('huyet rong') ||
        hay.includes('dau lang') ||
        hay.includes('dau ha lan') ||
        hay.includes('yen mach') ||
        hay.includes('hat') ||
        product.collection_handles.includes('gao-sach-huu-co') ||
        product.collection_handles.includes('ngu-coc-dau-hat-sach-huu-co')
      );
    case 'thanh-loc-duong-sinh':
      return (
        hay.includes('tra') ||
        hay.includes('canh duong sinh') ||
        hay.includes('san day') ||
        hay.includes('rong bien') ||
        hay.includes('bancha') ||
        hay.includes('dau den') ||
        hay.includes('nguu bang') ||
        product.collection_handles.includes('thuc-uong-duong-sinh')
      );
    case 'gia-vi-tu-nhien':
      return (
        hay.includes('tamari') ||
        hay.includes('miso') ||
        hay.includes('bot nem') ||
        hay.includes('muoi') ||
        hay.includes('tuong') ||
        hay.includes('dau me') ||
        hay.includes('gia vi') ||
        product.collection_handles.includes('gia-vi-tu-nhien')
      );
    default:
      return true;
  }
}

/**
 * Maps weight in grams or option value to normalized weight tags.
 */
export function getProductWeightTags(product: Product): string[] {
  const tags = new Set<string>();
  const normTitle = normalizeVietnamese(product.title);

  for (const v of product.variants) {
    const opt = (v.option1_value || '').toLowerCase().trim();
    if (ORDERED_WEIGHTS.includes(opt)) {
      tags.add(opt);
    }
    const w = v.weight_grams;
    if (w > 0 && w <= 130) tags.add('100gr');
    if (w >= 170 && w <= 250) tags.add('200gr');
    if (w >= 280 && w <= 475) tags.add('450gr');
    if (w >= 480 && w <= 600) tags.add('500gr');
    if (w >= 850 && w <= 950) tags.add('900gr');
    if (w >= 980 && w <= 1100) tags.add('1kg');
    if (w >= 1900 && w <= 2100) tags.add('2kg');
  }

  if (tags.size === 0) {
    if (/\b2\s?kg\b/.test(normTitle)) tags.add('2kg');
    else if (/\b1\s?kg\b/.test(normTitle)) tags.add('1kg');
    else if (/\b900\s?(g|gr)\b/.test(normTitle)) tags.add('900gr');
    else if (/\b500\s?(g|gr)\b/.test(normTitle)) tags.add('500gr');
    else if (/\b(450|460|300)\s?(g|gr)\b/.test(normTitle)) tags.add('450gr');
    else if (/\b200\s?(g|gr)\b/.test(normTitle)) tags.add('200gr');
    else if (/\b(45|55|100)\s?(g|gr)\b/.test(normTitle)) tags.add('100gr');
  }

  return Array.from(tags);
}

/**
 * Maps genuine liquid volume (ml) to normalized volume tags — never forces volume tags on dry rice/grains.
 */
export function getProductVolumeTags(product: Product): string[] {
  const tags = new Set<string>();
  const normTitle = normalizeVietnamese(product.title);

  for (const v of product.variants) {
    if (v.volume_ml > 0) {
      if (v.volume_ml <= 260) tags.add('250ml');
      else if (v.volume_ml <= 600) tags.add('500ml');
      else tags.add('1000ml');
    }
  }

  // Fallback regex ONLY when product title explicitly mentions ml / lít
  const mlMatch = normTitle.match(/(\d+)\s?ml\b/);
  if (mlMatch) {
    const mlVal = Number(mlMatch[1]);
    if (mlVal <= 260) tags.add('250ml');
    else if (mlVal <= 600) tags.add('500ml');
    else tags.add('1000ml');
  } else if (/\b1\s?(l|lit)\b/.test(normTitle)) {
    tags.add('1000ml');
  }

  return Array.from(tags);
}

/**
 * Computes which sidebar filter facets are actually relevant to the current collection.
 * For example, hides "Dung tích (ml)" completely on "Gạo Sạch Hữu Cơ" and dry-grain collections.
 */
export function getDynamicFiltersForCollection(
  productsInScope: Product[],
  collectionHandle?: string,
  collection?: Collection | null
): DynamicFilterOptions {
  const vendorSet = new Set<string>();
  const weightSet = new Set<string>();
  const volumeSet = new Set<string>();

  for (const p of productsInScope) {
    if (p.status !== 'active') continue;
    if (p.vendor && p.vendor.trim()) vendorSet.add(p.vendor.trim());
    for (const w of getProductWeightTags(p)) weightSet.add(w);
    for (const vol of getProductVolumeTags(p)) volumeSet.add(vol);
  }

  let allowedFacets: string[] | null = null;
  if (collection?.allowed_filters_json) {
    try {
      const parsed = JSON.parse(collection.allowed_filters_json);
      if (Array.isArray(parsed)) {
        allowedFacets = parsed.map((item) => String(item).toLowerCase());
      }
    } catch {
      allowedFacets = null;
    }
  }

  const dryOnlyCollections = new Set([
    'gao-sach-huu-co',
    'ngu-coc-dau-hat-sach-huu-co',
    'bun-pho-mi-hu-tiu-kho',
    'thuc-pham-dinh-duong-an-lien',
  ]);

  const availableVolumes = ORDERED_VOLUMES.filter((v) => volumeSet.has(v));
  const availableWeights = ORDERED_WEIGHTS.filter((w) => weightSet.has(w));
  const volumeAllowedByCollection = allowedFacets
    ? allowedFacets.includes('volume')
    : !dryOnlyCollections.has((collectionHandle || '').toLowerCase());
  const weightAllowedByCollection = allowedFacets
    ? allowedFacets.includes('weight')
    : true;

  const showVolumeFilter = volumeAllowedByCollection && availableVolumes.length > 0;
  const showWeightFilter = weightAllowedByCollection && availableWeights.length > 0;

  return {
    availableVendors: Array.from(vendorSet).sort((a, b) => a.localeCompare(b, 'vi')),
    availableWeights,
    availableVolumes,
    showVolumeFilter,
    showWeightFilter,
  };
}

/**
 * Deterministically filters and sorts a list of products according to store collection rules.
 */
export function filterAndSortProducts(
  products: Product[],
  params: CollectionFilterParams
): Product[] {
  const {
    collectionHandle,
    vendors = [],
    priceRanges = [],
    weights = [],
    volumes = [],
    healthNeeds = [],
    searchQuery = '',
    onlyDiscounted = false,
    sort = 'featured',
  } = params;

  const normalizedQuery = normalizeVietnamese(searchQuery);

  const filtered = products.filter((product) => {
    if (product.status !== 'active') return false;

    const primaryVariant = product.variants[0];
    const price = primaryVariant ? primaryVariant.price : 0;
    const compareAt = primaryVariant ? primaryVariant.compare_at_price : null;
    const isDiscounted =
      Boolean(compareAt && compareAt > price) ||
      Boolean(product.has_gift_promo) ||
      product.collection_handles.includes('onsale');

    const isComboItem =
      normalizeVietnamese(product.title).includes('combo') ||
      product.variants.some((v) => normalizeVietnamese(v.title).includes('combo')) ||
      Boolean(product.has_gift_promo) ||
      Boolean(compareAt && compareAt > price);

    // Collection filter
    if (
      collectionHandle &&
      collectionHandle !== 'all' &&
      collectionHandle !== 'khuyen-mai' &&
      collectionHandle !== 'combo-lieu-trinh' &&
      collectionHandle !== 'chon-theo-nhu-cau'
    ) {
      if (!product.collection_handles.includes(collectionHandle)) {
        return false;
      }
    }

    if (collectionHandle === 'combo-lieu-trinh' && !isComboItem) {
      return false;
    }

    if ((collectionHandle === 'khuyen-mai' || onlyDiscounted) && !isDiscounted) {
      return false;
    }

    // Health need filter
    if (healthNeeds.length > 0) {
      const matchesAnyNeed = healthNeeds.some((need) => matchesHealthNeed(product, need));
      if (!matchesAnyNeed) return false;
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
      const typeMatch = normalizeVietnamese(product.product_type).includes(normalizedQuery);
      const skuMatch = product.variants.some((v) =>
        normalizeVietnamese(v.sku).includes(normalizedQuery)
      );
      if (!titleMatch && !vendorMatch && !tagsMatch && !typeMatch && !skuMatch) {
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
  freeshipThreshold?: number;
  cartRewards?: CartReward[];
}

export interface OrderCalculationResult {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  rewardDiscountAmount?: number;
  totalPrice: number;
  appliedPromoCode: string | null;
  promoError: string | null;
  unlockedRewards?: CartReward[];
}

export function calculateOrderTotals(input: OrderCalculationInput): OrderCalculationResult {
  const subtotal = Math.max(0, Math.round(input.subtotal));
  const isHCM = input.provinceCode === '79' || input.provinceCode.toUpperCase() === 'HCM';

  const rewardsEval =
    Array.isArray(input.cartRewards) && input.cartRewards.length > 0
      ? evaluateCartRewards(subtotal, input.cartRewards)
      : null;

  const effectiveFreeshipThreshold = rewardsEval
    ? rewardsEval.freeshipThreshold
    : typeof input.freeshipThreshold === 'number' &&
        Number.isFinite(input.freeshipThreshold) &&
        input.freeshipThreshold >= 0
      ? Math.round(input.freeshipThreshold)
      : 500000;

  const freeShippingFromRewards = rewardsEval
    ? rewardsEval.hasFreeship
    : subtotal >= effectiveFreeshipThreshold;

  let shippingFee = freeShippingFromRewards
    ? 0
    : isHCM
      ? SHIPPING_FEE_HCM
      : SHIPPING_FEE_PROVINCE;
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

  const rewardDiscountAmount = rewardsEval ? rewardsEval.discountAmount : 0;
  discountAmount = Math.min(subtotal, discountAmount + rewardDiscountAmount);

  const totalPrice = Math.max(0, subtotal - discountAmount + shippingFee);
  return {
    subtotal,
    shippingFee,
    discountAmount,
    rewardDiscountAmount,
    totalPrice,
    appliedPromoCode,
    promoError,
    unlockedRewards: rewardsEval?.unlocked,
  };
}
