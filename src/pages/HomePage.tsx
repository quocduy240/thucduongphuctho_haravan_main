import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Leaf,
  ShieldCheck,
  Truck,
  ArrowRight,
  BookOpen,
  X,
  Award,
  ZoomIn,
  HeartPulse,
  Sparkles,
  Timer,
  Sprout,
  Utensils,
  Phone,
  ShoppingCart,
  Play,
  Check,
} from 'lucide-react';
import type {
  StoreSettings,
  Collection,
  Product,
  Article,
  CartItem,
} from '../types/commerce';
import { resolveProductImageSrc } from '../data/catalogMedia';
import {
  HEALTH_ARTICLE_META,
  resolveArticleImageSrc,
} from '../data/healthArticlesMeta';
import { formatVND, formatProductTitle } from '../utils/commerceRules';
import {
  UPGRADED_HERO_SLIDES,
  CORE_CATEGORY_CARDS,
  STORE_CERTIFICATES,
  BRAND_IMAGES,
  resolveBlogCoverImage,
  type CertBadgeItem,
} from '../data/upgradeContent';
import { getHealthGoalStats, type HealthGoalDefinition } from '../data/v2Catalog';
import { track } from '../utils/analytics';
import { buildRewardsSummaryLine } from '../utils/rewardText';
import { ProductCard } from '../components/ProductCard';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';

interface HomePageProps {
  settings: StoreSettings;
  featuredBanners: Collection[];
  allProducts: Product[];
  newProducts: Product[];
  bestSellingProducts: Product[];
  articles: Article[];
  cart: CartItem[];
  isLoading?: boolean;
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  allProducts,
  newProducts,
  bestSellingProducts,
  cart,
  isLoading = false,
  onNavigate,
  onRequestAddToCart,
  onBatchAddToCart,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [selectedCert, setSelectedCert] = useState<CertBadgeItem | null>(null);

  const slides = UPGRADED_HERO_SLIDES.slice(0, 3);
  const healthGoalStats = useMemo(() => getHealthGoalStats(allProducts), [allProducts]);

  const renderGoalIcon = (iconKey: HealthGoalDefinition['iconKey']) => {
    switch (iconKey) {
      case 'heart-pulse':
        return <HeartPulse className="w-5 h-5 text-[var(--color-primary)] shrink-0" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5 text-[var(--color-primary)] shrink-0" />;
      case 'leaf':
        return <Leaf className="w-5 h-5 text-[var(--color-primary)] shrink-0" />;
      case 'timer':
        return <Timer className="w-5 h-5 text-[var(--color-primary)] shrink-0" />;
      case 'sprout':
        return <Sprout className="w-5 h-5 text-[var(--color-primary)] shrink-0" />;
      case 'utensils':
        return <Utensils className="w-5 h-5 text-[var(--color-primary)] shrink-0" />;
    }
  };

