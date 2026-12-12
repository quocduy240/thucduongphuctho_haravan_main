import type { Product } from '../types/commerce';

const BEHAVIOR_STORAGE_KEY = 'pt_user_behavior_v1';
export const BEHAVIOR_UPDATED_EVENT = 'pt-behavior-updated';

const MAX_TRACKED_ENTRIES = 24;
const HALF_LIFE_MS = 10 * 24 * 60 * 60 * 1000; // 10-day gentle recency decay

export interface WeightedSignal {
  weight: number;
  ts: number;
  label?: string;
}

export interface UserBehaviorProfile {
  products: Record<string, WeightedSignal>;
  goals: Record<string, WeightedSignal>;
  categories: Record<string, WeightedSignal>;
  searchTerms: Array<{ term: string; ts: number }>;
  updatedAt: number;
}

export interface TrackableArticleMeta {
  slug: string;
  cluster_id: number;
  primary_keyword?: string;
  product_handles?: string[];
  product_links?: Array<{ product_handle: string }>;
}

const HEALTH_GOAL_LABELS: Record<string, string> = {
  'kiem-soat-duong-huyet': 'Kiểm soát đường huyết',
  'thanh-loc-duong-sinh': 'Thanh lọc & Dưỡng sinh',
  'ho-tro-tieu-hoa': 'Hỗ trợ tiêu hóa & Dạ dày',
  'bua-sang-nhanh-3-phut': 'Bữa sáng nhanh 3 phút',
  'thuan-chay-dam-thuc-vat': 'Thuần chay & Đạm thực vật',
  'bep-sach-khong-phu-gia': 'Bếp sạch không phụ gia',
};

const COLLECTION_TO_GOAL: Record<string, string> = {
  'gao-lut-va-ngu-coc': 'kiem-soat-duong-huyet',
  'gao-lut-sach': 'kiem-soat-duong-huyet',
  'tra-va-thuc-uong-duong-sinh': 'thanh-loc-duong-sinh',
  'canh-duong-sinh': 'thanh-loc-duong-sinh',
  'gia-vi-thuc-duong': 'bep-sach-khong-phu-gia',
  'bot-nem-tu-nhien': 'bep-sach-khong-phu-gia',
  'dau-va-hat-huu-co': 'thuan-chay-dam-thuc-vat',
  'an-lien-tien-loi': 'bua-sang-nhanh-3-phut',
  'combo-lieu-trinh': 'thanh-loc-duong-sinh',
};

