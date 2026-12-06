import React, { useState, useMemo } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { Collection, Product } from '../types/haravan';
import {
  filterAndSortProducts,
  type PriceRangeKey,
  type SortOptionKey,
} from '../utils/commerceRules';
import { ProductCard } from '../components/ProductCard';

interface CollectionPageProps {
  collectionHandle: string;
  searchQueryParam?: string;
  collections: Collection[];
  allProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number) => void;
}

const PRICE_BRACKETS: Array<{ key: PriceRangeKey; label: string }> = [
  { key: 'UNDER_100K', label: 'Dưới 100.000₫' },
  { key: '100K_300K', label: '100.000₫ - 300.000₫' },
  { key: '300K_500K', label: '300.000₫ - 500.000₫' },
  { key: 'OVER_500K', label: 'Trên 500.000₫' },
];

const WEIGHT_TAGS = ['100gr', '200gr', '450gr', '500gr', '900gr', '1kg', '2kg'];
const VOLUME_TAGS = ['250ml', '500ml', '1000ml'];

const SORT_OPTIONS: Array<{ key: SortOptionKey; label: string }> = [
  { key: 'featured', label: 'Sản phẩm nổi bật' },
  { key: 'price-asc', label: 'Giá: Tăng dần' },
  { key: 'price-desc', label: 'Giá: Giảm dần' },
  { key: 'title-asc', label: 'Tên: A-Z' },
  { key: 'title-desc', label: 'Tên: Z-A' },
  { key: 'created-asc', label: 'Cũ nhất' },
  { key: 'created-desc', label: 'Mới nhất' },
  { key: 'best-selling', label: 'Bán chạy nhất' },
];

