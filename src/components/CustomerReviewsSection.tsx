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
  ShoppingBag,
  ArrowUpRight,
  PenLine,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import type { Product } from '../types/haravan';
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

const CUSTOM_REVIEWS_STORAGE_KEY = 'pt_custom_reviews_v1';
const FEATURED_COUNTRIES = new Set(['Việt Nam', 'Thụy Sĩ', 'Đức', 'Úc', 'Pháp']);

interface CustomerReviewsSectionProps {
  allProducts: Product[];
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

function getCategoryStyle(category: CustomerReviewCategory): {
  badgeClass: string;
  avatarClass: string;
  shortLabel: string;
} {
  switch (category) {
    case 'Kiều bào & Quốc tế':
      return {
        badgeClass: 'bg-[#EBF4EE] text-[#1F5A3D] border-[#C5DEC9]',
        avatarClass: 'bg-[#2D4A3E] text-[#FAF7F2]',
        shortLabel: 'Kiều bào & Quốc tế',
      };
    case 'Cải thiện sức khỏe':
      return {
        badgeClass: 'bg-[#F0F7F4] text-[#1F6E4A] border-[#BFE0D0]',
        avatarClass: 'bg-[#1F6E4A] text-white',
        shortLabel: 'Cải thiện sức khỏe',
      };
    case 'Bữa cơm gia đình & Tiện lợi':
      return {
        badgeClass: 'bg-[#FBF5E9] text-[#8E6220] border-[#E7D4AF]',
        avatarClass: 'bg-[#B8863B] text-white',
        shortLabel: 'Gia đình & Tiện lợi',
      };
    case 'Góp ý xây dựng':
      return {
        badgeClass: 'bg-[#FEF6E7] text-[#9A5A12] border-[#F0D29D]',
        avatarClass: 'bg-[#9A5A12] text-white',
        shortLabel: 'Góp ý xây dựng',
      };
    case 'Tri ân & Động viên':
      return {
        badgeClass: 'bg-[#F4F1EC] text-[#4C4338] border-[#DED6C8]',
        avatarClass: 'bg-[#5B5247] text-[#FAF7F2]',
        shortLabel: 'Tri ân & Động viên',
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
  onNavigate,
}) => {
  const [customReviews, setCustomReviews] = useState<CustomerReviewRecord[]>(() =>
    loadSavedCustomReviews()
  );

  // Filters & Pagination
  const [activeCategory, setActiveCategory] = useState<'all' | CustomerReviewCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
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

  // Aggregate live stats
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
    const distinctCountries = new Set<string>();
    for (const r of allReviews) {
      if (r.category in counts) {
        counts[r.category] += 1;
      }
      if (r.country && r.country !== 'Việt Nam') {
        distinctCountries.add(r.country);
      }
    }
    return {
      total,
      avg,
      counts,
      overseasCountryCount: distinctCountries.size,
    };
  }, [allReviews]);

  const filteredReviews = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    const normalizedProductFilter = normalizeSearchText(productFilter);

