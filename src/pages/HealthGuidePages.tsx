import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  BookOpen,
  Clock,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ArrowRight,
  Phone,
  MessageCircle,
  ShieldCheck,
  List,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { Product, StoreSettings } from '../types/commerce';
import {
  HEALTH_ARTICLES_20,
  HEALTH_CLUSTERS,
  filterHealthArticles,
  findHealthArticleBySlug,
  getRelatedHealthArticles,
  type HealthArticleRecord,
} from '../data/healthArticles20';
import { PhucThoApi } from '../services/api';
import {
  MarkdownArticleRenderer,
  MedicalDisclaimer,
  ConsultationCTA,
  ArticleVerificationSeal,
  extractTocHeadings,
  resolveArticleImageSrc,
} from '../components/HealthArticleComponents';
import {
  EditorialAuthorBox,
  MealPlanLeadMagnet,
  FiveNoLegalModal,
  ConversionBadgePill,
  buildContextualZaloUrl,
} from '../components/HealthConversionWidgets';
import { PhucThoWatermarkSeal } from '../components/PhucThoWatermarkSeal';
import { formatVND } from '../utils/commerceRules';
import { updatePageSeo } from '../utils/seo';
import { track } from '../utils/analytics';

const DISEASE_QUICK_CHIPS = [
  'Tiểu đường',
  'Tim mạch',
  'Bệnh Gút',
  'Dạ dày',
  'Gan nhiễm mỡ',
  'Gạo lứt ST25',
  'Loãng xương',
  'Mẹ bầu',
  '3 phút',
  'Mất ngủ',
  'Stress',
  'Tuyến giáp',
  'Tiền mãn kinh',
  'Thiếu máu',
  'Giảm mỡ nội tạng',
  'Bảo vệ thận',
  'Miễn dịch giao mùa',
  'Ruột kích thích IBS',
  'Lão hóa da',
  'Chống teo cơ',
  'Dân văn phòng',
  'Bún phở lứt',
  'Phối gạo ST25',
  'Phục hồi sau ốm',
  'Đọc nhãn 30 giây',
  'Dưỡng sinh 4 mùa',
  'Nhiệt độ nấu ăn',
  'Nước dùng thực vật',
  'Bảo quản đậu hạt',
  'Mẹ bầu & GDM',
  'Lợi sữa sau sinh',
  'Ăn dặm thực dưỡng',
  'Bảo vệ mắt',
  'Huyết áp DASH',
  'Ngâm nảy mầm đậu',
  'Tinh bột kháng RS3',
  'Nhai kỹ no lâu',
  'Nhịn ăn gián đoạn',
  'Lộ trình 14 ngày',
  'Buồng trứng đa nang',
  'Sức khỏe nam giới 40+',
  'Viêm khớp kháng viêm',
  'Đau nửa đầu',
  'Rụng tóc sau stress',
  'Thực dưỡng du lịch',
  'Reset sau Lễ Tết',
  'Uống nước đúng cách',
  'Giải ảo Detox',
  '7 hiểu lầm thực dưỡng',
];

function formatViDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Tháng 04/2026';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// ============================================================================
// 1. HealthGuideListPage (/cam-nang-suc-khoe)
//    Filter by 4 Clusters + Disease/Keyword Search across all 20 Articles
// ============================================================================

interface HealthGuideListPageProps {
  initialClusterId?: number | null;
  initialQuery?: string;
  initialBatchNew?: boolean;
  onNavigate: (path: string) => void;
}

