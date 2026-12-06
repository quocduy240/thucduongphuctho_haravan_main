import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Star,
  Search,
  X,
  Globe2,
  HeartPulse,
  MessageSquareHeart,
  PhoneCall,
  ShieldCheck,
  MapPin,
  ArrowUpRight,
  PenLine,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpDown,
  Calendar,
  Plus,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import type { CartItem, Product } from '../types/commerce';
import {
  CUSTOMER_REVIEWS_200,
  REVIEW_CATEGORIES,
  REVIEW_COUNTRY_FILTERS,
  REVIEW_PRODUCT_FILTER_OPTIONS,
  REVIEW_SUBMISSION_PRODUCTS,
  getStoreReplyForReview,
  resolveReviewProductLinks,
  type CustomerReviewCategory,
  type CustomerReviewRecord,
} from '../data/customerReviews200';
import {
  BEHAVIOR_UPDATED_EVENT,
  clearPersonalizationProfile,
  getOrInitReviewSession,
  loadUserBehavior,
  rankPersonalizedReviews,
  recordShownTopReviews,
  rotateReviewSessionSeed,
  trackProductInteraction,
  trackReviewCategoryInteraction,
  type PersonalizedReviewItem,
  type UserBehaviorProfile,
} from '../utils/reviewPersonalization';

const CUSTOM_REVIEWS_STORAGE_KEY = 'pt_custom_reviews_v1';
const FEATURED_COUNTRIES = new Set(['Việt Nam', 'Thụy Sĩ', 'Đức', 'Úc', 'Pháp']);
const REVIEW_YEARS = ['2026', '2025', '2024', '2023', '2022'] as const;

type ReviewSortMode = 'recommended' | 'newest' | 'oldest';

