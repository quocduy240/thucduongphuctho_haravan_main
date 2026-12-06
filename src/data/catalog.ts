import catalogJson from './products-catalog.json';
import imageManifestJson from './image-manifest.json';
import type { Collection, Product, ProductImage } from '../types/commerce';

export interface ImageManifestEntry {
  handle: string;
  r2_key: string;
  public_path: string;
  position: number;
}

const rawCatalog = catalogJson as unknown as {
  collections: Collection[];
  products: Product[];
};

const DRY_COLLECTION_HANDLES = new Set([
  'gao-sach-huu-co',
  'ngu-coc-dau-hat-sach-huu-co',
  'bun-pho-mi-hu-tiu-kho',
  'thuc-pham-dinh-duong-an-lien',
]);

export const CATALOG_COLLECTIONS: Collection[] = rawCatalog.collections
  .filter((c) => c.handle !== 'khuyen-mai-30-04-2026')
  .map((c) => ({
    ...c,
    is_active: c.is_active ?? 1,
    allowed_filters_json:
      c.allowed_filters_json ||
      JSON.stringify(
        DRY_COLLECTION_HANDLES.has(c.handle)
          ? ['vendor', 'price', 'weight', 'health_need']
          : ['vendor', 'price', 'weight', 'volume', 'health_need']
      ),
  }));

export const CATALOG_PRODUCTS: Product[] = rawCatalog.products.map((p) => ({
  ...p,
  collection_handles: (p.collection_handles || []).filter(
    (h) => h !== 'khuyen-mai-30-04-2026'
  ),
}));

export const IMAGE_MANIFEST: ImageManifestEntry[] =
  imageManifestJson as unknown as ImageManifestEntry[];

export const IMAGE_MANIFEST_BY_R2_KEY = new Map<string, ImageManifestEntry>(
  IMAGE_MANIFEST.map((entry) => [entry.r2_key, entry])
);

export const CATALOG_PRODUCT_BY_HANDLE = new Map<string, Product>(
  CATALOG_PRODUCTS.map((p) => [p.handle, p])
);

export const CATALOG_COLLECTION_BY_HANDLE = new Map<string, Collection>(
  CATALOG_COLLECTIONS.map((c) => [c.handle, c])
);

export const FALLBACK_PRODUCT_IMAGE = '/media/defaults/product-placeholder.svg';

/**
 * Resolves a product image URL preferring real R2 /media/<r2_key> or src URL.
 * Never references third-party legacy CDNs; falls back cleanly to internal placeholder.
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
 * Deterministically maps a missing R2 media key to a bundled real macrobiotic photograph
 * in /src/assets/images/ or /blog-assets/ so the storefront displays thematic photography
 * whenever R2 is not attached (local preview) or before specific R2 keys are uploaded.
 */
export function getFallbackAssetPathForMediaKey(objectKey: string): string | null {
  const k = (objectKey || '').toLowerCase().trim();
  if (!k || k === 'defaults/product-placeholder.svg') return null;

  // Homepage slots
  if (k.includes('hero-slide-01') || k.includes('hero-slide-1')) {
    return '/src/assets/images/hero_macrobiotic_table_1796523879676.jpg';
  }
  if (k.includes('banner-01') || k.includes('gia-vi')) {
    return '/src/assets/images/category_natural_seasoning_1796523880603.jpg';
  }
  if (k.includes('banner-02') || k.includes('gao-sach')) {
    return '/src/assets/images/hero_organic_brown_rice_1796523879187.jpg';
  }
  if (k.includes('banner-03') || k.includes('thuc-uong')) {
    return '/src/assets/images/category_herbal_drink_1796523890801.jpg';
  }
  if (k.includes('about-ve-chung-toi') || k.includes('about')) {
    return '/src/assets/images/about_phuctho_store_1796523890772.jpg';
  }

  // Blog covers in public/blog-assets/
  const blogMatch = k.match(/bai-(\d{2})-cover/);
  if (blogMatch) {
    const num = Math.min(17, Math.max(1, Number(blogMatch[1]) || 1));
    return `/blog-assets/bai-${String(num).padStart(2, '0')}-cover.jpg`;
  }

  // Product photos by handle/category keywords
  if (/(gao|nep|st25|huyet-rong|tim-than|lut-do|lut-tim)/.test(k)) {
    return k.includes('tim') || k.includes('nep-cam')
      ? '/src/assets/images/blog_purple_rice_heart_1796546862450.jpg'
      : '/src/assets/images/hero_organic_brown_rice_1796523879187.jpg';
  }
  if (/(bot-nem|nuoc-tuong|tamari|muoi|duong-mia|dau-dua|dau-me|mat-dua|tuong-miso|tuong-ban|gia-vi|me-den|me-vang)/.test(k)) {
    return /(dau-me|me-den|me-vang|muoi)/.test(k)
      ? '/src/assets/images/blog_sesame_oil_salt_1796546912869.jpg'
      : '/src/assets/images/category_natural_seasoning_1796523880603.jpg';
  }
  if (/(tra|canh-duong-sinh|ca-phe|ngu-coc|tami|bot-san-day|sua-hat|thuc-uong)/.test(k)) {
    return /(canh-duong-sinh|tra-rau-cu)/.test(k)
      ? '/src/assets/images/blog_five_elements_broth_1796546864112.jpg'
      : '/src/assets/images/category_herbal_drink_1796523890801.jpg';
  }
  if (/(dau-|hat-|xich-tieu-dau|azuki|ky-tu|ke-nep|hat-ke|hat-lanh|yen-mach)/.test(k)) {
    return /(dau-do|xich-tieu-dau|azuki|dau-lang|dau-nanh)/.test(k)
      ? '/src/assets/images/blog_lentils_gout_safe_1796546862790.jpg'
      : '/src/assets/images/blog_sprouted_grains_1796546860308.jpg';
  }
  if (/(bun|pho|mi-|hu-tiu|nui|chao|sup|canh-rong-bien|rong-bien|san-day)/.test(k)) {
    return /(rong-bien|san-day|canh)/.test(k)
      ? '/src/assets/images/blog_kudzu_seaweed_stomach_1796546863189.jpg'
      : '/src/assets/images/blog_quick_office_meal_1796546915520.jpg';
  }

  return '/src/assets/images/blog_macrobiotic_meal_1796523892100.jpg';
}
