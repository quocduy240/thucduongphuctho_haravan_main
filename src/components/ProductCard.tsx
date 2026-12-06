import React from 'react';
import { Gift, ShoppingBag } from 'lucide-react';
import type { Product } from '../types/haravan';
import { formatVND, calculateDiscountPercent } from '../utils/commerceRules';

interface ProductCardProps {
  product: Product;
  onNavigateProduct: (handle: string) => void;
  onRequestAddToCart: (product: Product, quantity: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onNavigateProduct,
  onRequestAddToCart,
}) => {
  const primaryVariant = product.variants[0];
  const price = primaryVariant?.price ?? 0;
  const compareAtPrice = primaryVariant?.compare_at_price ?? null;
  const discountPercent = calculateDiscountPercent(price, compareAtPrice);
  const primaryImage = product.images[0]?.src || '';

  return (
    <div className="group bg-white flex flex-col transition-transform duration-150 hover:-translate-y-0.5">
      {/* Square Image Container */}
      <div className="relative aspect-square w-full bg-[#FAFBF9] overflow-hidden border border-[#EDEDED]">
        <button
          type="button"
          onClick={() => onNavigateProduct(product.handle)}
          className="w-full h-full block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A63F]"
          aria-label={`Xem chi tiết ${product.title}`}
        >
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-2 transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#F8F9FA] text-[#1E3A5F] font-bold text-sm p-4 text-center">
              {product.title}
            </div>
          )}
        </button>

        {/* Top-left discount badge */}
        {discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-white text-[#F94C43] text-xs font-extrabold px-2 py-0.5 shadow-sm border border-[#F94C43]/20 tabular-nums">
            -{discountPercent}%
          </span>
        )}

        {/* Top-right gift promotion indicator */}
        {product.has_gift_promo === 1 && (
          <span
            title={
              product.gift_description ||
              `Mua từ ${product.gift_min_quantity || 2} sản phẩm để nhận quà tặng`
            }
            className="absolute top-2.5 right-2.5 bg-white text-[#F94C43] p-1.5 shadow-sm border border-[#EDEDED] flex items-center justify-center"
          >
            <Gift className="w-3.5 h-3.5 text-[#F94C43]" />
          </span>
        )}

        {/* Hover Quick Action Bar */}
        <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/55 via-black/25 to-transparent opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 flex justify-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRequestAddToCart(product, 1);
            }}
            aria-label={`Thêm ${product.title} vào giỏ`}
            className="w-full py-2 px-3 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Thêm vào giỏ</span>
          </button>
        </div>
      </div>

      {/* Product Title & Price Row */}
      <div className="pt-2.5 pb-1 flex flex-col">
        <a
          href={`#/products/${product.handle}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigateProduct(product.handle);
          }}
          title={product.title}
          className="text-[14px] font-medium text-[#252A2B] hover:text-[#00A63F] truncate transition-colors"
        >
          {product.title}
        </a>

        <div className="mt-1 flex items-baseline gap-2 flex-wrap tabular-nums">
          {discountPercent > 0 && compareAtPrice ? (
            <>
              <span className="text-[14px] md:text-[15px] font-bold text-[#F94C43]">
                {formatVND(price)}
              </span>
              <span className="text-[13px] text-[#939393] line-through">
                {formatVND(compareAtPrice)}
              </span>
            </>
          ) : (
            <span className="text-[14px] md:text-[15px] font-bold text-[#1E3A5F]">
              {formatVND(price)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
