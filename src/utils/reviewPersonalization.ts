import type { CartItem, Product } from '../types/commerce';
import {
  resolveReviewProductLinks,
  type CustomerReviewCategory,
  type CustomerReviewRecord,
} from '../data/customerReviews200';
import type { HealthArticleRecord } from '../data/healthArticles20';

const BEHAVIOR_STORAGE_KEY = 'pt_user_behavior_v1';
const VISIT_STATE_STORAGE_KEY = 'pt_review_visit_v1';
export const BEHAVIOR_UPDATED_EVENT = 'pt-behavior-updated';

const MAX_SEEN_WINDOW = 144; // 24 refreshes of 6 cards before any card can cycle back to top fold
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

interface ReviewVisitState {
  visitCount: number;
  recentTopIds: number[];
  lastVisitAt: number;
}

export interface PersonalizedReviewItem {
  review: CustomerReviewRecord;
  matchReason: string | null;
  affinityScore: number;
}

export interface PersonalizationContextSummary {
  hasSignals: boolean;
  headline: string | null;
  visitCount: number;
}

interface GoalRule {
  label: string;
  pattern: RegExp;
  preferredCategories: CustomerReviewCategory[];
  handles: string[];
}

const HEALTH_GOAL_RULES: Record<string, GoalRule> = {
  'kiem-soat-duong-huyet': {
    label: 'Kiểm soát đường huyết',
    pattern: /tiểu đường|đường huyết|không đường|tami không đường|st25|tím than|huyết áp|chỉ số đường/i,
    preferredCategories: ['Cải thiện sức khỏe', 'Kiều bào & Quốc tế'],
    handles: [
      'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
      'gao-lut-st25-export-tui-2kg',
      'gao-lut-tim-than-export-1kg',
      'gao-lut-nau-2kg',
    ],
  },
  'thanh-loc-duong-sinh': {
    label: 'Thanh lọc & Dưỡng sinh',
    pattern: /canh dưỡng sinh|kiềm|gout|gút|thanh lọc|tim mạch|mỡ máu|gan|giấc ngủ|ngủ sâu|nhẹ người/i,
    preferredCategories: ['Cải thiện sức khỏe', 'Kiều bào & Quốc tế'],
    handles: [
      'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
      'tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc',
      'bot-san-day-460gr',
    ],
  },
  'ho-tro-tieu-hoa': {
    label: 'Hỗ trợ tiêu hóa & Dạ dày',
    pattern: /dạ dày|tiêu hóa|sắn dây|trào ngược|đại tràng|êm bụng|khớp|đau bao tử|dễ tiêu/i,
    preferredCategories: ['Cải thiện sức khỏe', 'Bữa cơm gia đình & Tiện lợi'],
    handles: [
      'bot-san-day-460gr',
      'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
      'gao-lut-st25-export-tui-2kg',
    ],
  },
  'bua-sang-nhanh-3-phut': {
    label: 'Bữa sáng nhanh 3 phút',
    pattern: /bữa sáng|văn phòng|tiện lợi|2 phút|3 phút|cháo|canh rong biển|tami|pha nhanh|bận rộn|mẹ bỉm/i,
    preferredCategories: ['Bữa cơm gia đình & Tiện lợi', 'Tri ân & Động viên'],
    handles: [
      'bot-ngu-coc-tami-900-g-18-g-x-50-goi',
      'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
      'bot-ngu-coc-tami-green-300gr',
      'chao-gao-lut-rong-bien-45gr',
      '1071825815',
    ],
  },
  'thuan-chay-dam-thuc-vat': {
    label: 'Thuần chay & Đạm thực vật',
    pattern: /thuần chay|ăn chay|đậu|lăng đỏ|hà lan|đạm thực vật|tami green|ngũ cốc|hữu cơ/i,
    preferredCategories: ['Bữa cơm gia đình & Tiện lợi', 'Cải thiện sức khỏe'],
    handles: [
      'dau-ha-lan-huu-co-markal-xanh-vang-500g',
      'dau-lang-do-huu-co-c-lavie-200g',
      'bot-ngu-coc-tami-green-300gr',
      'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
    ],
  },
  'bep-sach-khong-phu-gia': {
    label: 'Bếp sạch không phụ gia',
    pattern: /ngưu báng|bột nêm|không bột ngọt|gia vị|nước tương|muối hồng|trẻ nhỏ|nấu ăn|ngọt thanh|khóa zip/i,
    preferredCategories: ['Bữa cơm gia đình & Tiện lợi', 'Góp ý xây dựng'],
    handles: [
      'nhan-ban-tu-bot-nem-nguu-bang-1kg',
      'bot-nem-nguu-bang-450g',
      'bot-nem-nguu-bang-200-g',
      '1071825815',
    ],
  },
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

// Module-level session singleton so React StrictMode doesn't double-increment visitCount on the same page load
let activeSessionSeed: number | null = null;
let activeVisitCount: number | null = null;

function createEntropySeed(salt = 0): number {
  let raw = ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) ^ salt) >>> 0;
  try {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const buf = new Uint32Array(2);
      window.crypto.getRandomValues(buf);
      raw = (buf[0] ^ buf[1] ^ raw) >>> 0;
    }
  } catch {
    // Fallback to Date/Math entropy
  }
  return raw || 0x9e3779b9;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function detectOverseasCountryFromTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (!tz || tz === 'Asia/Ho_Chi_Minh' || tz === 'Asia/Saigon') return null;
    if (tz.includes('Zurich')) return 'Thụy Sĩ';
    if (tz.includes('Berlin') || tz.includes('Munich') || tz.includes('Frankfurt')) return 'Đức';
    if (tz.startsWith('Australia/')) return 'Úc';
    if (tz.includes('Paris')) return 'Pháp';
    if (tz.includes('Tokyo')) return 'Nhật Bản';
    if (tz.includes('London')) return 'Anh';
    if (tz.includes('Singapore')) return 'Singapore';
    if (tz.includes('Seoul')) return 'Hàn Quốc';
    if (tz.includes('Auckland')) return 'New Zealand';
    if (tz.includes('Amsterdam')) return 'Hà Lan';
    if (tz.includes('Toronto') || tz.includes('Vancouver') || tz.includes('Montreal')) return 'Canada';
    if (tz.startsWith('America/')) return 'Mỹ';
    if (tz.startsWith('Europe/')) return 'Quốc tế';
    return null;
  } catch {
    return null;
  }
}

