import React, { useState, useEffect } from 'react';
import { ZoomIn, X, Gift, ShoppingBag, Phone, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import type { Product, ProductImage } from '../types/haravan';
import { resolveProductImageSrc } from '../data/catalog';
import { formatVND, calculateDiscountPercent } from '../utils/commerceRules';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  productHandle: string;
  allProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productHandle,
  allProducts,
  onNavigate,
  onRequestAddToCart,
}) => {
  const product =
    allProducts.find((p) => p.handle === productHandle) || allProducts[0];

  const [selectedVariantId, setSelectedVariantId] = useState<number>(
    product?.variants[0]?.id || 0
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [fallbackImageIds, setFallbackImageIds] = useState<Record<number, boolean>>({});
  const [failedImageIds, setFailedImageIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (product && product.variants[0]) {
      setSelectedVariantId(product.variants[0].id);
      setSelectedImageIdx(0);
      setQuantity(1);
      setFallbackImageIds({});
      setFailedImageIds({});
    }
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-16 text-center">
        <p className="text-lg font-bold text-[#1E3A5F]">Không tìm thấy sản phẩm.</p>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const price = activeVariant?.price ?? 0;
  const compareAtPrice = activeVariant?.compare_at_price ?? null;
  const discountPercent = calculateDiscountPercent(price, compareAtPrice);
  const inStock = (activeVariant?.inventory_quantity ?? 0) > 0;

  const images = product.images.length > 0 ? product.images : [];
  const activeImage = images[selectedImageIdx] || images[0];

  const getDisplaySrc = (img: ProductImage): string => {
    if (fallbackImageIds[img.id] && img.fallback_src) {
      return img.fallback_src;
    }
    return resolveProductImageSrc(img);
  };

  const handleImageError = (img: ProductImage) => {
    if (!fallbackImageIds[img.id] && img.fallback_src && img.fallback_src !== resolveProductImageSrc(img)) {
      setFallbackImageIds((prev) => ({ ...prev, [img.id]: true }));
    } else {
      setFailedImageIds((prev) => ({ ...prev, [img.id]: true }));
    }
  };

  const handlePrevImage = () => {
    if (images.length <= 1) return;
    setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = () => {
    if (images.length <= 1) return;
    setSelectedImageIdx((prev) => (prev + 1) % images.length);
  };

  const relatedProducts = allProducts
    .filter(
      (p) =>
        p.id !== product.id &&
        (p.collection_handles.some((ch) => product.collection_handles.includes(ch)) ||
          p.is_best_seller === 1)
    )
    .slice(0, 5);

  return (
    <div className="w-full bg-white pb-14">
      {/* Breadcrumb: Trang chủ / Thực Phẩm Thực Dưỡng / [Tên sản phẩm] */}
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
            href={`#/collections/${product.collection_handles[0] || 'all'}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/collections/${product.collection_handles[0] || 'all'}`);
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Thực Phẩm Thực Dưỡng
          </a>
          <span className="text-[#939393]">/</span>
          <span className="text-[#939393] font-medium">{product.title}</span>
        </div>
      </div>

      {/* Main 2-Column Layout (45% Gallery / 55% Purchase Info) */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Full Product Gallery (5 cols ~ 42-45%) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col-reverse sm:flex-row gap-3">
            {/* Scrollable Thumbnail Strip for All Product Images */}
            {images.length > 0 && (
              <div className="flex sm:flex-col gap-2.5 shrink-0 overflow-x-auto sm:overflow-y-auto sm:max-h-[460px] pb-1 sm:pb-0 sm:pr-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`Ảnh sản phẩm ${idx + 1} / ${images.length}`}
                    className={`w-16 h-16 shrink-0 border p-1 bg-[#FAFBF9] cursor-pointer transition-colors ${
                      idx === selectedImageIdx
                        ? 'border-[#00A63F] ring-1 ring-[#00A63F]'
                        : 'border-[#E5E5E5] hover:border-[#00A63F]'
                    }`}
                  >
                    {!failedImageIds[img.id] ? (
                      <img
                        src={getDisplaySrc(img)}
                        alt={img.alt || `${product.title} - ảnh ${idx + 1}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(img)}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#939393]">
                        <ImageOff className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Large Main Image with Prev/Next Controls & Lightbox Zoom Button */}
            <div className="relative flex-1 aspect-square bg-[#FAFBF9] border border-[#E5E5E5] flex items-center justify-center p-3">
              {activeImage && !failedImageIds[activeImage.id] ? (
                <img
                  src={getDisplaySrc(activeImage)}
                  alt={activeImage.alt || product.title}
                  referrerPolicy="no-referrer"
                  onError={() => handleImageError(activeImage)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#939393] p-6 text-center">
                  <ImageOff className="w-10 h-10 text-[#C4C4C4]" />
                  <p className="text-sm font-bold text-[#1E3A5F]">{product.title}</p>
                  <p className="text-xs text-[#939393]">Sản phẩm hiện chưa có hình ảnh</p>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Ảnh trước"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-[#00A63F] text-[#1E3A5F] hover:text-white border border-[#E5E5E5] shadow-sm flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Ảnh tiếp theo"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-[#00A63F] text-[#1E3A5F] hover:text-white border border-[#E5E5E5] shadow-sm flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-3 left-3 px-2 py-0.5 bg-white/90 border border-[#E5E5E5] text-[11px] font-bold text-[#1E3A5F] tabular-nums">
                    {selectedImageIdx + 1} / {images.length}
                  </span>
                </>
              )}

              {activeImage && !failedImageIds[activeImage.id] && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Phóng to hình ảnh sản phẩm"
                  className="absolute bottom-3 right-3 w-9 h-9 bg-white border border-[#E5E5E5] text-[#1E3A5F] hover:text-[#00A63F] hover:border-[#00A63F] shadow-sm flex items-center justify-center cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Purchase Module & Product Description (7 cols ~ 55-58%) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Title + SKU + Stock Status */}
            <div>
              <h1 className="text-[22px] md:text-[24px] font-bold text-[#252A2B] leading-snug">
                {product.title}
              </h1>
              <div className="mt-2 flex items-center gap-3 flex-wrap text-[13px] text-[#252A2B]">
                <span>
                  Mã sản phẩm:{' '}
                  <strong className="text-[#1E3A5F]">{activeVariant?.sku || 'PT-SKU'}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Thương hiệu: <strong className="text-[#1E3A5F]">{product.vendor}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Tình trạng:{' '}
                  <strong className={inStock ? 'text-[#00A63F]' : 'text-[#F94C43]'}>
                    {inStock ? `Còn hàng (${activeVariant?.inventory_quantity})` : 'Hết hàng'}
                  </strong>
                </span>
              </div>
            </div>

            {/* Dashed Divider */}
            <div className="border-b border-dashed border-[#E5E5E5]" />

            {/* Price Row (#F94C43) */}
            <div className="flex items-center gap-3 flex-wrap tabular-nums">
              <span className="text-[24px] md:text-[26px] font-bold text-[#F94C43]">
                {formatVND(price)}
              </span>
              {discountPercent > 0 && compareAtPrice && (
                <>
                  <span className="text-[16px] text-[#939393] line-through">
                    {formatVND(compareAtPrice)}
                  </span>
                  <span className="px-2 py-0.5 bg-[#F94C43]/10 text-[#F94C43] text-xs font-extrabold">
                    -{discountPercent}%
                  </span>
                </>
              )}
            </div>

            {/* Gift Promo Notice Box if applicable */}
            {product.has_gift_promo === 1 && (
              <div className="p-3.5 bg-[#F8F9FA] border border-dashed border-[#00A63F] flex items-start gap-2.5">
                <Gift className="w-5 h-5 text-[#F94C43] shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-[#1E3A5F] uppercase">
                    Chương trình quà tặng khuyến mãi Phúc Thọ
                  </p>
                  <p className="text-[#252A2B] mt-0.5">
                    {product.gift_description ||
                      `Mua từ ${product.gift_min_quantity || 2} sản phẩm để được tặng kèm quà thực dưỡng.`}
                  </p>
                </div>
              </div>
            )}

            {/* Dashed Divider */}
            <div className="border-b border-dashed border-[#E5E5E5]" />

            {/* Variant Selector (if multiple variants) */}
            {product.variants.length > 1 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-[#1E3A5F]">
                  {activeVariant?.option1_label || 'Quy cách đóng gói'}:
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                        variant.id === activeVariant?.id
                          ? 'border-[#00A63F] bg-[#00A63F]/10 text-[#00A63F]'
                          : 'border-[#E5E5E5] text-[#252A2B] hover:border-[#00A63F]'
                      }`}
                    >
                      {variant.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper (- | 1 | +) & Full-Width THÊM VÀO GIỎ CTA */}
            <div className="space-y-4 pt-1">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold uppercase text-[#1E3A5F]">Số lượng:</span>
                <div className="inline-flex items-center border border-[#E5E5E5]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                    className="w-9 h-9 text-base font-bold text-[#1E3A5F] hover:bg-[#F2F2F2] cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    aria-label="Số lượng sản phẩm"
                    className="w-12 h-9 text-center text-sm font-bold text-[#252A2B] border-x border-[#E5E5E5] focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Tăng số lượng"
                    className="w-9 h-9 text-base font-bold text-[#1E3A5F] hover:bg-[#F2F2F2] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={() => onRequestAddToCart(product, quantity, activeVariant?.id)}
                className="w-full py-3.5 px-6 bg-[#00A63F] hover:bg-[#008A34] disabled:bg-[#939393] text-white text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{inStock ? 'THÊM VÀO GIỎ' : 'TẠM HẾT HÀNG'}</span>
              </button>

              <div className="p-3 bg-[#F8F9FA] border border-[#EDEDED] flex items-center justify-between text-xs">
                <span className="text-[#252A2B] font-medium">
                  Cần tư vấn liệu trình thực dưỡng miễn phí?
                </span>
                <a
                  href="tel:0767518592"
                  className="inline-flex items-center gap-1 font-bold text-[#F94C43] hover:underline tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>0767.518.592</span>
                </a>
              </div>
            </div>

            {/* Product Description Section */}
            <div className="pt-4 border-t border-[#EDEDED]">
              <h2 className="text-base font-bold uppercase text-[#1E3A5F] mb-3">
                Mô tả sản phẩm
              </h2>
              <div
                className="text-[14px] text-[#252A2B] leading-relaxed space-y-3"
                dangerouslySetInnerHTML={{ __html: product.body_html }}
              />
            </div>
          </div>
        </div>

        {/* SẢN PHẨM LIÊN QUAN (5-Column Desktop Grid) */}
        <section
          aria-label="Sản phẩm liên quan"
          className="mt-14 pt-10 border-t border-[#EDEDED]"
        >
          <div className="text-center mb-6">
            <h2 className="text-[22px] md:text-[26px] font-bold uppercase text-[#1E3A5F]">
              SẢN PHẨM LIÊN QUAN
            </h2>
            <div className="w-16 h-0.5 bg-[#00A63F] mx-auto mt-2" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                onNavigateProduct={(handle) => onNavigate(`/products/${handle}`)}
                onRequestAddToCart={(p, qty) => onRequestAddToCart(p, qty)}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Lightbox Zoom Modal with Gallery Navigation */}
      {lightboxOpen && activeImage && !failedImageIds[activeImage.id] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phóng to"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Đóng ảnh phóng to"
              className="absolute top-3 right-3 z-10 w-8 h-8 bg-[#1E3A5F] text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative flex items-center justify-center">
              <img
                src={getDisplaySrc(activeImage)}
                alt={activeImage.alt || product.title}
                referrerPolicy="no-referrer"
                onError={() => handleImageError(activeImage)}
                className="w-full max-h-[72vh] object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Ảnh trước"
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/95 hover:bg-[#00A63F] text-[#1E3A5F] hover:text-white border border-[#E5E5E5] shadow flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Ảnh tiếp theo"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/95 hover:bg-[#00A63F] text-[#1E3A5F] hover:text-white border border-[#E5E5E5] shadow flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-3 pt-3 border-t border-[#EDEDED] flex items-center justify-center gap-2 overflow-x-auto">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-12 h-12 shrink-0 border p-0.5 bg-[#FAFBF9] cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-[#00A63F] ring-1 ring-[#00A63F]'
                        : 'border-[#E5E5E5] hover:border-[#00A63F]'
                    }`}
                  >
                    <img
                      src={getDisplaySrc(img)}
                      alt={`${product.title} - ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(img)}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
