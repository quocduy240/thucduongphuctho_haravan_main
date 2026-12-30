import React, { useState } from 'react';
import { ShoppingBag, Check, Phone } from 'lucide-react';
import type { Product } from '../types/commerce';
import {
  formatVND,
  calculateDiscountPercent,
  formatProductTitle,
  pricePerKg,
  extractWeightGrams,
  isWeightPricedProduct,
} from '../utils/commerceRules';
import { resolveProductImageSrc, buildProductSrcSet } from '../data/catalogMedia';
import { enrichProductV2, V2_DIET_TAG_LABEL_BY_SLUG } from '../data/v2Catalog';
import {
  PhucThoWatermarkSeal,
  ProductAuthenticBadge,
} from './PhucThoWatermarkSeal';
import { SocialShareTrigger } from './SocialShareKit';
import type { SharePayload } from '../utils/socialShare';

interface ProductCardProps {
  product: Product;
  onNavigate: (path: string) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onNavigate,
  onQuickAdd,
}) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFallbackStage, setImgFallbackStage] = useState<'responsive' | 'original' | 'fallback'>(
    'responsive'
  );
  const [justAdded, setJustAdded] = useState(false);

  const primaryVariant = product.variants[0];
  const isContactPrice = product.show_contact_price === 1;
  const price = primaryVariant?.price ?? 0;
  const compareAt = primaryVariant?.compare_at_price ?? null;
  const discountPercent = isContactPrice ? 0 : calculateDiscountPercent(price, compareAt);
  const primaryImage = product.images[0];
  const resolvedSrc = resolveProductImageSrc(primaryImage);
  const responsiveImg = buildProductSrcSet(resolvedSrc);
  const imageSrc =
    imgFallbackStage === 'fallback' && primaryImage?.fallback_src
      ? primaryImage.fallback_src
      : imgFallbackStage === 'original'
        ? resolvedSrc
        : responsiveImg.src;
  const imageSrcSet = imgFallbackStage === 'responsive' ? responsiveImg.srcSet : undefined;

  const cleanTitle = formatProductTitle(product.title);
  const subtitleParts = [primaryVariant?.title, product.vendor]
    .map((s) => (s || '').trim())
    .filter((s) => s && s.toLowerCase() !== 'default title' && s.toLowerCase() !== 'td');
  const subtitleText = subtitleParts.slice(0, 2).join(' · ') || 'Thực dưỡng Phúc Thọ';
  const isOrganicTitle = /hữu cơ|organic|tự nhiên/i.test(`${product.title} ${product.tags || ''}`);
  const authenticBadgeLabel = isOrganicTitle ? '100% Thiên Nhiên' : 'Chính hãng Phúc Thọ';
  const dietTagLabels = enrichProductV2(product)
    .v2.diet_tags.slice(0, 2)
    .map((slug) => V2_DIET_TAG_LABEL_BY_SLUG.get(slug as never))
    .filter((label): label is string => Boolean(label));
  const unitPricePerKg =
    !isContactPrice && isWeightPricedProduct(product)
      ? pricePerKg(price, extractWeightGrams(primaryVariant, product.title))
      : null;

  const handleQuickAddClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickAdd(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  const sharePayload: SharePayload = {
    type: 'product',
    title: cleanTitle,
    canonicalPath: `/products/${product.handle}`,
    priceText: isContactPrice ? 'Liên hệ tư vấn' : formatVND(price),
    category: product.product_type || 'Thực phẩm Thực Dưỡng',
    summary:
      subtitleText !== 'Thực dưỡng Phúc Thọ'
        ? `${subtitleText} · Thực phẩm thực dưỡng tuyển chọn chính hãng tại Thực Dưỡng Phúc Thọ.`
        : 'Thực phẩm thực dưỡng nguyên chất tuyển chọn theo tiêu chuẩn 5 Không tại Thực Dưỡng Phúc Thọ.',
    highlights:
      dietTagLabels.length > 0
        ? [...dietTagLabels, 'Cam kết 5 Không · Đồng kiểm khi nhận hàng']
        : ['Cam kết 5 Không · Chính hãng Thực Dưỡng Phúc Thọ', 'Đồng kiểm khi nhận hàng'],
    imageUrl: resolvedSrc,
  };

  return (
    <article className="group bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)]/50 hover:shadow-[0_10px_28px_rgba(30,77,59,0.08)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
      {/* Uniform 1:1 Pure White (#FFFFFF) Product Image Canvas — Never Tinted */}
      <a
        href={`/products/${product.handle}`}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(`/products/${product.handle}`);
        }}
        className="relative block w-full aspect-square bg-white overflow-hidden border-b border-[var(--border-subtle)]/70"
      >
        {!imgLoaded && <div className="absolute inset-0 pt-skeleton" aria-hidden="true" />}

        <img
          src={imageSrc}
          srcSet={imageSrcSet}
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 260px"
          width={400}
          height={400}
          alt={cleanTitle}
          loading="lazy"
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (imgFallbackStage === 'responsive' && responsiveImg.srcSet) {
              setImgFallbackStage('original');
              return;
            }
            if (imgFallbackStage !== 'fallback' && primaryImage?.fallback_src) {
              setImgFallbackStage('fallback');
              return;
            }
            setImgLoaded(true);
          }}
          className={`w-full h-full object-contain p-3 sm:p-4 transition-transform duration-300 group-hover:scale-[1.04] ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Maximum 1 subtle tag — never overlap left & right badges */}
        {discountPercent > 0 ? (
          <span className="pt-img-badge absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 px-2 py-0.5 bg-[var(--color-accent)] text-white text-[12px] sm:text-[11px] font-semibold tracking-wide tabular-nums">
            -{discountPercent}%
          </span>
        ) : product.has_gift_promo === 1 ? (
          <span className="pt-img-badge absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 px-2 py-0.5 bg-[var(--color-primary)] text-white text-[12px] sm:text-[11px] font-semibold">
            Có quà tặng
          </span>
        ) : (
          <ProductAuthenticBadge label={authenticBadgeLabel} />
        )}

        {/* Bottom-right gentle circular watermark seal (opacity 0.20, non-interactive) */}
        <PhucThoWatermarkSeal
          variant="seal"
          position="bottom-right"
          opacity={0.2}
          tone="cream"
          size={54}
        />
      </a>

      {/* Card Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 bg-white">
        <p className="text-[13px] sm:text-[12px] font-medium text-[var(--text-muted)] truncate mb-1">
          {subtitleText}
        </p>

        <h3 className="font-sans-ui text-[13.5px] sm:text-[15px] font-semibold text-[var(--text-main)] leading-snug line-clamp-2 min-h-[38px] sm:min-h-[42px] mb-2">
          <a
            href={`/products/${product.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${product.handle}`);
            }}
            className="hover:text-[var(--color-primary)] transition-colors"
            title={cleanTitle}
          >
            {cleanTitle}
          </a>
        </h3>

        <div className="mt-auto pt-1 space-y-2.5">
          {isContactPrice ? (
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-[17px] sm:text-lg font-bold text-[#9A5B13]">
                Liên hệ tư vấn
              </span>
            </div>
          ) : (
            <div className="space-y-0.5 tabular-nums">
              <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
                <span className="text-[17px] sm:text-lg font-bold text-[var(--color-accent)]">
                  {formatVND(price)}
                </span>
                {compareAt && compareAt > price && (
                  <span className="text-xs text-[var(--text-muted)]/75 line-through">
                    {formatVND(compareAt)}
                  </span>
                )}
              </div>
              {unitPricePerKg !== null && (
                <p className="text-[13px] text-[var(--text-muted)] font-medium leading-tight">
                  ≈ {formatVND(unitPricePerKg)}/kg
                </p>
              )}
            </div>
          )}

          {dietTagLabels.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {dietTagLabels.map((label) => (
                <span
                  key={label}
                  className="px-1.5 py-0.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] sm:text-[11.5px] font-medium text-[#2D4A3E] leading-tight"
                >
                  {label}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-stretch gap-1.5">
            {isContactPrice ? (
              <a
                href="https://zalo.me/0767518592"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Liên hệ tư vấn ${cleanTitle}`}
                className="tap-44 flex-1 sm:min-h-[38px] px-2.5 sm:px-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 border border-[#B8863B] bg-[#FAF7F2] text-[#8B5E1A] hover:bg-[#B8863B] hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>Liên hệ tư vấn</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleQuickAddClick}
                aria-label={`Thêm ${cleanTitle} vào giỏ hàng`}
                className={`tap-44 flex-1 sm:min-h-[38px] px-2.5 sm:px-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                  justAdded
                    ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                    : 'bg-white border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Đã thêm</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">+ Thêm</span>
                    <span className="hidden sm:inline">+ Thêm vào giỏ</span>
                  </>
                )}
              </button>
            )}

            <SocialShareTrigger
              payload={sharePayload}
              variant="icon"
              className="tap-44 w-10 h-auto sm:min-h-[38px] border-[var(--border-subtle)]"
            />
          </div>
        </div>
      </div>
    </article>
  );
};
