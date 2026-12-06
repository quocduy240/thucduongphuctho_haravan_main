import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  Truck,
  ShieldCheck,
  Phone,
  Star,
  Check,
  ZoomIn,
  X,
  Gift,
  Plus,
  ChevronDown,
  Leaf,
} from 'lucide-react';
import type { Product } from '../types/haravan';
import {
  formatVND,
  calculateDiscountPercent,
  formatProductTitle,
} from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalog';
import { buildProductMacrobioticTabs } from '../data/upgradeContent';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  productHandle: string;
  allProducts: Product[];
  cartSubtotal: number;
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBuyNow: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[]) => void;
}

interface ReviewItem {
  id: number;
  author: string;
  rating: number;
  date: string;
  verified: boolean;
  hasPhoto: boolean;
  comment: string;
}

const INITIAL_PRODUCT_REVIEWS: ReviewItem[] = [
  {
    id: 1,
    author: 'Chị Thanh Hương (TP.HCM)',
    rating: 5,
    date: '14/04/2026',
    verified: true,
    hasPhoto: true,
    comment:
      'Đóng gói hút chân không rất chắc chắn, ngày sản xuất mới tinh. Nấu theo hướng dẫn của Phúc Thọ cơm mềm dẻo, thơm mùi cám tự nhiên, cả nhà đều khen ngon.',
  },
  {
    id: 2,
    author: 'Anh Minh Quân (Bình Dương)',
    rating: 5,
    date: '09/04/2026',
    verified: true,
    hasPhoto: false,
    comment:
      'Mình mua cho ba mẹ ăn thực dưỡng hỗ trợ ổn định đường huyết. Shop gọi điện tư vấn rất kỹ cách ngâm và kết hợp thêm tương Tamari, giao hàng nhanh.',
  },
  {
    id: 3,
    author: 'Cô Lan Anh (Hà Nội)',
    rating: 5,
    date: '02/04/2026',
    verified: true,
    hasPhoto: true,
    comment:
      'Mua lần thứ 3 tại Thực Dưỡng Phúc Thọ, chất lượng đồng đều, hàng chuẩn sạch không bị mùi ẩm mốc. Rất hài lòng với cách phục vụ tận tâm của cửa hàng.',
  },
];