export const CollectionPage: React.FC<CollectionPageProps> = ({
  collectionHandle,
  searchQueryParam = '',
  collections,
  allProducts,
  onNavigate,
  onRequestAddToCart,
}) => {
  const [categoryTreeOpen, setCategoryTreeOpen] = useState(true);
  const [selectedVendors, setSelectedVendors] = useState<string[]>([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<PriceRangeKey[]>([]);
  const [selectedVolumes, setSelectedVolumes] = useState<string[]>([]);
  const [selectedWeights, setSelectedWeights] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOptionKey>('featured');
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 8;

  const activeCollection = useMemo(() => {
    const found = collections.find((c) => c.handle === collectionHandle);
    if (found) return found;
    if (collectionHandle === 'khuyen-mai' || collectionHandle === 'khuyen-mai-30-04-2026') {
      return {
        id: 99,
        title:
          collectionHandle === 'khuyen-mai-30-04-2026'
            ? 'Khuyến Mãi 30/04/2026'
            : 'Chương Trình Khuyến Mãi',
        handle: collectionHandle,
        description:
          'Ưu đãi giảm giá và quà tặng thực dưỡng đặc biệt dành cho khách hàng Phúc Thọ.',
        banner_url: collections[0]?.banner_url || '',
        parent_id: null,
        sort_order: 0,
        is_featured_banner: 0,
      };
    }
    return {
      id: 0,
      title: searchQueryParam
        ? `Kết quả tìm kiếm: "${searchQueryParam}"`
        : 'Tất Cả Sản Phẩm Thực Dưỡng',
      handle: 'all',
      description: 'Toàn bộ sản phẩm thực dưỡng sạch hữu cơ tại Cửa Hàng Phúc Thọ.',
      banner_url: collections[0]?.banner_url || '',
      parent_id: null,
      sort_order: 0,
      is_featured_banner: 0,
    };
  }, [collectionHandle, collections, searchQueryParam]);

  const availableVendors = useMemo(() => {
    const set = new Set<string>();
    allProducts.forEach((p) => {
      if (p.vendor) set.add(p.vendor);
    });
    return Array.from(set);
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    return filterAndSortProducts(allProducts, {
      collectionHandle:
        collectionHandle === 'khuyen-mai-30-04-2026' ? 'khuyen-mai' : collectionHandle,
      vendors: selectedVendors,
      priceRanges: selectedPriceRanges,
      weights: selectedWeights,
      volumes: selectedVolumes,
      searchQuery: searchQueryParam,
      sort: sortBy,
    });
  }, [
    allProducts,
    collectionHandle,
    selectedVendors,
    selectedPriceRanges,
    selectedWeights,
    selectedVolumes,
    searchQueryParam,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const toggleItem = <T extends string>(list: T[], item: T, setter: (val: T[]) => void) => {
    setCurrentPage(1);
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const resetAllFilters = () => {
    setSelectedVendors([]);
    setSelectedPriceRanges([]);
    setSelectedVolumes([]);
    setSelectedWeights([]);
    setSortBy('featured');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedVendors.length > 0 ||
    selectedPriceRanges.length > 0 ||
    selectedVolumes.length > 0 ||
    selectedWeights.length > 0;

  return (
    <div className="w-full bg-white pb-12">
      {/* Breadcrumb (#F2F2F2) */}
      <div className="w-full bg-[#F2F2F2] py-2.5 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-[13px] flex items-center gap-2 flex-wrap">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Trang chủ
          </a>
          <span className="text-[#939393]">/</span>
          <a
            href="#/collections/all"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/collections/all');
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Danh mục
          </a>
          <span className="text-[#939393]">/</span>
          <span className="text-[#939393] font-medium">{activeCollection.title}</span>
        </div>
      </div>

      {/* Category Banner */}
      {activeCollection.banner_url && (
        <div className="w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-5">
          <div className="relative h-[160px] sm:h-[210px] w-full overflow-hidden border border-[#EDEDED]">
            <img
              src={activeCollection.banner_url}
              alt={activeCollection.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent flex flex-col justify-center px-6 md:px-10 text-white">
              <p className="text-xs font-bold uppercase tracking-widest text-[#A7F3D0] mb-1">
                THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ
              </p>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold">
                {activeCollection.title}
              </h2>
              {activeCollection.description && (
                <p className="text-xs sm:text-sm text-white/90 max-w-xl mt-1.5 line-clamp-2">
                  {activeCollection.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2-Column Layout (25% Sidebar / 75% Product Grid) */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Sidebar (3 cols = 25%) */}
          <aside className="lg:col-span-3 space-y-6">
            {/* 1. Cây danh mục sản phẩm có nút đóng/mở (- / +) */}
            <div className="border border-[#E5E5E5] bg-white">
              <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#E5E5E5] flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                  DANH MỤC SẢN PHẨM
                </h2>
                <button
                  type="button"
                  onClick={() => setCategoryTreeOpen((prev) => !prev)}
                  aria-label={categoryTreeOpen ? 'Thu gọn danh mục' : 'Mở rộng danh mục'}
                  className="w-6 h-6 flex items-center justify-center text-[#1E3A5F] hover:text-[#00A63F] cursor-pointer"
                >
                  {categoryTreeOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </button>
              </div>
              {categoryTreeOpen && (
                <ul className="divide-y divide-[#EDEDED] text-[13px]">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(1);
                        onNavigate('/collections/all');
                      }}
                      className={`w-full px-4 py-2.5 text-left hover:text-[#00A63F] cursor-pointer ${
                        collectionHandle === 'all'
                          ? 'font-bold text-[#00A63F] bg-[#F8F9FA]'
                          : 'text-[#252A2B]'
                      }`}
                    >
                      Tất cả sản phẩm
                    </button>
                  </li>
                  {collections.map((col) => (
                    <li key={col.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentPage(1);
                          onNavigate(`/collections/${col.handle}`);
                        }}
                        className={`w-full px-4 py-2.5 text-left hover:text-[#00A63F] cursor-pointer ${
                          collectionHandle === col.handle
                            ? 'font-bold text-[#00A63F] bg-[#F8F9FA]'
                            : 'text-[#252A2B]'
                        }`}
                      >
                        {col.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* 2. Bộ lọc THƯƠNG HIỆU (checkbox) */}
            <div className="border border-[#E5E5E5] bg-white">
              <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#E5E5E5]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                  THƯƠNG HIỆU
                </h3>
              </div>
              <div className="p-4 space-y-2.5">
                {availableVendors.map((vendor) => (
                  <label
                    key={vendor}
                    className="flex items-center gap-2.5 text-[13px] text-[#252A2B] cursor-pointer hover:text-[#00A63F]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedVendors.includes(vendor)}
                      onChange={() => toggleItem(selectedVendors, vendor, setSelectedVendors)}
                      className="w-4 h-4 accent-[#00A63F]"
                    />
                    <span>{vendor}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 3. Bộ lọc GIÁ SẢN PHẨM (checkbox) */}
            <div className="border border-[#E5E5E5] bg-white">
              <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#E5E5E5]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                  GIÁ SẢN PHẨM
                </h3>
              </div>
              <div className="p-4 space-y-2.5">
                {PRICE_BRACKETS.map((bracket) => (
                  <label
                    key={bracket.key}
                    className="flex items-center gap-2.5 text-[13px] text-[#252A2B] cursor-pointer hover:text-[#00A63F]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes(bracket.key)}
                      onChange={() =>
                        toggleItem(selectedPriceRanges, bracket.key, setSelectedPriceRanges)
                      }
                      className="w-4 h-4 accent-[#00A63F]"
                    />
                    <span>{bracket.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 4. Bộ lọc DUNG TÍCH (checkbox) */}
            <div className="border border-[#E5E5E5] bg-white">
              <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#E5E5E5]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                  DUNG TÍCH
                </h3>
              </div>
              <div className="p-4 space-y-2.5">
                {VOLUME_TAGS.map((vol) => (
                  <label
                    key={vol}
                    className="flex items-center gap-2.5 text-[13px] text-[#252A2B] cursor-pointer hover:text-[#00A63F]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedVolumes.includes(vol)}
                      onChange={() => toggleItem(selectedVolumes, vol, setSelectedVolumes)}
                      className="w-4 h-4 accent-[#00A63F]"
                    />
                    <span>{vol}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 5. Bộ lọc KHỐI LƯỢNG (nút tag viền mảnh: 100gr, 200gr, 450gr, 500gr, 900gr, 1kg, 2kg) */}
            <div className="border border-[#E5E5E5] bg-white">
              <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#E5E5E5]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                  KHỐI LƯỢNG
                </h3>
              </div>
              <div className="p-4 flex flex-wrap gap-2">
                {WEIGHT_TAGS.map((wTag) => {
                  const active = selectedWeights.includes(wTag);
                  return (
                    <button
                      key={wTag}
                      type="button"
                      onClick={() => toggleItem(selectedWeights, wTag, setSelectedWeights)}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#00A63F] text-white border-[#00A63F]'
                          : 'bg-white text-[#252A2B] border-[#E5E5E5] hover:border-[#00A63F]'
                      }`}
                    >
                      {wTag}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="w-full py-2.5 px-4 border border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#F8F9FA] text-xs font-bold uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xóa tất cả bộ lọc</span>
              </button>
            )}
          </aside>

          {/* Right Product Area (9 cols = 75%) */}
          <div className="lg:col-span-9">
            {/* Header Bar: Category Title (Left) + Sort Dropdown (Right) */}
            <div className="pb-4 mb-6 border-b border-[#EDEDED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-[#1E3A5F]">
                  {activeCollection.title}
                </h1>
                <p className="text-xs text-[#939393] mt-0.5 tabular-nums">
                  Hiển thị {filteredProducts.length} sản phẩm
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="collection-sort" className="text-xs font-semibold text-[#1E3A5F]">
                  Sắp xếp:
                </label>
                <select
                  id="collection-sort"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOptionKey);
                    setCurrentPage(1);
                  }}
                  className="h-9 px-3 text-xs font-medium text-[#252A2B] bg-white border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Product Grid (4 columns on desktop, 2 columns on mobile) */}
            {paginatedProducts.length === 0 ? (
              <div className="py-16 px-4 text-center border border-[#EDEDED] bg-[#F8F9FA] space-y-3">
                <p className="text-base font-bold text-[#1E3A5F]">
                  Không tìm thấy sản phẩm phù hợp với bộ lọc đã chọn.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-5 py-2 bg-[#00A63F] text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Xem toàn bộ sản phẩm trong danh mục
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {paginatedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onNavigateProduct={(handle) => onNavigate(`/products/${handle}`)}
                      onRequestAddToCart={onRequestAddToCart}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => {
                          setCurrentPage(pageNum);
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        }}
                        className={`w-9 h-9 text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                          pageNum === safePage
                            ? 'bg-[#00A63F] text-white border-[#00A63F]'
                            : 'bg-white text-[#1E3A5F] border-[#E5E5E5] hover:border-[#00A63F]'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
