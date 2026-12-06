import homepageMediaRaw from './homepage-media.json';
import type { Collection, StoreSettings } from '../types/commerce';

export type HomepageMediaSlot =
  | 'hero_slide_1'
  | 'home_banner_1'
  | 'home_banner_2'
  | 'home_banner_3'
  | 'home_about_image';

export interface HomepageMediaItem {
  slot: HomepageMediaSlot | string;
  title: string;
  section: 'hero' | 'category_banner' | 'about' | string;
  target_handle: string | null;
  target_link: string | null;
  r2_key: string;
  public_url: string;
  fallback_src: string;
  alt_text: string;
  sort_order: number;
  is_active: number;
}

interface RawHomepageMediaData {
  source: string;
  worker: string;
  r2_bucket: string;
  d1_database: string;
  items: HomepageMediaItem[];
}

const rawData = homepageMediaRaw as RawHomepageMediaData;

export const HOMEPAGE_MEDIA_LIST: HomepageMediaItem[] = rawData.items.map((item) => ({
  ...item,
}));

export const HOMEPAGE_MEDIA_BY_SLOT: Record<string, HomepageMediaItem> = Object.fromEntries(
  HOMEPAGE_MEDIA_LIST.map((item) => [item.slot, item])
);

export const HOMEPAGE_MEDIA_BY_R2_KEY = new Map<string, HomepageMediaItem>(
  HOMEPAGE_MEDIA_LIST.map((item) => [item.r2_key, item])
);

const SLOT_TO_COLLECTION_HANDLE: Record<string, string> = {
  home_banner_1: 'gia-vi-tu-nhien',
  home_banner_2: 'gao-sach-huu-co',
  home_banner_3: 'thuc-uong-duong-sinh',
};

export function toHomepageMediaBySlot(items: HomepageMediaItem[]): Record<string, HomepageMediaItem> {
  const map: Record<string, HomepageMediaItem> = { ...HOMEPAGE_MEDIA_BY_SLOT };
  for (const item of items) {
    if (item && item.slot && item.is_active !== 0) {
      map[item.slot] = item;
    }
  }
  return map;
}

/**
 * Deterministically applies the 5 homepage media slots (Hero slide 1, 3 featured category banners,
 * and About Us image) from D1/API or fallback homepage-media.json onto StoreSettings & Collections
 * without altering layout structure or unrelated settings.
 */
export function applyHomepageMedia(
  settings: StoreSettings,
  collections: Collection[],
  mediaItems: HomepageMediaItem[] = HOMEPAGE_MEDIA_LIST
): { settings: StoreSettings; collections: Collection[] } {
  const bySlot = toHomepageMediaBySlot(mediaItems);
  const heroMedia = bySlot.hero_slide_1;
  const aboutMedia = bySlot.home_about_image;

  const nextHeroSlides = (settings.hero_slides || []).map((slide, idx) => {
    if (idx === 0 && heroMedia) {
      return {
        ...slide,
        image_url: heroMedia.public_url || slide.image_url,
        fallback_image_url: heroMedia.fallback_src || slide.fallback_image_url,
      };
    }
    return slide;
  });

  const nextSettings: StoreSettings = {
    ...settings,
    hero_slides: nextHeroSlides,
    about_image_url: aboutMedia?.public_url || settings.about_image_url,
    about_fallback_image_url: aboutMedia?.fallback_src || settings.about_fallback_image_url,
  };

  const bannerByHandle = new Map<string, HomepageMediaItem>();
  for (const [slot, defaultHandle] of Object.entries(SLOT_TO_COLLECTION_HANDLE)) {
    const media = bySlot[slot];
    if (media) {
      bannerByHandle.set(media.target_handle || defaultHandle, media);
    }
  }

  const nextCollections = collections.map((col) => {
    const media = bannerByHandle.get(col.handle);
    if (!media) return col;
    return {
      ...col,
      banner_url: media.public_url || col.banner_url,
      fallback_banner_url: media.fallback_src || col.fallback_banner_url,
    };
  });

  return {
    settings: nextSettings,
    collections: nextCollections,
  };
}