const ARTICLE_CLUSTER_TO_GOAL: Record<number, string> = {
  1: 'kiem-soat-duong-huyet',
  2: 'thanh-loc-duong-sinh',
  3: 'ho-tro-tieu-hoa',
  4: 'bua-sang-nhanh-3-phut',
  5: 'thanh-loc-duong-sinh',
  6: 'ho-tro-tieu-hoa',
  7: 'thuan-chay-dam-thuc-vat',
  8: 'bep-sach-khong-phu-gia',
  9: 'kiem-soat-duong-huyet',
  10: 'ho-tro-tieu-hoa',
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function emptyBehaviorProfile(): UserBehaviorProfile {
  return {
    products: {},
    goals: {},
    categories: {},
    searchTerms: [],
    updatedAt: 0,
  };
}

export function loadUserBehavior(): UserBehaviorProfile {
  if (typeof window === 'undefined') return emptyBehaviorProfile();
  try {
    const raw = window.localStorage.getItem(BEHAVIOR_STORAGE_KEY);
    if (!raw) return emptyBehaviorProfile();
    const parsed = JSON.parse(raw);
    return {
      products: parsed?.products && typeof parsed.products === 'object' ? parsed.products : {},
      goals: parsed?.goals && typeof parsed.goals === 'object' ? parsed.goals : {},
      categories:
        parsed?.categories && typeof parsed.categories === 'object' ? parsed.categories : {},
      searchTerms: Array.isArray(parsed?.searchTerms) ? parsed.searchTerms.slice(0, 8) : [],
      updatedAt: typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : 0,
    };
  } catch {
    return emptyBehaviorProfile();
  }
}

function pruneSignalMap(map: Record<string, WeightedSignal>): Record<string, WeightedSignal> {
  const entries = Object.entries(map);
  if (entries.length <= MAX_TRACKED_ENTRIES) return map;
  entries.sort((a, b) => b[1].ts - a[1].ts);
  return Object.fromEntries(entries.slice(0, MAX_TRACKED_ENTRIES));
}

function saveUserBehavior(profile: UserBehaviorProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BEHAVIOR_STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent(BEHAVIOR_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function addWeightedSignal(
  map: Record<string, WeightedSignal>,
  key: string,
  deltaWeight: number,
  label?: string
): Record<string, WeightedSignal> {
  const now = Date.now();
  const prev = map[key];
  const decayedPrev = prev
    ? prev.weight * Math.exp(-Math.max(0, now - prev.ts) / HALF_LIFE_MS)
    : 0;
  return pruneSignalMap({
    ...map,
    [key]: {
      weight: Math.min(40, Number((decayedPrev + deltaWeight).toFixed(2))),
      ts: now,
      label: label || prev?.label,
    },
  });
}

export function trackProductInteraction(
  handle: string,
  weight: number,
  productLabel?: string
): void {
  if (!handle) return;
  const profile = loadUserBehavior();
  profile.products = addWeightedSignal(profile.products, handle, weight, productLabel);
  profile.updatedAt = Date.now();
  saveUserBehavior(profile);
}

export function trackHealthGoalInteraction(goalSlug: string, weight = 5): void {
  if (!goalSlug || !(goalSlug in HEALTH_GOAL_LABELS)) return;
  const profile = loadUserBehavior();
  profile.goals = addWeightedSignal(
    profile.goals,
    goalSlug,
    weight,
    HEALTH_GOAL_LABELS[goalSlug]
  );
  profile.updatedAt = Date.now();
  saveUserBehavior(profile);
}

export function trackSearchInteraction(term: string): void {
  const clean = term.trim();
  if (clean.length < 2) return;
  const profile = loadUserBehavior();
  const normalized = normalizeText(clean);
  const filtered = profile.searchTerms.filter((t) => normalizeText(t.term) !== normalized);
  profile.searchTerms = [{ term: clean, ts: Date.now() }, ...filtered].slice(0, 6);
  profile.updatedAt = Date.now();
  saveUserBehavior(profile);
}

export function trackArticleInteraction(article: TrackableArticleMeta): void {
  const profile = loadUserBehavior();
  const mappedGoal = ARTICLE_CLUSTER_TO_GOAL[article.cluster_id];
  if (mappedGoal && mappedGoal in HEALTH_GOAL_LABELS) {
    profile.goals = addWeightedSignal(
      profile.goals,
      mappedGoal,
      6,
      HEALTH_GOAL_LABELS[mappedGoal]
    );
  }
  const handles = [
    ...(article.product_handles || []),
    ...(article.product_links?.map((l) => l.product_handle) || []),
  ];
  for (const handle of handles) {
    if (handle) {
      profile.products = addWeightedSignal(profile.products, handle, 3.5);
    }
  }
  if (article.primary_keyword) {
    const clean = article.primary_keyword.trim();
    const filtered = profile.searchTerms.filter(
      (t) => normalizeText(t.term) !== normalizeText(clean)
    );
    profile.searchTerms = [{ term: clean, ts: Date.now() }, ...filtered].slice(0, 6);
  }
  profile.updatedAt = Date.now();
  saveUserBehavior(profile);
}

export function trackRouteInteraction(
  pathname: string,
  searchParams: URLSearchParams,
  allProducts: Product[],
  articles: TrackableArticleMeta[]
): void {
  const q = searchParams.get('q');
  if (q && q.trim().length >= 2) {
    trackSearchInteraction(q);
  }

  const goal = searchParams.get('goal');
  if (goal && goal in HEALTH_GOAL_LABELS) {
    trackHealthGoalInteraction(goal, 5.5);
  }

  if (pathname.startsWith('/products/')) {
    const handle = decodeURIComponent(pathname.slice('/products/'.length).split('/')[0] || '');
    const prod = allProducts.find((p) => p.handle === handle);
    if (handle) {
      trackProductInteraction(handle, 5, prod?.title);
    }
    return;
  }

  if (pathname.startsWith('/collections/')) {
    const handle = decodeURIComponent(pathname.slice('/collections/'.length).split('/')[0] || '');
    const mappedGoal = COLLECTION_TO_GOAL[handle];
    if (mappedGoal) {
      trackHealthGoalInteraction(mappedGoal, 4);
    }
    return;
  }

  if (
    pathname.startsWith('/cam-nang-suc-khoe/') ||
    pathname.startsWith('/blogs/cam-nang-suc-khoe/')
  ) {
    const prefix = pathname.startsWith('/cam-nang-suc-khoe/')
      ? '/cam-nang-suc-khoe/'
      : '/blogs/cam-nang-suc-khoe/';
    const slug = decodeURIComponent(pathname.slice(prefix.length).split('/')[0] || '');
    const art = articles.find((a) => a.slug === slug);
    if (art) {
      trackArticleInteraction(art);
    }
  }
}

export function clearPersonalizationProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(BEHAVIOR_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(BEHAVIOR_UPDATED_EVENT));
  } catch {
    // Ignore
  }
}