  useEffect(() => {
    if (heroPaused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, heroPaused]);

  const currentSlide = slides[activeSlide] || slides[0];
  const nextSlide = slides.length > 1 ? slides[(activeSlide + 1) % slides.length] : null;

  const displayedBestSellers = useMemo(() => {
    const source = bestSellingProducts.length >= 4 ? bestSellingProducts : allProducts;
    return source.slice(0, 8);
  }, [bestSellingProducts, allProducts]);

  const displayedCombos = useMemo(() => {
    const promos = allProducts.filter(
      (p) =>
        p.status === 'active' &&
        (p.has_gift_promo === 1 ||
          Boolean(
            p.variants[0]?.compare_at_price &&
              p.variants[0].compare_at_price > p.variants[0].price
          ) ||
          p.title.toLowerCase().includes('combo'))
    );
    if (promos.length >= 4) return promos.slice(0, 8);
    const merged = [...promos, ...newProducts.filter((n) => !promos.some((p) => p.id === n.id))];
    return merged.slice(0, 8);
  }, [allProducts, newProducts]);

  const coreCategoryPhotoMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of CORE_CATEGORY_CARDS) {
      const match = allProducts.find(
        (p) =>
          p.status === 'active' &&
          p.images.length > 0 &&
          p.collection_handles.includes(cat.handle)
      );
      if (match) {
        map.set(cat.handle, resolveProductImageSrc(match.images[0]));
      }
    }
    return map;
  }, [allProducts]);

  // Curate 3 flagship Health Guide cards directly mapped to top Health Goals + real 3-item bundles
  const featuredGuideCards = useMemo(() => {
    const byHandle = new Map(allProducts.map((p) => [p.handle.toLowerCase(), p]));
    const picks: Array<{ articleId: number; goalBadge: string; goalSlug: string }> = [
      {
        articleId: 50,
        goalBadge: 'Mới · Lộ trình 14 ngày',
        goalSlug: 'ho-tro-tieu-hoa',
      },
      {
        articleId: 45,
        goalBadge: 'Mới · Huyết áp DASH',
        goalSlug: 'kiem-soat-duong-huyet',
      },
      {
        articleId: 41,
        goalBadge: 'Mới · Mẹ bầu & GDM',
        goalSlug: 'kiem-soat-duong-huyet',
      },
    ];

    return picks
      .map((pick, idx) => {
        const art =
          HEALTH_ARTICLE_META.find((a) => a.id === pick.articleId) || HEALTH_ARTICLE_META[idx];
        if (!art) return null;

        const handles = Array.from(
          new Set([...art.combo_product_handles, ...art.product_handles])
        );
        const linkedProducts = handles
          .map((h) => byHandle.get(h.toLowerCase()))
          .filter((p): p is Product => Boolean(p))
          .slice(0, 3);

        const bundleTotal = linkedProducts.reduce(
          (sum, p) => sum + (p.variants[0]?.price || 0),
          0
        );
        const variantIdsCsv = linkedProducts
          .map((p) => p.variants[0]?.id)
          .filter(Boolean)
          .join(',');

        return {
          article: art,
          goalBadge: pick.goalBadge,
          goalSlug: pick.goalSlug,
          linkedProducts,
          bundleTotal,
          variantIdsCsv,
          coverUrl: art.cover_image_url || resolveBlogCoverImage(art.slug, idx),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [allProducts]);

  return (
    <div className="w-full bg-[var(--bg-page)] pt-themed">
      {/* Khối 1: Hero Carousel (≤ 3 slides, hover/touch pause, LCP priority) */}
      <section
        aria-label="Giới thiệu nổi bật"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        onTouchStart={() => setHeroPaused(true)}
        onTouchEnd={() => setHeroPaused(false)}
        className="w-full relative overflow-hidden bg-[var(--color-primary-dark)]"
      >
        <div className="relative max-h-[45vh] min-h-[290px] sm:max-h-none sm:min-h-[470px] md:min-h-[540px] flex items-center">
          <img
            src={currentSlide.imageUrl}
            alt={currentSlide.imageAlt}
            fetchPriority={activeSlide === 0 ? 'high' : 'auto'}
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
          />
          {nextSlide && (
            <img
              src={nextSlide.imageUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="hidden"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(95deg, rgb(var(--hero-scrim-rgb) / 0.93) 0%, rgb(var(--hero-scrim-rgb) / 0.80) 48%, rgb(var(--hero-scrim-rgb) / 0.28) 100%)',
            }}
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-[1280px] mx-auto w-full px-4 md:px-6 py-6 sm:py-12 md:py-20">
            <div className="max-w-[600px] space-y-2.5 sm:space-y-5">
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#E8C9A6]">
                {currentSlide.tag}
              </p>

              <h1 className="font-serif-display text-[22px] sm:text-[40px] lg:text-[46px] font-bold text-white leading-[1.16] tracking-tight">
                {currentSlide.headline}
              </h1>

              {activeSlide === 0 ? (
                <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] sm:text-[15px] text-white/95 font-medium">
                  {['Gạo lứt ST25 chính hãng', 'Giao toàn quốc', 'Đồng kiểm khi nhận'].map(
                    (point) => (
                      <li key={point} className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-[#E8C9A6] shrink-0" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    )
                  )}
                </ul>
              ) : (
                <p className="text-sm sm:text-[15.5px] text-white/90 leading-relaxed max-w-[540px] line-clamp-2 sm:line-clamp-none">
                  {currentSlide.description}
                </p>
              )}

              <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
                {activeSlide === 0 ? (
                  <a
                    href="#ban-chay"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('ban-chay')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 sm:py-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-colors"
                  >
                    <span>Xem sản phẩm bán chạy</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                ) : (
                  <a
                    href={currentSlide.primaryCtaLink}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(currentSlide.primaryCtaLink);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 sm:py-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-colors"
                  >
                    <span>{currentSlide.primaryCtaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                )}

                {currentSlide.secondaryCtaText && currentSlide.secondaryCtaLink && (
                  <a
                    href={currentSlide.secondaryCtaLink}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(currentSlide.secondaryCtaLink!);
                    }}
                    className="hidden sm:inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/60 text-white text-xs sm:text-[13px] font-semibold uppercase tracking-wider transition-colors backdrop-blur-[2px]"
                  >
                    <span>{currentSlide.secondaryCtaText}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Banner trước"
            onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 items-center justify-center bg-black/25 hover:bg-[var(--color-primary)] text-white border border-white/25 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Banner kế tiếp"
            onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 items-center justify-center bg-black/25 hover:bg-[var(--color-primary)] text-white border border-white/25 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Chuyển đến slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-1.5 transition-all cursor-pointer ${
                  idx === activeSlide ? 'w-9 bg-[#E8C9A6]' : 'w-4 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Khối 2: Bán Chạy Tuần Này (Đưa ngay dưới Hero để tăng chuyển đổi) */}
      <section
        id="ban-chay"
        aria-label="Bán chạy tuần này"
        className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 pt-7 sm:pt-10 pb-8 sm:pb-12 scroll-mt-16"
      >
        <div className="flex items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5 mb-5 sm:mb-6">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Khách chọn nhiều nhất
            </p>
            <h2 className="font-serif-display text-xl sm:text-2xl md:text-[28px] font-bold text-[var(--color-primary)]">
              Bán chạy tuần này
            </h2>
          </div>
          <a
            href="/collections/all"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/collections/all');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0 whitespace-nowrap"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-3 px-3 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-5 md:overflow-visible">
          {isLoading && displayedBestSellers.length === 0
            ? [0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                <div
                  key={idx}
                  className="w-[42vw] min-w-[165px] shrink-0 snap-start md:w-auto md:min-w-0 bg-white border border-[var(--border-subtle)] p-3 space-y-3"
                >
                  <div className="aspect-square w-full bg-[#F3EFE6] pt-skeleton" />
                  <div className="h-4 w-4/5 bg-[#1E4D3B]/10 pt-skeleton" />
                  <div className="h-4 w-2/5 bg-[#1E4D3B]/15 pt-skeleton" />
                </div>
              ))
            : displayedBestSellers.map((product) => (
                <div
                  key={product.id}
                  className="w-[42vw] min-w-[165px] shrink-0 snap-start md:w-auto md:min-w-0"
                >
                  <ProductCard
                    product={product}
                    onNavigate={onNavigate}
                    onQuickAdd={(p) => onRequestAddToCart(p, 1, p.variants[0]?.id)}
                  />
                </div>
              ))}
        </div>
      </section>

      {/* Khối 3: 6 Mục Tiêu Sức Khỏe */}
      <section
        aria-label="Chọn nhanh theo 6 mục tiêu sức khỏe"
        className="w-full bg-white border-t border-b border-[var(--border-subtle)]"
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-7 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 mb-5 sm:mb-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
                Ăn Lành · Hưởng Phúc · Sống Thọ
              </p>
              <h2 className="font-serif-display text-xl sm:text-2xl md:text-[28px] font-bold text-[var(--color-primary)]">
                Chọn Nhanh Theo Mục Tiêu Sức Khỏe Của Bạn
              </h2>
            </div>
            <a
              href="/collections/all"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/collections/all');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0"
            >
              <span>Xem tất cả {allProducts.length} sản phẩm</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
            {healthGoalStats.map((goal) => (
              <a
                key={goal.slug}
                href={`/collections/all?goal=${goal.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/collections/all?goal=${goal.slug}`);
                }}
                className="group bg-[var(--bg-page)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--color-primary)] p-3 sm:p-5 flex flex-col sm:flex-row items-start gap-2.5 sm:gap-3.5 transition-all"
              >
                <span className="w-9 h-9 sm:w-10 sm:h-10 bg-white border border-[var(--border-subtle)] group-hover:border-[var(--color-primary)]/40 flex items-center justify-center shrink-0">
                  {renderGoalIcon(goal.iconKey)}
                </span>
                <div className="flex-1 min-w-0 space-y-1 w-full">
                  <h3 className="font-sans-ui text-[14px] sm:text-[15px] font-bold text-[var(--color-primary)] group-hover:text-[var(--color-accent)] transition-colors leading-snug line-clamp-2">
                    {goal.name}
                  </h3>
                  <p className="hidden sm:block text-[13px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {goal.description}
                  </p>
                  <div className="pt-0.5 sm:pt-1.5 flex items-center justify-between text-xs font-semibold text-[var(--text-main)]">
                    <span className="tabular-nums text-[var(--color-primary)]">
                      {goal.active_sku_count} sản phẩm
                      <span className="hidden sm:inline">
                        {' '}
                        · Chu kỳ {goal.reorder_cycle_days} ngày
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-[var(--color-primary)] shrink-0 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Khối 4: Combo & Ưu Đãi Tiết Kiệm */}
      <section className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 pt-10 md:pt-14 pb-10 md:pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 mb-6 sm:mb-8">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Sản Phẩm Được Tin Dùng Nhất
            </p>
            <h2 className="font-serif-display text-2xl md:text-[30px] font-bold text-[var(--color-primary)]">
              Combo &amp; Ưu Đãi Tiết Kiệm
            </h2>
          </div>

          <a
            href="/collections/combo-lieu-trinh"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/collections/combo-lieu-trinh');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0"
          >
            <span>Xem tất cả combo &amp; ưu đãi</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {isLoading && displayedCombos.length === 0
            ? [0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[var(--border-subtle)] p-3 space-y-3"
                >
                  <div className="aspect-square w-full bg-[#F3EFE6] pt-skeleton" />
                  <div className="h-4 w-4/5 bg-[#1E4D3B]/10 pt-skeleton" />
                  <div className="h-4 w-2/5 bg-[#1E4D3B]/15 pt-skeleton" />
                </div>
              ))
            : displayedCombos.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onNavigate={onNavigate}
                  onQuickAdd={(p) => onRequestAddToCart(p, 1, p.variants[0]?.id)}
                />
              ))}
        </div>
      </section>

      {/* Khối 4: Trust Strip — GPKD 089185004882, 5 Không, Đồng Kiểm & Hotline Tư Vấn */}
      <section className="w-full bg-[var(--bg-surface)] pt-ambient-motif border-t border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 sm:py-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          <div className="flex items-start gap-3.5">
            <ShieldCheck className="w-6 h-6 text-[var(--color-primary)] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-sans-ui text-[14.5px] font-bold text-[var(--text-main)]">
                Hộ Kinh Doanh Minh Bạch
              </h2>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                GPKD số <strong className="text-[var(--text-main)] tabular-nums">089185004882</strong> · Đã thông báo Bộ Công Thương.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Leaf className="w-6 h-6 text-[var(--color-primary)] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-sans-ui text-[14.5px] font-bold text-[var(--text-main)]">
                Cam Kết Thực Dưỡng 5 Không
              </h2>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Không chất bảo quản, không bột ngọt, không phẩm màu, minh bạch thành phần.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Truck className="w-6 h-6 text-[var(--color-primary)] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-sans-ui text-[14.5px] font-bold text-[var(--text-main)]">
                Đồng Kiểm Khi Nhận Hàng
              </h2>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Mở hộp kiểm tra trước khi thanh toán.
                {buildRewardsSummaryLine(settings, 'short')
                  ? ` ${buildRewardsSummaryLine(settings, 'short')}.`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Phone className="w-6 h-6 text-[var(--color-primary)] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-sans-ui text-[14.5px] font-bold text-[var(--text-main)]">
                Tư Vấn Thực Dưỡng 1-1
              </h2>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Hotline / Zalo:{' '}
                <a
                  href={`tel:${settings.primary_phone}`}
                  onClick={() => track('generate_lead', { lead_source: 'home_trust_hotline' })}
                  className="font-bold text-[var(--color-accent)] hover:underline tabular-nums"
                >
                  0767.518.592 - 0858.816.070
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Khối 5: Ba Nhóm Nguyên Liệu Cốt Lõi */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 md:pt-16">
        <div className="text-center max-w-xl mx-auto mb-7 sm:mb-8 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
            Tinh hoa gian bếp thuận tự nhiên
          </p>
          <h2 className="font-serif-display text-2xl md:text-[30px] font-bold text-[var(--color-primary)]">
            Ba Nhóm Nguyên Liệu Cốt Lõi
          </h2>
        </div>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible">
          {CORE_CATEGORY_CARDS.map((cat) => {
            const bgPhoto = coreCategoryPhotoMap.get(cat.handle) || cat.imageUrl;
            return (
              <a
                key={cat.handle}
                href={`/collections/${cat.handle}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/collections/${cat.handle}`);
                }}
                className="group relative w-[78vw] min-w-[240px] shrink-0 snap-start h-[140px] sm:h-auto md:w-auto md:min-w-0 md:aspect-[16/10] overflow-hidden bg-[#1E4D3B] block"
              >
                <img
                  src={bgPhoto}
                  alt={cat.imageAlt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-[#1E4D3B]/70 md:bg-gradient-to-b md:from-[#1E4D3B]/20 md:to-[#1E4D3B]/88" />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 text-white space-y-1 sm:space-y-1.5">
                  <h3 className="font-serif-display text-lg sm:text-xl font-bold text-white leading-snug">
                    {cat.title}
                  </h3>
                  <p className="hidden sm:block text-xs sm:text-[13px] text-white/85 leading-relaxed line-clamp-2">
                    {cat.description}
                  </p>
                  <span className="inline-flex items-center gap-1.5 pt-0.5 sm:pt-2 text-xs font-bold uppercase tracking-wider text-[#F4D9B8] group-hover:text-white transition-colors">
                    <span>Xem ngay</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Khối 6: Câu Chuyện Phúc Thọ & Chứng Nhận VSATTP/GPKD */}
      <section className="w-full bg-[var(--bg-surface)] pt-ambient-motif mt-14 sm:mt-16 border-t border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-hidden border border-[var(--border-subtle)] bg-white">
              <img
                src={BRAND_IMAGES.aboutStore}
                alt="Không gian cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ với kệ gỗ trưng bày gạo lứt, đậu hạt và trà thảo mộc"
                loading="lazy"
                decoding="async"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STORE_CERTIFICATES.map((cert) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => setSelectedCert(cert)}
                  className="bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)] p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer group"
                >
                  <Award className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[var(--text-main)] group-hover:text-[var(--color-primary)] leading-snug">
                      {cert.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                      {cert.code}
                    </p>
                  </div>
                  <ZoomIn className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--color-accent)] shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Câu chuyện thương hiệu
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-bold text-[var(--color-primary)] leading-tight">
              Thực Dưỡng Phúc Thọ – Gìn Giữ Bữa Ăn Lành Từ Tâm
            </h2>

            <div className="space-y-3.5 text-[15px] text-[var(--text-main)] leading-relaxed">
              <p>
                Với phương châm <strong>Ăn Lành – Hưởng Phúc – Sống Thọ</strong>, Cửa Hàng Thực
                Dưỡng Hiện Đại Phúc Thọ tuyển chọn tỉ mỉ từng bao gạo lứt nguyên cám, chai tương
                Tamari ủ lên men tự nhiên, hộp canh dưỡng sinh và các loại ngũ cốc đậu hạt sạch đạt
                tiêu chuẩn an toàn thực phẩm.
              </p>
              <p className="text-[var(--text-muted)]">
                Chúng tôi tin rằng thực dưỡng không phải là sự kiêng khem khắc khổ, mà là hành trình
                trở về với nguyên liệu thuần khiết, dễ nấu và ngon miệng cho mọi thế hệ trong gia
                đình. Mỗi đơn hàng gửi đi đều đi kèm sự tận tâm và tư vấn chân thành từ đội ngũ Phúc
                Thọ.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href="/pages/ve-chung-toi"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/pages/ve-chung-toi');
                }}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <span>Tìm hiểu câu chuyện Phúc Thọ</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/lien-he"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/lien-he');
                }}
                className="text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] underline underline-offset-4"
              >
                Ghé cửa hàng tại Bình Hưng, TP.HCM
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Khối 7: Đánh Giá Xác Thực Từ Khách Đã Mua Hàng (D1 Real Reviews) */}
      <CustomerReviewsSection
        allProducts={allProducts}
        cartItems={cart}
        onNavigate={onNavigate}
      />

      {/* Khối 8: Cẩm Nang Thực Dưỡng — 3 Bài Tiêu Biểu + CTA tới thư viện 50 bài */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-14 md:pt-16 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-7 sm:mb-8">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Kiến thức thực dưỡng hiện đại · Gắn giỏ hàng trực tiếp
            </p>
            <h2 className="font-serif-display text-2xl md:text-[30px] font-bold text-[var(--color-primary)]">
              Cẩm Nang Thực Dưỡng &amp; Thực Đơn Lành
            </h2>
          </div>
          <a
            href="/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cam-nang-suc-khoe');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0"
          >
            <span>Xem tất cả {HEALTH_ARTICLE_META.length} bài chuyên môn</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {featuredGuideCards.map((card) => {
            const { article, goalBadge, linkedProducts, bundleTotal, variantIdsCsv, coverUrl } =
              card;
            const articleUrl = `/cam-nang-suc-khoe/${article.slug}`;

            return (
              <article
                key={article.id}
                className="group bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)]/55 transition-all flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <a
                    href={articleUrl}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(articleUrl);
                    }}
                    className="relative block aspect-[16/9] overflow-hidden bg-[#FAF7F2]"
                  >
                    <img
                      src={resolveArticleImageSrc(coverUrl)}
                      alt={article.cover_image_alt || article.title}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied) return;
                        img.dataset.fallbackApplied = '1';
                        img.src = article.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 bg-[var(--color-primary)]/95 text-white text-[10.5px] font-bold tracking-wide shadow-sm">
                      {goalBadge}
                    </span>
                  </a>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>Thực Dưỡng Phúc Thọ</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.reading_minutes} phút đọc</span>
                    </div>

                    <h3 className="font-editorial text-[16.5px] font-bold text-[var(--color-primary)] leading-snug line-clamp-2 min-h-[44px] group-hover:text-[var(--color-accent)] transition-colors">
                      <a
                        href={articleUrl}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(articleUrl);
                        }}
                      >
                        {article.title}
                      </a>
                    </h3>

                    <p className="text-[13px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                      {article.meta_description}
                    </p>

                    {linkedProducts.length > 0 && (
                      <div className="p-3 bg-[#FAF7F2] border border-[#E5DEC9] space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#2D4A3E]">
                            Nguyên liệu trong thực đơn ({linkedProducts.length} món)
                          </span>
                          <span className="font-bold text-[var(--color-accent)] tabular-nums">
                            {formatVND(bundleTotal)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center -space-x-1 shrink-0">
                            {linkedProducts.map((prod) => (
                              <img
                                key={prod.id}
                                src={resolveProductImageSrc(prod.images[0])}
                                alt={formatProductTitle(prod.title)}
                                title={formatProductTitle(prod.title)}
                                loading="lazy"
                                decoding="async"
                                className="w-8 h-8 object-contain bg-white border border-[#E5DEC9] p-0.5"
                              />
                            ))}
                          </div>
                          <p className="text-[11px] text-[#52605A] leading-tight line-clamp-2 flex-1">
                            {linkedProducts.map((p) => formatProductTitle(p.title)).join(' · ')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={articleUrl}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(articleUrl);
                    }}
                    className="min-h-[44px] px-3 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>Đọc chi tiết</span>
                  </a>

                  {linkedProducts.length > 0 && (
                    <button
                      type="button"
                      data-variant-ids={variantIdsCsv}
                      onClick={() =>
                        onBatchAddToCart(
                          linkedProducts.map((p) => ({ product: p, quantity: 1 })),
                          linkedProducts.length >= 2
                        )
                      }
                      className="min-h-[44px] px-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                      <span>+ Thêm bộ ({linkedProducts.length} món)</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
          <a
            href="/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cam-nang-suc-khoe');
            }}
            className="inline-flex items-center gap-2 min-h-[44px] px-6 bg-white border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-bold uppercase tracking-wider transition-colors"
          >
            <span>Khám phá trọn bộ {HEALTH_ARTICLE_META.length} bài Cẩm Nang Sức Khỏe</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Khối 9: Thư Viện Video Thực Dưỡng — Compact CTA Banner */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 md:pt-14 pb-10">
        <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9C6644]">
              Học liệu Video · Duy Võ (@quocduy2401)
            </p>
            <h2 className="font-serif-display text-2xl md:text-[26px] font-bold text-[#1E4D3B]">
              Thư Viện 12 Video Thực Dưỡng &amp; Chuyên Luận Đông – Tây Y
            </h2>
            <p className="text-sm text-[#5B564D] leading-relaxed">
              Xem trọn bộ 12 chuyên đề hướng dẫn thực hành gạo lứt, đậu hạt, canh dưỡng sinh kèm mốc thời gian tua nhanh và gợi ý nguyên liệu dễ áp dụng cho gia đình.
            </p>
          </div>
          <a
            href="/thu-vien-video-thuc-duong"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/thu-vien-video-thuc-duong');
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 bg-[#1E4D3B] hover:bg-[#163A2C] text-white text-xs sm:text-sm font-bold uppercase tracking-wider shrink-0 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Mở Thư Viện Video (12 chuyên đề)</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* VSATTP / GPKD Certificate Lightbox Modal */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="bg-white max-w-lg w-full border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[var(--color-primary)] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E8C9A6]" />
                <span className="font-serif-display font-bold text-sm">{selectedCert.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                aria-label="Đóng chứng nhận"
                className="cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-2">
                <ShieldCheck className="w-10 h-10 text-[var(--color-primary)] mx-auto" />
                <p className="font-serif-display text-lg font-bold text-[var(--color-primary)]">
                  {selectedCert.title}
                </p>
                <p className="text-xs font-semibold text-[var(--color-accent)]">
                  {selectedCert.code}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{selectedCert.subtitle}</p>
              </div>
              <p className="text-sm text-[var(--text-main)] leading-relaxed">
                {selectedCert.details}
              </p>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="w-full min-h-[44px] py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
