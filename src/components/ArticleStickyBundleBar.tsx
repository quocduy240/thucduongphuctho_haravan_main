import React from 'react';
import { MessageCircle, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types/commerce';
import { formatVND } from '../utils/commerceRules';
import { track } from '../utils/analytics';

export interface ArticleStickyBundleBarProps {
  slug: string;
  comboTitle: string;
  products: Product[];
  totalPrice: number;
  originalPrice: number;
  zaloUrl: string;
  visible: boolean;
  onAddBundle: () => void;
  onDismiss: () => void;
}

export const ArticleStickyBundleBar: React.FC<ArticleStickyBundleBarProps> = ({
  slug,
  comboTitle,
  products,
  totalPrice,
  originalPrice,
  zaloUrl,
  visible,
  onAddBundle,
  onDismiss,
}) => {
  if (!visible || products.length === 0) return null;

  const handleZaloClick = () => {
    track('generate_lead', {
      channel: 'zalo',
      context: 'article_sticky_bundle',
      article_slug: slug,
    });
  };

  return (
    <>
      {/* Desktop Floating Card (320px bottom-right) */}
      <aside
        aria-label="Bộ nguyên liệu cho bài viết"
        className="hidden md:block fixed bottom-5 right-5 z-40 w-[320px] bg-[#FAF7F2] border-2 border-[#C89B3C] shadow-xl p-4 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13px] font-bold text-[#1E4D3B] leading-snug">
            Bộ nguyên liệu cho bài này ·{' '}
            <span className="text-[#C85A32] tabular-nums">{formatVND(totalPrice)}</span>
          </p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thanh bộ nguyên liệu"
            className="p-1 text-[#6B7280] hover:text-[#1E4D3B] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#4B5563] line-clamp-1">
          {comboTitle} ({products.length} món)
          {products.length >= 2 && originalPrice > totalPrice && (
            <span className="ml-1.5 text-[#6B7280] line-through tabular-nums">
              {formatVND(originalPrice)}
            </span>
          )}
        </p>

        <div className="flex items-center gap-2">
          <a
            href={zaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleZaloClick}
            aria-label="Tư vấn Zalo về bài viết này"
            title="Hỏi Zalo tư vấn bài viết này"
            className="w-11 h-11 shrink-0 bg-[#0068FF] hover:bg-[#0055D4] text-white inline-flex items-center justify-center transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
          </a>
          <button
            type="button"
            onClick={onAddBundle}
            className="tap-44 flex-1 px-3 bg-[#1E4D3B] hover:bg-[#16382B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#F5D98E]" />
            <span>Thêm vào giỏ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Bar (64px) */}
      <aside
        aria-label="Bộ nguyên liệu cho bài viết"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#FAF7F2] border-t-2 border-[#C89B3C] px-2.5 flex items-center gap-2 shadow-[0_-4px_16px_rgba(0,0,0,0.12)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <a
          href={zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleZaloClick}
          aria-label="Tư vấn Zalo về bài viết này"
          className="w-11 h-11 shrink-0 bg-[#0068FF] hover:bg-[#0055D4] text-white inline-flex items-center justify-center transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
        </a>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[#1E4D3B] truncate leading-tight">
            Bộ nguyên liệu cho bài này
          </p>
          <p className="text-[13px] font-bold text-[#C85A32] tabular-nums truncate leading-tight mt-0.5">
            {formatVND(totalPrice)}
            <span className="ml-1 font-normal text-[#4B5563]">({products.length} món)</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onAddBundle}
          className="tap-44 px-3 bg-[#1E4D3B] hover:bg-[#16382B] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 text-[#F5D98E]" />
          <span>Thêm vào giỏ</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thanh bộ nguyên liệu"
          className="w-9 h-11 inline-flex items-center justify-center text-[#5C646D] hover:text-[#1E4D3B] shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </aside>
    </>
  );
};