export const HealthGuideListPage: React.FC<HealthGuideListPageProps> = ({
  initialClusterId = null,
  initialQuery = '',
  initialBatchNew = false,
  onNavigate,
}) => {
  const [selectedCluster, setSelectedCluster] = useState<number | null>(initialClusterId);
  const [onlyNewBatch, setOnlyNewBatch] = useState<boolean>(initialBatchNew);
  const [sortOrder, setSortOrder] = useState<'newest' | 'classic'>('newest');
  const [searchText, setSearchText] = useState(initialQuery);
  const [visibleCount, setVisibleCount] = useState(12);
  const [articles, setArticles] = useState<HealthArticleRecord[]>(() =>
    filterHealthArticles(HEALTH_ARTICLES_20, { clusterId: initialClusterId, q: initialQuery })
  );

  useEffect(() => {
    setVisibleCount(12);
  }, [selectedCluster, onlyNewBatch, searchText, sortOrder]);

  useEffect(() => {
    setSelectedCluster(initialClusterId);
  }, [initialClusterId]);

  useEffect(() => {
    setOnlyNewBatch(initialBatchNew);
  }, [initialBatchNew]);

  useEffect(() => {
    let active = true;
    const localFiltered = filterHealthArticles(HEALTH_ARTICLES_20, {
      clusterId: selectedCluster,
      q: searchText,
    });
    setArticles(localFiltered);

    PhucThoApi.getHealthArticles({ cluster: selectedCluster, q: searchText })
      .then((res) => {
        if (active && Array.isArray(res.articles)) {
          setArticles(res.articles);
        }
      })
      .catch(() => {
        // Keep deterministic local filtered list
      });

    return () => {
      active = false;
    };
  }, [selectedCluster, searchText]);

  const displayedArticles = useMemo(() => {
    const base = onlyNewBatch && selectedCluster === null
      ? articles.filter((a) => a.id >= 21)
      : articles;
    const copy = [...base];
    if (sortOrder === 'newest' && selectedCluster === null) {
      // Surface Gói 4 (Bài 51–60) first, then Gói 3 (Bài 41–50), Gói 1–2 (Bài 21–40), followed by Bài 01–20
      const tier = (id: number) => (id >= 51 ? 0 : id >= 41 ? 1 : id >= 21 ? 2 : 3);
      copy.sort((a, b) => {
        const diff = tier(a.id) - tier(b.id);
        if (diff !== 0) return diff;
        return a.id - b.id;
      });
    } else {
      copy.sort((a, b) => a.id - b.id);
    }
    return copy;
  }, [articles, onlyNewBatch, selectedCluster, sortOrder]);

  const visibleArticles = useMemo(
    () => displayedArticles.slice(0, visibleCount),
    [displayedArticles, visibleCount]
  );

  const activeClusterMeta = HEALTH_CLUSTERS.find((c) => c.id === selectedCluster) || null;

  return (
    <div className="w-full bg-[#FAFBF9] pb-16 pt-themed">
      {/* Breadcrumb */}
      <div className="w-full bg-[#F9F6F0] py-3 border-b border-[#E5DEC9]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2 flex-wrap">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[#2D5A27]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[#2D5A27] font-bold">
            Cẩm Nang Sức Khỏe ({HEALTH_ARTICLES_20.length} Bài Chuyên Môn)
          </span>
        </div>
      </div>

      {/* Editorial Magazine Header */}
      <section className="w-full bg-[#F9F6F0] border-b border-[#E5DEC9] py-10 md:py-12">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 space-y-6">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#2D5A27] text-white text-[11px] font-bold uppercase tracking-[0.12em]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F5D98E]" />
              <span>Chuẩn Khoa Học · Dẫn Nguồn PubMed / WHO / NIH / EFSA / KDIGO</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-4xl font-bold text-[#2D5A27] leading-tight">
              Cẩm Nang Sức Khỏe Thực Dưỡng Hiện Đại
            </h1>
            <p className="text-[15.5px] sm:text-[16.5px] text-[#374151] leading-relaxed">
              Thư viện {HEALTH_ARTICLES_20.length} chuyên đề dinh dưỡng bằng chứng y học kết hợp
              Đông – Tây y, kèm sản phẩm chọn lọc và hướng dẫn thực hành an toàn cho gia đình Việt.
            </p>
          </div>

          {/* Search Bar by Disease / Keyword */}
          <div className="max-w-3xl space-y-3">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#2D5A27] absolute left-4 pointer-events-none" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm theo bệnh lý hoặc nguyên liệu (VD: PCOS, nam giới 40+, viêm khớp, đau nửa đầu, reset Lễ Tết, giải ảo detox)..."
                aria-label="Tìm kiếm bài viết Cẩm Nang Sức Khỏe"
                className="w-full h-12 pl-11 pr-10 bg-white border border-[#C89B3C]/70 focus:border-[#2D5A27] focus:outline-none text-sm sm:text-[15px] text-[#1F2937]"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-3 p-1 text-[#6B7280] hover:text-[#1F2937] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Disease Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[#5C646D] font-semibold mr-1">Tìm nhanh:</span>
              {DISEASE_QUICK_CHIPS.map((chip) => {
                const isSelected = searchText.toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSearchText(isSelected ? '' : chip)}
                    className={`px-2.5 py-1 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2D5A27] border-[#2D5A27] text-white font-bold'
                        : 'bg-white border-[#DFD8C8] text-[#374151] hover:border-[#2D5A27] hover:text-[#2D5A27]'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cluster Filter Tabs — Row 1: All + 40 Mới + Cụm 1–4; Row 2: Cụm 5–12 (cuộn ngang mượt trên mobile) */}
          <div className="space-y-2.5 pt-2">
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1.5 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-6 [-webkit-overflow-scrolling:touch]">
              <button
                type="button"
                onClick={() => {
                  setSelectedCluster(null);
                  setOnlyNewBatch(false);
                }}
                className={`min-w-[185px] sm:min-w-0 snap-start p-3.5 text-left border transition-colors cursor-pointer shrink-0 ${
                  selectedCluster === null && !onlyNewBatch
                    ? 'bg-[#2D5A27] border-[#2D5A27] text-white'
                    : 'bg-white border-[#E5DEC9] text-[#1F2937] hover:border-[#2D5A27]'
                }`}
              >
                <span className="block text-[11px] font-bold uppercase tracking-wider opacity-85">
                  Toàn bộ thư viện
                </span>
                <span className="block text-sm font-bold mt-0.5">
                  Tất cả {HEALTH_ARTICLES_20.length} bài viết
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedCluster(null);
                  setOnlyNewBatch(true);
                }}
                className={`min-w-[195px] sm:min-w-0 snap-start p-3.5 text-left border transition-colors cursor-pointer shrink-0 ${
                  selectedCluster === null && onlyNewBatch
                    ? 'bg-[#9A7221] border-[#9A7221] text-white'
                    : 'bg-[#FFFDF7] border-[#C89B3C] text-[#1F2937] hover:border-[#2D5A27]'
                }`}
              >
                <span
                  className={`block text-[11px] font-bold uppercase tracking-wider ${
                    selectedCluster === null && onlyNewBatch ? 'text-[#FEF3C7]' : 'text-[#9A7221]'
                  }`}
                >
                  Mới xuất bản · Cụm 5–12
                </span>
                <span className="block text-sm font-bold mt-0.5">
                  40 bài mới (21 – 60)
                </span>
              </button>

              {HEALTH_CLUSTERS.filter((c) => c.id <= 4).map((cluster) => {
                const isActive = selectedCluster === cluster.id;
                return (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={() => {
                      setSelectedCluster(cluster.id);
                      setOnlyNewBatch(false);
                    }}
                    className={`min-w-[195px] sm:min-w-0 snap-start p-3.5 text-left border transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-[#2D5A27] border-[#2D5A27] text-white'
                        : 'bg-white border-[#E5DEC9] text-[#1F2937] hover:border-[#2D5A27]'
                    }`}
                  >
                    <span
                      className={`block text-[11px] font-bold uppercase tracking-wider ${
                        isActive ? 'text-[#F5D98E]' : 'text-[#9A7221]'
                      }`}
                    >
                      Cụm {cluster.id} · {cluster.articleRange}
                    </span>
                    <span className="block text-sm font-bold mt-0.5 leading-snug">
                      {cluster.shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Separated Expanded Clusters: Cụm 5 đến Cụm 12 (cuộn ngang mượt trên mobile, lưới 4 cột desktop) */}
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1.5 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 [-webkit-overflow-scrolling:touch]">
              {HEALTH_CLUSTERS.filter((c) => c.id >= 5).map((cluster) => {
                const isActive = selectedCluster === cluster.id;
                const badgeLabel =
                  cluster.id >= 11
                    ? 'Gói 4 · Mới'
                    : cluster.id >= 9
                      ? 'Gói 3'
                      : cluster.id >= 7
                        ? 'Gói 2'
                        : 'Gói 1';
                return (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={() => {
                      setSelectedCluster(cluster.id);
                      setOnlyNewBatch(false);
                    }}
                    className={`min-w-[245px] sm:min-w-0 snap-start p-3.5 text-left border transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-[#2D5A27] border-[#2D5A27] text-white'
                        : cluster.id >= 11
                          ? 'bg-[#FFFDF7] border-[#C89B3C] text-[#1F2937] hover:border-[#2D5A27]'
                          : 'bg-white border-[#C89B3C]/65 text-[#1F2937] hover:border-[#2D5A27]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          isActive ? 'text-[#F5D98E]' : 'text-[#9A7221]'
                        }`}
                      >
                        CỤM {cluster.id} · {cluster.articleRange.toUpperCase()}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border shrink-0 ${
                          isActive
                            ? 'bg-white/15 border-white/30 text-[#F5D98E]'
                            : cluster.id >= 11
                              ? 'bg-[#2D5A27] border-[#2D5A27] text-white'
                              : 'bg-[#FAF7F2] border-[#C89B3C]/50 text-[#8F6322]'
                        }`}
                      >
                        {badgeLabel}
                      </span>
                    </div>
                    <span className="block text-sm sm:text-[15px] font-bold mt-1 leading-snug">
                      {cluster.shortName}
                    </span>
                    <span
                      className={`block text-[11px] mt-0.5 line-clamp-1 ${
                        isActive ? 'text-white/85' : 'text-[#5C646D]'
                      }`}
                    >
                      {cluster.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Results Header & Article Grid */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-3">
          <div>
            <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#2D5A27]">
              {activeClusterMeta
                ? `Cụm ${activeClusterMeta.id}: ${activeClusterMeta.name}`
                : onlyNewBatch
                  ? '40 Chuyên Đề Thực Dưỡng Mới Xuất Bản (Bài 21 – 60)'
                  : 'Tất cả Chuyên đề Sức Khỏe'}
            </h2>
            {activeClusterMeta && (
              <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
                {activeClusterMeta.description}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedCluster === null && !onlyNewBatch && (
              <div className="inline-flex border border-[#E5DEC9] bg-white text-xs">
                <button
                  type="button"
                  onClick={() => setSortOrder('newest')}
                  className={`px-2.5 py-1.5 font-bold cursor-pointer transition-colors ${
                    sortOrder === 'newest'
                      ? 'bg-[#2D5A27] text-white'
                      : 'text-[#4B5563] hover:text-[#2D5A27]'
                  }`}
                >
                  Bài mới nhất lên đầu
                </button>
                <button
                  type="button"
                  onClick={() => setSortOrder('classic')}
                  className={`px-2.5 py-1.5 font-bold cursor-pointer transition-colors ${
                    sortOrder === 'classic'
                      ? 'bg-[#2D5A27] text-white'
                      : 'text-[#4B5563] hover:text-[#2D5A27]'
                  }`}
                >
                  Thứ tự Bài 01 → {HEALTH_ARTICLES_20.length}
                </button>
              </div>
            )}
            <span className="text-xs font-bold text-[#2D5A27] bg-[#F9F6F0] px-3 py-1.5 border border-[#E5DEC9] tabular-nums">
              Đang xem {visibleArticles.length}/{displayedArticles.length} bài
            </span>
          </div>
        </div>

        {displayedArticles.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#E5DEC9] space-y-3">
            <BookOpen className="w-10 h-10 text-[#C89B3C] mx-auto" />
            <p className="font-editorial text-lg font-bold text-[#2D5A27]">
              Không tìm thấy bài viết khớp từ khóa "{searchText}"
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCluster(null);
                setOnlyNewBatch(false);
                setSearchText('');
              }}
              className="tap-44 px-5 py-2.5 bg-[#2D5A27] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Xem lại toàn bộ {HEALTH_ARTICLES_20.length} bài viết
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleArticles.map((article) => (
                <a
                  key={article.id}
                  href={`/cam-nang-suc-khoe/${article.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/cam-nang-suc-khoe/${article.slug}`);
                  }}
                  className="group bg-white border border-[#E5DEC9] hover:border-[#2D5A27] transition-colors flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-[#F9F6F0]">
                    <img
                      src={resolveArticleImageSrc(article.cover_image_url)}
                      alt={article.cover_image_alt}
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied) return;
                        img.dataset.fallbackApplied = '1';
                        img.src = article.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-[#2D5A27]/95 text-white text-[11px] font-bold uppercase tracking-wider max-w-[85%] truncate">
                      {article.cluster_name}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <h3 className="font-editorial text-[16px] sm:text-[17px] font-bold text-[#1F2937] group-hover:text-[#2D5A27] leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                      <p className="text-[13.5px] text-[#4B5563] leading-relaxed line-clamp-2">
                        {article.meta_description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#F3EFE6] flex items-center gap-1.5 text-xs text-[#5C646D]">
                      <Clock className="w-3.5 h-3.5 text-[#2D5A27]" />
                      <span>{article.reading_minutes} phút đọc</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>

            <div className="flex flex-col items-center gap-3 pt-2">
              <p className="text-xs sm:text-sm text-[#5C646D] tabular-nums">
                Đang xem <strong className="text-[#1F2937]">{visibleArticles.length}/{displayedArticles.length}</strong> bài
              </p>
              {visibleCount < displayedArticles.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 12)}
                  className="tap-44 px-6 py-2.5 bg-white border border-[#2D5A27] text-[#2D5A27] hover:bg-[#2D5A27] hover:text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Xem thêm 12 bài
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. HealthArticleDetailPage (/cam-nang-suc-khoe/:slug)
//    8-Part Scientific Editorial Layout + Embedded Products + Collapsible Refs
// ============================================================================

interface HealthArticleDetailPageProps {
  slug: string;
  allProducts: Product[];
  settings?: StoreSettings | null;
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onBuyComboCheckout: (items: { product: Product; quantity: number }[]) => void;
}

export const HealthArticleDetailPage: React.FC<HealthArticleDetailPageProps> = ({
  slug,
  allProducts,
  settings,
  onNavigate,
  onRequestAddToCart,
  onBatchAddToCart,
  onBuyComboCheckout,
}) => {
  const localArticle = useMemo(() => findHealthArticleBySlug(HEALTH_ARTICLES_20, slug), [slug]);
  const [article, setArticle] = useState<HealthArticleRecord | null>(localArticle);
  const [relatedArticles, setRelatedArticles] = useState<HealthArticleRecord[]>(() =>
    localArticle ? getRelatedHealthArticles(HEALTH_ARTICLES_20, localArticle, 3) : []
  );
  const [refsOpen, setRefsOpen] = useState(false);
  const [fiveNoOpen, setFiveNoOpen] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [bottomCtaVisible, setBottomCtaVisible] = useState(false);
  const [stickyDismissed, setStickyDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(`pt_sticky_bundle_dismissed_${slug}`) === '1';
    } catch {
      return false;
    }
  });
  const articleContentRef = useRef<HTMLElement | null>(null);
  const bottomCtaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      setStickyDismissed(
        window.sessionStorage.getItem(`pt_sticky_bundle_dismissed_${slug}`) === '1'
      );
    } catch {
      setStickyDismissed(false);
    }
  }, [slug]);

  // Show Sticky Conversion Bar once reader scrolls past 30% of article height
  useEffect(() => {
    const onScroll = () => {
      const container = articleContentRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        const scrolledPast = Math.max(0, -rect.top);
        const totalHeight = Math.max(1, container.offsetHeight);
        setShowStickyBar(scrolledPast / totalHeight >= 0.3);
        return;
      }
      const docEl = document.documentElement;
      const scrollable = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const ratio = window.scrollY / scrollable;
      setShowStickyBar(ratio >= 0.3);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [slug]);

  // Hide Sticky Bundle Bar automatically when bottom ConsultationCTA / bundle section enters viewport
  useEffect(() => {
    const target = bottomCtaRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setBottomCtaVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries.some((entry) => entry.isIntersecting);
        setBottomCtaVisible(isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [slug, article?.id]);

  // Auto-append clean brand attribution when readers copy >= 40 chars from article content
  useEffect(() => {
    const handleCopy = (e: ClipboardEvent) => {
      const container = articleContentRef.current;
      const selection = window.getSelection();
      if (!container || !selection || selection.rangeCount === 0) return;

      const range = selection.getRangeAt(0);
      if (!container.contains(range.commonAncestorContainer)) return;

      const selectedText = selection.toString();
      if (selectedText.trim().length < 40) return;

      if (e.clipboardData) {
        e.preventDefault();
        const attribution =
          '\n— Nguồn: Thực Dưỡng Phúc Thọ (thucduongphuctho.net) · Zalo: 0767.518.592';
        e.clipboardData.setData('text/plain', `${selectedText}${attribution}`);
      }
    };

    document.addEventListener('copy', handleCopy);
    return () => document.removeEventListener('copy', handleCopy);
  }, []);

  useEffect(() => {
    setArticle(localArticle);
    setRelatedArticles(
      localArticle ? getRelatedHealthArticles(HEALTH_ARTICLES_20, localArticle, 3) : []
    );
    setRefsOpen(false);

    let active = true;
    PhucThoApi.getHealthArticleBySlug(slug, allProducts)
      .then((res) => {
        if (active && res?.article) {
          setArticle(res.article);
          setRelatedArticles(res.related_articles || []);
        }
      })
      .catch(() => {
        // Keep deterministic local article
      });

    return () => {
      active = false;
    };
  }, [slug, localArticle, allProducts]);

  // Apply full Article + FAQPage JSON-LD SEO metadata once full article record is loaded
  useEffect(() => {
    if (!article) return;
    updatePageSeo({
      title: article.meta_title,
      description: article.meta_description,
      canonicalPath: `/cam-nang-suc-khoe/${article.slug}`,
      ogType: 'article',
      ogImage: article.cover_image_url,
      articleSchema: article,
    });
  }, [article]);

  const tocHeadings = useMemo(
    () => (article ? extractTocHeadings(article.content_markdown) : []),
    [article]
  );

  const stickyComboProducts = useMemo(() => {
    if (!article) return [];
    const byHandle = new Map(allProducts.map((p) => [p.handle.toLowerCase(), p]));
    return article.combo_cta.product_handles
      .map((h) => byHandle.get(h.toLowerCase()))
      .filter((p): p is Product => Boolean(p));
  }, [article, allProducts]);

  const stickyComboOriginal = stickyComboProducts.reduce(
    (sum, p) => sum + (p.variants[0]?.price || 0),
    0
  );
  const stickyComboDiscounted =
    stickyComboProducts.length >= 2
      ? Math.round(stickyComboOriginal * 0.92)
      : stickyComboOriginal;
  const contextualZaloUrl = article ? buildContextualZaloUrl(article.title) : 'https://zalo.me/0767518592';

  if (!article) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <BookOpen className="w-12 h-12 text-[#C89B3C] mx-auto" />
        <h1 className="font-editorial text-2xl font-bold text-[#2D5A27]">
          Không tìm thấy bài viết sức khỏe
        </h1>
        <p className="text-sm text-[#4B5563]">
          Bài viết bạn tìm có thể đã đổi đường dẫn. Mời bạn xem toàn bộ 20 chuyên đề chuẩn khoa học
          của Thực Dưỡng Phúc Thọ.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/cam-nang-suc-khoe')}
          className="px-6 py-3 bg-[#2D5A27] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          Về Cẩm Nang Sức Khỏe
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white pb-24 md:pb-16 pt-themed">
      {/* 1. Header & Breadcrumb */}
      <div className="w-full bg-[#F9F6F0] py-3 border-b border-[#E5DEC9]">
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2 flex-wrap">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[#2D5A27]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <a
            href="/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cam-nang-suc-khoe');
            }}
            className="text-[#5C646D] hover:text-[#2D5A27]"
          >
            Cẩm Nang Sức Khỏe
          </a>
          <span className="text-[#A8A196]">/</span>
          <a
            href={`/cam-nang-suc-khoe?cluster=${article.cluster_id}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/cam-nang-suc-khoe?cluster=${article.cluster_id}`);
            }}
            className="text-[#5C646D] hover:text-[#2D5A27]"
          >
            {article.cluster_name}
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[#2D5A27] font-semibold line-clamp-1">{article.title}</span>
        </div>
      </div>

      {/* Main Optimal Reading Column (~740px / 72ch) */}
      <article
        ref={articleContentRef}
        className="relative max-w-[780px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 overflow-x-clip"
      >
        {/* Top-right subtle editorial rice-stalk yin-yang seal (opacity 0.06, non-interactive) */}
        <PhucThoWatermarkSeal
          variant="editorial"
          position="top-right"
          opacity={0.06}
          tone="sage"
          size={210}
          className="top-3 -right-6 sm:right-0"
        />

        {/* 2. Hero Section */}
        <header className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#2D5A27] text-white text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F5D98E]" />
              <span>Chuẩn Khoa Học</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate(`/cam-nang-suc-khoe?cluster=${article.cluster_id}`)}
              className="px-2.5 py-1 bg-[#F9F6F0] border border-[#C89B3C]/65 text-[#9A7221] text-[11px] font-bold uppercase tracking-wider hover:bg-[#2D5A27] hover:text-white transition-colors cursor-pointer"
            >
              Cụm {article.cluster_id}: {article.cluster_name}
            </button>
            <ConversionBadgePill onClick={() => setFiveNoOpen(true)} />
          </div>

          <h1 className="font-editorial text-2xl sm:text-[32px] font-bold text-[#1F2937] leading-[1.32]">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-[13.5px] text-[#4B5563] border-y border-[#EFECE4] py-3">
            <span className="font-semibold text-[#2D5A27]">{article.author}</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#C89B3C]" />
              Cập nhật: {formatViDate(article.published_at)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#2D5A27]" />
              {article.reading_minutes} phút đọc
            </span>
          </div>

          {/* 16:9 Cover Image with gentle bottom-right seal */}
          <figure className="pt-1">
            <div className="relative aspect-[16/9] overflow-hidden bg-[#F9F6F0] border border-[#E5DEC9]">
              <img
                key={`${article.id}-${article.cover_image_url}`}
                src={resolveArticleImageSrc(article.cover_image_url)}
                alt={article.cover_image_alt}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied) return;
                  img.dataset.fallbackApplied = '1';
                  img.src = article.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                }}
                className="w-full h-full object-cover"
              />
              <PhucThoWatermarkSeal
                variant="seal"
                position="bottom-right"
                opacity={0.18}
                tone="cream"
                size={66}
                className="bottom-3 right-3"
              />
            </div>
            <figcaption className="text-xs text-[#6B7280] mt-2 text-center">
              {article.cover_image_alt}
            </figcaption>
          </figure>
        </header>

        {/* 3. Key Takeaways Box (3 bullets right below cover) */}
        <section
          aria-label="Tóm tắt nhanh"
          className="my-7 bg-[#F9F6F0] border border-[#C89B3C]/65 p-5 sm:p-6 space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2D5A27]">
            Tóm Tắt Nhanh — 3 Điểm Cốt Lõi Cần Nhớ
          </p>
          <ul className="space-y-2.5 text-[15px] sm:text-[15.5px] text-[#1F2937] leading-relaxed">
            {article.summary_points.map((point, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#2D5A27] shrink-0 mt-1" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Compact Table of Contents */}
        {tocHeadings.length > 0 && (
          <nav
            aria-label="Mục lục rút gọn"
            className="mb-7 bg-[#FAFBF9] border border-[#E5ECE6] p-4 space-y-2"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#2D5A27] inline-flex items-center gap-1.5">
              <List className="w-3.5 h-3.5" />
              <span>Nội dung chính trong bài</span>
            </p>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:text-[13.5px]">
              {tocHeadings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-[#374151] hover:text-[#2D5A27] hover:underline leading-snug block"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* 4 & 5. Scientific Body + 7-Day Plan + Checklist + Shortcodes + Social Proof */}
        <MarkdownArticleRenderer
          article={article}
          allProducts={allProducts}
          settings={settings}
          onAddToCart={onRequestAddToCart}
          onBatchAddToCart={onBatchAddToCart}
          onBuyComboCheckout={onBuyComboCheckout}
          onOpenFiveNoModal={() => setFiveNoOpen(true)}
          onNavigate={onNavigate}
        />

        {/* Lead Magnet PDF for articles without inline 7-day table */}
        {article.id !== 6 && <MealPlanLeadMagnet article={article} />}

        {/* 6. Medical Disclaimer (Always clearly visible) */}
        <MedicalDisclaimer text={article.medical_disclaimer} />

        {/* 7. Touchpoint 2: End-of-Article <ConsultationCTA /> with Dynamic Settings Thresholds */}
        <div ref={bottomCtaRef}>
          <ConsultationCTA
            comboCta={article.combo_cta}
            articleTitle={article.title}
            allProducts={allProducts}
            settings={settings}
            onAddSingleProduct={onRequestAddToCart}
            onBatchAddToCart={onBatchAddToCart}
            onBuyComboCheckout={onBuyComboCheckout}
            onNavigate={onNavigate}
          />
        </div>

        {/* E-E-A-T Reviewer Profile Box */}
        <EditorialAuthorBox article={article} onNavigate={onNavigate} />

        {/* FAQ Section (Matches JSON-LD FAQPage) */}
        {article.faqs.length > 0 && (
          <section className="my-8 border border-[#E5DEC9] bg-[#FAFBF9] p-5 sm:p-6 space-y-4">
            <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#2D5A27]">
              Câu Hỏi Thường Gặp (FAQ)
            </h2>
            <div className="divide-y divide-[#E5DEC9]">
              {article.faqs.map((faq, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <h3 className="text-[15.5px] font-bold text-[#1F2937]">{faq.question}</h3>
                  <p className="text-[14.5px] text-[#374151] leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 8a. Collapsible Scientific References (PubMed / WHO / ADA / AHA) */}
        {article.references.length > 0 && (
          <section className="my-7 border border-[#DCE4DC] bg-white">
            <button
              type="button"
              onClick={() => setRefsOpen((v) => !v)}
              aria-expanded={refsOpen}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left bg-[#F9F6F0] hover:bg-[#F3EDE1] transition-colors cursor-pointer"
            >
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#2D5A27]">
                Danh mục Tài liệu Tham khảo Khoa học ({article.references.length} nguồn kiểm chứng)
              </span>
              {refsOpen ? (
                <ChevronUp className="w-4 h-4 text-[#2D5A27]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#2D5A27]" />
              )}
            </button>
            {refsOpen && (
              <ol className="p-5 space-y-3 text-xs sm:text-sm text-[#374151] border-t border-[#E5DEC9]">
                {article.references.map((ref, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-bold text-[#2D5A27] tabular-nums">[{idx + 1}]</span>
                    <div className="space-y-0.5">
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#1F2937] hover:text-[#2D5A27] underline underline-offset-2 inline-flex items-center gap-1"
                      >
                        <span>{ref.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 text-[#2D5A27]" />
                      </a>
                      <span className="block text-[11px] text-[#6B7280]">Nguồn: {ref.source}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        {/* 8b. End-of-Article Brand Verification Block */}
        <ArticleVerificationSeal zaloHref={contextualZaloUrl} />
      </article>

      {/* 8c. Related Articles in Cluster */}
      {relatedArticles.length > 0 && (
        <section className="max-w-[1160px] mx-auto px-4 md:px-6 pt-10 mt-10 border-t border-[#E5DEC9] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2D5A27]">
              Bài Viết Chuyên Môn Liên Quan
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/cam-nang-suc-khoe')}
              className="text-xs font-bold uppercase tracking-wider text-[#2D5A27] hover:text-[#9A7221] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Xem toàn bộ {HEALTH_ARTICLES_20.length} bài</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {relatedArticles.map((rel) => (
              <article
                key={rel.id}
                className="bg-white border border-[#E5DEC9] hover:border-[#2D5A27] transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <a
                    href={`/cam-nang-suc-khoe/${rel.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cam-nang-suc-khoe/${rel.slug}`);
                    }}
                    className="block aspect-[16/9] bg-[#F9F6F0] overflow-hidden"
                  >
                    <img
                      src={resolveArticleImageSrc(rel.cover_image_url)}
                      alt={rel.cover_image_alt}
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied) return;
                        img.dataset.fallbackApplied = '1';
                        img.src = rel.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                      }}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </a>
                  <div className="p-4 space-y-2">
                    <span className="text-[11px] font-bold text-[#9A7221]">
                      Bài {String(rel.id).padStart(2, '0')} · {rel.cluster_name}
                    </span>
                    <h3 className="font-editorial text-[15px] font-bold text-[#1F2937] hover:text-[#2D5A27] leading-snug line-clamp-2">
                      <a
                        href={`/cam-nang-suc-khoe/${rel.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/cam-nang-suc-khoe/${rel.slug}`);
                        }}
                      >
                        {rel.title}
                      </a>
                    </h3>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <a
                    href={`/cam-nang-suc-khoe/${rel.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cam-nang-suc-khoe/${rel.slug}`);
                    }}
                    className="text-xs font-bold text-[#2D5A27] hover:text-[#9A7221] inline-flex items-center gap-1"
                  >
                    <span>Đọc tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Floating Article Bundle Bar — appears past 30% scroll, hides when bottom CTA visible or dismissed per article */}
      {showStickyBar && !bottomCtaVisible && !stickyDismissed && stickyComboProducts.length > 0 && (() => {
        const handleDismissSticky = () => {
          setStickyDismissed(true);
          try {
            window.sessionStorage.setItem(`pt_sticky_bundle_dismissed_${article.slug}`, '1');
          } catch {
            // Ignore sessionStorage errors
          }
        };
        const handleStickyAddBundle = () => {
          onBatchAddToCart(
            stickyComboProducts.map((p) => ({ product: p, quantity: 1 })),
            stickyComboProducts.length >= 2
          );
          track('add_to_cart', {
            source: 'article_sticky_bundle',
            article_slug: article.slug,
            currency: 'VND',
            value: stickyComboDiscounted,
            items: stickyComboProducts.map((p) => ({
              item_id: p.handle,
              item_name: p.title,
              price: p.variants[0]?.price || 0,
              quantity: 1,
            })),
          });
        };

        return (
          <>
            {/* Desktop Floating Card (320px bottom-right) */}
            <aside
              aria-label="Bộ nguyên liệu cho bài viết"
              className="hidden md:block fixed bottom-5 right-5 z-40 w-[320px] bg-[#FAF7F2] border-2 border-[#C89B3C] shadow-xl p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold text-[#1E4D3B] leading-snug">
                  Bộ nguyên liệu cho bài này ·{' '}
                  <span className="text-[#C85A32] tabular-nums">
                    {formatVND(stickyComboDiscounted)}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={handleDismissSticky}
                  aria-label="Đóng thanh mua nguyên liệu"
                  className="p-1 text-[#6B7280] hover:text-[#1E4D3B] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#4B5563] line-clamp-1">
                {article.combo_cta.title} ({stickyComboProducts.length} món)
                {stickyComboProducts.length >= 2 && (
                  <span className="ml-1.5 text-[#6B7280] line-through tabular-nums">
                    {formatVND(stickyComboOriginal)}
                  </span>
                )}
              </p>
              <button
                type="button"
                onClick={handleStickyAddBundle}
                className="tap-44 w-full px-3 bg-[#1E4D3B] hover:bg-[#16382B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#F5D98E]" />
                <span>Thêm vào giỏ</span>
              </button>
            </aside>

            {/* Mobile Fixed Bottom Bar (64px) */}
            <div
              className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[64px] bg-[#FAF7F2] border-t-2 border-[#C89B3C] px-3 flex items-center gap-2 shadow-[0_-4px_16px_rgba(0,0,0,0.12)]"
              style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#1E4D3B] truncate">
                  Bộ nguyên liệu cho bài này
                </p>
                <p className="text-[13px] font-bold text-[#C85A32] tabular-nums truncate">
                  {formatVND(stickyComboDiscounted)}
                  <span className="ml-1 text-xs font-normal text-[#4B5563]">
                    ({stickyComboProducts.length} món)
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleStickyAddBundle}
                className="tap-44 px-3.5 bg-[#1E4D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#F5D98E]" />
                <span>Thêm vào giỏ</span>
              </button>
              <button
                type="button"
                onClick={handleDismissSticky}
                aria-label="Đóng thanh mua nguyên liệu"
                className="tap-44 inline-flex items-center justify-center text-[#5C646D] hover:text-[#1E4D3B] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </>
        );
      })()}

      {/* Non-navigating 5-Không & Legal Transparency Modal */}
      <FiveNoLegalModal
        isOpen={fiveNoOpen}
        settings={settings}
        onClose={() => setFiveNoOpen(false)}
      />
    </div>
  );
};