const FREESHIP_THRESHOLD = 500000;

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productHandle,
  allProducts,
  cartSubtotal,
  onNavigate,
  onRequestAddToCart,
  onBuyNow,
  onBatchAddToCart,
}) => {
  const product = useMemo(
    () => allProducts.find((p) => p.handle === productHandle) || allProducts[0],
    [allProducts, productHandle]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<number>(
    product?.variants[0]?.id || 0
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [mainImgLoaded, setMainImgLoaded] = useState(false);
  const [thumbLoadedMap, setThumbLoadedMap] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // 4 Structured Tabs
  const [activeTab, setActiveTab] = useState<'benefits' | 'cooking' | 'origin' | 'reviews'>(
    'benefits'
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Reviews interactive state
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_PRODUCT_REVIEWS);
  const [reviewFilter, setReviewFilter] = useState<'all' | '5star' | 'photo'>('all');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  // Companion cross-sell selection
  const companionProducts = useMemo(() => {
    if (!product) return [];
    const isRice = product.collection_handles.includes('gao-sach-huu-co');
    const isSeasoning = product.collection_handles.includes('gia-vi-tu-nhien');

    const preferred = allProducts.filter((p) => {
      if (p.id === product.id || p.status !== 'active') return false;
      if (isRice) {
        return (
          p.collection_handles.includes('gia-vi-tu-nhien') ||
          p.collection_handles.includes('thuc-uong-duong-sinh')
        );
      }
      if (isSeasoning) {
        return (
          p.collection_handles.includes('gao-sach-huu-co') ||
          p.collection_handles.includes('thuc-uong-duong-sinh')
        );
      }
      return (
        p.collection_handles.includes('gia-vi-tu-nhien') ||
        p.collection_handles.includes('gao-sach-huu-co')
      );
    });

    const unique: Product[] = [];
    for (const cand of preferred) {
      if (unique.length >= 2) break;
      unique.push(cand);
    }
    return unique;
  }, [allProducts, product]);

  const [selectedCompanionIds, setSelectedCompanionIds] = useState<number[]>([]);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id || 0);
      setSelectedImageIdx(0);
      setMainImgLoaded(false);
      setThumbLoadedMap({});
      setQuantity(1);
      setActiveTab('benefits');
      setReviews(INITIAL_PRODUCT_REVIEWS);
      setReviewSubmitted(false);
    }
  }, [product?.id]);

  useEffect(() => {
    setSelectedCompanionIds(companionProducts.map((p) => p.id));
  }, [companionProducts]);

  if (!product) return null;

  const cleanTitle = formatProductTitle(product.title);
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const price = activeVariant?.price ?? 0;
  const compareAt = activeVariant?.compare_at_price ?? null;
  const discountPercent = calculateDiscountPercent(price, compareAt);
  const images = product.images.length > 0 ? product.images : [];
  const activeImg = images[selectedImageIdx] || images[0];
  const activeImgSrc = resolveProductImageSrc(activeImg);

  const macrobioticTabs = useMemo(() => buildProductMacrobioticTabs(product), [product]);

  // Dynamic Freeship progress based on current cart + selected quantity on PDP
  const projectedTotal = cartSubtotal + price * quantity;
  const remainingForFreeShip = Math.max(0, FREESHIP_THRESHOLD - projectedTotal);
  const freeshipPercent = Math.min(100, Math.round((projectedTotal / FREESHIP_THRESHOLD) * 100));

  const relatedProducts = useMemo(() => {
    const sameCollection = allProducts.filter(
      (p) =>
        p.id !== product.id &&
        p.status === 'active' &&
        p.collection_handles.some((h) => product.collection_handles.includes(h))
    );
    const fallback = allProducts.filter(
      (p) => p.id !== product.id && p.status === 'active' && !sameCollection.some((s) => s.id === p.id)
    );
    return [...sameCollection, ...fallback].slice(0, 4);
  }, [allProducts, product]);

  const filteredReviews = useMemo(() => {
    if (reviewFilter === '5star') return reviews.filter((r) => r.rating === 5);
    if (reviewFilter === 'photo') return reviews.filter((r) => r.hasPhoto);
    return reviews;
  }, [reviews, reviewFilter]);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewText.trim()) return;
    const today = new Date();
    const formattedDate = `${String(today.getDate()).padStart(2, '0')}/${String(
      today.getMonth() + 1
    ).padStart(2, '0')}/${today.getFullYear()}`;
    setReviews((prev) => [
      {
        id: Date.now(),
        author: reviewAuthor.trim(),
        rating: reviewRating,
        date: formattedDate,
        verified: false,
        hasPhoto: false,
        comment: reviewText.trim(),
      },
      ...prev,
    ]);
    setReviewAuthor('');
    setReviewText('');
    setReviewRating(5);
    setReviewSubmitted(true);
  };

  const companionTotalPrice = companionProducts
    .filter((p) => selectedCompanionIds.includes(p.id))
    .reduce((sum, p) => sum + (p.variants[0]?.price ?? 0), 0);

  return (
    <div className="w-full bg-white pb-14">
      {/* Clean Breadcrumb Bar */}
      <div className="w-full bg-[#F7F4EE] border-b border-[#E5E0D5] py-3">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2 flex-wrap">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[#1E4D3B]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <a
            href={`/collections/${product.collection_handles[0] || 'all'}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/collections/${product.collection_handles[0] || 'all'}`);
            }}
            className="text-[#5C646D] hover:text-[#1E4D3B]"
          >
            {product.product_type || 'Sản phẩm'}
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[#1E4D3B] font-semibold line-clamp-1">{cleanTitle}</span>
        </div>
      </div>

      {/* Above-The-Fold 50/50 Split */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 50% (6 cols): Product Gallery + Eager Preloaded Thumbnails */}
          <div className="lg:col-span-6 space-y-3.5 lg:sticky lg:top-[128px]">
            <div
              onClick={() => setLightboxOpen(true)}
              className="group relative w-full aspect-square bg-white border border-[#E5E0D5] overflow-hidden cursor-zoom-in"
            >
              {!mainImgLoaded && <div className="absolute inset-0 pt-skeleton" aria-hidden="true" />}

              <img
                src={activeImgSrc}
                alt={cleanTitle}
                loading="eager"
                onLoad={() => setMainImgLoaded(true)}
                onError={(e) => {
                  setMainImgLoaded(true);
                  const fallback = activeImg?.fallback_src;
                  if (fallback && e.currentTarget.src !== fallback) {
                    e.currentTarget.src = fallback;
                  }
                }}
                className={`w-full h-full object-contain p-6 transition-transform duration-300 group-hover:scale-105 ${
                  mainImgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {discountPercent > 0 && (
                <span className="absolute top-3.5 left-3.5 px-2.5 py-1 bg-[#C85A32] text-white text-xs font-bold tabular-nums">
                  -{discountPercent}%
                </span>
              )}

              <span className="absolute bottom-3.5 right-3.5 w-9 h-9 bg-white/90 border border-[#E5E0D5] text-[#1E4D3B] flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-4 h-4" />
              </span>
            </div>

            {/* Subtle Organic / Non-GMO Certification Strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-3.5 py-2.5 bg-[#F7F4EE] border border-[#E5E0D5] text-xs text-[#1E4D3B] font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Leaf className="w-3.5 h-3.5 shrink-0" />
                <span>Không biến đổi gen (Non-GMO)</span>
              </span>
              <span className="text-[#C7C0B3]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Canh tác an toàn &amp; không chất bảo quản</span>
              </span>
            </div>

            {/* Preloaded Thumbnails with Skeleton Placeholder (Never blank white squares!) */}
            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2.5">
                {images.map((img, idx) => {
                  const thumbSrc = resolveProductImageSrc(img);
                  const loaded = Boolean(thumbLoadedMap[idx]);
                  return (
                    <button
                      key={img.id || idx}
                      type="button"
                      onClick={() => {
                        setSelectedImageIdx(idx);
                        setMainImgLoaded(false);
                      }}
                      className={`relative aspect-square bg-white border overflow-hidden cursor-pointer transition-colors ${
                        selectedImageIdx === idx
                          ? 'border-[#1E4D3B] ring-1 ring-[#1E4D3B]'
                          : 'border-[#E5E0D5] hover:border-[#1E4D3B]/60'
                      }`}
                    >
                      {!loaded && <div className="absolute inset-0 pt-skeleton" aria-hidden="true" />}
                      <img
                        src={thumbSrc}
                        alt={`${cleanTitle} - ảnh ${idx + 1}`}
                        loading="eager"
                        onLoad={() =>
                          setThumbLoadedMap((prev) => ({ ...prev, [idx]: true }))
                        }
                        onError={(e) => {
                          setThumbLoadedMap((prev) => ({ ...prev, [idx]: true }));
                          if (img.fallback_src && e.currentTarget.src !== img.fallback_src) {
                            e.currentTarget.src = img.fallback_src;
                          }
                        }}
                        className={`w-full h-full object-contain p-1.5 ${
                          loaded ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 50% (6 cols): Contiguous Buy Box */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2.5 border-b border-[#EFECE4] pb-4">
              <h1 className="font-serif-display text-2xl sm:text-[28px] font-bold text-[#1E4D3B] leading-snug">
                {cleanTitle}
              </h1>

              {/* Unboxed Metadata Row */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C646D]">
                <span>
                  Thương hiệu:{' '}
                  <strong className="text-[#22252A]">{product.vendor || 'Thực Dưỡng Phúc Thọ'}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Mã SKU: <strong className="text-[#22252A] tabular-nums">{activeVariant?.sku}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#1E4D3B]">
                  {activeVariant && activeVariant.inventory_quantity > 0 ? 'Còn hàng' : 'Đặt trước'}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('reviews');
                    document.getElementById('pdp-tabs')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 text-[#22252A] hover:text-[#C85A32] cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 fill-[#D9822B] text-[#D9822B]" />
                  <strong className="tabular-nums">4.9</strong>
                  <span>({reviews.length + 21} đánh giá)</span>
                </button>
              </div>
            </div>

            {/* Price Display */}
            <div className="flex items-baseline gap-3.5 tabular-nums">
              <span className="text-[28px] font-bold text-[#C85A32]">{formatVND(price)}</span>
              {compareAt && compareAt > price && (
                <>
                  <span className="text-base text-[#8A9199] line-through">
                    {formatVND(compareAt)}
                  </span>
                  <span className="text-xs font-semibold text-[#C85A32]">
                    Tiết kiệm {formatVND(compareAt - price)}
                  </span>
                </>
              )}
            </div>

            {/* Dynamic Freeship Progress Bar (500.000₫ threshold) */}
            <div className="p-4 bg-[#F7F4EE] border border-[#E5E0D5] space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <Truck className="w-4 h-4 text-[#1E4D3B] shrink-0" />
                {remainingForFreeShip === 0 ? (
                  <span className="font-semibold text-[#1E4D3B]">
                    Chúc mừng! Đơn hàng đã đủ điều kiện Miễn phí vận chuyển toàn quốc.
                  </span>
                ) : (
                  <span className="text-[#22252A]">
                    Mua thêm{' '}
                    <strong className="text-[#C85A32] tabular-nums">
                      {formatVND(remainingForFreeShip)}
                    </strong>{' '}
                    nữa để được <strong>Miễn phí vận chuyển</strong> (Đơn từ 500.000₫)
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 bg-[#DFD8CA] overflow-hidden">
                <div
                  className="h-full bg-[#1E4D3B] transition-all duration-300"
                  style={{ width: `${freeshipPercent}%` }}
                />
              </div>
            </div>

            {/* Gift Promo Note if applicable */}
            {product.has_gift_promo === 1 && (
              <div className="p-3.5 bg-white border border-[#1E4D3B]/35 flex items-start gap-2.5 text-xs">
                <Gift className="w-4 h-4 text-[#C85A32] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#1E4D3B]">Ưu đãi tặng kèm thực dưỡng</p>
                  <p className="text-[#5C646D] mt-0.5">
                    {product.gift_description ||
                      `Mua từ ${product.gift_min_quantity || 2} sản phẩm để nhận quà tặng thực dưỡng đi kèm.`}
                  </p>
                </div>
              </div>
            )}

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#5C646D]">
                  {activeVariant?.option1_label || 'Quy cách đóng gói'}:{' '}
                  <span className="text-[#22252A] normal-case">{activeVariant?.title}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const isSelected = v.id === activeVariant?.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#1E4D3B] border-[#1E4D3B] text-white'
                            : 'bg-white border-[#DFD8CA] text-[#22252A] hover:border-[#1E4D3B]'
                        }`}
                      >
                        {v.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper + Dual CTAs (MUA NGAY + THÊM VÀO GIỎ HÀNG) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5C646D]">
                  Số lượng:
                </span>
                <div className="inline-flex items-center border border-[#DFD8CA] bg-white">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 text-base font-bold text-[#22252A] hover:bg-[#F7F4EE] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    aria-label="Số lượng mua"
                    className="w-12 h-10 text-center text-sm font-bold text-[#22252A] border-x border-[#DFD8CA] focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    className="w-10 h-10 text-base font-bold text-[#22252A] hover:bg-[#F7F4EE] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onBuyNow(product, quantity, activeVariant?.id)}
                  className="h-12 px-5 bg-[#C85A32] hover:bg-[#A94724] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  MUA NGAY
                </button>
                <button
                  type="button"
                  onClick={() => onRequestAddToCart(product, quantity, activeVariant?.id)}
                  className="h-12 px-5 bg-white border-2 border-[#1E4D3B] text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>THÊM VÀO GIỎ HÀNG</span>
                </button>
              </div>
            </div>

            {/* Cross-Sell Companion Box */}
            {companionProducts.length > 0 && (
              <div className="p-4 bg-[#F7F4EE] border border-[#E5E0D5] space-y-3">
                <p className="text-xs font-bold text-[#1E4D3B] uppercase tracking-wider">
                  Thường được nấu kèm để đạt vị quân bình
                </p>
                <div className="space-y-2.5">
                  {companionProducts.map((cp) => {
                    const checked = selectedCompanionIds.includes(cp.id);
                    const cpPrice = cp.variants[0]?.price ?? 0;
                    return (
                      <label
                        key={cp.id}
                        className="flex items-center gap-3 bg-white border border-[#E5E0D5] p-2.5 cursor-pointer hover:border-[#1E4D3B]/50 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedCompanionIds((prev) =>
                              prev.includes(cp.id)
                                ? prev.filter((id) => id !== cp.id)
                                : [...prev, cp.id]
                            )
                          }
                          className="w-4 h-4 accent-[#1E4D3B] shrink-0 cursor-pointer"
                        />
                        <img
                          src={resolveProductImageSrc(cp.images[0])}
                          alt={formatProductTitle(cp.title)}
                          className="w-11 h-11 object-contain border border-[#EFECE4] bg-white p-0.5 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="block text-xs font-semibold text-[#22252A] truncate">
                            {formatProductTitle(cp.title)}
                          </span>
                          <span className="text-xs font-bold text-[#C85A32] tabular-nums">
                            {formatVND(cpPrice)}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={selectedCompanionIds.length === 0}
                  onClick={() => {
                    const chosen = companionProducts
                      .filter((p) => selectedCompanionIds.includes(p.id))
                      .map((p) => ({ product: p, quantity: 1 }));
                    onBatchAddToCart(chosen);
                  }}
                  className="w-full py-2.5 bg-[#1E4D3B] hover:bg-[#15382B] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    Thêm {selectedCompanionIds.length} món kết hợp vào giỏ (
                    {formatVND(companionTotalPrice)})
                  </span>
                </button>
              </div>
            )}

            {/* In-Depth Consultation Box */}
            <div className="p-4 border border-[#E5E0D5] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#1E4D3B]">
                  Cần tư vấn cách nấu &amp; thực đơn thực dưỡng?
                </p>
                <p className="text-xs text-[#5C646D]">
                  Phúc Thọ hỗ trợ 1-1 miễn phí cho người mới bắt đầu &amp; người lớn tuổi.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="tel:0767518592"
                  className="px-3.5 py-2 bg-[#F7F4EE] border border-[#DFD8CA] hover:border-[#1E4D3B] text-xs font-bold text-[#1E4D3B] inline-flex items-center gap-1.5 tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C85A32]" />
                  <span>0767.518.592</span>
                </a>
                <a
                  href="https://zalo.me/0767518592"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-[#1E4D3B] hover:bg-[#15382B] text-white text-xs font-semibold"
                >
                  Chat Zalo
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Structured Detail Tabs Below the Fold */}
        <section id="pdp-tabs" className="mt-14 border border-[#E5E0D5] bg-white">
          <div
            className="flex items-center overflow-x-auto border-b border-[#E5E0D5] bg-[#F7F4EE]"
            role="tablist"
            aria-label="Thông tin chi tiết sản phẩm"
          >
            {[
              { id: 'benefits', label: 'Đặc Tính Thực Dưỡng & Công Dụng' },
              { id: 'cooking', label: 'Hướng Dẫn Ngâm & Nấu Ngon Nhất' },
              { id: 'origin', label: 'Nguồn Gốc & Chứng Nhận An Toàn' },
              { id: 'reviews', label: `Đánh Giá & Hỏi Đáp (${reviews.length + 21})` },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() =>
                    setActiveTab(tab.id as 'benefits' | 'cooking' | 'origin' | 'reviews')
                  }
                  className={`px-5 py-3.5 text-xs sm:text-[13px] font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white border-[#C85A32] text-[#1E4D3B]'
                      : 'border-transparent text-[#5C646D] hover:text-[#1E4D3B]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6 md:p-8">
            {/* Tab 1: Đặc tính thực dưỡng & công dụng */}
            {activeTab === 'benefits' && (
              <div className="max-w-3xl space-y-5">
                <h2 className="font-serif-display text-xl font-bold text-[#1E4D3B]">
                  Giá trị dưỡng sinh từ {cleanTitle}
                </h2>
                <p className="text-[14.5px] text-[#22252A] leading-relaxed">
                  {macrobioticTabs.benefitsLead}
                </p>
                <ul className="space-y-3">
                  {macrobioticTabs.benefitsBullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-[14px] text-[#22252A]">
                      <Check className="w-4 h-4 text-[#1E4D3B] shrink-0 mt-1" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tab 2: Hướng dẫn ngâm & nấu ngon nhất */}
            {activeTab === 'cooking' && (
              <div className="max-w-3xl space-y-5">
                <h2 className="font-serif-display text-xl font-bold text-[#1E4D3B]">
                  {macrobioticTabs.cookingTitle}
                </h2>
                <ol className="space-y-4">
                  {macrobioticTabs.cookingSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3.5">
                      <span className="w-7 h-7 bg-[#1E4D3B] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-[14px] text-[#22252A] leading-relaxed pt-0.5">{step}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Tab 3: Nguồn gốc & chứng nhận an toàn */}
            {activeTab === 'origin' && (
              <div className="max-w-3xl space-y-6">
                <h2 className="font-serif-display text-xl font-bold text-[#1E4D3B]">
                  Minh bạch nguồn gốc &amp; hướng dẫn bảo quản
                </h2>
                <dl className="divide-y divide-[#EFECE4] border border-[#E5E0D5]">
                  {macrobioticTabs.originBullets.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 px-4 py-3 text-sm"
                    >
                      <dt className="sm:col-span-4 font-semibold text-[#5C646D]">{row.label}</dt>
                      <dd className="sm:col-span-8 text-[#22252A] font-medium">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="p-4 bg-[#F7F4EE] border border-[#E5E0D5] text-sm text-[#22252A] leading-relaxed">
                  <strong className="text-[#1E4D3B]">Cách bảo quản:</strong>{' '}
                  {macrobioticTabs.storageNote}
                </div>
              </div>
            )}

            {/* Tab 4: Đánh giá & Hỏi đáp */}
            {activeTab === 'reviews' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Reviews List & Filter */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                    <div className="flex items-center gap-3">
                      <span className="font-serif-display text-3xl font-bold text-[#1E4D3B] tabular-nums">
                        4.9
                      </span>
                      <div>
                        <div className="flex items-center gap-0.5 text-[#D9822B]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className="w-4 h-4 fill-current" />
                          ))}
                        </div>
                        <p className="text-xs text-[#5C646D]">
                          Dựa trên {reviews.length + 21} lượt mua thực tế
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {[
                        { key: 'all', label: 'Tất cả' },
                        { key: '5star', label: '5 sao' },
                        { key: 'photo', label: 'Có hình ảnh' },
                      ].map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setReviewFilter(f.key as 'all' | '5star' | 'photo')}
                          className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer transition-colors ${
                            reviewFilter === f.key
                              ? 'bg-[#1E4D3B] border-[#1E4D3B] text-white'
                              : 'bg-white border-[#DFD8CA] text-[#22252A] hover:border-[#1E4D3B]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-[#EFECE4]">
                    {filteredReviews.map((rev) => (
                      <div key={rev.id} className="py-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#22252A]">{rev.author}</span>
                            {rev.verified && (
                              <span className="text-[11px] font-semibold text-[#1E4D3B]">
                                · Đã mua hàng
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[#5C646D] tabular-nums">{rev.date}</span>
                        </div>
                        <div className="flex items-center gap-0.5 text-[#D9822B]">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-sm text-[#22252A] leading-relaxed">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Submit Review Form + Q&A Accordion */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="p-5 bg-[#F7F4EE] border border-[#E5E0D5] space-y-3.5">
                    <h3 className="font-serif-display text-base font-bold text-[#1E4D3B]">
                      Viết đánh giá của bạn
                    </h3>
                    {reviewSubmitted ? (
                      <p className="text-xs font-semibold text-[#1E4D3B]">
                        Cảm ơn bạn đã chia sẻ cảm nhận về {cleanTitle}!
                      </p>
                    ) : (
                      <form onSubmit={handleReviewSubmit} className="space-y-3">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              aria-label={`Đánh giá ${star} sao`}
                              className="cursor-pointer p-0.5"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= reviewRating
                                    ? 'fill-[#D9822B] text-[#D9822B]'
                                    : 'text-[#C7C0B3]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          required
                          value={reviewAuthor}
                          onChange={(e) => setReviewAuthor(e.target.value)}
                          placeholder="Họ tên của bạn *"
                          className="w-full h-9 px-3 text-xs bg-white border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
                        />
                        <textarea
                          rows={3}
                          required
                          value={reviewText}
                          onChange={(e) => setReviewText(e.target.value)}
                          placeholder="Chia sẻ trải nghiệm nấu ăn hoặc chất lượng sản phẩm..."
                          className="w-full p-3 text-xs bg-white border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
                        />
                        <button
                          type="submit"
                          className="w-full py-2.5 bg-[#1E4D3B] hover:bg-[#15382B] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                          Gửi đánh giá
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Q&A Accordion */}
                  <div className="space-y-2.5">
                    <h3 className="font-serif-display text-base font-bold text-[#1E4D3B]">
                      Câu hỏi thường gặp
                    </h3>
                    <div className="border border-[#E5E0D5] divide-y divide-[#EFECE4]">
                      {macrobioticTabs.faqItems.map((faq, idx) => {
                        const isOpen = openFaqIdx === idx;
                        return (
                          <div key={idx}>
                            <button
                              type="button"
                              onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                              className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 text-xs font-semibold text-[#22252A] hover:text-[#1E4D3B] cursor-pointer"
                            >
                              <span>{faq.q}</span>
                              <ChevronDown
                                className={`w-4 h-4 shrink-0 transition-transform ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {isOpen && (
                              <div className="px-4 pb-3.5 text-xs text-[#5C646D] leading-relaxed">
                                {faq.a}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Related Products (4 Uniform 1:1 Cards) */}
        {relatedProducts.length > 0 && (
          <section className="mt-14">
            <h2 className="font-serif-display text-2xl font-bold text-[#1E4D3B] mb-6">
              Sản Phẩm Thực Dưỡng Liên Quan
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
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

      {/* Product Image Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng ảnh phóng to"
            className="absolute top-5 right-5 w-10 h-10 bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={activeImgSrc}
            alt={cleanTitle}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] object-contain bg-white p-4"
          />
        </div>
      )}
    </div>
  );
};
