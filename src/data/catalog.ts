import catalogJson from './products-catalog.json';
import imageManifestJson from './image-manifest.json';
import type { Collection, Product, ProductImage } from '../types/haravan';

export interface ImageManifestEntry {
  handle: string;
  r2_key: string;
  public_path: string;
  position: number;
  haravan_src: string;
}

const rawCatalog = catalogJson as unknown as {
  collections: Collection[];
  products: Product[];
};

export const CATALOG_COLLECTIONS: Collection[] = rawCatalog.collections;
export const CATALOG_PRODUCTS: Product[] = rawCatalog.products;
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

export const FALLBACK_PRODUCT_IMAGE =
  '/src/assets/images/hero_organic_brown_rice_1796523879187.jpg';

/**
 * Resolves a product image URL preferring real R2 /media/<r2_key> or src URL.
 * Always returns a non-empty string so <img src> never receives "".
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
