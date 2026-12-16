import type { ProductImage } from '../types/commerce';

export const FALLBACK_PRODUCT_IMAGE = '/media/defaults/product-placeholder.svg';

/**
 * Resolves a product image URL preferring real R2 /media/<r2_key> or src URL.
 * Pure lightweight client module with zero dependency on products-catalog.json.
 */
export function resolveProductImageSrc(img?: ProductImage | null): string {
  if (!img) return FALLBACK_PRODUCT_IMAGE;
  const rawSrc = (img.src || '').trim();
  const rawKey = (img.r2_key || '').trim().replace(/^\/+/, '');

  if (rawKey && (!rawSrc || rawSrc.includes('product-placeholder.svg'))) {
    return rawKey.startsWith('media/') ? `/${rawKey}` : `/media/${rawKey}`;
  }
  if (rawSrc) {
    if (rawSrc.startsWith('/media//')) return `/media/${rawSrc.slice(8)}`;
    return rawSrc;
  }
  if (rawKey) {
    return rawKey.startsWith('media/') ? `/${rawKey}` : `/media/${rawKey}`;
  }
  return img.fallback_src?.trim() || FALLBACK_PRODUCT_IMAGE;
}

/**
 * Builds responsive src & srcSet for local/R2 product WebP photos under `/media/products/`.
 * Returns the `-400.webp` thumbnail as default `src` and `400w / 800w / 1000w` candidates in `srcSet`.
 */
export function buildProductSrcSet(src: string): { src: string; srcSet?: string } {
  const clean = (src || '').trim();
  if (
    clean.startsWith('/media/products/') &&
    clean.toLowerCase().endsWith('.webp') &&
    !/-400\.webp$/i.test(clean) &&
    !/-800\.webp$/i.test(clean)
  ) {
    const base = clean.slice(0, -5);
    return {
      src: `${base}-400.webp`,
      srcSet: `${base}-400.webp 400w, ${base}-800.webp 800w, ${clean} 1000w`,
    };
  }
  return { src: clean };
}

/**
 * Deterministically maps a missing R2 media key to a bundled real macrobiotic photograph
 * in /src/assets/images/ or /blog-assets/ so the storefront displays thematic photography
 * whenever R2 is not attached (local preview) or before specific R2 keys are uploaded.
 */
export function getFallbackAssetPathForMediaKey(objectKey: string): string | null {
  const k = (objectKey || '').toLowerCase().trim();
  if (!k || k === 'defaults/product-placeholder.svg') return null;

  // Homepage slots
  if (k.includes('hero-slide-01') || k.includes('hero-slide-1')) {
    return '/src/assets/images/hero_macrobiotic_table_1796523879676.webp';
  }
  if (k.includes('banner-01') || k.includes('gia-vi')) {
    return '/src/assets/images/category_natural_seasoning_1796523880603.webp';
  }
  if (k.includes('banner-02') || k.includes('gao-sach')) {
    return '/src/assets/images/hero_organic_brown_rice_1796523879187.webp';
  }
  if (k.includes('banner-03') || k.includes('thuc-uong')) {
    return '/src/assets/images/category_herbal_drink_1796523890801.webp';
  }
  if (k.includes('about-ve-chung-toi') || k.includes('about')) {
    return '/src/assets/images/about_phuctho_store_1796523890772.webp';
  }

  // Blog covers in public/blog-assets/
  const blogMatch = k.match(/bai-(\d{2})-cover/);
  if (blogMatch) {
    const num = Math.min(17, Math.max(1, Number(blogMatch[1]) || 1));
    return `/blog-assets/bai-${String(num).padStart(2, '0')}-cover.webp`;
  }

  // Product photos by handle/category keywords
  if (/(gao|nep|st25|huyet-rong|tim-than|lut-do|lut-tim)/.test(k)) {
    return k.includes('tim') || k.includes('nep-cam')
      ? '/src/assets/images/blog_purple_rice_heart_1796546862450.webp'
      : '/src/assets/images/hero_organic_brown_rice_1796523879187.webp';
  }
  if (/(bot-nem|nuoc-tuong|tamari|muoi|duong-mia|dau-dua|dau-me|mat-dua|tuong-miso|tuong-ban|gia-vi|me-den|me-vang)/.test(k)) {
    return /(dau-me|me-den|me-vang|muoi)/.test(k)
      ? '/src/assets/images/blog_sesame_oil_salt_1796546912869.webp'
      : '/src/assets/images/category_natural_seasoning_1796523880603.webp';
  }
  if (/(tra|canh-duong-sinh|ca-phe|ngu-coc|tami|bot-san-day|sua-hat|thuc-uong)/.test(k)) {
    return /(canh-duong-sinh|tra-rau-cu)/.test(k)
      ? '/src/assets/images/blog_five_elements_broth_1796546864112.webp'
      : '/src/assets/images/category_herbal_drink_1796523890801.webp';
  }
  if (/(dau-|hat-|xich-tieu-dau|azuki|ky-tu|ke-nep|hat-ke|hat-lanh|yen-mach)/.test(k)) {
    return /(dau-do|xich-tieu-dau|azuki|dau-lang|dau-nanh)/.test(k)
      ? '/src/assets/images/blog_lentils_gout_safe_1796546862790.webp'
      : '/src/assets/images/blog_sprouted_grains_1796546860308.webp';
  }
  if (/(bun|pho|mi-|hu-tiu|nui|chao|sup|canh-rong-bien|rong-bien|san-day)/.test(k)) {
    return /(rong-bien|san-day|canh)/.test(k)
      ? '/src/assets/images/blog_kudzu_seaweed_stomach_1796546863189.webp'
      : '/src/assets/images/blog_quick_office_meal_1796546915520.webp';
  }

  return '/src/assets/images/blog_macrobiotic_meal_1796523892100.webp';
}
