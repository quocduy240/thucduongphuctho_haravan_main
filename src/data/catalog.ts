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
  if (img.src && img.src.trim()) return img.src.trim();
  if (img.r2_key && img.r2_key.trim()) {
    const cleanKey = img.r2_key.trim().replace(/^\/+/, '');
    return `/media/${cleanKey}`;
  }
  return img.fallback_src?.trim() || FALLBACK_PRODUCT_IMAGE;
}
