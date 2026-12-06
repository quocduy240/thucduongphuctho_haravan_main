import React, { useState, useMemo, useEffect } from 'react';
import { SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import type { Collection, Product } from '../types/haravan';
import {
  filterAndSortProducts,
  getDynamicFiltersForCollection,
  cleanNavCollections,
  type PriceRangeKey,
  type SortOptionKey,
  type HealthNeedKey,
} from '../utils/commerceRules';
import { HEALTH_NEED_SOLUTIONS } from '../data/upgradeContent';
import { ProductCard } from '../components/ProductCard';

interface CollectionPageProps {
  collectionHandle: string;
  searchQueryParam?: string;
  needParam?: string;
  collections: Collection[];
  allProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
}

const PRICE_RANGES: { key: PriceRangeKey; label: string }[] = [
  { key: 'UNDER_100K', label: 'Dưới 100.000₫' },
  { key: '100K_300K', label: '100.000₫ – 300.000₫' },
  { key: '300K_500K', label: '300.000₫ – 500.000₫' },
  { key: 'OVER_500K', label: 'Trên 500.000₫' },
];

const SORT_OPTIONS: { key: SortOptionKey; label: string }[] = [
  { key: 'featured', label: 'Sản phẩm nổi bật' },
  { key: 'best-selling', label: 'Bán chạy nhất' },
  { key: 'price-asc', label: 'Giá: Tăng dần' },
  { key: 'price-desc', label: 'Giá: Giảm dần' },
  { key: 'title-asc', label: 'Tên: A – Z' },
  { key: 'title-desc', label: 'Tên: Z – A' },
  { key: 'created-desc', label: 'Mới nhất' },
];

const VALID_NEEDS = new Set<HealthNeedKey>([
  'nguoi-moi',
  'duong-huyet-tim-mach',
  'thanh-loc-duong-sinh',
  'gia-vi-tu-nhien',
]);

export const CollectionPage: React.FC<CollectionPageProps> = ({
  collectionHandle,
  searchQueryParam = '',
  needParam = '',
  collections,
  allProducts,
  onNavigate,
  onRequestAddToCart,
}) => {
  const [selectedVendors, setSelectedVendors] = useState<string[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<PriceRangeKey[]>([]);
  const [selectedWeights, setSelectedWeights] = useState<string[]>([]);
  const [selectedVolumes, setSelectedVolumes] = useState<string[]>([]);
  const [selectedNeeds, setSelectedNeeds] = useState<HealthNeedKey[]>(() =>
    VALID_NEEDS.has(needParam as HealthNeedKey) ? [needParam as HealthNeedKey] : []
  );
  const [sortOption, setSortOption] = useState<SortOptionKey>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Reset irrelevant filters cleanly whenever collectionHandle or needParam changes
  useEffect(() => {
    setSelectedVendors([]);
    setSelectedPrices([]);
    setSelectedWeights([]);
    setSelectedVolumes([]);
    if (needParam && VALID_NEEDS.has(needParam as HealthNeedKey)) {
      setSelectedNeeds([needParam as HealthNeedKey]);
    } else {
      setSelectedNeeds([]);
    }
  }, [collectionHandle, needParam]);

  const activeCollection = collections.find((c) => c.handle === collectionHandle) || null;
  const sidebarCollections = useMemo(() => cleanNavCollections(collections), [collections]);

  // Base scope of products inside the active collection (before sidebar attribute filters)
  const collectionScopedProducts = useMemo(() => {
    return filterAndSortProducts(allProducts, {
      collectionHandle,
      searchQuery: searchQueryParam,
    });
  }, [allProducts, collectionHandle, searchQueryParam]);

  // Dynamic attribute filters computed strictly from the current collection's actual products
  const dynamicFilters = useMemo(
    () => getDynamicFiltersForCollection(collectionScopedProducts, collectionHandle),
    [collectionScopedProducts, collectionHandle]
  );

  const filteredProducts = useMemo(() => {
    return filterAndSortProducts(allProducts, {
      collectionHandle,
      vendors: selectedVendors,
      priceRanges: selectedPrices,
      weights: selectedWeights,
      volumes: dynamicFilters.showVolumeFilter ? selectedVolumes : [],
      healthNeeds: selectedNeeds,
      searchQuery: searchQueryParam,
      sort: sortOption,
    });
  }, [
    allProducts,
    collectionHandle,
    selectedVendors,
    selectedPrices,
    selectedWeights,
    selectedVolumes,
    selectedNeeds,
    dynamicFilters.showVolumeFilter,
    searchQueryParam,
    sortOption,
  ]);

  const toggleItem = <T,>(list: T[], item: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const resetAllFilters = () => {
    setSelectedVendors([]);
    setSelectedPrices([]);
    setSelectedWeights([]);
    setSelectedVolumes([]);
    setSelectedNeeds([]);
    setSortOption('featured');
  };

  const hasActiveFilters =
    selectedVendors.length > 0 ||
    selectedPrices.length > 0 ||
    selectedWeights.length > 0 ||
    selectedVolumes.length > 0 ||
    selectedNeeds.length > 0;

  const pageTitle = searchQueryParam
    ? `Kết quả tìm kiếm: “${searchQueryParam}”`
    : collectionHandle === 'combo-lieu-trinh'
      ? 'Combo Liệu Trình & Ưu Đãi Tiết Kiệm'
      : collectionHandle === 'chon-theo-nhu-cau'
        ? 'Chọn Sản Phẩm Theo Nhu Cầu Sức Khỏe'
        : activeCollection
          ? activeCollection.title.replace(/\s+/g, ' ').replace(/\s+\(/g, ' (').trim()
          : 'Tất Cả Sản Phẩm Thực Dưỡng';

  const cleanDescription = activeCollection?.description
    ?.replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const renderFilterSidebar = () => (
    <div className="space-y-6">
      {/* Danh mục */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Danh mục sản phẩm
        </div>
        <ul className="divide-y divide-[#F0ECE3] text-[13px]">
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
                  : 'text-[#22252A] hover:text-[var(--color-primary)]'
              }`}
            >
              Tất cả sản phẩm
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
                    : 'text-[#22252A] hover:text-[var(--color-primary)]'
                }`}
              >
                {col.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Filter: Theo nhu cầu sức khỏe */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Nhu cầu sức khỏe
        </div>
        <div className="p-4 space-y-2.5">
          {HEALTH_NEED_SOLUTIONS.map((sol) => (
            <label
              key={sol.key}
              className="flex items-start gap-2.5 text-[13px] text-[#22252A] cursor-pointer hover:text-[var(--color-primary)]"
            >
              <input
                type="checkbox"
                checked={selectedNeeds.includes(sol.key)}
                onChange={() => toggleItem(selectedNeeds, sol.key, setSelectedNeeds)}
                className="w-4 h-4 mt-0.5 accent-[var(--color-primary)] cursor-pointer shrink-0"
              />
              <span className="leading-snug">{sol.title}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Filter: Mức giá */}
      <div className="border border-[var(--border-subtle)] bg-white">
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Mức giá
        </div>
        <div className="p-4 space-y-2.5">
          {PRICE_RANGES.map((pr) => (
            <label
              key={pr.key}
              className="flex items-center gap-2.5 text-[13px] text-[#22252A] cursor-pointer hover:text-[var(--color-primary)]"
            >
              <input
                type="checkbox"
                checked={selectedPrices.includes(pr.key)}
                onChange={() => toggleItem(selectedPrices, pr.key, setSelectedPrices)}
                className="w-4 h-4 accent-[var(--color-primary)] cursor-pointer"
              />
              <span>{pr.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Filter: Trọng lượng (Dynamic — only weights present in collection) */}
      {dynamicFilters.showWeightFilter && (
        <div className="border border-[var(--border-subtle)] bg-white">
          <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Trọng lượng
          </div>
          <div className="p-4 flex flex-wrap gap-2">
            {dynamicFilters.availableWeights.map((w) => {
              const active = selectedWeights.includes(w);
              return (
                <button
                  key={w}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleItem(selectedWeights, w, setSelectedWeights)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[#22252A] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter: Dung tích (Dynamic — hidden automatically on Gạo Sạch Hữu Cơ & dry foods!) */}
      {dynamicFilters.showVolumeFilter && (
        <div className="border border-[var(--border-subtle)] bg-white">
          <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Dung tích
          </div>
          <div className="p-4 flex flex-wrap gap-2">
            {dynamicFilters.availableVolumes.map((vol) => {
              const active = selectedVolumes.includes(vol);
              return (
                <button
                  key={vol}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleItem(selectedVolumes, vol, setSelectedVolumes)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[#22252A] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {vol}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter: Thương hiệu */}
      {dynamicFilters.availableVendors.length > 1 && (
        <div className="border border-[var(--border-subtle)] bg-white">
          <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Thương hiệu
          </div>
          <div className="p-4 space-y-2.5 max-h-[240px] overflow-y-auto">
            {dynamicFilters.availableVendors.map((vendor) => (
              <label
                key={vendor}
                className="flex items-center gap-2.5 text-[13px] text-[#22252A] cursor-pointer hover:text-[var(--color-primary)]"
              >
                <input
                  type="checkbox"
                  checked={selectedVendors.includes(vendor)}
                  onChange={() => toggleItem(selectedVendors, vendor, setSelectedVendors)}
                  className="w-4 h-4 accent-[var(--color-primary)] cursor-pointer"
                />
                <span>{vendor}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full py-2.5 border border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Xóa tất cả bộ lọc</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="w-full bg-[var(--bg-page)] pb-12 pt-themed">
      {/* Breadcrumb Bar */}
      <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] py-3">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2 flex-wrap">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <a
            href="/collections/all"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/collections/all');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Sản phẩm
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[var(--color-primary)] font-semibold">{pageTitle}</span>
        </div>
      </div>

      {/* Clean Collection Header */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 pb-6 border-b border-[#EFECE4]">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)]">
            {pageTitle}
          </h1>
          {cleanDescription && (
            <p className="text-sm text-[#5C646D] leading-relaxed">{cleanDescription}</p>
          )}
        </div>

        {/* Quick Health-Need Selector Strip when viewing all / chon-theo-nhu-cau */}
        {(collectionHandle === 'chon-theo-nhu-cau' || collectionHandle === 'all') && (
          <div className="mt-5 flex flex-wrap gap-2">
            {HEALTH_NEED_SOLUTIONS.map((sol) => {
              const active = selectedNeeds.includes(sol.key);
              return (
                <button
                  key={sol.key}
                  type="button"
                  onClick={() => toggleItem(selectedNeeds, sol.key, setSelectedNeeds)}
                  className={`px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[#22252A] hover:border-[var(--color-primary)]'
                  }`}
                >
                  {sol.title}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">{renderFilterSidebar()}</aside>

          {/* Main Product Listing */}
          <div className="lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-6 border-b border-[#EFECE4]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--color-primary)] text-xs font-semibold text-[var(--color-primary)] cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Bộ lọc</span>
                </button>
                <p className="text-xs sm:text-sm text-[#5C646D] tabular-nums">
                  Hiển thị <strong className="text-[var(--color-primary)]">{filteredProducts.length}</strong>{' '}
                  sản phẩm
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <label htmlFor="collection-sort" className="text-xs font-medium text-[#5C646D]">
                  Sắp xếp:
                </label>
                <select
                  id="collection-sort"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as SortOptionKey)}
                  className="h-9 px-3 text-xs font-medium border border-[var(--border-subtle)] bg-white text-[#22252A] focus:outline-none focus:border-[var(--color-primary)] cursor-pointer"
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
                  Chưa tìm thấy sản phẩm phù hợp với bộ lọc hiện tại
                </p>
                <p className="text-xs text-[#5C646D]">
                  Bạn có thể xóa bớt tiêu chí lọc hoặc liên hệ Phúc Thọ để được tư vấn món phù hợp.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Xóa bộ lọc &amp; Xem lại
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onNavigate={onNavigate}
                    onQuickAdd={(p) => onRequestAddToCart(p, 1, p.variants[0]?.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative w-[300px] max-w-[85vw] bg-white h-full overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <span className="font-serif-display text-sm font-bold text-[var(--color-primary)]">
                Bộ lọc sản phẩm
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 cursor-pointer"
                aria-label="Đóng bộ lọc"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilterSidebar()}
          </div>
        </div>
      )}
    </div>
  );
};
