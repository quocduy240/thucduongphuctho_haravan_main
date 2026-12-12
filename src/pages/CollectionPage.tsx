import React, { useState, useMemo, useEffect } from 'react';
import {
  SlidersHorizontal,
  X,
  RotateCcw,
  Clock,
  BookOpen,
  ShoppingCart,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import type { Collection, Product } from '../types/commerce';
import {
  cleanNavCollections,
  formatVND,
  formatProductTitle,
  getDynamicFiltersForCollection,
  type PriceRangeKey,
  type SortOptionKey,
} from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { HEALTH_ARTICLE_META } from '../data/healthArticlesMeta';
import {
  V2_HEALTH_GOALS,
  V2_HEALTH_GOAL_BY_SLUG,
  V2_DIET_TAGS,
  getHealthGoalStats,
  filterProductsV2,
  type HealthGoalSlug,
  type DietTagSlug,
} from '../data/v2Catalog';
import { ProductCard } from '../components/ProductCard';

interface CollectionPageProps {
  collectionHandle: string;
  searchQueryParam?: string;
  goalParam?: string;
  dietParam?: string;
  maxPrepParam?: string;
  needParam?: string;
  collections: Collection[];
  allProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
}

const PRICE_RANGES: { key: PriceRangeKey; label: string }[] = [
  { key: 'UNDER_100K', label: 'Dưới 100.000₫' },
  { key: '100K_300K', label: '100.000₫ – 300.000₫' },
  { key: '300K_500K', label: '300.000₫ – 500.000₫' },
  { key: 'OVER_500K', label: 'Trên 500.000₫' },
];

const PREP_TIME_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Mọi thời gian chế biến' },
  { value: 3, label: 'Siêu nhanh ≤ 3 phút' },
  { value: 15, label: 'Nhanh gọn ≤ 15 phút' },
];

const SORT_OPTIONS: { key: SortOptionKey; label: string }[] = [
  { key: 'featured', label: 'Phù hợp nhất (Ưu tiên mục tiêu)' },
  { key: 'best-selling', label: 'Bán chạy nhất' },
  { key: 'price-asc', label: 'Giá: Tăng dần' },
  { key: 'price-desc', label: 'Giá: Giảm dần' },
  { key: 'title-asc', label: 'Tên: A – Z' },
];

// Graceful mapping from legacy ?need= links to v2 health_goal slugs
const LEGACY_NEED_TO_GOAL: Record<string, HealthGoalSlug> = {
  'nguoi-moi': 'bua-sang-nhanh-3-phut',
  'duong-huyet-tim-mach': 'kiem-soat-duong-huyet',
  'thanh-loc-duong-sinh': 'thanh-loc-duong-sinh',
  'gia-vi-tu-nhien': 'bep-sach-khong-phu-gia',
};

function matchesPriceRange(price: number, range: PriceRangeKey): boolean {
  if (range === 'UNDER_100K') return price < 100000;
  if (range === '100K_300K') return price >= 100000 && price <= 300000;
  if (range === '300K_500K') return price > 300000 && price <= 500000;
  return price > 500000;
}

