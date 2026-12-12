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
  Clock,
} from 'lucide-react';
import type {
  StoreSettings,
  Collection,
  Product,
  Article,
  CartItem,
  AdminUser,
  OmniThreadChannel,
} from '../types/commerce';
import { resolveProductImageSrc } from '../data/catalog';
import { HEALTH_ARTICLES_20, HEALTH_CLUSTERS } from '../data/healthArticles20';
import { resolveArticleImageSrc } from '../components/HealthArticleComponents';
import { VIDEO_LIBRARY_12, getVideoThumbnailUrl } from '../data/videoLibrary12';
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
import { ProductCard } from '../components/ProductCard';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { OmniCommentsSection } from '../components/OmniCommentsSection';

interface HomePageProps {
  settings: StoreSettings;
  featuredBanners: Collection[];
  allProducts: Product[];
  newProducts: Product[];
  bestSellingProducts: Product[];
  articles: Article[];
  cart: CartItem[];
  adminToken?: string | null;
  adminUser?: AdminUser | null;
  onOpenAdminDrawer?: (initialChannel?: OmniThreadChannel | 'all') => void;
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
  adminToken = null,
  adminUser = null,
  onOpenAdminDrawer,
  onNavigate,
  onRequestAddToCart,
  onBatchAddToCart,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [productTab, setProductTab] = useState<'best-sellers' | 'combos'>('best-sellers');
  const [newBatchCluster, setNewBatchCluster] = useState<'batch3' | 'all' | 5 | 6 | 7 | 8 | 9 | 10>('batch3');
  const [showAll20New, setShowAll20New] = useState<boolean>(false);
  const [selectedCert, setSelectedCert] = useState<CertBadgeItem | null>(null);