interface CustomerReviewsSectionProps {
  allProducts: Product[];
  cartItems: CartItem[];
  onNavigate: (path: string) => void;
}

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function getCustomerInitials(name: string): string {
  const cleaned = name
    .replace(/^(Bác|Cô|Chú|Chị|Anh|Em|Ông|Bà|Bạn|Thầy|Cô chú|Vợ chồng)\s+/i, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'PT';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function formatReviewDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getCategoryMeta(category: CustomerReviewCategory): {
  shortLabel: string;
  accentText: string;
  avatarBg: string;
} {
  switch (category) {
    case 'Kiều bào & Quốc tế':
      return {
        shortLabel: 'Quốc tế',
        accentText: 'text-[#1F5A3D]',
        avatarBg: 'bg-[#2D4A3E] text-[#FAF7F2]',
      };
    case 'Cải thiện sức khỏe':
      return {
        shortLabel: 'Sức khỏe',
        accentText: 'text-[#1F6E4A]',
        avatarBg: 'bg-[#1F6E4A] text-white',
      };
    case 'Bữa cơm gia đình & Tiện lợi':
      return {
        shortLabel: 'Gia đình',
        accentText: 'text-[#8E6220]',
        avatarBg: 'bg-[#B8863B] text-white',
      };
    case 'Góp ý xây dựng':
      return {
        shortLabel: 'Góp ý',
        accentText: 'text-[#9A5A12]',
        avatarBg: 'bg-[#9A5A12] text-white',
      };
    case 'Tri ân & Động viên':
      return {
        shortLabel: 'Tri ân',
        accentText: 'text-[#5B5247]',
        avatarBg: 'bg-[#5B5247] text-[#FAF7F2]',
      };
  }
}

function loadSavedCustomReviews(): CustomerReviewRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_REVIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomerReviewRecord =>
        item &&
        typeof item.id === 'number' &&
        typeof item.name === 'string' &&
        typeof item.comment === 'string' &&
        typeof item.category === 'string'
    );
  } catch {
    return [];
  }
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  allProducts,
  cartItems,
  onNavigate,
}) => {
  const [customReviews, setCustomReviews] = useState<CustomerReviewRecord[]>(() =>
    loadSavedCustomReviews()
  );

  // Per-visit non-repeating shuffle state (captured once per mount / manual rotate so current cards stay stable while reading)
  const [shuffleSession, setShuffleSession] = useState<{
    seed: number;
    seenSnapshot: number[];
  }>(() => {
    const init = getOrInitReviewSession();
    return { seed: init.sessionSeed, seenSnapshot: init.recentTopIds };
  });

  // Live behavioral profile synchronized with storefront interactions
  const [behaviorProfile, setBehaviorProfile] = useState<UserBehaviorProfile>(() =>
    loadUserBehavior()
  );

  useEffect(() => {
    const syncBehavior = () => setBehaviorProfile(loadUserBehavior());
    window.addEventListener(BEHAVIOR_UPDATED_EVENT, syncBehavior);
    window.addEventListener('storage', syncBehavior);
    return () => {
      window.removeEventListener(BEHAVIOR_UPDATED_EVENT, syncBehavior);
      window.removeEventListener('storage', syncBehavior);
    };
  }, []);

  // Compact Filters, Timeline Sort & Expandable Cards
  const [activeCategory, setActiveCategory] = useState<'all' | CustomerReviewCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<ReviewSortMode>('recommended');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [pageSize, setPageSize] = useState<number>(6);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Submission Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formAge, setFormAge] = useState('42');
  const [formLocation, setFormLocation] = useState('');
  const [formCountry, setFormCountry] = useState('Việt Nam');
  const [formProduct, setFormProduct] = useState<string>(REVIEW_SUBMISSION_PRODUCTS[0]);
  const [formCategory, setFormCategory] = useState<CustomerReviewCategory>('Cải thiện sức khỏe');
  const [formRating, setFormRating] = useState<4 | 5>(5);
  const [formComment, setFormComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const allReviews = useMemo(
    () => [...customReviews, ...CUSTOMER_REVIEWS_200],
    [customReviews]
  );

  const customReviewIds = useMemo(
    () => new Set(customReviews.map((r) => r.id)),
    [customReviews]
  );

  const stats = useMemo(() => {
    const total = allReviews.length;
    const sum = allReviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = total > 0 ? (sum / total).toFixed(2) : '5.00';
    const counts: Record<CustomerReviewCategory, number> = {
      'Kiều bào & Quốc tế': 0,
      'Cải thiện sức khỏe': 0,
      'Bữa cơm gia đình & Tiện lợi': 0,
      'Góp ý xây dựng': 0,
      'Tri ân & Động viên': 0,
    };
    const byYear: Record<string, number> = {};
    const distinctCountries = new Set<string>();
    for (const r of allReviews) {
      if (r.category in counts) counts[r.category] += 1;
      const y = r.date.slice(0, 4);
      byYear[y] = (byYear[y] || 0) + 1;
      if (r.country && r.country !== 'Việt Nam') distinctCountries.add(r.country);
    }
    return {
      total,
      avg,
      counts,
      byYear,
      overseasCountryCount: distinctCountries.size,
    };
  }, [allReviews]);

  const filteredRaw = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    const normalizedProductFilter = normalizeSearchText(productFilter);

    return allReviews.filter((review) => {
      if (activeCategory !== 'all' && review.category !== activeCategory) return false;
      if (yearFilter !== 'all' && !review.date.startsWith(yearFilter)) return false;

      if (countryFilter !== 'all') {
        if (countryFilter === 'Quốc tế') {
          if (review.country === 'Việt Nam') return false;
        } else if (countryFilter === 'Quốc tế khác') {
          if (FEATURED_COUNTRIES.has(review.country)) return false;
        } else if (review.country !== countryFilter) {
          return false;
        }
      }

      if (productFilter !== 'all') {
        if (!normalizeSearchText(review.product).includes(normalizedProductFilter)) return false;
      }

      if (normalizedQuery) {
        const searchable = normalizeSearchText(
          `${review.name} ${review.location} ${review.country} ${review.product} ${review.category} ${review.archetype} ${review.comment} ${review.date}`
        );
        if (!searchable.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [allReviews, activeCategory, yearFilter, countryFilter, productFilter, searchQuery]);

  // Apply Personalized Non-Repeating Shuffle OR Chronological Sort
  const rankedResult = useMemo(() => {
    const userSubmitted = filteredRaw.filter((r) => customReviewIds.has(r.id));
    const catalogReviews = filteredRaw.filter((r) => !customReviewIds.has(r.id));

    const pinnedCustom: PersonalizedReviewItem[] = userSubmitted.map((review) => ({
      review,
      matchReason: 'Cảm nhận bạn vừa gửi',
      affinityScore: 100,
    }));

    if (sortMode === 'recommended') {
      const applyDiversityComposition =
        activeCategory === 'all' &&
        yearFilter === 'all' &&
        countryFilter === 'all' &&
        productFilter === 'all' &&
        searchQuery.trim().length === 0;

      const ranked = rankPersonalizedReviews({
        reviews: catalogReviews,
        allProducts,
        cartItems,
        behavior: behaviorProfile,
        sessionSeed: shuffleSession.seed,
        recentTopIds: shuffleSession.seenSnapshot,
        applyDiversityComposition,
      });

      return {
        items: [...pinnedCustom, ...ranked.items],
        summary: ranked.summary,
      };
    }

    const sortedChrono = [...catalogReviews].sort((a, b) =>
      sortMode === 'newest'
        ? b.date.localeCompare(a.date) || b.id - a.id
        : a.date.localeCompare(b.date) || a.id - b.id
    );

    return {
      items: [
        ...pinnedCustom,
        ...sortedChrono.map((review) => ({
          review,
          matchReason: null,
          affinityScore: 0,
        })),
      ],
      summary: {
        hasSignals: false,
        headline: null,
        visitCount: 1,
      },
    };
  }, [
    filteredRaw,
    customReviewIds,
    sortMode,
    activeCategory,
    yearFilter,
    countryFilter,
    productFilter,
    searchQuery,
    allProducts,
    cartItems,
    behaviorProfile,
    shuffleSession,
  ]);

  const totalFiltered = rankedResult.items.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const visibleItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rankedResult.items.slice(start, start + pageSize);
  }, [rankedResult.items, safePage, pageSize]);

  // Persist currently shown Page-1 IDs to localStorage so the NEXT refresh/visit guarantees fresh unseen stories
  const visibleTopKey = useMemo(
    () =>
      visibleItems
        .slice(0, 6)
        .map((i) => i.review.id)
        .join(','),
    [visibleItems]
  );

  useEffect(() => {
    if (sortMode !== 'recommended' || safePage !== 1 || searchQuery.trim().length > 0) return;
    const ids = visibleItems
      .slice(0, 6)
      .map((i) => i.review.id)
      .filter((id) => !customReviewIds.has(id));
    if (ids.length > 0) {
      recordShownTopReviews(ids);
    }
  }, [visibleTopKey, sortMode, safePage, searchQuery, visibleItems, customReviewIds]);

  const handleManualShuffle = useCallback(() => {
    const shownIds = visibleItems
      .slice(0, 6)
      .map((i) => i.review.id)
      .filter((id) => !customReviewIds.has(id));
    const nextSeed = rotateReviewSessionSeed(shownIds);
    const updatedSession = getOrInitReviewSession();
    setShuffleSession({
      seed: nextSeed,
      seenSnapshot: updatedSession.recentTopIds,
    });
    setSortMode('recommended');
    setCurrentPage(1);
  }, [visibleItems, customReviewIds]);

  const cycleSortMode = useCallback(() => {
    setSortMode((prev) =>
      prev === 'recommended' ? 'newest' : prev === 'newest' ? 'oldest' : 'recommended'
    );
    setCurrentPage(1);
  }, []);

  const advancedFilterCount =
    (yearFilter !== 'all' ? 1 : 0) +
    (countryFilter !== 'all' ? 1 : 0) +
    (productFilter !== 'all' ? 1 : 0);

  const hasActiveFilters =
    activeCategory !== 'all' || advancedFilterCount > 0 || searchQuery.trim().length > 0;

  const resetFilters = useCallback(() => {
    setActiveCategory('all');
    setYearFilter('all');
    setCountryFilter('all');
    setProductFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  const toggleExpand = (review: CustomerReviewRecord) => {
    const nextOpen = !expandedIds[review.id];
    setExpandedIds((prev) => ({ ...prev, [review.id]: nextOpen }));
    if (nextOpen) {
      trackReviewCategoryInteraction(review.category, 1.5);
      const links = resolveReviewProductLinks(review.product, allProducts);
      if (links[0]?.handle) {
        trackProductInteraction(links[0].handle, 2, links[0].label);
      }
    }
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const cleanLocation = formLocation.trim();
    const cleanCountry = formCountry.trim() || 'Việt Nam';
    const cleanComment = formComment.trim();
    const parsedAge = Math.min(99, Math.max(18, parseInt(formAge, 10) || 40));

    if (cleanName.length < 2) {
      setFormError('Vui lòng nhập họ tên hoặc cách xưng hô (tối thiểu 2 ký tự).');
      return;
    }
    if (cleanLocation.length < 2) {
      setFormError('Vui lòng nhập tỉnh/thành phố hoặc nơi sinh sống.');
      return;
    }
    if (cleanComment.length < 15) {
      setFormError('Vui lòng chia sẻ cảm nhận hoặc góp ý tối thiểu 15 ký tự.');
      return;
    }

    const nextId = allReviews.reduce((maxId, r) => Math.max(maxId, r.id), 200) + 1;
    const todayIso = new Date().toISOString().slice(0, 10);

    const newRecord: CustomerReviewRecord = {
      id: nextId,
      name: cleanName,
      age: parsedAge,
      location: cleanCountry === 'Việt Nam' ? cleanLocation : `${cleanLocation}, ${cleanCountry}`,
      country: cleanCountry,
      region: cleanCountry === 'Việt Nam' ? 'Việt Nam' : 'Quốc tế',
      category: formCategory,
      archetype:
        formCategory === 'Góp ý xây dựng'
          ? 'Góp ý trực tiếp từ khách hàng'
          : 'Cảm nhận mới gửi',
      product: formProduct,
      rating: formRating,
      verified: true,
      date: todayIso,
      comment: cleanComment,
      reply_date: formCategory === 'Góp ý xây dựng' ? todayIso : undefined,
    };

    const nextCustom = [newRecord, ...customReviews];
    setCustomReviews(nextCustom);
    try {
      window.localStorage.setItem(CUSTOM_REVIEWS_STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage quota issues gracefully
    }

    setFormName('');
    setFormLocation('');
    setFormComment('');
    setFormError(null);
    setIsModalOpen(false);
    setActiveCategory('all');
    setYearFilter('all');
    setCountryFilter('all');
    setProductFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
    setSubmitBanner(
      `Cảm ơn ${cleanName} đã gửi cảm nhận đến Thực Dưỡng Hiện Đại Phúc Thọ! Đánh giá của quý khách đã được hiển thị đầu danh sách.`
    );
  };

  const pageNumbers = useMemo(() => {
    const pages: Array<number | 'ellipsis'> = [];
    if (totalPages <= 6) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('ellipsis');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  const startIndex = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalFiltered);

  const sortLabel =
    sortMode === 'recommended' ? 'Gợi ý cho bạn' : sortMode === 'newest' ? 'Mới nhất' : 'Từ 2022';

  return (
    <section
      id="cam-nhan-khach-hang"
      aria-labelledby="customer-reviews-heading"
      className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 md:pt-14"
    >
      {/* Compact Editorial Header + Inline Rating Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E6DFCE]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B8863B]">
            <span>Cảm nhận khách hàng</span>
            <span className="text-[#D4C9B3]" aria-hidden="true">
              •
            </span>
            <span className="text-[#5E584E] normal-case tracking-normal font-medium">
              Dòng thời gian thực tế 2022 – 2026
            </span>
          </div>
          <h2
            id="customer-reviews-heading"
            className="font-serif-display text-2xl md:text-[30px] font-bold text-[#2D4A3E] leading-tight"
          >
            Niềm Tin Từ Hàng Nghìn Bữa Cơm Lành
          </h2>
        </div>

        {/* Sleek Inline Trust Metric + CTA */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 bg-[#FAF7F2] border border-[#E5DEC9] px-3.5 py-2">
            <span className="font-serif-display text-xl font-bold text-[#2D4A3E] leading-none">
              {stats.avg}
            </span>
            <div className="leading-tight">
              <div
                className="flex items-center gap-0.5 text-[#D9822B]"
                aria-label={`Trung bình ${stats.avg} trên 5 sao`}
              >
                {[0, 1, 2, 3, 4].map((idx) => (
                  <Star key={idx} className="w-3 h-3 fill-current" />
                ))}
              </div>
              <p className="text-[11px] text-[#5B564D] mt-0.5">
                <strong className="text-[#2D4A3E]">{stats.total}</strong> phản hồi ·{' '}
                {stats.overseasCountryCount} quốc gia
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2D4A3E] hover:bg-[#223930] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Viết cảm nhận</span>
          </button>
        </div>
      </div>

      {/* Slim Single-Line Trust Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-2.5 px-3.5 bg-[#FAF7F2] border-x border-b border-[#EAE3D2] text-[11.5px] text-[#4C473E] mb-4">
        <span className="inline-flex items-center gap-1.5">
          <Globe2 className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
          <span>Hút chân không thông quan {stats.overseasCountryCount} quốc gia</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <HeartPulse className="w-3.5 h-3.5 text-[#1F6E4A] shrink-0" />
          <span>{stats.counts['Cải thiện sức khỏe']} chia sẻ cải thiện sức khỏe</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageSquareHeart className="w-3.5 h-3.5 text-[#B8863B] shrink-0" />
          <span>Minh bạch {stats.counts['Góp ý xây dựng']} góp ý &amp; phản hồi</span>
        </span>
        <a
          href="https://zalo.me/0767518592"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#2D4A3E] hover:text-[#B8863B] transition-colors"
        >
          <PhoneCall className="w-3.5 h-3.5 text-[#B8863B] shrink-0" />
          <span>Tư vấn 1:1 · 0767.518.592</span>
        </a>
      </div>

      {/* Inline Success Toast */}
      {submitBanner && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 bg-[#EBF5EF] border border-[#B7DEC5] px-3.5 py-2.5 text-xs text-[#1F5A3D]"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <p className="font-medium">{submitBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setSubmitBanner(null)}
            aria-label="Đóng thông báo"
            className="text-[#1F5A3D] hover:opacity-75 p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Single-Row Filter, Personalization & Shuffle Bar */}
      <div className="space-y-2.5 mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Category Pills */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1"
            role="tablist"
            aria-label="Lọc cảm nhận theo nhóm khách hàng"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => {
                setActiveCategory('all');
                setCurrentPage(1);
              }}
              className={`shrink-0 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                  : 'bg-white text-[#3F3B34] border-[#E3DCCB] hover:border-[#2D4A3E]/50'
              }`}
            >
              Tất cả <span className="opacity-75 font-normal">({stats.total})</span>
            </button>
            {REVIEW_CATEGORIES.map((category) => {
              const meta = getCategoryMeta(category);
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveCategory(category);
                    setCurrentPage(1);
                    trackReviewCategoryInteraction(category, 2.5);
                  }}
                  className={`shrink-0 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                      : 'bg-white text-[#3F3B34] border-[#E3DCCB] hover:border-[#2D4A3E]/50'
                  }`}
                >
                  {meta.shortLabel}{' '}
                  <span className="opacity-75 font-normal">({stats.counts[category]})</span>
                </button>
              );
            })}
          </div>

          {/* Right Compact Controls: Search + Shuffle + Sort + Advanced Filter Drawer */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 text-[#7D766A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm sản phẩm, bệnh lý..."
                aria-label="Tìm kiếm cảm nhận khách hàng"
                className="w-full h-8 pl-8 pr-7 text-xs bg-white border border-[#DDD5C4] text-[#2C2A26] placeholder:text-[#8B8477] focus:outline-none focus:border-[#2D4A3E]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7D766A] hover:text-[#2D4A3E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleManualShuffle}
              title="Xem lượt cảm nhận mới không trùng lặp"
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium bg-[#FAF7F2] hover:bg-[#EFE8D8] border border-[#DDD5C4] text-[#2D4A3E] shrink-0 transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#B8863B]" />
              <span className="hidden sm:inline">Đổi gợi ý</span>
            </button>

            <button
              type="button"
              onClick={cycleSortMode}
              title="Đổi chế độ sắp xếp"
              className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium bg-white border border-[#DDD5C4] text-[#3B3832] hover:border-[#2D4A3E]/50 shrink-0 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#B8863B]" />
              <span className="hidden md:inline">{sortLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              aria-expanded={showAdvancedFilters}
              className={`h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium border transition-colors shrink-0 cursor-pointer ${
                showAdvancedFilters || advancedFilterCount > 0
                  ? 'bg-[#FAF7F2] border-[#2D4A3E] text-[#2D4A3E]'
                  : 'bg-white border-[#DDD5C4] text-[#3B3832] hover:border-[#2D4A3E]/50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Lọc</span>
              {advancedFilterCount > 0 && (
                <span className="px-1.5 bg-[#2D4A3E] text-white text-[10px] font-bold">
                  {advancedFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Subtle Contextual Personalization Ribbon (only appears when visitor has interacted with products/goals/articles) */}
        {sortMode === 'recommended' && rankedResult.summary.hasSignals && rankedResult.summary.headline && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#F7F3EA] border border-[#EAE1CE] text-[11.5px] text-[#3D4B41]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#B8863B] shrink-0" />
              <span>{rankedResult.summary.headline}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                clearPersonalizationProfile();
                handleManualShuffle();
              }}
              className="text-[11px] font-semibold text-[#7A7468] hover:text-[#2D4A3E] underline underline-offset-2 cursor-pointer"
            >
              Xem ngẫu nhiên toàn bộ
            </button>
          </div>
        )}

        {/* Collapsible Secondary Filter Drawer (Year Timeline, Country, Product) */}
        {showAdvancedFilters && (
          <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <div className="sm:col-span-3 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#B8863B] shrink-0" />
              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Lọc theo năm đánh giá"
                className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD5C4] text-[#2C2A26] focus:outline-none focus:border-[#2D4A3E]"
              >
                <option value="all">Tất cả năm (2022–2026)</option>
                {REVIEW_YEARS.map((y) => (
                  <option key={y} value={y}>
                    Năm {y} ({stats.byYear[y] || 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <select
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Lọc theo quốc gia và khu vực"
                className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD5C4] text-[#2C2A26] focus:outline-none focus:border-[#2D4A3E]"
              >
                {REVIEW_COUNTRY_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <select
                value={productFilter}
                onChange={(e) => {
                  setProductFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Lọc theo sản phẩm đã sử dụng"
                className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD5C4] text-[#2C2A26] focus:outline-none focus:border-[#2D4A3E]"
              >
                {REVIEW_PRODUCT_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-1 flex justify-end">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Đặt lại bộ lọc"
                  className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#B8863B] hover:text-[#2D4A3E] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Đặt lại</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Compact Editorial Review Cards Grid */}
      {visibleItems.length === 0 ? (
        <div className="bg-[#FAF7F2] border border-[#E5DEC9] py-8 px-5 text-center space-y-2.5">
          <p className="font-serif-display text-base font-bold text-[#2D4A3E]">
            Chưa có cảm nhận khớp với bộ lọc hiện tại
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2D4A3E] text-white text-xs font-semibold hover:bg-[#223930] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xem toàn bộ {stats.total} cảm nhận</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map(({ review, matchReason }) => {
            const catMeta = getCategoryMeta(review.category);
            const storeReply = getStoreReplyForReview(review);
            const productLinks = resolveReviewProductLinks(review.product, allProducts);
            const isExpanded = Boolean(expandedIds[review.id]);
            const isLongComment = review.comment.length > 210;

            return (
              <article
                key={review.id}
                className="bg-white border border-[var(--border-subtle)] hover:border-[#2D4A3E]/35 transition-colors p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  {/* Compact Author + Date Row */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 shrink-0 flex items-center justify-center text-[11px] font-bold tracking-wide ${catMeta.avatarBg}`}
                        aria-hidden="true"
                      >
                        {getCustomerInitials(review.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#2D4A3E] truncate leading-snug">
                          {review.name}
                          <span className="font-normal text-[11px] text-[#7A7468]">
                            {' '}
                            · {review.age}t
                          </span>
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-[#6E685D] truncate">
                          <MapPin className="w-3 h-3 shrink-0 text-[#B8863B]" />
                          <span className="truncate">{review.location}</span>
                        </p>
                      </div>
                    </div>

                    <time
                      dateTime={review.date}
                      className="shrink-0 text-[11px] font-medium text-[#7A7468] tabular-nums pt-0.5"
                    >
                      {formatReviewDate(review.date)}
                    </time>
                  </div>

                  {/* Slim Rating + Verified + Relevance or Category Strip */}
                  <div className="flex items-center justify-between gap-2 text-[11px] pb-2 border-b border-[#F2ECE0]">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div
                        className="flex items-center gap-0.5 text-[#D9822B]"
                        aria-label={`${review.rating} trên 5 sao`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3 h-3 ${
                              idx < review.rating ? 'fill-current' : 'text-[#DFD8C8]'
                            }`}
                          />
                        ))}
                      </div>
                      {review.verified && (
                        <span className="inline-flex items-center gap-0.5 text-[#1F6E4A] font-medium">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Đã mua</span>
                        </span>
                      )}
                    </div>

                    {matchReason ? (
                      <span className="font-semibold text-[#9A6B21] truncate text-right">
                        {matchReason}
                      </span>
                    ) : (
                      <span className={`font-semibold truncate ${catMeta.accentText}`}>
                        {catMeta.shortLabel}
                      </span>
                    )}
                  </div>

                  {/* Clamped / Expandable Review Text */}
                  <div>
                    <p
                      className={`text-[13px] text-[#2C2A26] leading-[1.6] ${
                        !isExpanded ? 'line-clamp-4' : ''
                      }`}
                    >
                      “{review.comment}”
                    </p>
                    {isLongComment && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(review)}
                        className="mt-1 text-[11px] font-semibold text-[#B8863B] hover:text-[#2D4A3E] transition-colors cursor-pointer"
                      >
                        {isExpanded ? 'Thu gọn' : 'Đọc tiếp'}
                      </button>
                    )}
                  </div>

                  {/* Compact Official Store Reply for Constructive Reviews */}
                  {storeReply && (
                    <div className="bg-[#FAF7F2] border-l-2 border-[#B8863B] px-2.5 py-2 text-[11.5px] leading-relaxed">
                      <p className="font-semibold text-[#2D4A3E] flex items-center justify-between gap-2">
                        <span>Phúc Thọ phản hồi</span>
                        {review.reply_date && (
                          <span className="text-[10px] font-normal text-[#7D766A] tabular-nums">
                            {formatReviewDate(review.reply_date)}
                          </span>
                        )}
                      </p>
                      <p className={`text-[#554F45] mt-0.5 ${!isExpanded ? 'line-clamp-2' : ''}`}>
                        {storeReply}
                      </p>
                    </div>
                  )}
                </div>

                {/* Sleek Single-Line Product Links Footer */}
                <div className="pt-2.5 border-t border-[#F2ECE0] flex flex-wrap items-center gap-1.5">
                  {productLinks.map((item, idx) => (
                    <a
                      key={`${review.id}-${idx}`}
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        if (item.handle) {
                          trackProductInteraction(item.handle, 4, item.label);
                        }
                        onNavigate(item.href);
                      }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#2D4A3E] bg-[#FAF7F2] hover:bg-[#2D4A3E] hover:text-white border border-[#E5DEC9] px-2 py-0.5 transition-colors max-w-full"
                    >
                      <span className="truncate">{item.label}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0 opacity-70" />
                    </a>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Minimal Footer: Count + Quick "+6" + Compact Pagination */}
      {totalFiltered > 0 && (
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#EAE3D2]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B655B]">
            <span>
              Hiển thị{' '}
              <strong className="text-[#2D4A3E]">
                {startIndex}–{endIndex}
              </strong>{' '}
              / <strong className="text-[#2D4A3E]">{totalFiltered}</strong> cảm nhận
            </span>

            {safePage === 1 && endIndex < totalFiltered && (
              <button
                type="button"
                onClick={() => setPageSize((prev) => Math.min(prev + 6, 36))}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF7F2] hover:bg-[#EFE8D8] border border-[#DDD5C4] text-[#2D4A3E] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Xem thêm 6</span>
              </button>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B8863B] hover:text-[#2D4A3E] underline underline-offset-2 cursor-pointer"
              >
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Phân trang cảm nhận khách hàng"
              className="flex items-center gap-1 flex-wrap justify-center"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Trang trước"
                className="h-7 px-2 inline-flex items-center text-xs font-semibold border border-[#DDD5C4] bg-white text-[#2D4A3E] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {pageNumbers.map((entry, idx) =>
                entry === 'ellipsis' ? (
                  <span key={`el-${idx}`} className="px-1.5 text-xs text-[#857E72]">
                    …
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    aria-current={entry === safePage ? 'page' : undefined}
                    onClick={() => setCurrentPage(entry)}
                    className={`min-w-[28px] h-7 px-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      entry === safePage
                        ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                        : 'bg-white text-[#3D3932] border-[#DDD5C4] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    {entry}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Trang sau"
                className="h-7 px-2 inline-flex items-center text-xs font-semibold border border-[#DDD5C4] bg-white text-[#2D4A3E] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </nav>
          )}
        </div>
      )}

      {/* Interactive Modal: Gửi Cảm Nhận Bữa Cơm Lành */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-review-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="bg-white border border-[#DED6C4] w-full max-w-xl my-auto shadow-2xl overflow-hidden">
            <div className="bg-[#2D4A3E] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#E6C78A] font-semibold">
                  Ăn Lành · Hưởng Phúc · Sống Thọ
                </p>
                <h3
                  id="submit-review-modal-title"
                  className="font-serif-display text-lg sm:text-xl font-bold mt-0.5"
                >
                  Gửi Cảm Nhận Bữa Cơm Lành
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Đóng hộp thoại gửi cảm nhận"
                className="p-1.5 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="p-5 sm:p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] px-3.5 py-2.5 text-xs font-medium"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                    Họ tên / Xưng hô *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: Chị Nguyễn Minh Thu / Bác Trần Văn An"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                    Độ tuổi
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={formAge}
                    onChange={(e) => setFormAge(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                    Tỉnh / Thành phố *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="VD: Quận 7, TP.HCM hoặc Berlin"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                    Quốc gia
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    placeholder="Việt Nam, Đức, Thụy Sĩ, Úc..."
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                    Sản phẩm đã sử dụng
                  </label>
                  <select
                    value={formProduct}
                    onChange={(e) => setFormProduct(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E]"
                  >
                    {REVIEW_SUBMISSION_PRODUCTS.map((prod) => (
                      <option key={prod} value={prod}>
                        {prod}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                    Nhóm trải nghiệm
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as CustomerReviewCategory)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E]"
                  >
                    {REVIEW_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D4A3E] mb-1.5">
                  Mức độ hài lòng
                </label>
                <div className="flex items-center gap-3">
                  {([5, 4] as const).map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setFormRating(starVal)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                        formRating === starVal
                          ? 'bg-[#FAF7F2] border-[#B8863B] text-[#2D4A3E]'
                          : 'bg-white border-[#E4DDD0] text-[#7A7468]'
                      }`}
                    >
                      <span className="flex items-center text-[#D9822B]">
                        {Array.from({ length: starVal }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </span>
                      <span>{starVal === 5 ? '5 sao — Rất hài lòng' : '4 sao — Hài lòng & góp ý'}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D4A3E] mb-1">
                  Chia sẻ cảm nhận thực tế hoặc góp ý cho Phúc Thọ *
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={1200}
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm nấu nướng, sức khỏe gia đình, đóng gói giao hàng hoặc góp ý cải thiện sản phẩm..."
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF7F2] border border-[#DDD5C4] focus:outline-none focus:border-[#2D4A3E] leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFEADF]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#5E584E] hover:text-[#2D4A3E] border border-[#DDD5C4] cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#2D4A3E] hover:bg-[#223930] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Gửi cảm nhận ngay</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