export const CollectionPage: React.FC<CollectionPageProps> = ({
  collectionHandle,
  searchQueryParam = '',
  goalParam = '',
  dietParam = '',
  maxPrepParam = '',
  needParam = '',
  collections,
  allProducts,
  onNavigate,
  onRequestAddToCart,
  onBatchAddToCart,
}) => {
  const resolveInitialGoal = (): HealthGoalSlug | '' => {
    if (goalParam && V2_HEALTH_GOAL_BY_SLUG.has(goalParam as HealthGoalSlug)) {
      return goalParam as HealthGoalSlug;
    }
    if (needParam && LEGACY_NEED_TO_GOAL[needParam]) {
      return LEGACY_NEED_TO_GOAL[needParam];
    }
    return '';
  };

  const [selectedGoal, setSelectedGoal] = useState<HealthGoalSlug | ''>(resolveInitialGoal);
  const [selectedDiet, setSelectedDiet] = useState<DietTagSlug | ''>(
    () => (V2_DIET_TAGS.some((t) => t.slug === dietParam) ? (dietParam as DietTagSlug) : '')
  );
  const [maxPrepMinutes, setMaxPrepMinutes] = useState<number | null>(() => {
    const parsed = Number(maxPrepParam);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });
  const [selectedPrices, setSelectedPrices] = useState<PriceRangeKey[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const [selectedWeight, setSelectedWeight] = useState<string>('');
  const [sortOption, setSortOption] = useState<SortOptionKey>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [descExpanded, setDescExpanded] = useState(false);

  // Sync filters whenever route or query params change
  useEffect(() => {
    setSelectedGoal(resolveInitialGoal());
    setSelectedDiet(
      V2_DIET_TAGS.some((t) => t.slug === dietParam) ? (dietParam as DietTagSlug) : ''
    );
    const parsedPrep = Number(maxPrepParam);
    setMaxPrepMinutes(Number.isFinite(parsedPrep) && parsedPrep > 0 ? parsedPrep : null);
    setSelectedPrices([]);
    setSelectedVendor('');
    setSelectedWeight('');
    setDescExpanded(false);
  }, [collectionHandle, goalParam, dietParam, maxPrepParam, needParam]);

  // Reset pagination whenever filters, sort, or route change
  useEffect(() => {
    setVisibleCount(12);
  }, [
    collectionHandle,
    searchQueryParam,
    selectedGoal,
    selectedDiet,
    maxPrepMinutes,
    selectedPrices,
    selectedVendor,
    selectedWeight,
    sortOption,
  ]);

  const activeCollection = collections.find((c) => c.handle === collectionHandle) || null;
  const activeGoalDef = selectedGoal ? V2_HEALTH_GOAL_BY_SLUG.get(selectedGoal) || null : null;
  const sidebarCollections = useMemo(() => cleanNavCollections(collections), [collections]);
  const healthGoalStats = useMemo(() => getHealthGoalStats(allProducts), [allProducts]);

  // Dynamic facets honoring Admin Collection allowed_filters_json
  const dynamicFacets = useMemo(
    () => getDynamicFiltersForCollection(allProducts, collectionHandle, activeCollection),
    [allProducts, collectionHandle, activeCollection]
  );
  const allowedFilterSet = useMemo(() => {
    if (!activeCollection?.allowed_filters_json) {
      return new Set(['vendor', 'price', 'weight', 'flavor']);
    }
    try {
      const arr = JSON.parse(activeCollection.allowed_filters_json);
      if (Array.isArray(arr) && arr.length > 0) return new Set<string>(arr);
    } catch {
      // fallback
    }
    return new Set(['vendor', 'price', 'weight', 'flavor']);
  }, [activeCollection]);

  // Step 1.2: Connect each Health Goal to a curated Landing Hub (flagship guide + 30-day combo)
  const goalLandingHub = useMemo(() => {
    if (!selectedGoal) return null;
    const goalToArticleId: Record<HealthGoalSlug, number> = {
      'kiem-soat-duong-huyet': 6,
      'thanh-loc-duong-sinh': 7,
      'ho-tro-tieu-hoa': 9,
      'bua-sang-nhanh-3-phut': 19,
      'thuan-chay-dam-thuc-vat': 16,
      'bep-sach-khong-phu-gia': 4,
    };
    const article =
      HEALTH_ARTICLE_META.find((a) => a.id === goalToArticleId[selectedGoal]) ||
      HEALTH_ARTICLE_META[0];
    const byHandle = new Map(allProducts.map((p) => [p.handle.toLowerCase(), p]));
    const comboProducts = article.combo_product_handles
      .map((h) => byHandle.get(h.toLowerCase()))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 3);
    const originalTotal = comboProducts.reduce((sum, p) => sum + (p.variants[0]?.price || 0), 0);
    const discountedTotal =
      comboProducts.length >= 2 ? Math.round(originalTotal * 0.92) : originalTotal;
    return {
      article,
      comboProducts,
      originalTotal,
      discountedTotal,
      savings: Math.max(0, originalTotal - discountedTotal),
    };
  }, [selectedGoal, allProducts]);

  // Core v2 filtering — prioritizes health_goal (is_primary DESC) + diet_tags + max_prep
  const filteredProducts = useMemo(() => {
    const base = filterProductsV2(allProducts, {
      goal: selectedGoal || undefined,
      diet: selectedDiet || undefined,
      maxPrep: maxPrepMinutes,
      q: searchQueryParam || undefined,
      collection: collectionHandle,
    });

    const facetFiltered = base.filter((p) => {
      if (selectedPrices.length > 0) {
        const price = p.variants[0]?.price || 0;
        if (!selectedPrices.some((r) => matchesPriceRange(price, r))) return false;
      }
      if (selectedVendor && p.vendor !== selectedVendor) return false;
      if (selectedWeight && !p.variants.some((v) => v.title === selectedWeight)) return false;
      return true;
    });

    if (sortOption === 'featured') {
      return facetFiltered;
    }

    const sorted = [...facetFiltered];
    sorted.sort((a, b) => {
      const pa = a.variants[0]?.price || 0;
      const pb = b.variants[0]?.price || 0;
      if (sortOption === 'best-selling') return b.is_best_seller - a.is_best_seller;
      if (sortOption === 'price-asc') return pa - pb;
      if (sortOption === 'price-desc') return pb - pa;
      if (sortOption === 'title-asc') return a.title.localeCompare(b.title, 'vi');
      return 0;
    });
    return sorted;
  }, [
    allProducts,
    selectedGoal,
    selectedDiet,
    maxPrepMinutes,
    searchQueryParam,
    collectionHandle,
    selectedPrices,
    selectedVendor,
    selectedWeight,
    sortOption,
  ]);

  const togglePrice = (range: PriceRangeKey) => {
    setSelectedPrices((prev) =>
      prev.includes(range) ? prev.filter((r) => r !== range) : [...prev, range]
    );
  };

  const resetAllFilters = () => {
    setSelectedGoal('');
    setSelectedDiet('');
    setMaxPrepMinutes(null);
    setSelectedPrices([]);
    setSelectedVendor('');
    setSelectedWeight('');
    setSortOption('featured');
    if (goalParam || dietParam || maxPrepParam || needParam) {
      onNavigate(`/collections/${collectionHandle || 'all'}`);
    }
  };

  const hasActiveFilters =
    Boolean(selectedGoal) ||
    Boolean(selectedDiet) ||
    Boolean(selectedVendor) ||
    Boolean(selectedWeight) ||
    maxPrepMinutes !== null ||
    selectedPrices.length > 0;

  const activeDrawerFilterCount =
    (selectedDiet ? 1 : 0) +
    (selectedVendor ? 1 : 0) +
    (selectedWeight ? 1 : 0) +
    (maxPrepMinutes !== null ? 1 : 0) +
    selectedPrices.length +
    (sortOption !== 'featured' ? 1 : 0);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  const pageTitle = searchQueryParam
    ? `Kết quả tìm kiếm: “${searchQueryParam}”`
    : activeGoalDef
      ? activeGoalDef.name
      : collectionHandle === 'combo-lieu-trinh'
        ? 'Combo Liệu Trình & Ưu Đãi Tiết Kiệm'
        : activeCollection
          ? activeCollection.title.replace(/\s+/g, ' ').trim()
          : 'Tất Cả Sản Phẩm Thực Dưỡng';

  const pageDescription = activeGoalDef
    ? `${activeGoalDef.description} (Chu kỳ bổ sung khuyến nghị: ${activeGoalDef.reorder_cycle_days} ngày).`
    : activeCollection?.description?.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() ||
      'Lọc sản phẩm trực tiếp theo Mục tiêu sức khỏe, Nhãn chế độ ăn (Không đường, Nảy mầm, Thuần chay) và thời gian chế biến.';

  const renderFilterSidebar = () => (
    <div className="space-y-5">
      {/* 1. Primary Filter: 6 Health Goals */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Mục tiêu sức khỏe (Ưu tiên)
        </div>
        <div className="p-2.5 space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedGoal('');
              setMobileFilterOpen(false);
            }}
            className={`w-full px-3 py-2.5 text-left text-[13.5px] flex items-center justify-between transition-colors cursor-pointer ${
              !selectedGoal
                ? 'bg-[var(--color-primary)] text-white font-semibold'
                : 'text-[var(--text-main)] hover:bg-[var(--bg-page)]'
            }`}
          >
            <span>Tất cả mục tiêu</span>
            <span className="text-xs opacity-80 tabular-nums">{allProducts.length}</span>
          </button>
          {healthGoalStats.map((g) => {
            const active = selectedGoal === g.slug;
            return (
              <button
                key={g.slug}
                type="button"
                onClick={() => {
                  setSelectedGoal(active ? '' : g.slug);
                  setMobileFilterOpen(false);
                }}
                className={`w-full px-3 py-2.5 text-left text-[13.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] text-white font-semibold'
                    : 'text-[var(--text-main)] hover:bg-[var(--bg-page)]'
                }`}
              >
                <span className="leading-snug">{g.shortName}</span>
                <span className="text-xs opacity-80 tabular-nums shrink-0">
                  {g.active_sku_count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Diet Tags Filter (Không đường, Nảy mầm, Thuần chay, Ăn liền 3 phút...) */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Nhãn chế độ ăn
        </div>
        <div className="p-3.5 flex flex-wrap gap-2">
          {V2_DIET_TAGS.map((tag) => {
            const active = selectedDiet === tag.slug;
            return (
              <button
                key={tag.slug}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDiet(active ? '' : tag.slug)}
                className={`px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                    : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Prep Time Filter */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          <span>Thời gian chế biến</span>
        </div>
        <div className="p-3 space-y-1.5">
          {PREP_TIME_OPTIONS.map((opt) => {
            const active = maxPrepMinutes === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setMaxPrepMinutes(opt.value)}
                className={`w-full px-3 py-2 text-left text-[13px] border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] border-[var(--color-primary)] font-bold text-[var(--color-primary)]'
                    : 'bg-white border-transparent text-[var(--text-main)] hover:bg-[var(--bg-page)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Vendor & Weight Facets configured by Admin allowed_filters_json */}
      {allowedFilterSet.has('vendor') && dynamicFacets.availableVendors.length > 1 && (
        <div className="border border-[var(--border-subtle)] bg-white">
          <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Thương hiệu
          </div>
          <div className="p-3 flex flex-wrap gap-1.5">
            {dynamicFacets.availableVendors.map((v: string) => {
              const active = selectedVendor === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedVendor(active ? '' : v)}
                  className={`px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)]'
                  }`}
                >
                  {v}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {allowedFilterSet.has('weight') && dynamicFacets.availableWeights.length > 1 && (
        <div className="border border-[var(--border-subtle)] bg-white">
          <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Quy cách / Khối lượng
          </div>
          <div className="p-3 flex flex-wrap gap-1.5">
            {dynamicFacets.availableWeights.slice(0, 8).map((w: string) => {
              const active = selectedWeight === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setSelectedWeight(active ? '' : w)}
                  className={`px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)]'
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Mức giá */}
      {allowedFilterSet.has('price') && (
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Mức giá
        </div>
        <div className="p-4 space-y-2.5">
          {PRICE_RANGES.map((pr) => (
            <label
              key={pr.key}
              className="flex items-center gap-2.5 text-[13.5px] text-[var(--text-main)] cursor-pointer hover:text-[var(--color-primary)]"
            >
              <input
                type="checkbox"
                checked={selectedPrices.includes(pr.key)}
                onChange={() => togglePrice(pr.key)}
                className="w-4 h-4 accent-[var(--color-primary)] cursor-pointer"
              />
              <span>{pr.label}</span>
            </label>
          ))}
        </div>
      </div>
      )}

      {/* 5. Nhóm sản phẩm truyền thống (Phụ) */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Nhóm nguyên liệu
        </div>
        <ul className="divide-y divide-[var(--border-subtle)]/60 text-[13px]">
          <li>
            <button
              type="button"
              onClick={() => {
                setMobileFilterOpen(false);
                onNavigate('/collections/all');
              }}
              className={`w-full px-4 py-2.5 text-left transition-colors cursor-pointer ${
                collectionHandle === 'all'
                  ? 'font-bold text-[var(--color-primary)] bg-[var(--bg-surface)]'
                  : 'text-[var(--text-main)] hover:text-[var(--color-primary)]'
              }`}
            >
              Tất cả nhóm nguyên liệu
            </button>
          </li>
          {sidebarCollections.map((col) => (
            <li key={col.id}>
              <button
                type="button"
                onClick={() => {
                  setMobileFilterOpen(false);
                  onNavigate(`/collections/${col.handle}`);
                }}
                className={`w-full px-4 py-2.5 text-left transition-colors cursor-pointer ${
                  collectionHandle === col.handle
                    ? 'font-bold text-[var(--color-primary)] bg-[var(--bg-surface)]'
                    : 'text-[var(--text-main)] hover:text-[var(--color-primary)]'
                }`}
              >
                {col.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full min-h-[42px] py-2.5 border border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Xóa tất cả bộ lọc</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="w-full bg-[var(--bg-page)] pb-14 pt-themed">
      {/* Breadcrumb Bar */}
      <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] py-3">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2 flex-wrap">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[var(--text-muted)] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[var(--text-muted)]/60">/</span>
          <a
            href="/collections/all"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/collections/all');
            }}
            className="text-[var(--text-muted)] hover:text-[var(--color-primary)]"
          >
            Sản phẩm
          </a>
          <span className="text-[var(--text-muted)]/60">/</span>
          <span className="text-[var(--color-primary)] font-semibold">{pageTitle}</span>
        </div>
      </div>

      {/* Collection Header + Priority Health-Goal & Diet Quick-Filter Bar */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-5 sm:pt-7 pb-4 sm:pb-6 border-b border-[var(--border-subtle)] space-y-4 sm:space-y-5">
        <div className="max-w-3xl space-y-1.5 sm:space-y-2">
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)] leading-snug">
            {pageTitle}
          </h1>
          <p
            className={`text-[14.5px] text-[var(--text-muted)] leading-relaxed ${
              descExpanded ? '' : 'line-clamp-1 sm:line-clamp-none'
            }`}
          >
            {pageDescription}
          </p>
          <button
            type="button"
            onClick={() => setDescExpanded((prev) => !prev)}
            className="sm:hidden text-xs font-semibold text-[var(--color-primary)] underline underline-offset-2 cursor-pointer"
          >
            {descExpanded ? 'Thu gọn' : 'Xem thêm'}
          </button>
        </div>

        {/* Step 1.2: Health Goal Landing Hub (Flagship Guide + 30-day Combo) */}
        {goalLandingHub && activeGoalDef && (
          <section
            aria-label="Lộ trình và bài viết chuyên sâu theo mục tiêu"
            className="bg-[#FAF7F2] border border-[#C89B3C]/60 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
          >
            {/* Left: Flagship Scientific Guide */}
            <div className="lg:col-span-7 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <a
                href={`/cam-nang-suc-khoe/${goalLandingHub.article.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/cam-nang-suc-khoe/${goalLandingHub.article.slug}`);
                }}
                className="w-full sm:w-44 aspect-[16/10] shrink-0 overflow-hidden border border-[#E5DEC9] bg-white block"
              >
                <img
                  src={goalLandingHub.article.cover_image_url}
                  alt={goalLandingHub.article.cover_image_alt}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </a>
              <div className="space-y-1.5 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8863B] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Lộ trình &amp; Bài viết chuyên sâu</span>
                </p>
                <h2 className="font-editorial text-base sm:text-lg font-bold text-[#2D4A3E] leading-snug">
                  <a
                    href={`/cam-nang-suc-khoe/${goalLandingHub.article.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cam-nang-suc-khoe/${goalLandingHub.article.slug}`);
                    }}
                    className="hover:underline"
                  >
                    {goalLandingHub.article.title}
                  </a>
                </h2>
                <p className="text-xs sm:text-[13px] text-[#4B5563] leading-relaxed line-clamp-2">
                  {goalLandingHub.article.meta_description}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(`/cam-nang-suc-khoe/${goalLandingHub.article.slug}`)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2D4A3E] hover:text-[#B8863B] pt-0.5 cursor-pointer"
                >
                  <span>Xem thực đơn &amp; hướng dẫn chi tiết</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right: 30-Day Combo Quick Action */}
            {goalLandingHub.comboProducts.length > 0 && (
              <div className="lg:col-span-5 bg-white border border-[#E5DEC9] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#2D4A3E] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B8863B]" />
                    <span>{goalLandingHub.article.combo_title}</span>
                  </p>
                  {goalLandingHub.savings > 0 && (
                    <span className="text-[10.5px] font-bold px-2 py-0.5 bg-[#FEF3C7] text-[#92400E]">
                      COMBO8 -8%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center -space-x-1 shrink-0">
                    {goalLandingHub.comboProducts.map((p) => (
                      <img
                        key={p.id}
                        src={resolveProductImageSrc(p.images[0])}
                        alt={formatProductTitle(p.title)}
                        className="w-9 h-9 object-contain bg-white border border-[#E5DEC9] p-0.5"
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-bold text-[var(--color-accent)] tabular-nums">
                      {formatVND(goalLandingHub.discountedTotal)}{' '}
                      {goalLandingHub.savings > 0 && (
                        <span className="text-[11px] font-normal text-[#6B7280] line-through">
                          {formatVND(goalLandingHub.originalTotal)}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#52605A] truncate">
                      {goalLandingHub.comboProducts.map((p) => formatProductTitle(p.title)).join(' + ')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onBatchAddToCart(
                      goalLandingHub.comboProducts.map((p) => ({ product: p, quantity: 1 })),
                      goalLandingHub.comboProducts.length >= 2
                    )
                  }
                  className="w-full min-h-[40px] px-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>
                    + Thêm Combo ({goalLandingHub.comboProducts.length} món · Giảm 8%)
                  </span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Desktop Health Goals + Diet Tag Quick Bar (hidden on mobile; mobile uses sticky compact bar below) */}
        <div className="hidden lg:block space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedGoal('')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer ${
                !selectedGoal
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                  : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)]'
              }`}
            >
              Tất cả ({allProducts.length})
            </button>
            {V2_HEALTH_GOALS.map((goal) => {
              const active = selectedGoal === goal.slug;
              return (
                <button
                  key={goal.slug}
                  type="button"
                  onClick={() => setSelectedGoal(active ? '' : goal.slug)}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {goal.shortName}
                </button>
              );
            })}
          </div>

          {/* Diet Tag Segmented Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-[var(--text-muted)] mr-1">
              Chế độ ăn:
            </span>
            {V2_DIET_TAGS.slice(0, 4).map((tag) => {
              const active = selectedDiet === tag.slug;
              return (
                <button
                  key={tag.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDiet(active ? '' : tag.slug)}
                  className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-accent)] border-[var(--color-accent)] text-white'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)]'
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="ml-auto text-xs font-semibold text-[var(--color-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky 1-Row Goal Chips + Filter & Sort Drawer Trigger (<1024px) */}
      <div className="lg:hidden sticky top-0 z-30 bg-[var(--bg-page)]/95 backdrop-blur border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-3 py-2 flex items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap flex-1 min-w-0 py-0.5">
            <button
              type="button"
              onClick={() => setSelectedGoal('')}
              className={`tap-44 px-3 text-[13px] font-semibold border shrink-0 transition-colors cursor-pointer ${
                !selectedGoal
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                  : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)]'
              }`}
            >
              Tất cả
            </button>
            {V2_HEALTH_GOALS.map((goal) => {
              const active = selectedGoal === goal.slug;
              return (
                <button
                  key={goal.slug}
                  type="button"
                  onClick={() => setSelectedGoal(active ? '' : goal.slug)}
                  className={`tap-44 px-3 text-[13px] font-semibold border shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  {goal.shortName}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="tap-44 px-3 border border-[var(--color-primary)] bg-white text-[13px] font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Lọc &amp; sắp xếp</span>
            {activeDrawerFilterCount > 0 && (
              <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-[var(--color-accent)] text-white text-[13px] font-bold inline-flex items-center justify-center tabular-nums">
                {activeDrawerFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">{renderFilterSidebar()}</aside>

          {/* Main Product Listing */}
          <div className="lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3">
                <p className="text-[13px] sm:text-sm text-[var(--text-muted)] tabular-nums">
                  Đang xem{' '}
                  <strong className="text-[var(--color-primary)]">
                    {visibleProducts.length}/{filteredProducts.length}
                  </strong>{' '}
                  sản phẩm phù hợp
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="lg:hidden text-[13px] font-semibold text-[var(--color-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>

              <div className="hidden lg:flex items-center gap-2.5">
                <label
                  htmlFor="collection-sort"
                  className="text-[13px] font-medium text-[var(--text-muted)]"
                >
                  Sắp xếp:
                </label>
                <select
                  id="collection-sort"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as SortOptionKey)}
                  className="h-9 px-3 text-[13px] font-medium border border-[var(--border-subtle)] bg-white text-[var(--text-main)] focus:outline-none focus:border-[var(--color-primary)] cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 px-4">
                <p className="font-serif-display text-lg font-bold text-[var(--color-primary)]">
                  Chưa tìm thấy sản phẩm khớp tất cả tiêu chí lọc
                </p>
                <p className="text-sm text-[var(--text-muted)]">
                  Bạn có thể đặt lại bộ lọc hoặc gọi Hotline 0767.518.592 để Phúc Thọ tư vấn món đúng thể trạng.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="min-h-[44px] px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-[13px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  Xóa bộ lọc &amp; Xem lại
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onNavigate={onNavigate}
                      onQuickAdd={(p) => onRequestAddToCart(p, 1, p.variants[0]?.id)}
                    />
                  ))}
                </div>

                {/* Load-more Pagination */}
                <div className="mt-8 flex flex-col items-center gap-3">
                  <p className="text-[13px] sm:text-sm text-[var(--text-muted)] tabular-nums">
                    Đang xem{' '}
                    <strong className="text-[var(--color-primary)]">
                      {visibleProducts.length}/{filteredProducts.length}
                    </strong>{' '}
                    sản phẩm
                  </p>
                  {visibleCount < filteredProducts.length && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 12)}
                      className="tap-44 px-6 py-2.5 bg-white hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white border border-[var(--color-primary)] text-[13px] sm:text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Xem thêm 12 sản phẩm
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Full Collection Description at Bottom for SEO & Reader Context */}
            <div className="mt-10 pt-6 border-t border-[var(--border-subtle)] space-y-1.5">
              <h2 className="font-serif-display text-base font-bold text-[var(--color-primary)]">
                Về danh mục {pageTitle}
              </h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">{pageDescription}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter & Sort Drawer (<1024px) */}
      {mobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lọc và sắp xếp sản phẩm"
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end"
        >
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative bg-white rounded-t-2xl max-h-[82vh] flex flex-col overflow-hidden shadow-2xl border-t border-[var(--border-subtle)]">
            <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
              <span className="font-serif-display text-base font-bold text-[var(--color-primary)]">
                Lọc &amp; sắp xếp
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="tap-44 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                aria-label="Đóng bộ lọc"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-5 flex-1">
              {/* Sort Options inside Mobile Drawer */}
              <div className="border border-[var(--border-subtle)] bg-white">
                <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  Sắp xếp theo
                </div>
                <div className="p-2.5 space-y-1">
                  {SORT_OPTIONS.map((opt) => {
                    const active = sortOption === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSortOption(opt.key)}
                        className={`tap-44 w-full px-3 text-left text-[13.5px] flex items-center justify-between border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-surface)] border-[var(--color-primary)] font-bold text-[var(--color-primary)]'
                            : 'bg-white border-transparent text-[var(--text-main)] hover:bg-[var(--bg-page)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <span className="text-xs">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {renderFilterSidebar()}
            </div>

            <div className="p-3 bg-white border-t border-[var(--border-subtle)] flex items-center gap-2.5 shrink-0">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="tap-44 px-4 border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-main)] cursor-pointer"
                >
                  Đặt lại
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="tap-44 flex-1 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Xem {filteredProducts.length} sản phẩm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
