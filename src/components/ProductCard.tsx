import React, { useState } from 'react';
import { ShoppingBag, Check } from 'lucide-react';
import type { Product } from '../types/haravan';
import {
  formatVND,
  calculateDiscountPercent,
  formatProductTitle,
} from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalog';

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
  const [imgError, setImgError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const primaryVariant = product.variants[0];
  const price = primaryVariant?.price ?? 0;
  const compareAt = primaryVariant?.compare_at_price ?? null;
  const discountPercent = calculateDiscountPercent(price, compareAt);
  const primaryImage = product.images[0];
  const resolvedSrc = resolveProductImageSrc(primaryImage);
  const imageSrc =
    imgError && primaryImage?.fallback_src ? primaryImage.fallback_src : resolvedSrc;

  const cleanTitle = formatProductTitle(product.title);
  const subtitleParts = [primaryVariant?.title, product.vendor]
    .map((s) => (s || '').trim())
    .filter((s) => s && s.toLowerCase() !== 'default title' && s.toLowerCase() !== 'td');
  const subtitleText = subtitleParts.slice(0, 2).join(' · ') || 'Thực dưỡng Phúc Thọ';

  const handleQuickAddClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickAdd(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group bg-white border border-[#E5E0D5] hover:border-[#1E4D3B]/45 hover:shadow-[0_10px_28px_rgba(30,77,59,0.08)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
      {/* Uniform 1:1 Product Image Canvas */}
      <a
        href={`/products/${product.handle}`}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(`/products/${product.handle}`);
        }}
        className="relative block w-full aspect-square bg-white overflow-hidden border-b border-[#EFECE4]"
      >
        {!imgLoaded && <div className="absolute inset-0 pt-skeleton" aria-hidden="true" />}

        <img
          src={imageSrc}
          alt={cleanTitle}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            setImgLoaded(true);
            if (!imgError && primaryImage?.fallback_src) {
              setImgError(true);
            }
          }}
          className={`w-full h-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.04] ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Maximum 1 subtle tag — no badge spam */}
        {discountPercent > 0 ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#C85A32] text-white text-[11px] font-semibold tracking-wide tabular-nums">
            -{discountPercent}%
          </span>
        ) : product.has_gift_promo === 1 ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#1E4D3B] text-white text-[11px] font-semibold">
            Có quà tặng
          </span>
        ) : null}
      </a>

      {/* Card Body */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1">
        <p className="text-[11px] font-medium text-[#5C646D] truncate mb-1">
          {subtitleText}
        </p>

        <h3 className="font-sans-ui text-[14px] sm:text-[15px] font-semibold text-[#22252A] leading-snug line-clamp-2 min-h-[40px] sm:min-h-[42px] mb-2.5">
          <a
            href={`/products/${product.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${product.handle}`);
            }}
            className="hover:text-[#1E4D3B] transition-colors"
            title={cleanTitle}
          >
            {cleanTitle}
          </a>
        </h3>

        <div className="mt-auto pt-1 space-y-2.5">
          <div className="flex items-baseline gap-2 flex-wrap tabular-nums">
            <span className="text-[15px] sm:text-[16px] font-bold text-[#C85A32]">
              {formatVND(price)}
            </span>
            {compareAt && compareAt > price && (
              <span className="text-xs text-[#8A9199] line-through">
                {formatVND(compareAt)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickAddClick}
            aria-label={`Thêm ${cleanTitle} vào giỏ hàng`}
            className={`w-full h-9 px-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              justAdded
                ? 'bg-[#1E4D3B] border-[#1E4D3B] text-white'
                : 'bg-white border-[#1E4D3B] text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Đã thêm vào giỏ</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>+ Thêm vào giỏ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