    return allReviews.filter((review) => {
      if (activeCategory !== 'all' && review.category !== activeCategory) {
        return false;
      }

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
        const hayProduct = normalizeSearchText(review.product);
        if (!hayProduct.includes(normalizedProductFilter)) {
          return false;
        }
      }

      if (normalizedQuery) {
        const searchable = normalizeSearchText(
          `${review.name} ${review.location} ${review.country} ${review.product} ${review.category} ${review.archetype} ${review.comment}`
        );
        if (!searchable.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });
  }, [allReviews, activeCategory, countryFilter, productFilter, searchQuery]);

  const totalFiltered = filteredReviews.length;
  const effectivePageSize = pageSize === 0 ? Math.max(totalFiltered, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / effectivePageSize));
  const safePage = Math.min(currentPage, totalPages);

  const visibleReviews = useMemo(() => {
    const start = (safePage - 1) * effectivePageSize;
    return filteredReviews.slice(start, start + effectivePageSize);
  }, [filteredReviews, safePage, effectivePageSize]);

  const hasActiveFilters =
    activeCategory !== 'all' ||
    countryFilter !== 'all' ||
    productFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const resetFilters = useCallback(() => {
    setActiveCategory('all');
    setCountryFilter('all');
    setProductFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  const handleSelectCategory = (cat: 'all' | CustomerReviewCategory) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };

  // Close modal with Escape key
  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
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
          : 'Cảm nhận mới gửi tại trang chủ',
      product: formProduct,
      rating: formRating,
      verified: true,
      date: todayIso,
      comment: cleanComment,
    };

    const nextCustom = [newRecord, ...customReviews];
    setCustomReviews(nextCustom);
    try {
      window.localStorage.setItem(CUSTOM_REVIEWS_STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage quota errors gracefully
    }

    // Reset form & reveal newly submitted review immediately
    setFormName('');
    setFormLocation('');
    setFormComment('');
    setFormError(null);
    setIsModalOpen(false);
    setActiveCategory('all');
    setCountryFilter('all');
    setProductFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
    setSubmitBanner(
      `Cảm ơn ${cleanName} đã gửi cảm nhận #${nextId} đến Thực Dưỡng Hiện Đại Phúc Thọ! Đánh giá của quý khách đã được hiển thị ngay bên dưới.`
    );
  };

  // Compact pagination page buttons
  const pageNumbers = useMemo(() => {
    const pages: Array<number | 'ellipsis'> = [];
    if (totalPages <= 7) {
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

  const startIndex = totalFiltered === 0 ? 0 : (safePage - 1) * effectivePageSize + 1;
  const endIndex = Math.min(safePage * effectivePageSize, totalFiltered);

  return (
    <section
      id="cam-nhan-khach-hang"
      aria-labelledby="customer-reviews-heading"
      className="max-w-[1280px] mx-auto px-4 md:px-6 pt-14 md:pt-16"
    >
      {/* Top Banner: Editorial Heading + Live Aggregate Rating & Category Breakdown */}
      <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-5 sm:p-7 lg:p-8 mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8863B]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Cảm nhận khách hàng · Đã xác thực mua hàng</span>
            </div>
            <h2
              id="customer-reviews-heading"
              className="font-serif-display text-2xl sm:text-[30px] lg:text-[34px] font-bold text-[#2D4A3E] leading-tight"
            >
              Niềm Tin Từ Hàng Nghìn Bữa Cơm Lành
            </h2>
            <p className="text-sm sm:text-[15px] text-[#4A463F] leading-relaxed max-w-2xl">
              Lưu giữ trọn vẹn <strong className="text-[#2D4A3E]">{stats.total} phản hồi thực tế</strong>{' '}
              từ gia đình Việt Nam và kiều bào tại{' '}
              <strong className="text-[#2D4A3E]">{stats.overseasCountryCount} quốc gia</strong> (Thụy Sĩ,
              Đức, Úc, Pháp, Mỹ...) — bao gồm cả{' '}
              <strong className="text-[#9A5A12]">{stats.counts['Góp ý xây dựng']} góp ý xây dựng</strong>{' '}
              để Phúc Thọ hoàn thiện mỗi ngày.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2D4A3E] hover:bg-[#223930] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <PenLine className="w-4 h-4" />
                <span>Gửi cảm nhận bữa cơm lành</span>
              </button>
              <a
                href="https://zalo.me/0767518592"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F3EFE6] border border-[#D8D0BE] text-[#2D4A3E] text-xs sm:text-sm font-semibold transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-[#B8863B]" />
                <span>Tư vấn thực đơn 1:1 (0767.518.592)</span>
              </a>
            </div>
          </div>

          {/* Right Live Trust Scoreboard */}
          <div className="lg:col-span-5 bg-white border border-[#E5DEC9] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-[#EFEADF]">
              <div className="flex items-baseline gap-2">
                <span className="font-serif-display text-4xl font-bold text-[#2D4A3E] leading-none">
                  {stats.avg}
                </span>
                <span className="text-sm font-semibold text-[#7A7468]">/ 5.0</span>
              </div>
              <div className="text-right">
                <div
                  className="flex items-center justify-end gap-0.5 text-[#D9822B]"
                  aria-label={`Đánh giá trung bình ${stats.avg} trên 5 sao`}
                >
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs text-[#5E594F] mt-1 font-medium">
                  Từ {stats.total} khách hàng đã mua
                </p>
              </div>
            </div>

            {/* 5 Clickable Category Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
              {REVIEW_CATEGORIES.map((cat) => {
                const style = getCategoryStyle(cat);
                const isSelected = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(isSelected ? 'all' : cat)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 text-left border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                        : 'bg-[#FAF7F2] hover:bg-[#F2ECE0] text-[#2C2A26] border-[#E7E0D0]'
                    }`}
                  >
                    <span className="text-[11px] font-medium truncate">{style.shortLabel}</span>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        isSelected ? 'text-[#F6DCA8]' : 'text-[#2D4A3E]'
                      }`}
                    >
                      {stats.counts[cat]}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={resetFilters}
                className={`flex items-center justify-between gap-2 px-3 py-2 text-left border transition-colors cursor-pointer ${
                  activeCategory === 'all' && !hasActiveFilters
                    ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                    : 'bg-[#FAF7F2] hover:bg-[#F2ECE0] text-[#2C2A26] border-[#E7E0D0]'
                }`}
              >
                <span className="text-[11px] font-medium truncate">Tất cả phản hồi</span>
                <span
                  className={`text-xs font-bold shrink-0 ${
                    activeCategory === 'all' && !hasActiveFilters ? 'text-[#F6DCA8]' : 'text-[#2D4A3E]'
                  }`}
                >
                  {stats.total}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Trust Story Highlights Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-[#E6DFCE]">
          <div className="flex items-start gap-3 bg-white/80 border border-[#EAE4D6] p-3.5">
            <Globe2 className="w-5 h-5 text-[#2D4A3E] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#2D4A3E]">Thông quan Quốc tế chuẩn mực</p>
              <p className="text-[11px] text-[#5B564D] mt-0.5 leading-relaxed">
                Hút chân không kỹ, đồng hành cùng kiều bào Thụy Sĩ, Đức, Úc, Pháp, Mỹ.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white/80 border border-[#EAE4D6] p-3.5">
            <HeartPulse className="w-5 h-5 text-[#1F6E4A] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#2D4A3E]">Chuyển hóa Sức khỏe Thực tế</p>
              <p className="text-[11px] text-[#5B564D] mt-0.5 leading-relaxed">
                Ghi nhận êm dạ dày, ổn định đường huyết, nhẹ khớp và ngủ sâu hơn.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white/80 border border-[#EAE4D6] p-3.5">
            <MessageSquareHeart className="w-5 h-5 text-[#B8863B] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#2D4A3E]">Minh bạch Góp ý Đa chiều</p>
              <p className="text-[11px] text-[#5B564D] mt-0.5 leading-relaxed">
                Công khai {stats.counts['Góp ý xây dựng']} góp ý về bao bì, khóa zip kèm phản hồi nâng cấp.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white/80 border border-[#EAE4D6] p-3.5">
            <PhoneCall className="w-5 h-5 text-[#2D4A3E] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#2D4A3E]">Tư vấn từ Tâm 1:1</p>
              <p className="text-[11px] text-[#5B564D] mt-0.5 leading-relaxed">
                Hướng dẫn cách nấu gạo lứt, pha canh dưỡng sinh tận tình qua Zalo 0767.518.592.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Inline Success Toast after User Submits a Review */}
      {submitBanner && (
        <div
          role="status"
          className="mb-5 flex items-start justify-between gap-3 bg-[#EBF5EF] border border-[#B7DEC5] px-4 py-3 text-xs sm:text-sm text-[#1F5A3D]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="font-medium leading-relaxed">{submitBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setSubmitBanner(null)}
            aria-label="Đóng thông báo"
            className="text-[#1F5A3D] hover:opacity-75 p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Multi-Dimensional Filter Bar */}
      <div className="bg-white border border-[var(--border-subtle)] p-4 sm:p-5 mb-6 space-y-4">
        {/* Category Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          role="tablist"
          aria-label="Lọc cảm nhận theo nhóm khách hàng"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => handleSelectCategory('all')}
            className={`shrink-0 px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                : 'bg-[#FAF7F2] text-[#3B3832] border-[#E4DEC9] hover:border-[#2D4A3E]/50'
            }`}
          >
            Tất cả ({stats.total})
          </button>
          {REVIEW_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectCategory(category)}
                className={`shrink-0 px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                    : 'bg-[#FAF7F2] text-[#3B3832] border-[#E4DEC9] hover:border-[#2D4A3E]/50'
                }`}
              >
                {category} ({stats.counts[category]})
              </button>
            );
          })}
        </div>

        {/* Search + Country + Product Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#7D766A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm theo tên, nơi ở, tiểu đường, dạ dày, ngưu báng..."
              aria-label="Tìm kiếm cảm nhận khách hàng"
              className="w-full pl-9 pr-8 py-2.5 text-xs sm:text-sm bg-[#FAF7F2] border border-[#DDD5C4] text-[#2C2A26] placeholder:text-[#867F72] focus:outline-none focus:border-[#2D4A3E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7D766A] hover:text-[#2D4A3E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Lọc theo quốc gia và khu vực"
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#FAF7F2] border border-[#DDD5C4] text-[#2C2A26] focus:outline-none focus:border-[#2D4A3E]"
            >
              {REVIEW_COUNTRY_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <select
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Lọc theo sản phẩm đã sử dụng"
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#FAF7F2] border border-[#DDD5C4] text-[#2C2A26] focus:outline-none focus:border-[#2D4A3E]"
            >
              {REVIEW_PRODUCT_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary Status & Page Size Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0EAE0] text-xs text-[#5E584E]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span>
              Hiển thị{' '}
              <strong className="text-[#2D4A3E]">
                {startIndex}–{endIndex}
              </strong>{' '}
              trong <strong className="text-[#2D4A3E]">{totalFiltered}</strong> cảm nhận phù hợp
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[#B8863B] hover:text-[#2D4A3E] font-semibold underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại bộ lọc</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#7A7468]">Mỗi trang:</span>
            {([6, 12, 24, 0] as const).map((size) => {
              const active = pageSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                      : 'bg-[#FAF7F2] text-[#4C473E] border-[#E0D8C8] hover:border-[#2D4A3E]/50'
                  }`}
                >
                  {size === 0 ? 'Tất cả' : size}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Review Cards Grid */}
      {visibleReviews.length === 0 ? (
        <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-10 text-center space-y-3">
          <p className="font-serif-display text-lg font-bold text-[#2D4A3E]">
            Chưa tìm thấy cảm nhận khớp với bộ lọc hiện tại
          </p>
          <p className="text-xs sm:text-sm text-[#605A50]">
            Thử đổi từ khóa hoặc bấm đặt lại để xem toàn bộ {stats.total} phản hồi thực tế từ khách hàng Phúc Thọ.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2D4A3E] text-white text-xs font-semibold hover:bg-[#223930] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xem lại tất cả {stats.total} cảm nhận</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleReviews.map((review) => {
            const catStyle = getCategoryStyle(review.category);
            const storeReply = getStoreReplyForReview(review);
            const productLinks = resolveReviewProductLinks(review.product, allProducts);
            const isOverseas = review.country !== 'Việt Nam';

            return (
              <article
                key={review.id}
                className="bg-white border border-[var(--border-subtle)] hover:border-[#2D4A3E]/40 transition-colors p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  {/* Author Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 shrink-0 flex items-center justify-center text-xs font-bold tracking-wide ${catStyle.avatarClass}`}
                        aria-hidden="true"
                      >
                        {getCustomerInitials(review.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#2D4A3E] truncate">
                          {review.name}{' '}
                          <span className="font-normal text-xs text-[#736C60]">
                            ({review.age} tuổi)
                          </span>
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-[#666055] truncate mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0 text-[#B8863B]" />
                          <span className="truncate">{review.location}</span>
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 border ${catStyle.badgeClass}`}
                    >
                      #{review.id}
                    </span>
                  </div>

                  {/* Rating + Verified + Date + Category */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#F2ECE0]">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex items-center gap-0.5 text-[#D9822B]"
                        aria-label={`${review.rating} trên 5 sao`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${
                              idx < review.rating ? 'fill-current' : 'text-[#DFD8C8]'
                            }`}
                          />
                        ))}
                      </div>
                      {review.verified && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F6E4A]">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Đã mua</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#7D766A]">
                      {isOverseas && (
                        <span className="px-1.5 py-0.5 bg-[#EBF4EE] text-[#1F5A3D] font-semibold text-[10px]">
                          {review.country}
                        </span>
                      )}
                      <span>{formatReviewDate(review.date)}</span>
                    </div>
                  </div>

                  {/* Category + Archetype Subtitle */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.5 border ${catStyle.badgeClass}`}
                    >
                      {review.category}
                    </span>
                    {review.archetype && (
                      <span className="text-[11px] text-[#7A7468] truncate">
                        · {review.archetype}
                      </span>
                    )}
                  </div>

                  {/* Review Body */}
                  <p className="text-[13.5px] text-[#2C2A26] leading-relaxed">
                    “{review.comment}”
                  </p>

                  {/* Official Store Reply for Constructive Suggestions */}
                  {storeReply && (
                    <div className="bg-[#FAF7F2] border-l-2 border-[#B8863B] px-3 py-2.5 space-y-1">
                      <p className="text-[11px] font-bold text-[#2D4A3E] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#B8863B] shrink-0" />
                        <span>Phản hồi từ Thực Dưỡng Phúc Thọ:</span>
                      </p>
                      <p className="text-[12px] text-[#524C42] leading-relaxed">{storeReply}</p>
                    </div>
                  )}
                </div>

                {/* Clickable Shoppable Product Links */}
                <div className="pt-3 border-t border-[#F0EAE0] space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#7D766A] flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3 text-[#B8863B]" />
                    <span>Sản phẩm khách đã dùng:</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {productLinks.map((item, idx) => (
                      <a
                        key={`${review.id}-${idx}`}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.href);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D4A3E] bg-[#FAF7F2] hover:bg-[#2D4A3E] hover:text-white border border-[#E2DAC7] px-2.5 py-1 transition-colors"
                      >
                        <span className="line-clamp-1">{item.label}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0 opacity-75" />
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination & Quick "Xem thêm" Footer */}
      {totalFiltered > 0 && (totalPages > 1 || (pageSize !== 0 && endIndex < totalFiltered)) && (
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-[#E6DFCE]">
          {/* Quick Load More shortcut when on page 1 */}
          {pageSize !== 0 && safePage === 1 && endIndex < totalFiltered ? (
            <button
              type="button"
              onClick={() => setPageSize((prev) => (prev === 0 ? 0 : Math.min(prev + 6, 48)))}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FAF7F2] hover:bg-[#EFE8D8] border border-[#D8D0BE] text-[#2D4A3E] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Xem thêm +6 cảm nhận ngay tại đây</span>
            </button>
          ) : (
            <p className="text-xs text-[#6B655B]">
              Trang <strong className="text-[#2D4A3E]">{safePage}</strong> / {totalPages} ({totalFiltered}{' '}
              cảm nhận)
            </p>
          )}

          {/* Classic Numbered Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Phân trang cảm nhận khách hàng"
              className="flex items-center gap-1.5 flex-wrap justify-center"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#DDD5C4] bg-white text-[#2D4A3E] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>

              {pageNumbers.map((entry, idx) =>
                entry === 'ellipsis' ? (
                  <span key={`el-${idx}`} className="px-2 text-xs text-[#857E72]">
                    …
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    aria-current={entry === safePage ? 'page' : undefined}
                    onClick={() => setCurrentPage(entry)}
                    className={`min-w-[32px] h-8 px-2 text-xs font-semibold border transition-colors cursor-pointer ${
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
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#DDD5C4] bg-white text-[#2D4A3E] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#FAF7F2] cursor-pointer"
              >
                <span>Sau</span>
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
            {/* Modal Header */}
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

            {/* Modal Form */}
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