  const slides = UPGRADED_HERO_SLIDES;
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
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeSlide] || slides[0];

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

  const activeProducts = productTab === 'best-sellers' ? displayedBestSellers : displayedCombos;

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
          HEALTH_ARTICLES_20.find((a) => a.id === pick.articleId) || HEALTH_ARTICLES_20[idx];
        if (!art) return null;

        const handles = Array.from(
          new Set([
            ...art.combo_cta.product_handles,
            ...art.product_links.map((l) => l.product_handle),
          ])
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
      {/* Khối 2: Hero Carousel — Clean Editorial Photography + Dynamic Theme Scrim */}
      <section
        aria-label="Giới thiệu nổi bật"
        className="w-full relative overflow-hidden bg-[var(--color-primary-dark)]"
      >
        <div className="relative min-h-[420px] sm:min-h-[470px] md:min-h-[540px] flex items-center">
          <img
            src={currentSlide.imageUrl}
            alt={currentSlide.imageAlt}
            className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
          />
          {/* Directional themed scrim ensuring >= 9:1 contrast for left-aligned text */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(95deg, rgb(var(--hero-scrim-rgb) / 0.93) 0%, rgb(var(--hero-scrim-rgb) / 0.80) 48%, rgb(var(--hero-scrim-rgb) / 0.28) 100%)',
            }}
          />

          <div className="relative z-10 max-w-[1280px] mx-auto w-full px-4 md:px-6 py-12 md:py-20">
            <div className="max-w-[600px] space-y-4 sm:space-y-5">
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#E8C9A6]">
                {currentSlide.tag}
              </p>

              <h1 className="font-serif-display text-[28px] sm:text-[40px] lg:text-[46px] font-bold text-white leading-[1.16] tracking-tight">
                {currentSlide.headline}
              </h1>

              <p className="text-sm sm:text-[15.5px] text-white/90 leading-relaxed max-w-[540px]">
                {currentSlide.description}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={currentSlide.primaryCtaLink}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(currentSlide.primaryCtaLink);
                  }}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-colors"
                >
                  <span>{currentSlide.primaryCtaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                {currentSlide.secondaryCtaText && currentSlide.secondaryCtaLink && (
                  <a
                    href={currentSlide.secondaryCtaLink}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(currentSlide.secondaryCtaLink!);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 sm:px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/60 text-white text-xs sm:text-[13px] font-semibold uppercase tracking-wider transition-colors backdrop-blur-[2px]"
                  >
                    <span>{currentSlide.secondaryCtaText}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Prev / Next Controls */}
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

          {/* Minimal Slide Indicators */}
          <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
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

      {/* Khối 3: 6 Quick-Select Health Goal Buttons right below Hero (Upgrade Plan v2) */}
      <section
        aria-label="Chọn nhanh theo 6 mục tiêu sức khỏe"
        className="w-full bg-white border-b border-[var(--border-subtle)]"
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {healthGoalStats.map((goal) => (
              <a
                key={goal.slug}
                href={`/collections/all?goal=${goal.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/collections/all?goal=${goal.slug}`);
                }}
                className="group bg-[var(--bg-page)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--color-primary)] p-4 sm:p-5 flex items-start gap-3.5 transition-all"
              >
                <span className="w-10 h-10 bg-white border border-[var(--border-subtle)] group-hover:border-[var(--color-primary)]/40 flex items-center justify-center shrink-0 mt-0.5">
                  {renderGoalIcon(goal.iconKey)}
                </span>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-sans-ui text-[15px] font-bold text-[var(--color-primary)] group-hover:text-[var(--color-accent)] transition-colors leading-snug">
                      {goal.name}
                    </h3>
                  </div>
                  <p className="text-[13px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {goal.description}
                  </p>
                  <div className="pt-1.5 flex items-center justify-between text-xs font-semibold text-[var(--text-main)]">
                    <span className="tabular-nums text-[var(--color-primary)]">
                      {goal.active_sku_count} sản phẩm · Chu kỳ {goal.reorder_cycle_days} ngày
                    </span>
                    <ArrowRight className="w-4 h-4 text-[var(--color-primary)] shrink-0 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Khối 4: Trust Strip — GPKD 089185004882, Đồng Kiểm & Hotline Tư Vấn Thực Dưỡng */}
      <section className="w-full bg-[var(--bg-surface)] pt-ambient-motif border-b border-[var(--border-subtle)]">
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
                Mở hộp kiểm tra trước khi thanh toán. Tặng Trà Lá Sen đơn 350K · Freeship từ 500K.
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
                  className="font-bold text-[var(--color-accent)] hover:underline tabular-nums"
                >
                  0767.518.592 - 0858.816.070
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Khối 5: 3 Core Ingredient Category Cards */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 md:pt-16">
        <div className="text-center max-w-xl mx-auto mb-7 sm:mb-8 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
            Tinh hoa gian bếp thuận tự nhiên
          </p>
          <h2 className="font-serif-display text-2xl md:text-[30px] font-bold text-[var(--color-primary)]">
            Ba Nhóm Nguyên Liệu Cốt Lõi
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {CORE_CATEGORY_CARDS.map((cat) => (
            <a
              key={cat.handle}
              href={`/collections/${cat.handle}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/collections/${cat.handle}`);
              }}
              className="group relative aspect-[16/10] overflow-hidden bg-[var(--color-primary-dark)] block"
            >
              <img
                src={cat.imageUrl}
                alt={cat.imageAlt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgb(var(--hero-scrim-rgb) / 0.08) 15%, rgb(var(--hero-scrim-rgb) / 0.88) 100%)',
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white space-y-1.5">
                <h3 className="font-serif-display text-xl font-bold text-white">{cat.title}</h3>
                <p className="text-xs sm:text-[13px] text-white/85 leading-relaxed line-clamp-2">
                  {cat.description}
                </p>
                <span className="inline-flex items-center gap-1.5 pt-2 text-xs font-bold uppercase tracking-wider text-[#F4D9B8] group-hover:text-white transition-colors">
                  <span>Xem ngay</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Khối 6: Best Sellers & Combo Tabs — Mobile 2-Col / Desktop 4-Col Pure White Product Cards */}
      <section className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 pt-14 md:pt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 mb-6 sm:mb-8">
          <div className="space-y-2">
            <h2 className="font-serif-display text-2xl md:text-[30px] font-bold text-[var(--color-primary)]">
              Sản Phẩm Được Tin Dùng Nhất
            </h2>
            <div
              className="flex items-center gap-5 sm:gap-6"
              role="tablist"
              aria-label="Nhóm sản phẩm nổi bật"
            >
              <button
                type="button"
                role="tab"
                aria-selected={productTab === 'best-sellers'}
                onClick={() => setProductTab('best-sellers')}
                className={`pb-1.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  productTab === 'best-sellers'
                    ? 'border-[var(--color-accent)] text-[var(--color-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--color-primary)]'
                }`}
              >
                Sản Phẩm Bán Chạy
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={productTab === 'combos'}
                onClick={() => setProductTab('combos')}
                className={`pb-1.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  productTab === 'combos'
                    ? 'border-[var(--color-accent)] text-[var(--color-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--color-primary)]'
                }`}
              >
                Combo &amp; Ưu Đãi Tiết Kiệm
              </button>
            </div>
          </div>

          <a
            href={
              productTab === 'best-sellers' ? '/collections/all' : '/collections/combo-lieu-trinh'
            }
            onClick={(e) => {
              e.preventDefault();
              onNavigate(
                productTab === 'best-sellers' ? '/collections/all' : '/collections/combo-lieu-trinh'
              );
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0"
          >
            <span>Xem tất cả sản phẩm</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {activeProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onNavigate={onNavigate}
              onQuickAdd={(p) => onRequestAddToCart(p, 1, p.variants[0]?.id)}
            />
          ))}
        </div>
      </section>

      {/* Khối 7: About Phúc Thọ & VSATTP Certifications */}
      <section className="w-full bg-[var(--bg-surface)] pt-ambient-motif mt-14 sm:mt-16 border-t border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Clean Store Interior Photo + Clickable Cert Badges */}
          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-hidden border border-[var(--border-subtle)] bg-white">
              <img
                src={BRAND_IMAGES.aboutStore}
                alt="Không gian cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ với kệ gỗ trưng bày gạo lứt, đậu hạt và trà thảo mộc"
                loading="lazy"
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

          {/* Right Column: Warm Editorial Story */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Câu chuyện thương hiệu
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-bold text-[var(--color-primary)] leading-tight">
              Thực Dưỡng Phúc Thọ – Gìn Giữ Bữa Ăn Lành Từ Tâm
            </h2>

            <div className="space-y-3.5 text-[14.5px] text-[var(--text-main)] leading-relaxed">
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

      {/* Khối 8: Social Proof — 200 Verified Customer Reviews Module */}
      <CustomerReviewsSection
        allProducts={allProducts}
        cartItems={cart}
        onNavigate={onNavigate}
      />

      {/* Khối 9: Cẩm Nang Thực Dưỡng — 3 Shoppable Articles */}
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
            <span>Xem tất cả {HEALTH_ARTICLES_20.length} bài chuyên môn</span>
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
                  {/* Real Editorial Photo + Top-Left Health Goal Badge */}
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
                      <span>Chuyên gia Thực Dưỡng Phúc Thọ</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.reading_minutes} phút đọc</span>
                    </div>

                    {/* H3 matches H1 inside the article 100% */}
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

                    {/* Mini Product Strip: Nguyên liệu trong thực đơn */}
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

                {/* Dual CTA Row: Đọc chi tiết + Thêm bộ vào giỏ */}
                <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={articleUrl}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(articleUrl);
                    }}
                    className="min-h-[40px] px-3 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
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
                      className="min-h-[40px] px-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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

        {/* Xuất Bản Trực Tiếp Trên Trang Chủ: 10 Bài Mới Nhất (Bài 41–50 · Cụm 9 & 10) + 20 Bài Cụm 5–8 */}
        {(() => {
          const allNewArticles = HEALTH_ARTICLES_20.filter((a) => a.id >= 21 && a.is_published === 1).sort(
            (a, b) => {
              const aG3 = a.id >= 41 ? 0 : 1;
              const bG3 = b.id >= 41 ? 0 : 1;
              if (aG3 !== bG3) return aG3 - bG3;
              return a.id - b.id;
            }
          );
          const batch3Articles = allNewArticles.filter((a) => a.id >= 41);
          const filteredBatch =
            newBatchCluster === 'batch3'
              ? batch3Articles
              : newBatchCluster === 'all'
                ? allNewArticles
                : allNewArticles.filter((a) => a.cluster_id === newBatchCluster);
          const visibleBatch =
            newBatchCluster === 'all' && !showAll20New
              ? filteredBatch.slice(0, 10)
              : filteredBatch;
          const orderedClusters = [
            ...HEALTH_CLUSTERS.filter((c) => c.id >= 9),
            ...HEALTH_CLUSTERS.filter((c) => c.id >= 5 && c.id <= 8),
          ];

          return (
            <div className="mt-10 pt-8 border-t border-[var(--border-subtle)] space-y-5">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7221]">
                    Vừa Xuất Bản · 10 Chuyên Đề Gói 3 (Bài 41 – 50) &amp; 30 Bài Mới (Cụm 5 – Cụm 10)
                  </p>
                  <h3 className="font-serif-display text-xl md:text-2xl font-bold text-[var(--color-primary)]">
                    Bài Viết Cẩm Nang Mới Cập Nhật (Bài 41 – 50)
                  </h3>
                </div>
                <a
                  href="/cam-nang-suc-khoe?batch=new"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/cam-nang-suc-khoe?batch=new');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0"
                >
                  <span>Mở thư viện lọc đủ 50 bài</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {/* Filter Tabs: Default Gói 3 (41–50) + Cụm 9 & 10 + Cụm 5–8 + Tất cả 30 bài mới */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setNewBatchCluster('batch3')}
                  className={`px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                    newBatchCluster === 'batch3'
                      ? 'bg-[#2D5A27] border-[#2D5A27] text-white'
                      : 'bg-[#FFFDF7] border-[#C89B3C] text-[#2D5A27] hover:border-[#2D5A27]'
                  }`}
                >
                  Mới nhất · Gói 3 (Bài 41–50)
                </button>
                <button
                  type="button"
                  onClick={() => setNewBatchCluster('all')}
                  className={`px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                    newBatchCluster === 'all'
                      ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                      : 'bg-white border-[var(--border-subtle)] text-[var(--color-primary)] hover:border-[var(--color-primary)]'
                  }`}
                >
                  Tất cả 30 bài mới (21–50)
                </button>
                {orderedClusters.map((c) => {
                  const isActive = newBatchCluster === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setNewBatchCluster(c.id as 5 | 6 | 7 | 8 | 9 | 10)}
                      className={`px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                          : c.id >= 9
                            ? 'bg-[#FFFDF7] border-[#C89B3C]/70 text-[#2D5A27] hover:border-[#2D5A27]'
                            : 'bg-white border-[var(--border-subtle)] text-[#374151] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                      }`}
                    >
                      Cụm {c.id}: {c.shortName} ({c.articleRange.replace('Bài ', '')})
                    </button>
                  );
                })}
              </div>

              {/* Grid of Newly Published Articles (shows all 10 Bài 41–50 by default!) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {visibleBatch.map((article) => {
                  const articleUrl = `/cam-nang-suc-khoe/${article.slug}`;
                  const isNewest = article.id >= 41;
                  return (
                    <article
                      key={article.id}
                      className="group bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)]/60 transition-colors flex flex-col justify-between overflow-hidden"
                    >
                      <div>
                        <a
                          href={articleUrl}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(articleUrl);
                          }}
                          className="relative block aspect-[16/10] overflow-hidden bg-[#FAF7F2]"
                        >
                          <img
                            src={resolveArticleImageSrc(article.cover_image_url)}
                            alt={article.cover_image_alt || article.title}
                            loading="lazy"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.dataset.fallbackApplied) return;
                              img.dataset.fallbackApplied = '1';
                              img.src = article.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#2D5A27]/95 text-white text-[10px] font-bold uppercase tracking-wider">
                            Bài {article.id} · Cụm {article.cluster_id}
                          </span>
                          {isNewest && (
                            <span className="absolute top-2 right-2 px-2 py-0.5 bg-[#C89B3C] text-white text-[10px] font-bold uppercase tracking-wider">
                              Mới
                            </span>
                          )}
                        </a>

                        <div className="p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[var(--color-primary)]" />
                              {article.reading_minutes} phút đọc
                            </span>
                            <span className="font-semibold text-[#9A7221]">
                              {article.product_links.length} sản phẩm
                            </span>
                          </div>
                          <h4 className="font-editorial text-[14px] font-bold text-[var(--color-primary)] leading-snug line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors">
                            <a
                              href={articleUrl}
                              onClick={(e) => {
                                e.preventDefault();
                                onNavigate(articleUrl);
                              }}
                            >
                              {article.title}
                            </a>
                          </h4>
                          <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                            {article.meta_description}
                          </p>
                        </div>
                      </div>

                      <div className="px-3.5 pb-3.5 pt-2 border-t border-[#F3EFE6]">
                        <a
                          href={articleUrl}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(articleUrl);
                          }}
                          className="inline-flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)]"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Đọc chi tiết</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {newBatchCluster === 'batch3' && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewBatchCluster('all');
                      setShowAll20New(true);
                    }}
                    className="min-h-[42px] px-5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Xem thêm 20 bài Cụm 5–8 (đủ 30 bài mới)
                  </button>
                )}
                {newBatchCluster === 'all' && filteredBatch.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAll20New((prev) => !prev)}
                    className="min-h-[42px] px-5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    {showAll20New
                      ? 'Thu gọn danh sách 30 bài mới'
                      : `Xem đủ tất cả ${filteredBatch.length} bài mới ngay tại đây (+${filteredBatch.length - 10} bài)`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('/cam-nang-suc-khoe')}
                  className="min-h-[42px] px-5 bg-white border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[#FAF7F2] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Mở thư viện đủ {HEALTH_ARTICLES_20.length} bài (10 cụm)
                </button>
              </div>
            </div>
          );
        })()}
      </section>

      {/* Khối 10: Thư Viện Video Thực Dưỡng — 3 Flagship Lectures (Duy Võ @quocduy2401) */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 md:pt-14 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9C6644]">
              Học liệu Video · Duy Võ (@quocduy2401)
            </p>
            <h2 className="font-serif-display text-2xl md:text-[28px] font-bold text-[#1B4332]">
              Thư Viện Video Thực Dưỡng &amp; Chuyên Luận Đông – Tây Y
            </h2>
          </div>
          <a
            href="/thu-vien-video-thuc-duong"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/thu-vien-video-thuc-duong');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:text-[#D97706] transition-colors shrink-0"
          >
            <span>Mở toàn bộ 12 video &amp; chuyên luận</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[VIDEO_LIBRARY_12[0], VIDEO_LIBRARY_12[3], VIDEO_LIBRARY_12[5]].map((video) => {
            const videoHref = `/thu-vien-video-thuc-duong?v=${encodeURIComponent(video.videoId)}`;
            return (
              <article
                key={video.videoId}
                className="group bg-[#FAF7F2] border border-[#E5DEC9] hover:border-[#1B4332]/50 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <a
                    href={videoHref}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(videoHref);
                    }}
                    className="block relative aspect-video bg-[#1B4332] overflow-hidden"
                  >
                    <img
                      src={getVideoThumbnailUrl(video.videoId)}
                      alt={video.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                      <span className="w-11 h-11 rounded-full bg-[#1B4332]/90 group-hover:bg-[#D97706] text-white flex items-center justify-center shadow-lg transition-colors">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </div>
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#1B4332]/90 text-[#F6DCA8] text-[10px] font-semibold">
                      {video.highlightBadge}
                    </span>
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 bg-black/75 text-white text-[10px] font-semibold tabular-nums">
                      <Clock className="w-2.5 h-2.5 text-[#F6C453]" />
                      <span>{video.duration}</span>
                    </span>
                  </a>

                  <div className="p-4 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#9C6644]">{video.topic}</p>
                    <h3 className="font-serif-display text-[15px] font-bold text-[#1B4332] leading-snug line-clamp-2">
                      <a
                        href={videoHref}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(videoHref);
                        }}
                        className="hover:text-[#D97706] transition-colors"
                      >
                        {video.title}
                      </a>
                    </h3>
                    <p className="text-xs text-[#5B564D] leading-relaxed line-clamp-2">
                      {video.summary}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-[#EAE3D2] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] text-[#5B564D]">
                    {video.chapters.length} mốc tua · {video.linkedProducts.length} SP thực hành
                  </span>
                  <a
                    href={videoHref}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(videoHref);
                    }}
                    className="font-bold text-[#1B4332] hover:text-[#D97706] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Xem ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Khối 11: Hỏi đáp & Bình luận Đa kênh (Khách công khai + Tab Sàn riêng cho Admin) */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 pb-10">
        <OmniCommentsSection
          adminToken={adminToken}
          adminUser={adminUser}
          onOpenAdminDrawer={onOpenAdminDrawer}
        />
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
