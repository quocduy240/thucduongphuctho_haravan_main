import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  Phone,
  Check,
  Clock,
  Sparkles,
  Scale,
  ChefHat,
  Plus,
  Minus,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Leaf,
  ZoomIn,
  X,
  Star,
  MessageSquare,
  MessageCircle,
  CalendarCheck2,
  RotateCcw,
} from 'lucide-react';
import type {
  Product,
  ProductVariant,
  ProductReview,
  AdminUser,
  OmniThreadChannel,
  StoreSettings,
} from '../types/commerce';
import {
  formatVND,
  calculateDiscountPercent,
  formatProductTitle,
  SHIPPING_FEE_HCM,
  SHIPPING_FEE_PROVINCE,
  pricePerKg,
  extractWeightGrams,
  isWeightPricedProduct,
} from '../utils/commerceRules';
import {
  formatExpiryBadge,
  getEffectiveCartRewards,
  evaluateCartRewards,
} from '../utils/cartRewards';
import { track } from '../utils/analytics';
import { resolveProductImageSrc, buildProductSrcSet } from '../data/catalogMedia';
import {
  enrichProductV2,
  getSmartBundleForProduct,
  V2_HEALTH_GOAL_BY_SLUG,
  type SmartBundleResult,
  type PrepStep,
  type YinYangNature,
} from '../data/v2Catalog';
import { PhucThoApi } from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { SocialShareBar } from '../components/SocialShareKit';
import type { SharePayload } from '../utils/socialShare';
import { RelatedArticlesForProduct } from '../components/RelatedArticlesForProduct';
import {
  PhucThoWatermarkSeal,
  ProductAuthenticBadge,
} from '../components/PhucThoWatermarkSeal';
import { OmniCommentsSection } from '../components/OmniCommentsSection';

