import React, { useState } from 'react';
import {
  Play,
  Clock,
  ShoppingCart,
  ArrowUpRight,
  ChevronUp,
  Video,
} from 'lucide-react';
import type { Product } from '../types/commerce';
import type { ContextualVideoInjection } from '../utils/contextualVideoEmbed';
import { getVideoThumbnailUrl } from '../data/videoLibrary12';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { formatProductTitle, formatVND } from '../utils/commerceRules';
import { trackProductInteraction } from '../utils/reviewPersonalization';

interface ContextualVideoMicroEmbedProps {
  injection: ContextualVideoInjection;
  allProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
}

export const ContextualVideoMicroEmbed: React.FC<ContextualVideoMicroEmbedProps> = ({
  injection,
  allProducts,
  onNavigate,
  onRequestAddToCart,
}) => {
  const [isPlayingInline, setIsPlayingInline] = useState(false);

  const { video, chapter, matchedProductHandle } = injection;
  const matchedProduct =
    allProducts.find((p) => p.handle === matchedProductHandle) ||
    allProducts.find((p) => p.handle === video.linkedProducts[0]?.handle) ||
    null;

  const variant = matchedProduct?.variants?.[0];
  const libraryHref = `/thu-vien-video-thuc-duong?v=${encodeURIComponent(video.videoId)}&t=${chapter.seconds}`;

  const handleOpenInlinePlayer = () => {
    setIsPlayingInline(true);
    if (matchedProduct) {
      trackProductInteraction(matchedProduct.handle, 3, matchedProduct.title);
    }
  };

  return (
    <aside
      aria-label={`Video hướng dẫn liên quan: ${video.shortTitle}`}
      className="my-6 bg-[#FAF7F2] border border-[#E2D8C3] overflow-hidden"
    >
      {/* Compact Horizontal Micro-Card (or Expanded Inline 16:9 Player) */}
      {!isPlayingInline ? (
        <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3.5 items-stretch sm:items-center">
          {/* Thumbnail with timestamp overlay */}
          <button
            type="button"
            onClick={handleOpenInlinePlayer}
            className="relative sm:w-44 shrink-0 aspect-video bg-[#1B4332] overflow-hidden group cursor-pointer text-left"
          >
            <img
              src={getVideoThumbnailUrl(video.videoId)}
              alt={video.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors flex items-center justify-center">
              <span className="w-10 h-10 rounded-full bg-[#1B4332]/90 text-white flex items-center justify-center shadow-md group-hover:bg-[#D97706] transition-colors">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
            </div>
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 bg-black/75 text-white text-[10px] font-semibold">
              <Clock className="w-2.5 h-2.5 text-[#F6C453]" />
              <span>Phát từ {chapter.time}</span>
            </span>
          </button>

          {/* Editorial Copy + Actions */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#9C6644]">
              <span className="inline-flex items-center gap-1">
                <Video className="w-3 h-3" />
                <span>Video Chuyên Sâu · Duy Võ</span>
              </span>
              <span className="text-[#C8BC9F]">•</span>
              <span className="text-[#2D6A4F] normal-case tracking-normal font-medium">
                {video.topic}
              </span>
            </div>

            <h4 className="font-serif-display text-[15px] font-bold text-[#1B4332] leading-snug line-clamp-2">
              {chapter.label}
            </h4>

            <p className="text-xs text-[#595348] line-clamp-1">
              Trích từ: {video.shortTitle} ({video.duration})
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenInlinePlayer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Xem Video Ngay Tại Đây</span>
              </button>
              <a
                href={libraryHref}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(libraryHref);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9C6644] hover:text-[#1B4332] transition-colors"
              >
                <span>Xem chuyên luận đầy đủ</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#111915]">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#1B4332] text-white text-xs">
            <span className="font-medium truncate">
              Đang phát từ {chapter.time}: {chapter.label}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={libraryHref}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(libraryHref);
                }}
                className="text-[11px] text-[#F6DCA8] hover:underline hidden sm:inline"
              >
                Mở Thư Viện Video
              </a>
              <button
                type="button"
                onClick={() => setIsPlayingInline(false)}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Thu gọn</span>
              </button>
            </div>
          </div>
          <div className="aspect-video w-full">
            <iframe
              src={`https://www.youtube.com/embed/${video.videoId}?start=${chapter.seconds}&autoplay=1&rel=0`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}

      {/* Inline Shoppable SKU Strip right below the video */}
      {matchedProduct && variant && (
        <div className="px-3.5 sm:px-4 py-2.5 bg-white border-t border-[#E6DEC9] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          <a
            href={`/products/${matchedProduct.handle}`}
            onClick={(e) => {
              e.preventDefault();
              trackProductInteraction(matchedProduct.handle, 4, matchedProduct.title);
              onNavigate(`/products/${matchedProduct.handle}`);
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 group"
          >
            <img
              src={resolveProductImageSrc(matchedProduct.images[0])}
              alt={formatProductTitle(matchedProduct.title)}
              loading="lazy"
              className="w-10 h-10 object-cover border border-[#EAE3D2] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#9C6644]">
                Sản phẩm thực hành trong video
              </p>
              <p className="text-xs font-bold text-[#1B4332] group-hover:text-[#D97706] truncate transition-colors">
                {formatProductTitle(matchedProduct.title)}
              </p>
            </div>
          </a>

          <div className="flex items-center gap-2.5 shrink-0 ml-auto">
            <span className="text-xs sm:text-sm font-bold text-[#9C6644] tabular-nums">
              {formatVND(variant.price)}
            </span>
            <button
              type="button"
              onClick={() => onRequestAddToCart(matchedProduct, 1, variant.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Thêm vào giỏ</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