function loadVisitState(): ReviewVisitState {
  if (typeof window === 'undefined') {
    return { visitCount: 1, recentTopIds: [], lastVisitAt: Date.now() };
  }
  try {
    const raw = window.localStorage.getItem(VISIT_STATE_STORAGE_KEY);
    if (!raw) return { visitCount: 0, recentTopIds: [], lastVisitAt: 0 };
    const parsed = JSON.parse(raw);
    return {
      visitCount: typeof parsed?.visitCount === 'number' ? parsed.visitCount : 0,
      recentTopIds: Array.isArray(parsed?.recentTopIds)
        ? parsed.recentTopIds.filter((id: unknown): id is number => typeof id === 'number')
        : [],
      lastVisitAt: typeof parsed?.lastVisitAt === 'number' ? parsed.lastVisitAt : 0,
    };
  } catch {
    return { visitCount: 0, recentTopIds: [], lastVisitAt: 0 };
  }
}

function saveVisitState(state: ReviewVisitState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VISIT_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOrInitReviewSession(): {
  sessionSeed: number;
  visitCount: number;
  recentTopIds: number[];
} {
  const persisted = loadVisitState();
  if (activeSessionSeed === null || activeVisitCount === null) {
    const nextVisit = persisted.visitCount + 1;
    activeVisitCount = nextVisit;
    activeSessionSeed = createEntropySeed(nextVisit * 2654435761);
    saveVisitState({
      visitCount: nextVisit,
      recentTopIds: persisted.recentTopIds.slice(-MAX_SEEN_WINDOW),
      lastVisitAt: Date.now(),
    });
  }
  return {
    sessionSeed: activeSessionSeed,
    visitCount: activeVisitCount,
    recentTopIds: persisted.recentTopIds,
  };
}

/**
 * Records the currently visible top reviews into the sliding non-repeating exclusion window
 * so the next page refresh or visit surfaces fresh unseen stories first.
 */
export function recordShownTopReviews(ids: number[]): void {
  if (ids.length === 0 || typeof window === 'undefined') return;
  const state = loadVisitState();
  const deduped = state.recentTopIds.filter((id) => !ids.includes(id));
  const merged = [...deduped, ...ids];
  const trimmed =
    merged.length > MAX_SEEN_WINDOW ? merged.slice(merged.length - MAX_SEEN_WINDOW) : merged;
  saveVisitState({
    ...state,
    recentTopIds: trimmed,
    lastVisitAt: Date.now(),
  });
}

/**
 * Generates a fresh non-repeating shuffle seed immediately (e.g., when user clicks "Đổi gợi ý khác").
 */
export function rotateReviewSessionSeed(currentlyShownIds: number[]): number {
  recordShownTopReviews(currentlyShownIds);
  const state = loadVisitState();
  const nextVisit = state.visitCount + 1;
  activeVisitCount = nextVisit;
  activeSessionSeed = createEntropySeed(nextVisit * 1597334677);
  saveVisitState({
    ...state,
    visitCount: nextVisit,
    lastVisitAt: Date.now(),
  });
  return activeSessionSeed;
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
  if (!goalSlug || !(goalSlug in HEALTH_GOAL_RULES)) return;
  const profile = loadUserBehavior();
  profile.goals = addWeightedSignal(
    profile.goals,
    goalSlug,
    weight,
    HEALTH_GOAL_RULES[goalSlug].label
  );
  profile.updatedAt = Date.now();
  saveUserBehavior(profile);
}

export function trackReviewCategoryInteraction(
  category: CustomerReviewCategory,
  weight = 2.5
): void {
  const profile = loadUserBehavior();
  profile.categories = addWeightedSignal(profile.categories, category, weight, category);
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

export function trackArticleInteraction(article: HealthArticleRecord): void {
  const profile = loadUserBehavior();
  const mappedGoal = ARTICLE_CLUSTER_TO_GOAL[article.cluster_id];
  if (mappedGoal && mappedGoal in HEALTH_GOAL_RULES) {
    profile.goals = addWeightedSignal(
      profile.goals,
      mappedGoal,
      6,
      HEALTH_GOAL_RULES[mappedGoal].label
    );
  }
  for (const linked of article.product_links || []) {
    if (linked.product_handle) {
      profile.products = addWeightedSignal(profile.products, linked.product_handle, 3.5);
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
  articles: HealthArticleRecord[]
): void {
  const q = searchParams.get('q');
  if (q && q.trim().length >= 2) {
    trackSearchInteraction(q);
  }

  const goal = searchParams.get('goal');
  if (goal && goal in HEALTH_GOAL_RULES) {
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

function getDecayedWeight(signal: WeightedSignal | undefined, now: number): number {
  if (!signal) return 0;
  return signal.weight * Math.exp(-Math.max(0, now - signal.ts) / HALF_LIFE_MS);
}

/**
 * Deterministic Weighted Non-Repeating Shuffle & Behavioral Ranker:
 * - Never repeats recently seen Page-1 reviews on refresh or consecutive visits until unseen stories cycle through.
 * - Boosts reviews matching cart items, viewed products, selected health goals, read articles, searches & overseas locale.
 * - Enforces trust diversity in the top 6 slots (anti-clumping + 1 transparent constructive reply for conversion lift).
 */
export function rankPersonalizedReviews(params: {
  reviews: CustomerReviewRecord[];
  allProducts: Product[];
  cartItems: CartItem[];
  behavior: UserBehaviorProfile;
  sessionSeed: number;
  recentTopIds: number[];
  applyDiversityComposition: boolean;
}): {
  items: PersonalizedReviewItem[];
  summary: PersonalizationContextSummary;
} {
  const {
    reviews,
    allProducts,
    cartItems,
    behavior,
    sessionSeed,
    recentTopIds,
    applyDiversityComposition,
  } = params;

  const now = Date.now();
  const rng = createMulberry32(sessionSeed);
  const overseasCountry = detectOverseasCountryFromTimezone();

  // Build active cart handle set (strongest buying intent signal!)
  const cartHandles = new Set(cartItems.map((i) => i.handle).filter(Boolean));
  const cartTitlesByHandle = new Map(cartItems.map((i) => [i.handle, i.title]));

  // Active decayed goals sorted by strength
  const activeGoals = Object.entries(behavior.goals)
    .map(([slug, sig]) => ({
      slug,
      weight: getDecayedWeight(sig, now),
      rule: HEALTH_GOAL_RULES[slug],
    }))
    .filter((g) => g.rule && g.weight >= 0.6)
    .sort((a, b) => b.weight - a.weight);

  // Active decayed products sorted by strength
  const activeProductWeights = new Map<string, number>();
  for (const [handle, sig] of Object.entries(behavior.products)) {
    const w = getDecayedWeight(sig, now);
    if (w >= 0.5) activeProductWeights.set(handle, w);
  }

  // Active search terms (normalized)
  const activeSearchTerms = behavior.searchTerms
    .filter((s) => now - s.ts < 7 * 24 * 60 * 60 * 1000)
    .map((s) => normalizeText(s.term))
    .filter((t) => t.length >= 2);

  // Build seen-recency penalty map (most recently seen = highest penalty)
  const seenIndexMap = new Map<number, number>();
  recentTopIds.forEach((id, idx) => {
    seenIndexMap.set(id, idx);
  });
  const seenTotal = Math.max(recentTopIds.length, 1);

  // Generate fresh non-repeating random jitter for every review using seeded PRNG
  // (Fisher-Yates-style random permutation index normalized to 0..1)
  const perm = reviews.map((_, i) => i);
  for (let i = perm.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  const randomSlotRank = new Map<number, number>();
  perm.forEach((origIdx, rankPos) => {
    randomSlotRank.set(reviews[origIdx].id, 1 - rankPos / Math.max(reviews.length, 1));
  });

  // Score every review
  const scored: Array<PersonalizedReviewItem & { finalScore: number; handles: string[] }> =
    reviews.map((review) => {
      const productLinks = resolveReviewProductLinks(review.product, allProducts);
      const handles = productLinks.map((l) => l.handle).filter((h): h is string => Boolean(h));

      let affinity = 0;
      let matchReason: string | null = null;
      let bestReasonWeight = 0;

      const setReason = (reason: string, weight: number) => {
        if (weight > bestReasonWeight) {
          bestReasonWeight = weight;
          matchReason = reason;
        }
      };

      // 1. Cart item match (strongest conversion reassurance signal!)
      for (const h of handles) {
        if (cartHandles.has(h)) {
          affinity += 38;
          setReason('Sản phẩm đang trong giỏ của bạn', 38);
          break;
        }
      }

      // 2. Viewed / clicked product match
      let productBoost = 0;
      for (const h of handles) {
        const w = activeProductWeights.get(h) || 0;
        if (w > productBoost) productBoost = w;
      }
      if (productBoost > 0) {
        const pts = Math.min(30, productBoost * 4.5);
        affinity += pts;
        setReason('Cùng sản phẩm bạn vừa xem', pts);
      }

      // 3. Health goal / Article cluster match
      const searchableText = `${review.product} ${review.comment} ${review.archetype}`;
      for (const g of activeGoals.slice(0, 3)) {
        const keywordHit = g.rule.pattern.test(searchableText);
        const handleHit = handles.some((h) => g.rule.handles.includes(h));
        if (keywordHit || handleHit) {
          const pts = Math.min(26, g.weight * (keywordHit && handleHit ? 4.2 : 2.8));
          affinity += pts;
          setReason(`Khớp mục tiêu: ${g.rule.label}`, pts);
        } else if (g.rule.preferredCategories.includes(review.category)) {
          affinity += Math.min(6, g.weight * 0.7);
        }
      }

      // 4. Search intent match
      if (activeSearchTerms.length > 0) {
        const normalizedReview = normalizeText(
          `${review.product} ${review.comment} ${review.location} ${review.category}`
        );
        for (const term of activeSearchTerms) {
          if (normalizedReview.includes(term)) {
            affinity += 18;
            setReason('Liên quan nội dung bạn vừa tìm', 18);
            break;
          }
        }
      }

      // 5. Category preference from previous clicks
      const catWeight = getDecayedWeight(behavior.categories[review.category], now);
      if (catWeight > 0) {
        affinity += Math.min(10, catWeight * 2.2);
      }

      // 6. Overseas timezone affinity (privacy-safe browser Intl signal)
      if (overseasCountry) {
        if (review.country === overseasCountry) {
          affinity += 22;
          setReason(`Khách hàng tại ${overseasCountry}`, 22);
        } else if (review.country !== 'Việt Nam') {
          affinity += 10;
          setReason('Kiều bào đặt gửi quốc tế', 10);
        }
      }

      // 7. Non-repeating seen-window penalty (guarantees fresh stories on every refresh!)
      let seenPenalty = 0;
      const seenPos = seenIndexMap.get(review.id);
      if (seenPos !== undefined) {
        // Newer in recentTopIds = stronger penalty (-52 to -88)
        const recencyRatio = (seenPos + 1) / seenTotal;
        seenPenalty = 52 + recencyRatio * 36;
      }

      // 8. Fresh-visit seeded random factor (0..24 pts) so every refresh reorders even within same tier
      const jitter = (randomSlotRank.get(review.id) ?? 0.5) * 24;

      // 9. Very gentle recency tie-breaker (0..3 pts for newer years)
      const yearNum = parseInt(review.date.slice(0, 4), 10) || 2024;
      const yearTieBreaker = ((yearNum - 2022) / 4) * 3;

      const finalScore = affinity - seenPenalty + jitter + yearTieBreaker;

      return {
        review,
        matchReason,
        affinityScore: affinity,
        finalScore,
        handles,
      };
    });

  // Sort by composite personalized + non-repeating score
  scored.sort((a, b) => b.finalScore - a.finalScore);

  // Page-1 Trust & Anti-Clumping Composition (Top 6 slots)
  let ordered = scored;
  if (applyDiversityComposition && scored.length >= 6) {
    const topPicks: typeof scored = [];
    const remaining = [...scored];
    const usedProducts = new Set<string>();
    const usedRegions = new Set<string>();

    const pickNext = (predicate?: (item: (typeof scored)[number]) => boolean) => {
      // First try strict diversity (unused primary product + unused country/city if possible)
      let idx = remaining.findIndex(
        (item) =>
          (!predicate || predicate(item)) &&
          !usedProducts.has(item.review.product) &&
          !usedRegions.has(item.review.location)
      );
      if (idx === -1) {
        idx = remaining.findIndex((item) => !predicate || predicate(item));
      }
      if (idx === -1) return null;
      const [chosen] = remaining.splice(idx, 1);
      usedProducts.add(chosen.review.product);
      usedRegions.add(chosen.review.location);
      return chosen;
    };

    // Slots 1–3: Top personalized / unseen diverse picks
    for (let i = 0; i < 3; i++) {
      const p = pickNext();
      if (p) topPicks.push(p);
    }

    // Slot 4: Ensure 1 authentic overseas shipping review if not already in top 3
    const hasOverseas = topPicks.some((t) => t.review.category === 'Kiều bào & Quốc tế');
    const slot4 = hasOverseas
      ? pickNext()
      : pickNext((t) => t.review.category === 'Kiều bào & Quốc tế' && !seenIndexMap.has(t.review.id)) ||
        pickNext((t) => t.review.category === 'Kiều bào & Quốc tế') ||
        pickNext();
    if (slot4) topPicks.push(slot4);

    // Slot 5: Ensure 1 transparent constructive review with official Phúc Thọ reply (Pratfall Effect)
    const hasConstructive = topPicks.some((t) => t.review.category === 'Góp ý xây dựng');
    const slot5 = hasConstructive
      ? pickNext()
      : pickNext((t) => t.review.category === 'Góp ý xây dựng' && !seenIndexMap.has(t.review.id)) ||
        pickNext((t) => t.review.category === 'Góp ý xây dựng') ||
        pickNext();
    if (slot5) topPicks.push(slot5);

    // Slot 6: Next best diverse unseen pick
    const slot6 = pickNext();
    if (slot6) topPicks.push(slot6);

    ordered = [...topPicks, ...remaining];
  }

  // Build concise, human-friendly contextual headline (only when real interaction signals exist)
  const focusParts: string[] = [];
  if (cartItems.length > 0) {
    const firstCartTitle = cartTitlesByHandle.get(cartItems[0].handle) || cartItems[0].title;
    focusParts.push(firstCartTitle.split('(')[0].trim());
  } else if (activeProductWeights.size > 0) {
    const topHandle = [...activeProductWeights.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const prod = allProducts.find((p) => p.handle === topHandle);
    const label = prod?.title || behavior.products[topHandle]?.label;
    if (label) focusParts.push(label.split('(')[0].trim());
  }
  if (activeGoals.length > 0) {
    focusParts.push(activeGoals[0].rule.label);
  } else if (overseasCountry && overseasCountry !== 'Quốc tế') {
    focusParts.push(`Khách hàng tại ${overseasCountry}`);
  }

  const hasSignals = focusParts.length > 0 || activeSearchTerms.length > 0;
  const headline =
    focusParts.length > 0
      ? `Ưu tiên cảm nhận liên quan đến ${focusParts.slice(0, 2).join(' · ')}`
      : activeSearchTerms.length > 0
        ? `Ưu tiên cảm nhận liên quan đến “${behavior.searchTerms[0]?.term}”`
        : null;

  return {
    items: ordered.map(({ review, matchReason, affinityScore }) => ({
      review,
      matchReason,
      affinityScore,
    })),
    summary: {
      hasSignals,
      headline,
      visitCount: activeVisitCount || 1,
    },
  };
}
