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
  Leaf,
  ZoomIn,
  X,
  Star,
  MessageSquare,
  CalendarCheck2,
} from 'lucide-react';
import type {
  Product,
  ProductVariant,
  ProductReview,
  AdminUser,
  OmniThreadChannel,
} from '../types/commerce';
import {
  formatVND,
  calculateDiscountPercent,
  formatProductTitle,
} from '../utils/commerceRules';
import { formatExpiryBadge } from '../utils/cartRewards';
import { track } from '../utils/analytics';
import { resolveProductImageSrc } from '../data/catalogMedia';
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

  // Fetch authoritative /api/v2/products/:slug detail + Smart Bundle + Live Reviews + Batch Expiry
  useEffect(() => {
    let active = true;
    setSelectedImageIdx(0);
    setQuantity(1);
    setComboJustAdded(false);
    setShowFullHtmlDesc(false);
    setReviewFeedback(null);
    setLiveVariants(null);

    if (product?.variants[0]?.id) {
      setSelectedVariantId(product.variants[0].id);
    }

    if (localBundle) {
      setSelectedBundleIds(localBundle.items.map((i) => i.product.id));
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
        setSelectedBundleIds(res.smart_bundle.items.map((i) => i.product.id));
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

  const relatedProducts = useMemo(() => {
    return allProducts
      .filter(
        (p) =>
          p.status === 'active' &&
          p.id !== product.id &&
          p.collection_handles.some((h) => product.collection_handles.includes(h))
      )
      .slice(0, 4);
  }, [allProducts, product]);

  const remainingForFreeShip = Math.max(0, 500000 - (cartSubtotal + price * quantity));

  return (
    <div className="w-full bg-[var(--bg-page)] pb-24 sm:pb-16 pt-themed">
      {/* Breadcrumb Bar */}
      <div className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] py-3">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-1.5 flex-wrap">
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
          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]/60" />
          {primaryGoal && (
            <>
              <a
                href={`/collections/all?goal=${primaryGoal.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/collections/all?goal=${primaryGoal.slug}`);
                }}
                className="text-[var(--text-muted)] hover:text-[var(--color-primary)]"
              >
                {primaryGoal.shortName}
              </a>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]/60" />
            </>
          )}
          <span className="text-[var(--color-primary)] font-semibold line-clamp-1">
            {cleanTitle}
          </span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 sm:pt-8 space-y-10 sm:space-y-12">
        {/* ====================================================================
            TẦNG 1: PRODUCT HERO — R2 Photo, Title Case, Max 3 Identity Tags, Consistent Variant, CTAs
            ==================================================================== */}
        <section
          aria-label="Thông tin sản phẩm chính"
          className="bg-white border border-[var(--border-subtle)] p-4 sm:p-6 lg:p-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
            {/* Left: Crisp R2 Photo on Pure White Canvas */}
            <div className="lg:col-span-5 space-y-3">
              <div className="relative aspect-square w-full bg-white border border-[var(--border-subtle)] overflow-hidden group">
                <img
                  src={mainImgSrc}
                  alt={cleanTitle}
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
                  {images.map((img, idx) => (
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
                        src={resolveProductImageSrc(img)}
                        alt={`${cleanTitle} - ảnh ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Product Identity, Max 3 Tags, Consistent Variant, Buy Actions */}
            <div className="lg:col-span-7 space-y-5">
              {/* Primary Health Goal Kicker */}
              {primaryGoal && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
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
              <h1 className="font-serif-display text-2xl sm:text-[30px] font-bold text-[var(--text-main)] leading-snug">
                {cleanTitle}
              </h1>

              {/* Max 3 Featured Identity Tags (Clean unboxed editorial markers) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] font-semibold text-[var(--color-primary)]">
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

              {/* Price Block + 1-Line Brand Commitment */}
              <div className="space-y-2">
                <div className="py-4 px-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-baseline gap-3 tabular-nums">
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
                <p className="text-xs sm:text-[13px] font-medium text-[#2D4A3E] flex items-center gap-1.5 flex-wrap">
                  <span>Không chất bảo quản</span>
                  <span aria-hidden="true" className="text-[#B8863B]">·</span>
                  <span className="text-[#2D4A3E]">Tư vấn Zalo:</span>
                  <a
                    href="https://zalo.me/0767518592"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-2 font-semibold text-[#2D4A3E] tabular-nums"
                  >
                    0767.518.592
                  </a>
                  <span aria-hidden="true" className="text-[#B8863B]">-</span>
                  <a
                    href="https://zalo.me/0858816070"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-2 font-semibold text-[#2D4A3E] tabular-nums"
                  >
                    0858.816.070
                  </a>
                </p>
              </div>

              {/* Consistent Weight / Pack Variant Selector */}
              {product.variants.length > 0 && (
                <div className="space-y-2">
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
                          className={`min-h-[42px] px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer ${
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

              {/* Quantity & Dual Primary CTAs */}
              <div className="pt-2 space-y-3">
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
                        className="w-11 h-12 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-surface)] cursor-pointer"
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
                        className="w-11 h-12 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-surface)] cursor-pointer"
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

                {/* Positive Freeship / Consultation Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-[13px] text-[var(--text-muted)]">
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <span>
                      {remainingForFreeShip === 0 ? (
                        <strong className="text-[var(--color-primary)]">
                          Đủ điều kiện Miễn phí vận chuyển toàn quốc!
                        </strong>
                      ) : (
                        <>
                          Đơn từ <strong>350K</strong> tặng Trà Lá Sen · <strong>500K</strong> Freeship
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <span>
                      Tư vấn Zalo:{' '}
                      <a
                        href="https://zalo.me/0767518592"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[var(--text-main)] hover:text-[var(--color-primary)] hover:underline tabular-nums"
                      >
                        0767.518.592
                      </a>
                      {' - '}
                      <a
                        href="https://zalo.me/0858816070"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[var(--text-main)] hover:text-[var(--color-primary)] hover:underline tabular-nums"
                      >
                        0858.816.070
                      </a>
                    </span>
                  </div>
                </div>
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

            {/* Huy hiệu 5 Không */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                <span>Tiêu chuẩn 5 Không tại Thực Dưỡng Phúc Thọ</span>
              </p>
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
            </div>
          </div>

          {/* Right 5 Cols: Yin / Yang Macrobiotic Balance Indicator */}
          <div className="lg:col-span-5 bg-white border border-[var(--border-subtle)] p-5 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] flex items-center gap-1.5">
                <Scale className="w-4 h-4" />
                <span>Chỉ báo Thực Dưỡng Ohsawa</span>
              </p>
              <h3 className="font-serif-display text-xl font-bold text-[var(--color-primary)]">
                Tính chất: {yinYangNature}
              </h3>
              <p className="text-[14.5px] text-[var(--text-main)] leading-relaxed">
                {yinYangNote}
              </p>
            </div>

            {/* 3-Step Visual Balance Spectrum */}
            <div className="space-y-3 pt-2">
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
        </section>

        {/* ====================================================================
            TẦNG 3: SMART BUNDLE — Mua kèm tiết kiệm 8% (3 sản phẩm cùng health_goal)
            ==================================================================== */}
        {smartBundle && smartBundle.items.length > 0 && (
          <section
            aria-label="Mua kèm tiết kiệm cùng mục tiêu sức khỏe"
            className="bg-white border border-[var(--color-primary)]/40 p-5 sm:p-7 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Tầng 3 · Smart Bundle — Phối hợp chuẩn thực đơn</span>
                </p>
                <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--color-primary)]">
                  Mua Kèm Tiết Kiệm {bundleDiscountPct}% — {smartBundle.primary_goal.name}
                </h2>
              </div>
              <span className="text-xs font-semibold text-[var(--color-primary)] bg-[var(--bg-surface)] px-3 py-1.5 border border-[var(--border-subtle)]">
                Áp dụng mã tự động COMBO8 tại bước thanh toán
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Main Product + 3 Complementary Bundle Items */}
              <div className="lg:col-span-8 space-y-3">
                {/* Base product locked */}
                <div className="p-3.5 bg-[var(--bg-surface)] border border-[var(--color-primary)]/30 flex items-center gap-3.5">
                  <input
                    type="checkbox"
                    checked
                    readOnly
                    aria-label="Sản phẩm đang xem"
                    className="w-4 h-4 accent-[var(--color-primary)] shrink-0"
                  />
                  <img
                    src={mainImgSrc}
                    alt={cleanTitle}
                    className="w-14 h-14 object-contain bg-white border border-[var(--border-subtle)] p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold uppercase text-[var(--color-primary)]">
                      Sản phẩm chính đang xem
                    </p>
                    <p className="text-sm font-bold text-[var(--text-main)] truncate">
                      {cleanTitle}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[var(--color-primary)] tabular-nums shrink-0">
                    {formatVND(price)}
                  </span>
                </div>

                {/* 3 Complementary Smart Bundle Products */}
                {smartBundle.items.map((item) => {
                  const checked = selectedBundleIds.includes(item.product.id);
                  const itemTitle = formatProductTitle(item.product.title);
                  return (
                    <label
                      key={item.product.id}
                      className={`p-3.5 border flex items-center gap-3.5 cursor-pointer transition-colors ${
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
                        src={resolveProductImageSrc(item.product.images[0])}
                        alt={itemTitle}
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
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {item.reason} · {item.product.variants[0]?.title}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums shrink-0">
                        {formatVND(item.unit_price)}
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Right Summary Box + Add Combo CTA */}
              <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
                <div className="space-y-2 text-sm tabular-nums">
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
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex justify-between items-baseline">
                    <span className="font-bold text-[var(--text-main)]">Giá ưu đãi Combo:</span>
                    <span className="text-xl font-bold text-[var(--color-accent)]">
                      {formatVND(bundleFinalSum)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedBundleItems.length === 0}
                  onClick={handleAddSmartBundle}
                  className="w-full min-h-[48px] px-4 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] disabled:opacity-50 text-white text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
                <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                  Gợi ý phối hợp giúp cân bằng dinh dưỡng, tối ưu khẩu vị và dễ dàng đạt mốc Quà tặng Trà Lá Sen / Freeship.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TẦNG 4: PREP GUIDE — Hướng dẫn chế biến 3 bước trực quan
            ==================================================================== */}
        <section
          aria-label="Hướng dẫn chế biến 3 bước"
          className="bg-white border border-[var(--border-subtle)] p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent)] flex items-center gap-1.5">
                <ChefHat className="w-4 h-4" />
                <span>Tầng 4 · Hướng dẫn chế biến dễ hiểu cho người mới</span>
              </p>
              <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--color-primary)]">
                Cách Pha / Nấu Chuẩn Thực Dưỡng Trong 3 Bước
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--color-primary)] tabular-nums shrink-0">
              <Clock className="w-4 h-4" />
              <span>Thời gian dự kiến: ~{prepMinutes} phút</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {prepSteps.map((s) => (
              <div
                key={s.step}
                className="p-5 bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 bg-[var(--color-primary)] text-white text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {s.step}
                  </span>
                  <h3 className="font-sans-ui text-[15px] font-bold text-[var(--color-primary)] leading-snug">
                    {s.title}
                  </h3>
                </div>
                <p className="text-[14.5px] text-[var(--text-main)] leading-relaxed">
                  {s.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Optional expandable detailed info */}
          {product.body_html && (
            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setShowFullHtmlDesc((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)] cursor-pointer"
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

        {/* Live Customer Reviews & Q&A synced with Admin CRM Moderation */}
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
                Đánh Giá &amp; Câu Hỏi Về {cleanTitle}
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              {liveReviews.length} phản hồi đã xác thực
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Approved Reviews List */}
            <div className="lg:col-span-7 space-y-3">
              {liveReviews.length === 0 ? (
                <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  Chưa có đánh giá hoặc câu hỏi nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ cảm nhận hoặc đặt câu hỏi cho chuyên viên Phúc Thọ!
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

            {/* Submit Review / Question Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3.5 text-xs h-fit"
            >
              <h3 className="font-serif-display text-base font-bold text-[var(--color-primary)]">
                Gửi đánh giá hoặc đặt câu hỏi
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewIsQuestion(false)}
                  className={`flex-1 py-2 font-bold border cursor-pointer ${
                    !reviewIsQuestion
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-white text-[var(--text-main)] border-[var(--border-subtle)]'
                  }`}
                >
                  Đánh giá sản phẩm
                </button>
                <button
                  type="button"
                  onClick={() => setReviewIsQuestion(true)}
                  className={`flex-1 py-2 font-bold border cursor-pointer ${
                    reviewIsQuestion
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-white text-[var(--text-main)] border-[var(--border-subtle)]'
                  }`}
                >
                  Đặt câu hỏi tư vấn
                </button>
              </div>

              {!reviewIsQuestion && (
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Mức độ hài lòng:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`${star} sao`}
                        className="cursor-pointer"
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
              )}

              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="Họ và tên của bạn *"
                className="w-full h-10 px-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={reviewOrderCode}
                  onChange={(e) => setReviewOrderCode(e.target.value)}
                  placeholder="Mã đơn hàng (tùy chọn — xác thực đã mua)"
                  className="w-full h-10 px-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                />
                <input
                  type="tel"
                  value={reviewPhone}
                  onChange={(e) => setReviewPhone(e.target.value)}
                  placeholder="Số điện thoại đặt hàng (bảo mật)"
                  className="w-full h-10 px-3 bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  reviewIsQuestion
                    ? 'Nhập câu hỏi của bạn về cách nấu, hạn dùng, đối tượng phù hợp...'
                    : 'Chia sẻ cảm nhận hương vị và trải nghiệm khi dùng sản phẩm...'
                }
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
                className="w-full min-h-[42px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] disabled:opacity-50 text-white font-bold uppercase tracking-wider cursor-pointer"
              >
                {reviewSubmitting
                  ? 'Đang gửi...'
                  : reviewIsQuestion
                  ? 'Gửi câu hỏi tới Phúc Thọ'
                  : 'Gửi đánh giá của bạn'}
              </button>
            </form>
          </div>
        </section>

        {/* Omnichannel Product Q&A & Admin Marketplace Comments Tab */}
        <OmniCommentsSection
          productId={product.id}
          productSku={product.sku || activeVariant?.sku || null}
          productTitle={cleanTitle}
          adminToken={adminToken}
          adminUser={adminUser}
          onOpenAdminDrawer={onOpenAdminDrawer}
        />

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

      {/* Mobile Sticky Bottom Buy Bar */}
      <div
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[var(--border-subtle)] px-3 py-2.5 flex items-center gap-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
        style={{ paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="shrink-0">
          <span className="block text-[10px] text-[var(--text-muted)]">Giá bán</span>
          <span className="block text-base font-bold text-[var(--color-accent)] tabular-nums">
            {formatVND(price)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onRequestAddToCart(product, quantity, activeVariant?.id)}
          className="flex-1 min-h-[44px] bg-[var(--color-primary)] text-white text-xs font-bold uppercase cursor-pointer"
        >
          + Thêm vào giỏ
        </button>
        <button
          type="button"
          onClick={() => onBuyNow(product, quantity, activeVariant?.id)}
          className="flex-1 min-h-[44px] bg-[var(--color-accent)] text-white text-xs font-bold uppercase cursor-pointer"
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