interface ProductDetailPageProps {
  productHandle: string;
  allProducts: Product[];
  cartSubtotal: number;
  settings?: StoreSettings | null;
  adminToken?: string | null;
  adminUser?: AdminUser | null;
  onOpenAdminDrawer?: (initialChannel?: OmniThreadChannel | 'all') => void;
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBuyNow: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productHandle,
  allProducts,
  cartSubtotal,
  settings = null,
  adminToken = null,
  adminUser = null,
  onOpenAdminDrawer,
  onNavigate,
  onRequestAddToCart,
  onBuyNow,
  onBatchAddToCart,
}) => {
  const product = useMemo(
    () => allProducts.find((p) => p.handle === productHandle) || null,
    [allProducts, productHandle]
  );

  const localEnriched = useMemo(
    () => (product ? enrichProductV2(product) : null),
    [product]
  );
  const localBundle = useMemo(
    () => (product ? getSmartBundleForProduct(product, allProducts) : null),
    [product, allProducts]
  );

  const [v2Detail, setV2Detail] = useState<{
    five_no_flags: string[];
    prep_steps: PrepStep[];
    yin_yang_nature: YinYangNature;
    yin_yang_note: string;
    prep_minutes: number;
    diet_tags: string[];
    clean_ingredients: string;
    smart_bundle: SmartBundleResult;
  } | null>(null);

  const [selectedVariantId, setSelectedVariantId] = useState<number>(
    product?.variants[0]?.id ?? 0
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedBundleIds, setSelectedBundleIds] = useState<number[]>([]);
  const [comboJustAdded, setComboJustAdded] = useState(false);
  const [showFullHtmlDesc, setShowFullHtmlDesc] = useState(false);
  const [liveVariants, setLiveVariants] = useState<ProductVariant[] | null>(null);
  const [liveReviews, setLiveReviews] = useState<ProductReview[]>([]);
  const [reviewName, setReviewName] = useState('');
  const [reviewPhone, setReviewPhone] = useState('');
  const [reviewOrderCode, setReviewOrderCode] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewIsQuestion, setReviewIsQuestion] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [fiveNoOpen, setFiveNoOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [yinYangOpen, setYinYangOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [webQaOpen, setWebQaOpen] = useState(false);
  const [showAllBundleItems, setShowAllBundleItems] = useState(false);

  // Fetch authoritative /api/v2/products/:slug detail + Smart Bundle + Live Reviews + Batch Expiry
  useEffect(() => {
    let active = true;
    setSelectedImageIdx(0);
    setQuantity(1);
    setComboJustAdded(false);
    setShowFullHtmlDesc(false);
    setReviewFeedback(null);
    setReviewFormOpen(false);
    setWebQaOpen(false);
    setShowAllBundleItems(false);
    setLiveVariants(null);

    if (product?.variants[0]?.id) {
      setSelectedVariantId(product.variants[0].id);
    }

    if (localBundle) {
      setSelectedBundleIds(localBundle.items.slice(0, 1).map((i) => i.product.id));
    }

    PhucThoApi.getV2ProductDetail(productHandle, allProducts)
      .then((res) => {
        if (!active || !res) return;
        setV2Detail({
          five_no_flags: res.five_no_flags,
          prep_steps: res.prep_steps,
          yin_yang_nature: res.yin_yang_nature,
          yin_yang_note: res.yin_yang_note,
          prep_minutes: res.prep_minutes,
          diet_tags: res.diet_tags,
          clean_ingredients: res.clean_ingredients,
          smart_bundle: res.smart_bundle,
        });
        if (Array.isArray(res.product?.variants) && res.product.variants.length > 0) {
          setLiveVariants(res.product.variants);
        }
        setSelectedBundleIds(res.smart_bundle.items.slice(0, 1).map((i) => i.product.id));
      })
      .catch(() => {
        // Local fallback already active
      });

    PhucThoApi.getProductByHandle(productHandle)
      .then((res) => {
        if (!active) return;
        setLiveReviews(Array.isArray(res.reviews) ? res.reviews : []);
        if (Array.isArray(res.product?.variants) && res.product.variants.length > 0) {
          setLiveVariants((prev) => prev || res.product.variants);
        }
      })
      .catch(() => {
        if (active) setLiveReviews([]);
      });

    return () => {
      active = false;
    };
  }, [productHandle, product?.id]);

  // Track view_item once per product load (strictly consent-gated)
  useEffect(() => {
    if (!product) return;
    const primaryVariant = product.variants[0];
    track('view_item', {
      currency: 'VND',
      value: primaryVariant?.price ?? 0,
      items: [
        {
          item_id: primaryVariant?.sku || String(product.id),
          item_name: formatProductTitle(product.title),
          price: primaryVariant?.price ?? 0,
          quantity: 1,
        },
      ],
    });
  }, [product?.id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !reviewName.trim() || !reviewComment.trim()) return;
    setReviewSubmitting(true);
    setReviewFeedback(null);
    try {
      const res = await PhucThoApi.submitProductReview({
        product_id: product.id,
        author_name: reviewName.trim(),
        author_phone: reviewPhone.trim() || undefined,
        order_code: reviewOrderCode.trim() || undefined,
        rating: reviewRating,
        content: reviewComment.trim(),
        review_type: reviewIsQuestion ? 'QA' : 'REVIEW',
      });
      setReviewFeedback(res.message);
      setReviewName('');
      setReviewPhone('');
      setReviewOrderCode('');
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      setReviewFeedback(
        err instanceof Error ? err.message : 'Không thể gửi đánh giá lúc này. Vui lòng thử lại.'
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts
      .filter(
        (p) =>
          p.status === 'active' &&
          p.id !== product.id &&
          p.collection_handles.some((h) => product.collection_handles.includes(h))
      )
      .slice(0, 4);
  }, [allProducts, product]);

  if (!product || !localEnriched) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-20 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold text-[var(--color-primary)]">
          Không tìm thấy sản phẩm
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Sản phẩm bạn tìm kiếm hiện không tồn tại hoặc đã cập nhật đường dẫn mới.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/collections/all')}
          className="min-h-[44px] px-6 py-2.5 bg-[var(--color-primary)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          Xem tất cả sản phẩm
        </button>
      </div>
    );
  }

  const effectiveVariants = liveVariants && liveVariants.length > 0 ? liveVariants : product.variants;
  const activeVariant =
    effectiveVariants.find((v) => v.id === selectedVariantId) || effectiveVariants[0];
  const expiryBadgeText = formatExpiryBadge(activeVariant?.nearest_expiry_date);
  const price = activeVariant?.price ?? 0;
  const compareAt = activeVariant?.compare_at_price ?? null;
  const discountPct = calculateDiscountPercent(price, compareAt);
  const cleanTitle = formatProductTitle(product.title);

  const images = product.images.length > 0 ? product.images : [];
  const mainImgSrc = resolveProductImageSrc(images[selectedImageIdx] || images[0]);
  const mainImgResponsive = buildProductSrcSet(mainImgSrc);

  const fiveNoFlags = v2Detail?.five_no_flags || localEnriched.v2.five_no_flags;
  const prepSteps = v2Detail?.prep_steps || localEnriched.v2.prep_steps;
  const yinYangNature = v2Detail?.yin_yang_nature || localEnriched.v2.yin_yang_nature;
  const yinYangNote = v2Detail?.yin_yang_note || localEnriched.v2.yin_yang_note;
  const prepMinutes = v2Detail?.prep_minutes || localEnriched.v2.prep_minutes;
  const heroTags = (v2Detail?.diet_tags || localEnriched.v2.diet_tags).slice(0, 3);
  const cleanIngredients =
    v2Detail?.clean_ingredients || localEnriched.v2.clean_ingredients;
  const smartBundle = v2Detail?.smart_bundle || localBundle;
  const primaryGoal =
    V2_HEALTH_GOAL_BY_SLUG.get(localEnriched.v2.primary_goal) || null;

  // Compute live selected Smart Bundle total (main product + checked bundle items)
  const selectedBundleItems = (smartBundle?.items || []).filter((item) =>
    selectedBundleIds.includes(item.product.id)
  );
  const bundleOriginalSum =
    price + selectedBundleItems.reduce((sum, item) => sum + item.unit_price, 0);
  const bundleDiscountPct = smartBundle?.discount_percent ?? 8;
  const bundleDiscountAmt =
    selectedBundleItems.length > 0
      ? Math.round((bundleOriginalSum * bundleDiscountPct) / 100)
      : 0;
  const bundleFinalSum = Math.max(0, bundleOriginalSum - bundleDiscountAmt);

  const toggleBundleItem = (id: number) => {
    setSelectedBundleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddSmartBundle = () => {
    const batch = [
      { product, quantity: 1 },
      ...selectedBundleItems.map((i) => ({ product: i.product, quantity: 1 })),
    ];
    onBatchAddToCart(batch, true);
    setComboJustAdded(true);
    window.setTimeout(() => setComboJustAdded(false), 2200);
  };

  const effectiveRewards = getEffectiveCartRewards(settings);
  const rewardsEval = evaluateCartRewards(cartSubtotal + price * quantity, effectiveRewards);
  const bundleRewardsEval = evaluateCartRewards(cartSubtotal + bundleFinalSum, effectiveRewards);
  const freeshipThreshold = rewardsEval.freeshipThreshold;
  const activeGrams = extractWeightGrams(activeVariant, product.title);
  const unitPricePerKg =
    product.show_contact_price !== 1 && isWeightPricedProduct(product)
      ? pricePerKg(price, activeGrams)
      : null;

  const zaloBase = (settings?.zalo_url || 'https://zalo.me/0767518592').trim();
  const zaloSep = zaloBase.includes('?') ? '&' : '?';
  const productZaloUrl = `${zaloBase}${zaloSep}text=${encodeURIComponent(
    `Tôi muốn hỏi thêm về sản phẩm: ${cleanTitle}`
  )}`;

  const productSharePayload: SharePayload = {
    type: 'product',
    title: cleanTitle,
    canonicalPath: `/products/${product.handle}`,
    priceText:
      product.show_contact_price === 1
        ? 'Liên hệ tư vấn'
        : activeVariant?.title && activeVariant.title.toLowerCase() !== 'default title'
          ? `${formatVND(price)} (${activeVariant.title})`
          : formatVND(price),
    category: product.product_type || 'Thực phẩm Thực Dưỡng',
    summary:
      cleanIngredients ||
      yinYangNote ||
      'Thực phẩm thực dưỡng nguyên chất đạt tiêu chuẩn 5 Không tại Thực Dưỡng Hiện Đại Phúc Thọ.',
    highlights: [
      yinYangNature ? `Tính chất thực dưỡng: ${yinYangNature}` : '',
      'Cam kết 5 Không: Không chất bảo quản, không hóa chất, không phụ gia độc hại',
      'Đồng kiểm khi nhận hàng · Đổi trả trong 07 ngày',
    ].filter(Boolean),
    imageUrl: mainImgSrc,
  };

  return (
    <div className="w-full bg-[var(--bg-page)] pb-24 sm:pb-16 pt-themed">
      {/* Breadcrumb Bar */}
      <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] py-2 sm:py-3">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-1.5 flex-nowrap sm:flex-wrap overflow-hidden">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[var(--text-muted)] hover:text-[var(--color-primary)] shrink-0"
          >
            Trang chủ
          </a>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]/60 shrink-0" />
          {primaryGoal && (
            <>
              <a
                href={`/collections/all?goal=${primaryGoal.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/collections/all?goal=${primaryGoal.slug}`);
                }}
                className="hidden sm:inline text-[var(--text-muted)] hover:text-[var(--color-primary)] shrink-0"
              >
                {primaryGoal.shortName}
              </a>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-[var(--text-muted)]/60 shrink-0" />
            </>
          )}
          <span className="text-[var(--color-primary)] font-semibold line-clamp-1 min-w-0">
            {cleanTitle}
          </span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-4 sm:pt-8 space-y-10 sm:space-y-12">
        {/* ====================================================================
            TẦNG 1: PRODUCT HERO — R2 Photo, Title Case, Max 3 Identity Tags, Consistent Variant, CTAs
            ==================================================================== */}
        <section
          aria-label="Thông tin sản phẩm chính"
          className="bg-white border border-[var(--border-subtle)] p-4 sm:p-6 lg:p-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
            {/* Left: Crisp R2 Photo on Pure White Canvas */}
            <div className="lg:col-span-5 space-y-3">
              <div className="relative aspect-[4/3] sm:aspect-square w-full bg-white border border-[var(--border-subtle)] overflow-hidden group">
                <img
                  key={mainImgSrc}
                  src={mainImgResponsive.src}
                  srcSet={mainImgResponsive.srcSet}
                  sizes="(max-width: 1024px) 100vw, 480px"
                  width={800}
                  height={800}
                  fetchPriority={selectedImageIdx === 0 ? 'high' : undefined}
                  decoding="async"
                  alt={cleanTitle}
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (el.getAttribute('srcset')) {
                      el.removeAttribute('srcset');
                      el.src = mainImgSrc;
                    }
                  }}
                  className="w-full h-full object-contain p-4 sm:p-6"
                />
                {discountPct > 0 && (
                  <span className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-[var(--color-accent)] text-white text-xs font-bold tabular-nums">
                    -{discountPct}%
                  </span>
                )}
                <ProductAuthenticBadge
                  label={
                    /hữu cơ|organic|tự nhiên/i.test(`${product.title} ${product.tags || ''}`)
                      ? '100% Thiên Nhiên'
                      : 'Chính hãng Phúc Thọ'
                  }
                  className="top-3 right-3"
                />
                <PhucThoWatermarkSeal
                  variant="seal"
                  position="bottom-right"
                  opacity={0.2}
                  tone="cream"
                  size={84}
                  className="bottom-3 right-3"
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Phóng to ảnh sản phẩm"
                  className="absolute bottom-3 left-3 z-10 w-9 h-9 bg-white/90 hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-white border border-[var(--border-subtle)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              {images.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {images.map((img, idx) => {
                    const thumbOrig = resolveProductImageSrc(img);
                    const thumbSrc = buildProductSrcSet(thumbOrig).src;
                    return (
                      <button
                        key={img.id || idx}
                        type="button"
                        onClick={() => setSelectedImageIdx(idx)}
                        className={`aspect-square bg-white border p-1 cursor-pointer transition-colors ${
                          idx === selectedImageIdx
                            ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
                            : 'border-[var(--border-subtle)] hover:border-[var(--color-primary)]/50'
                        }`}
                      >
                        <img
                          src={thumbSrc}
                          width={120}
                          height={120}
                          loading="lazy"
                          decoding="async"
                          alt={`${cleanTitle} - ảnh ${idx + 1}`}
                          onError={(e) => {
                            const el = e.currentTarget;
                            if (el.src !== thumbOrig) {
                              el.src = thumbOrig;
                            }
                          }}
                          className="w-full h-full object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Product Identity, Price (+price/kg), Max 3 Tags, Variant, Buy Actions, 3 Commitments */}
            <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5">
              {/* Primary Health Goal Kicker (Desktop: top; Mobile: below buy buttons) */}
              {primaryGoal && (
                <div className="order-6 lg:order-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <a
                    href={`/collections/all?goal=${primaryGoal.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/collections/all?goal=${primaryGoal.slug}`);
                    }}
                    className="font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)]"
                  >
                    {primaryGoal.name}
                  </a>
                  <span aria-hidden="true">·</span>
                  <span>Chu kỳ bổ sung {localEnriched.v2.reorder_cycle_days} ngày</span>
                </div>
              )}

              {/* Full Title Case Heading (Never Truncated) */}
              <h1 className="order-1 lg:order-2 font-serif-display text-2xl sm:text-[30px] font-bold text-[var(--text-main)] leading-snug">
                {cleanTitle}
              </h1>

              {/* Max 3 Featured Identity Tags (Desktop: below H1; Mobile: below Price) */}
              <div className="order-3 lg:order-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] font-semibold text-[var(--color-primary)]">
                {heroTags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span>{tag}</span>
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Chế biến ~{prepMinutes} phút</span>
                </span>
              </div>

              {/* Price Block + Price per kg + Expiry Badge (Mobile: right under H1) */}
              <div className="order-2 lg:order-4 space-y-2">
                <div className="py-3.5 sm:py-4 px-4 sm:px-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
                  {product.show_contact_price === 1 ? (
                    <span className="text-xl sm:text-2xl font-bold text-[#9A5B13]">
                      Giá: Liên hệ tư vấn
                    </span>
                  ) : (
                    <>
                      <span className="text-2xl sm:text-3xl font-bold text-[var(--color-accent)]">
                        {formatVND(price)}
                      </span>
                      {compareAt && compareAt > price && (
                        <span className="text-sm sm:text-base text-[var(--text-muted)] line-through">
                          {formatVND(compareAt)}
                        </span>
                      )}
                      {unitPricePerKg !== null && (
                        <span className="text-[13px] font-medium text-[var(--text-muted)]">
                          ≈ {formatVND(unitPricePerKg)}/kg
                        </span>
                      )}
                    </>
                  )}
                  <span className="ml-auto text-xs font-semibold text-[var(--color-primary)]">
                    Mã: {activeVariant?.sku || product.sku} · Còn hàng
                  </span>
                </div>
                {expiryBadgeText && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EAF3EE] border border-[#1E4D3B]/20 text-xs font-semibold text-[#1E4D3B] tabular-nums">
                    <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{expiryBadgeText}</span>
                  </div>
                )}
              </div>

              {/* Consistent Weight / Pack Variant Selector */}
              {product.variants.length > 0 && (
                <div className="order-4 lg:order-5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {activeVariant?.option1_label || 'Quy cách đóng gói'}:{' '}
                    <span className="text-[var(--text-main)]">{activeVariant?.title}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const active = v.id === activeVariant?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`min-h-[44px] px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                              : 'bg-white border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--color-primary)]'
                          }`}
                        >
                          {v.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Dual Primary CTAs + 3-Line Store Commitments */}
              <div className="order-5 lg:order-6 pt-1 space-y-3.5">
                {product.show_contact_price === 1 ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href="https://zalo.me/0767518592"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[200px] min-h-[48px] px-6 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Tư vấn Zalo: 0767.518.592</span>
                    </a>
                    <a
                      href="https://zalo.me/0858816070"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[200px] min-h-[48px] px-6 bg-[#B8863B] hover:bg-[#9E702B] text-white text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Tư vấn Zalo: 0858.816.070</span>
                    </a>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center border border-[var(--border-subtle)] bg-white">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="tap-44 w-11 h-12 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-surface)] cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-12 text-center text-base font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                        className="tap-44 w-11 h-12 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-surface)] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRequestAddToCart(product, quantity, activeVariant?.id)}
                      className="flex-1 min-w-[180px] min-h-[48px] px-6 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Thêm vào giỏ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onBuyNow(product, quantity, activeVariant?.id)}
                      className="flex-1 min-w-[160px] min-h-[48px] px-6 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Mua ngay</span>
                    </button>
                  </div>
                )}

                {/* 3-Line Trust Commitment Box */}
                <div className="p-3.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2 text-[13.5px] text-[var(--text-main)]">
                  <div className="flex items-start gap-2.5">
                    <Truck className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      Phí ship <strong>{formatVND(SHIPPING_FEE_HCM)}</strong> TP.HCM ·{' '}
                      <strong>{formatVND(SHIPPING_FEE_PROVINCE)}</strong> tỉnh khác — miễn phí từ{' '}
                      <strong className="text-[var(--color-primary)]">
                        {formatVND(freeshipThreshold)}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Đồng kiểm khi nhận hàng</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <RotateCcw className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <a
                        href="/pages/chinh-sach-doi-tra"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate('/pages/chinh-sach-doi-tra');
                        }}
                        className="font-semibold text-[var(--color-primary)] underline underline-offset-2 hover:text-[var(--color-accent)]"
                      >
                        Đổi trả trong 07 ngày
                      </a>
                    </span>
                  </div>
                  {settings?.delivery_estimate_text?.trim() && (
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Giao dự kiến: <strong>{settings.delivery_estimate_text.trim()}</strong>
                      </span>
                    </div>
                  )}
                </div>

                <SocialShareBar
                  payload={productSharePayload}
                  heading="Chia sẻ sản phẩm 1 chạm"
                  compact
                />
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            TẦNG 2: ORIGIN & PURITY — Minh bạch thành phần, Huy hiệu 5 Không & Tính chất Âm / Dương
            ==================================================================== */}
        <section
          aria-label="Minh bạch thành phần và chỉ số thực dưỡng"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Left 7 Cols: Audited Ingredients + 5-No Commitments */}
          <div className="lg:col-span-7 bg-white border border-[var(--border-subtle)] p-5 sm:p-7 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)]">
                Tầng 2 · Minh bạch nguồn gốc &amp; Độ tinh khiết
              </p>
              <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--color-primary)]">
                Thành Phần Kiểm Duyệt &amp; Cam Kết 5 Không
              </h2>
            </div>

            <div className="p-4 bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Bảng thành phần đã xác thực
              </p>
              <p className="text-[15px] text-[var(--text-main)] leading-relaxed">
                {cleanIngredients}
              </p>
              <p className="text-xs text-[var(--text-muted)] pt-1">
                Thương hiệu / Xuất xứ: <strong className="text-[var(--text-main)]">{product.vendor || 'Thực Dưỡng Phúc Thọ'}</strong> · Quy cách: <strong className="text-[var(--text-main)]">{activeVariant?.title}</strong>
              </p>
            </div>

            {/* Huy hiệu 5 Không (Thu gọn mặc định trên mobile <1024px) */}
            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setFiveNoOpen((prev) => !prev)}
                aria-expanded={fiveNoOpen}
                className="tap-44 w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Tiêu chuẩn 5 Không tại Thực Dưỡng Phúc Thọ</span>
                  </p>
                  {!fiveNoOpen && (
                    <p className="text-xs text-[var(--text-muted)] line-clamp-1 mt-0.5">
                      {fiveNoFlags.slice(0, 3).join(' · ')}
                    </p>
                  )}
                </div>
                {fiveNoOpen ? (
                  <ChevronUp className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                )}
              </button>
              {fiveNoOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {fiveNoFlags.map((flag) => (
                    <div
                      key={flag}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13.5px] font-medium text-[var(--text-main)]"
                    >
                      <Check className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                      <span>{flag}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Yin / Yang Macrobiotic Balance Indicator (Thu gọn mặc định trên mobile <1024px) */}
          <div className="lg:col-span-5 bg-white border border-[var(--border-subtle)] p-5 sm:p-7 flex flex-col justify-between space-y-4">
            <button
              type="button"
              onClick={() => setYinYangOpen((prev) => !prev)}
              aria-expanded={yinYangOpen}
              className="tap-44 w-full flex items-start justify-between gap-3 text-left cursor-pointer"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] flex items-center gap-1.5">
                  <Scale className="w-4 h-4 shrink-0" />
                  <span>Chỉ báo Thực Dưỡng Ohsawa</span>
                </p>
                <h3 className="font-serif-display text-xl font-bold text-[var(--color-primary)]">
                  Tính chất âm–dương: {yinYangNature}
                </h3>
                {!yinYangOpen && (
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] line-clamp-1">
                    {yinYangNote}
                  </p>
                )}
              </div>
              {yinYangOpen ? (
                <ChevronUp className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-1" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-1" />
              )}
            </button>

            {yinYangOpen && (
              <div className="space-y-4 pt-1">
                <p className="text-[14.5px] text-[var(--text-main)] leading-relaxed">
                  {yinYangNote}
                </p>

                {/* 3-Step Visual Balance Spectrum */}
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {(['Âm', 'Cân bằng', 'Dương'] as YinYangNature[]).map((level) => {
                      const isCurrent = yinYangNature === level;
                      return (
                        <div
                          key={level}
                          className={`py-3 px-2 border transition-colors ${
                            isCurrent
                              ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white font-bold'
                              : 'bg-[var(--bg-page)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          <span className="block text-sm">{level}</span>
                          <span className="block text-[11px] opacity-85 mt-0.5">
                            {level === 'Âm'
                              ? 'Thanh mát'
                              : level === 'Cân bằng'
                                ? 'Quân bình'
                                : 'Ấm tỳ vị'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Gợi ý phối hợp: Kết hợp hài hòa nhóm ngũ cốc tính Quân Bình/Dương cùng rau củ, trà thảo mộc tính Âm để bữa ăn dễ tiêu hóa nhất.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ====================================================================
            TẦNG 3: SMART BUNDLE — Mua kèm tiết kiệm 8% (mobile hiện gọn tối đa 3 món + Xem thêm)
            ==================================================================== */}
        {smartBundle && smartBundle.items.length > 0 && (
          <section
            aria-label="Mua kèm tiết kiệm cùng mục tiêu sức khỏe"
            className="bg-white border border-[var(--color-primary)]/40 p-4 sm:p-7 space-y-4 sm:space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 border-b border-[var(--border-subtle)] pb-3 sm:pb-4">
              <div className="space-y-0.5 sm:space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Smart Bundle — Phối hợp chuẩn thực đơn</span>
                </p>
                <h2 className="font-serif-display text-lg sm:text-2xl font-bold text-[var(--color-primary)]">
                  Mua Kèm Tiết Kiệm {bundleDiscountPct}% — {smartBundle.primary_goal.name}
                </h2>
              </div>
              <span className="hidden sm:inline-block text-xs font-semibold text-[var(--color-primary)] bg-[var(--bg-surface)] px-3 py-1.5 border border-[var(--border-subtle)]">
                Áp dụng mã tự động COMBO8 tại bước thanh toán
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center">
              {/* Main Product + Complementary Bundle Items (Mobile max 3 total rows unless expanded) */}
              <div className="lg:col-span-8 space-y-2 sm:space-y-3">
                {/* Base product locked (Row 1) */}
                <div className="p-2.5 sm:p-3.5 bg-[var(--bg-surface)] border border-[var(--color-primary)]/30 flex items-center gap-2.5 sm:gap-3.5">
                  <input
                    type="checkbox"
                    checked
                    readOnly
                    aria-label="Sản phẩm đang xem"
                    className="w-4 h-4 accent-[var(--color-primary)] shrink-0"
                  />
                  <img
                    src={buildProductSrcSet(mainImgSrc).src}
                    width={56}
                    height={56}
                    loading="lazy"
                    decoding="async"
                    alt={cleanTitle}
                    className="w-14 h-14 object-contain bg-white border border-[var(--border-subtle)] p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="hidden sm:block text-xs font-bold uppercase text-[var(--color-primary)]">
                      Sản phẩm chính đang xem
                    </p>
                    <p className="text-sm font-bold text-[var(--text-main)] line-clamp-1">
                      {cleanTitle}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[var(--color-primary)] tabular-nums shrink-0">
                    {formatVND(price)}
                  </span>
                </div>

                {/* Complementary Smart Bundle Products (Row 2-3 visible on mobile; 4+ behind 'Xem thêm') */}
                {smartBundle.items.map((item, idx) => {
                  const checked = selectedBundleIds.includes(item.product.id);
                  const itemTitle = formatProductTitle(item.product.title);
                  const hiddenOnMobile = !showAllBundleItems && idx >= 2;
                  const itemThumbOrig = resolveProductImageSrc(item.product.images[0]);
                  const itemThumbSrc = buildProductSrcSet(itemThumbOrig).src;
                  return (
                    <label
                      key={item.product.id}
                      className={`p-2.5 sm:p-3.5 border items-center gap-2.5 sm:gap-3.5 cursor-pointer transition-colors ${
                        hiddenOnMobile ? 'hidden sm:flex' : 'flex'
                      } ${
                        checked
                          ? 'bg-white border-[var(--color-primary)]'
                          : 'bg-[var(--bg-page)] border-[var(--border-subtle)] opacity-75'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBundleItem(item.product.id)}
                        className="w-4 h-4 accent-[var(--color-primary)] shrink-0 cursor-pointer"
                      />
                      <img
                        src={itemThumbSrc}
                        width={56}
                        height={56}
                        loading="lazy"
                        decoding="async"
                        alt={itemTitle}
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (el.src !== itemThumbOrig) el.src = itemThumbOrig;
                        }}
                        className="w-14 h-14 object-contain bg-white border border-[var(--border-subtle)] p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <a
                          href={`/products/${item.product.handle}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/products/${item.product.handle}`);
                          }}
                          className="text-sm font-bold text-[var(--text-main)] hover:text-[var(--color-primary)] line-clamp-1"
                        >
                          {itemTitle}
                        </a>
                        <p className="hidden sm:block text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">
                          {item.reason} · {item.product.variants[0]?.title}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums shrink-0">
                        {formatVND(item.unit_price)}
                      </span>
                    </label>
                  );
                })}

                {smartBundle.items.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setShowAllBundleItems((prev) => !prev)}
                    className="sm:hidden tap-44 w-full px-3 border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[13px] font-semibold text-[var(--color-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {showAllBundleItems
                        ? 'Thu gọn danh sách món kèm'
                        : `Xem thêm ${smartBundle.items.length - 2} món gợi ý khác`}
                    </span>
                    {showAllBundleItems ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              {/* Right Summary Box + Add Combo CTA */}
              <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3 sm:space-y-4">
                <div className="space-y-1.5 sm:space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>Đã chọn ({1 + selectedBundleItems.length} món):</span>
                    <span className="line-through">{formatVND(bundleOriginalSum)}</span>
                  </div>
                  {bundleDiscountAmt > 0 && (
                    <div className="flex justify-between font-semibold text-[var(--color-primary)]">
                      <span>Tiết kiệm Combo ({bundleDiscountPct}%):</span>
                      <span>-{formatVND(bundleDiscountAmt)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between items-baseline">
                    <span className="font-bold text-[var(--text-main)]">Giá ưu đãi Combo:</span>
                    <span className="text-lg sm:text-xl font-bold text-[var(--color-accent)]">
                      {formatVND(bundleFinalSum)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedBundleItems.length === 0}
                  onClick={handleAddSmartBundle}
                  className="tap-44 w-full min-h-[46px] px-4 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] disabled:opacity-50 text-white text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {comboJustAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã thêm cả Combo vào giỏ!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>Thêm cả Combo (Giảm {bundleDiscountPct}%)</span>
                    </>
                  )}
                </button>
                <p className="text-xs font-semibold text-[var(--color-primary)] bg-white border border-[var(--border-subtle)] px-3 py-2 leading-snug tabular-nums">
                  {bundleRewardsEval.nextTier
                    ? `Thêm ${formatVND(bundleRewardsEval.amountToNext)} để được ${bundleRewardsEval.nextTier.label}`
                    : bundleRewardsEval.unlocked.length > 0
                      ? `Đã mở khóa ưu đãi: ${bundleRewardsEval.unlocked.map((u) => u.label).join(' · ')}`
                      : 'Gợi ý phối hợp giúp cân bằng dinh dưỡng và tiết kiệm 8% khi mua kèm.'}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TẦNG 4: PREP GUIDE — Hướng dẫn chế biến 3 bước (danh sách đánh số gọn trên mobile)
            ==================================================================== */}
        <section
          aria-label="Hướng dẫn chế biến 3 bước"
          className="bg-white border border-[var(--border-subtle)] p-4 sm:p-7 space-y-4 sm:space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 border-b border-[var(--border-subtle)] pb-3 sm:pb-4">
            <div className="space-y-0.5 sm:space-y-1">
              <p className="hidden sm:flex text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] items-center gap-1.5">
                <ChefHat className="w-4 h-4" />
                <span>Hướng dẫn chế biến dễ hiểu cho người mới</span>
              </p>
              <h2 className="font-serif-display text-lg sm:text-2xl font-bold text-[var(--color-primary)]">
                Cách Pha / Nấu Chuẩn Trong 3 Bước
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--color-primary)] tabular-nums shrink-0 self-start sm:self-auto">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>~{prepMinutes} phút</span>
            </div>
          </div>

          <ol className="space-y-2.5 md:space-y-0 md:grid md:grid-cols-3 md:gap-5">
            {prepSteps.map((s) => (
              <li
                key={s.step}
                className="p-3 sm:p-5 bg-[var(--bg-page)] border border-[var(--border-subtle)] flex sm:block items-start gap-3 sm:space-y-2.5"
              >
                <span className="w-7 h-7 sm:w-8 sm:h-8 bg-[var(--color-primary)] text-white text-sm font-bold flex items-center justify-center shrink-0 tabular-nums sm:hidden">
                  {s.step}
                </span>
                <div className="min-w-0 flex-1 space-y-1 sm:space-y-2.5">
                  <div className="hidden sm:flex items-center gap-3">
                    <span className="w-8 h-8 bg-[var(--color-primary)] text-white text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {s.step}
                    </span>
                    <h3 className="font-sans-ui text-[15px] font-bold text-[var(--color-primary)] leading-snug">
                      {s.title}
                    </h3>
                  </div>
                  <h3 className="sm:hidden font-sans-ui text-[14px] font-bold text-[var(--color-primary)] leading-snug">
                    {s.title}
                  </h3>
                  <p className="text-[13.5px] sm:text-[14.5px] text-[var(--text-main)] leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                    {s.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          {/* Optional expandable detailed info */}
          {product.body_html && (
            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setShowFullHtmlDesc((prev) => !prev)}
                className="tap-44 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)] cursor-pointer"
              >
                <Leaf className="w-4 h-4" />
                <span>
                  {showFullHtmlDesc
                    ? 'Thu gọn mô tả chi tiết nhà sản xuất'
                    : 'Xem thêm thông tin chi tiết & bảo quản'}
                </span>
              </button>
              {showFullHtmlDesc && (
                <div
                  className="mt-4 text-[14.5px] text-[var(--text-main)] leading-relaxed space-y-3 overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:p-3 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: product.body_html }}
                />
              )}
            </div>
          )}

          {/* Fixed Food Compliance Disclaimer */}
          <p className="text-xs text-[#57534E] bg-[#FAF8F4] border border-[#E7E1D5] px-4 py-3 leading-relaxed">
            <strong>Lưu ý về thực phẩm:</strong> Sản phẩm là thực phẩm, không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh. Người đang điều trị bệnh nên tham khảo ý kiến bác sĩ trước khi thay đổi chế độ ăn.
          </p>
        </section>

        {/* Reverse-linked Scientific Health Guide Articles */}
        <RelatedArticlesForProduct productHandle={product.handle} onNavigate={onNavigate} />

        {/* Unified Reviews & Q&A Section (Forms hidden by default, Zalo CTA prioritized) */}
        <section
          aria-label="Đánh giá và Hỏi đáp sản phẩm"
          className="bg-white border border-[var(--border-subtle)] p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" />
                <span>Cảm nhận thực tế &amp; Hỏi đáp cùng Phúc Thọ</span>
              </p>
              <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--color-primary)]">
                Đánh giá &amp; Hỏi đáp
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              {liveReviews.length} phản hồi đã xác thực
            </span>
          </div>

          {/* Approved Reviews & Q&A List */}
          <div className="space-y-3">
            {liveReviews.length === 0 ? (
              <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-muted)]">
                Chưa có đánh giá hoặc câu hỏi nào cho sản phẩm này. Bạn có thể viết cảm nhận hoặc hỏi nhanh chuyên viên Phúc Thọ qua Zalo!
              </div>
            ) : (
              liveReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-[var(--text-main)]">
                        {rev.author_name}
                      </strong>
                      {rev.is_verified_buyer === 1 && (
                        <span className="px-2 py-0.5 bg-[#EAF3EE] text-[#2D4A3E] text-[10px] font-bold">
                          Đã mua hàng
                        </span>
                      )}
                      {rev.review_type === 'QA' ? (
                        <span className="px-2 py-0.5 bg-[#DBEAFE] text-[#1E40AF] text-[10px] font-bold">
                          Câu hỏi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[#B8863B]">
                          {Array.from({ length: Math.max(1, Math.min(5, rev.rating || 5)) }).map(
                            (_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-current" />
                            )
                          )}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(rev.created_at).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <p className="text-[13.5px] text-[var(--text-main)] leading-relaxed">
                    {rev.content}
                  </p>
                  {rev.admin_reply && (
                    <div className="p-3 bg-white border-l-3 border-[var(--color-primary)] text-xs space-y-1">
                      <p className="font-bold text-[var(--color-primary)]">
                        Phản hồi từ Thực Dưỡng Hiện Đại Phúc Thọ:
                      </p>
                      <p className="text-[var(--text-main)] leading-relaxed">{rev.admin_reply}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* 2 Primary Action Buttons + Subtle Web Q&A Toggle */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setReviewIsQuestion(false);
                  setReviewFormOpen((prev) => !prev);
                }}
                aria-expanded={reviewFormOpen}
                className="tap-44 px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Star className="w-4 h-4" />
                <span>{reviewFormOpen ? 'Đóng form đánh giá' : 'Viết đánh giá'}</span>
              </button>
              <a
                href={productZaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  track('generate_lead', {
                    channel: 'zalo',
                    context: 'pdp_qa',
                    product_handle: product.handle,
                  })
                }
                className="tap-44 px-5 py-2.5 bg-white border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hỏi nhanh qua Zalo</span>
              </a>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setWebQaOpen((prev) => !prev)}
                aria-expanded={webQaOpen}
                className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--color-primary)] underline underline-offset-4 py-1 cursor-pointer"
              >
                {webQaOpen ? 'Ẩn khung đặt câu hỏi trên web' : 'Đặt câu hỏi trên web'}
              </button>
            </div>
          </div>

          {/* Toggleable Review Form */}
          {reviewFormOpen && (
            <form
              onSubmit={handleReviewSubmit}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3.5 text-xs"
            >
              <h3 className="font-serif-display text-base font-bold text-[var(--color-primary)]">
                Viết đánh giá cho {cleanTitle}
              </h3>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--text-main)]">Mức độ hài lòng:</span>
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} sao`}
                      className="tap-44 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating
                            ? 'text-[#B8863B] fill-[#B8863B]'
                            : 'text-[#D6D3CD]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="Họ và tên của bạn *"
                className="w-full h-11 px-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={reviewOrderCode}
                  onChange={(e) => setReviewOrderCode(e.target.value)}
                  placeholder="Mã đơn hàng (tùy chọn — xác thực đã mua)"
                  className="w-full h-11 px-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                />
                <input
                  type="tel"
                  value={reviewPhone}
                  onChange={(e) => setReviewPhone(e.target.value)}
                  placeholder="Số điện thoại đặt hàng (bảo mật)"
                  className="w-full h-11 px-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Chia sẻ cảm nhận hương vị và trải nghiệm khi dùng sản phẩm..."
                className="w-full p-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
              />

              {reviewFeedback && (
                <p className="p-2.5 bg-white border border-[var(--color-primary)] text-[var(--color-primary)] font-semibold">
                  {reviewFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={reviewSubmitting}
                className="tap-44 w-full sm:w-auto px-6 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] disabled:opacity-50 text-white font-bold uppercase tracking-wider cursor-pointer"
              >
                {reviewSubmitting ? 'Đang gửi...' : 'Gửi đánh giá của bạn'}
              </button>
            </form>
          )}

          {/* Toggleable Web Q&A (OmniCommentsSection — closed by default) */}
          {webQaOpen && (
            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <OmniCommentsSection
                productId={product.id}
                productSku={product.sku || activeVariant?.sku || null}
                productTitle={cleanTitle}
                adminToken={adminToken}
                adminUser={adminUser}
                onOpenAdminDrawer={onOpenAdminDrawer}
              />
            </div>
          )}
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="space-y-5">
            <h2 className="font-serif-display text-2xl font-bold text-[var(--color-primary)]">
              Sản Phẩm Thực Dưỡng Liên Quan
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  onNavigate={onNavigate}
                  onQuickAdd={(p) => onRequestAddToCart(p, 1, p.variants[0]?.id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Buy Bar with 44x44 Circular Zalo Button */}
      <div
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[var(--border-subtle)] px-3 py-2 flex items-center gap-2 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
        style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 0px))' }}
      >
        <a
          href={productZaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hỏi nhanh qua Zalo"
          onClick={() =>
            track('generate_lead', {
              channel: 'zalo',
              context: 'pdp_sticky',
              product_handle: product.handle,
            })
          }
          className="tap-44 w-11 h-11 rounded-full bg-[#EAF3EE] border border-[#1E4D3B]/30 text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white inline-flex items-center justify-center shrink-0 transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
        <div className="shrink-0">
          <span className="block text-[11px] text-[var(--text-muted)] leading-none">Giá bán</span>
          <span className="block text-[15px] font-bold text-[var(--color-accent)] tabular-nums leading-tight mt-0.5">
            {formatVND(price)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onRequestAddToCart(product, quantity, activeVariant?.id)}
          className="flex-1 min-h-[44px] px-2 bg-[var(--color-primary)] text-white text-xs font-bold uppercase cursor-pointer"
        >
          + Thêm giỏ
        </button>
        <button
          type="button"
          onClick={() => onBuyNow(product, quantity, activeVariant?.id)}
          className="flex-1 min-h-[44px] px-2 bg-[var(--color-accent)] text-white text-xs font-bold uppercase cursor-pointer"
        >
          Mua ngay
        </button>
      </div>

      {/* Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative bg-white max-w-2xl w-full p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Đóng xem ảnh lớn"
              className="absolute top-3 right-3 w-9 h-9 bg-[var(--bg-surface)] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative overflow-hidden bg-white">
              <img
                src={mainImgSrc}
                alt={cleanTitle}
                className="w-full max-h-[75vh] object-contain"
              />
              <PhucThoWatermarkSeal
                variant="seal"
                position="bottom-right"
                opacity={0.2}
                tone="cream"
                size={90}
                className="bottom-3 right-3"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
