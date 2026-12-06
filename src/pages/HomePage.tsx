import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Leaf,
  ShieldCheck,
  Truck,
  ArrowRight,
  Star,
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
} from 'lucide-react';
import type { StoreSettings, Collection, Product, Article } from '../types/haravan';
import {
  UPGRADED_HERO_SLIDES,
  CORE_CATEGORY_CARDS,
  CUSTOMER_TESTIMONIALS,
  STORE_CERTIFICATES,
  BRAND_IMAGES,
  resolveBlogCoverImage,
  type CertBadgeItem,
} from '../data/upgradeContent';
import { getHealthGoalStats, type HealthGoalDefinition } from '../data/v2Catalog';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  settings: StoreSettings;
  featuredBanners: Collection[];
  allProducts: Product[];
  newProducts: Product[];
  bestSellingProducts: Product[];
  articles: Article[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  allProducts,
  newProducts,
  bestSellingProducts,
  articles,
  onNavigate,
  onRequestAddToCart,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [productTab, setProductTab] = useState<'best-sellers' | 'combos'>('best-sellers');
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
  const featuredArticles = articles.slice(0, 3);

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

      {/* Khối 8: Social Proof — 3 Customer Review Cards */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-14 md:pt-16">
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-9 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
            Cảm nhận khách hàng
          </p>
          <h2 className="font-serif-display text-2xl md:text-[30px] font-bold text-[var(--color-primary)]">
            Niềm Tin Từ Hàng Nghìn Bữa Cơm Lành
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {CUSTOMER_TESTIMONIALS.map((review) => (
            <article
              key={review.id}
              className="bg-white border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3.5">
                <div className="flex items-center gap-0.5 text-[#D9822B]" aria-label="5 trên 5 sao">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-[14px] text-[var(--text-main)] leading-relaxed">
                  “{review.quote}”
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--border-subtle)]/70 space-y-1">
                <p className="text-sm font-bold text-[var(--color-primary)]">
                  {review.name}{' '}
                  <span className="font-normal text-xs text-[var(--text-muted)]">
                    · {review.location}
                  </span>
                </p>
                <a
                  href={`/products/${review.productHandle}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/products/${review.productHandle}`);
                  }}
                  className="inline-block text-xs text-[var(--color-accent)] hover:underline"
                >
                  Đã mua: {review.purchasedProduct}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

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
            href="/blogs/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/blogs/cam-nang-suc-khoe');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors shrink-0"
          >
            <span>Xem tất cả bài viết</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {featuredArticles.map((article, idx) => {
            const photoUrl = resolveBlogCoverImage(article.handle, idx);
            return (
              <article
                key={article.id}
                className="group bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)]/45 transition-all flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <a
                    href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                    }}
                    className="block aspect-[16/9] overflow-hidden bg-[var(--bg-surface)]"
                  >
                    <img
                      src={photoUrl}
                      alt={article.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </a>
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>{article.author || 'Thực Dưỡng Phúc Thọ'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.read_time || '4 phút đọc'}</span>
                    </div>
                    <h3 className="font-serif-display text-[17px] font-bold text-[var(--color-primary)] leading-snug line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors">
                      <a
                        href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                        }}
                      >
                        {article.title}
                      </a>
                    </h3>
                    <p className="text-[13px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <a
                    href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Đọc chi tiết</span>
                  </a>
                </div>
              </article>
            );
          })}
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
