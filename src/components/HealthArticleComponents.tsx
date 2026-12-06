import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingCart,
  ArrowRight,
  Phone,
  ShieldAlert,
  Sparkles,
  Award,
  BookOpen,
  Clock,
  CheckCircle2,
  PackageCheck,
  MessageCircle,
} from 'lucide-react';
import type { Product } from '../types/haravan';
import type {
  ArticleComboCta,
  ArticleProductLink,
  HealthArticleRecord,
} from '../data/healthArticles20';
import { resolveProductImageSrc } from '../data/catalog';
import { enrichProductV2 } from '../data/v2Catalog';
import { formatProductTitle, formatVND } from '../utils/commerceRules';
import { HaravanApi } from '../services/api';
import {
  PhucThoWatermarkSeal,
  ProductAuthenticBadge,
} from './PhucThoWatermarkSeal';

// ============================================================================
// 1. <ProductEmbedCard /> & <ProductEmbedGrid />
//    Renders [[PRODUCT_EMBED:h1,h2,h3|title="..."]] live from catalog/D1
// ============================================================================

interface ProductEmbedCardProps {
  product: Product;
  customBadge?: string;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const ProductEmbedCard: React.FC<ProductEmbedCardProps> = ({
  product,
  customBadge,
  onAddToCart,
  onNavigate,
}) => {
  const [adding, setAdding] = useState(false);
  const variant = product.variants[0];
  const price = variant?.price || 0;
  const compareAt = variant?.compare_at_price;
  const hasDiscount = Boolean(compareAt && compareAt > price);
  const inStock = (variant?.inventory_quantity ?? 1) > 0;
  const imgSrc = resolveProductImageSrc(product.images[0]);
  const cleanTitle = formatProductTitle(product.title);

  const handleOneClickAdd = async () => {
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await HaravanApi.addToCartApi({
        product_id: product.id,
        variant_id: variant?.id,
        handle: product.handle,
        quantity: 1,
      });
    } finally {
      onAddToCart(product, 1, variant?.id);
      setAdding(false);
    }
  };

  return (
    <div className="bg-white border border-[#C89B3C]/65 hover:border-[#2D5A27] transition-colors flex flex-col justify-between p-4 shadow-[0_2px_10px_rgba(45,90,39,0.04)]">
      <div className="space-y-3">
        <div className="relative aspect-square bg-[#FAF9F6] border border-[#EAE4D8] p-2.5 overflow-hidden">
          <a
            href={`/products/${product.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${product.handle}`);
            }}
            className="block w-full h-full"
          >
            <img
              src={imgSrc}
              alt={cleanTitle}
              loading="lazy"
              className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
            />
          </a>
          {customBadge && (
            <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-[#2D5A27] text-white">
              <Award className="w-3 h-3 text-[#F5D98E]" />
              <span>{customBadge}</span>
            </span>
          )}
          <ProductAuthenticBadge label="Chính hãng Phúc Thọ" />
          <PhucThoWatermarkSeal
            variant="seal"
            position="bottom-right"
            opacity={0.2}
            tone="cream"
            size={52}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#5C646D] font-medium truncate">
              {variant?.title || 'Quy cách chuẩn'}
            </span>
            <span
              className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                inStock ? 'text-[#2D5A27]' : 'text-[#92400E]'
              }`}
            >
              <PackageCheck className="w-3 h-3" />
              <span>{inStock ? 'Còn hàng' : 'Liên hệ'}</span>
            </span>
          </div>

          <a
            href={`/products/${product.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${product.handle}`);
            }}
            className="block text-[15px] font-bold text-[#1F2937] hover:text-[#2D5A27] leading-snug line-clamp-2"
          >
            {cleanTitle}
          </a>

          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-bold text-[#2D5A27]">
              {price > 0 ? formatVND(price) : 'Liên hệ'}
            </span>
            {hasDiscount && compareAt && (
              <span className="text-xs text-[#6B7280] line-through">
                {formatVND(compareAt)}
              </span>
            )}
          </div>
          <p
            title="Không chất bảo quản · Tư vấn Zalo 0767.518.592"
            className="text-[10.5px] text-[#2D4A3E]/85 font-medium truncate leading-tight"
          >
            Không chất bảo quản · Tư vấn Zalo 0767.518.592
          </p>
        </div>
      </div>

      <div className="pt-3.5 mt-3.5 border-t border-[#EFECE4] space-y-2">
        <button
          type="button"
          disabled={!inStock || adding}
          onClick={handleOneClickAdd}
          className="w-full min-h-[42px] px-3 bg-[#2D5A27] hover:bg-[#22451D] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>{adding ? 'Đang thêm...' : 'Thêm vào giỏ'}</span>
        </button>

        <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
          <a
            href={`/products/${product.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${product.handle}`);
            }}
            className="font-semibold text-[#2D5A27] hover:text-[#C89B3C] inline-flex items-center gap-1"
          >
            <span>Xem chi tiết</span>
            <ArrowRight className="w-3 h-3" />
          </a>
          <a
            href="tel:0767518592"
            className="text-[11px] font-medium text-[#6B7280] hover:text-[#2D5A27] inline-flex items-center gap-1 tabular-nums"
          >
            <Phone className="w-3 h-3 text-[#C89B3C]" />
            <span>0767.518.592</span>
          </a>
        </div>
      </div>
    </div>
  );
};

interface ProductEmbedGridProps {
  title: string;
  handles: string[];
  allProducts: Product[];
  productLinks?: ArticleProductLink[];
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const ProductEmbedGrid: React.FC<ProductEmbedGridProps> = ({
  title,
  handles,
  allProducts,
  productLinks = [],
  onAddToCart,
  onNavigate,
}) => {
  const badgeMap = useMemo(
    () => new Map(productLinks.map((l) => [l.product_handle.toLowerCase(), l.custom_badge])),
    [productLinks]
  );

  const resolvedProducts = useMemo(() => {
    const byHandle = new Map(allProducts.map((p) => [p.handle.toLowerCase(), p]));
    return handles
      .map((h) => byHandle.get(h.trim().toLowerCase()))
      .filter((p): p is Product => Boolean(p));
  }, [handles, allProducts]);

  if (resolvedProducts.length === 0) return null;

  const gridColsClass =
    resolvedProducts.length === 1
      ? 'grid-cols-1 max-w-sm'
      : resolvedProducts.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <aside
      aria-label={title}
      className="my-8 bg-[#F9F6F0] border-2 border-[#C89B3C]/75 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C89B3C]/35 pb-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7221] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>Sản phẩm Thực Dưỡng Phúc Thọ khuyên dùng</span>
          </p>
          <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#2D5A27]">
            {title}
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-[#2D5A27] bg-white px-2.5 py-1 border border-[#C89B3C]/50">
          Chính hãng · 5 Không · Giao toàn quốc
        </span>
      </div>

      <div className={`grid ${gridColsClass} gap-4`}>
        {resolvedProducts.map((prod) => (
          <ProductEmbedCard
            key={prod.id}
            product={prod}
            customBadge={badgeMap.get(prod.handle.toLowerCase())}
            onAddToCart={onAddToCart}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </aside>
  );
};

// ============================================================================
// 2. <MedicalDisclaimer /> — Medical Note Amber (#FEF3C7 / #92400E)
// ============================================================================

export const MedicalDisclaimer: React.FC<{ text: string }> = ({ text }) => (
  <div
    role="note"
    aria-label="Lưu ý miễn trừ trách nhiệm y khoa"
    className="my-7 bg-[#FEF3C7] border-l-4 border-[#B45309] text-[#92400E] p-4 sm:p-5 flex items-start gap-3"
  >
    <ShieldAlert className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
    <div className="space-y-1 text-[14.5px] leading-relaxed">
      <p className="font-bold uppercase text-xs tracking-wider text-[#92400E]">
        Miễn trừ trách nhiệm y khoa — Ban Chuyên Môn Thực Dưỡng Phúc Thọ
      </p>
      <p>{text}</p>
    </div>
  </div>
);

// ============================================================================
// 3. <ConsultationCTA /> — End-of-Article Conversion Banner
// ============================================================================

interface ConsultationCTAProps {
  comboCta: ArticleComboCta;
  allProducts: Product[];
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onNavigate: (path: string) => void;
}

export const ConsultationCTA: React.FC<ConsultationCTAProps> = ({
  comboCta,
  allProducts,
  onBatchAddToCart,
  onNavigate,
}) => {
  const comboProducts = useMemo(() => {
    const byHandle = new Map(allProducts.map((p) => [p.handle.toLowerCase(), p]));
    return comboCta.product_handles
      .map((h) => byHandle.get(h.toLowerCase()))
      .filter((p): p is Product => Boolean(p));
  }, [comboCta.product_handles, allProducts]);

  const comboOriginalPrice = comboProducts.reduce(
    (sum, p) => sum + (p.variants[0]?.price || 0),
    0
  );

  return (
    <section
      aria-label="Tư vấn thực đơn và Combo gợi ý"
      className="my-8 bg-[#2D5A27] text-white p-6 sm:p-7 border-t-4 border-[#C89B3C] space-y-5"
    >
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5D98E]">
          Tư vấn cá nhân hóa 1-1 · Miễn phí 100%
        </p>
        <h3 className="font-editorial text-xl sm:text-2xl font-bold leading-snug">
          Cần tư vấn thực đơn theo tình trạng bệnh nền?
        </h3>
        <p className="text-[15px] text-white/90 leading-relaxed">
          Gọi hoặc nhắn Zalo trực tiếp cho Ban Chuyên Môn Thực Dưỡng Phúc Thọ:{' '}
          <a
            href="tel:0767518592"
            className="font-bold text-[#F5D98E] underline underline-offset-2 tabular-nums"
          >
            0767.518.592
          </a>{' '}
          –{' '}
          <a
            href="tel:0858816070"
            className="font-bold text-[#F5D98E] underline underline-offset-2 tabular-nums"
          >
            0858.816.070
          </a>{' '}
          (08:00 – 20:00 hằng ngày).
        </p>
      </div>

      <div className="bg-white/10 border border-white/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#F5D98E]">{comboCta.title}</p>
          <p className="text-xs text-white/90 leading-relaxed">{comboCta.subtitle}</p>
          {comboOriginalPrice > 0 && comboProducts.length > 1 && (
            <p className="text-xs text-[#F5D98E] font-semibold tabular-nums pt-0.5">
              Trọn bộ {comboProducts.length} món: {formatVND(comboOriginalPrice)} (Áp dụng mã COMBO8 giảm thêm 8%)
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {comboProducts.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onBatchAddToCart(
                  comboProducts.map((p) => ({ product: p, quantity: 1 })),
                  comboProducts.length >= 2
                )
              }
              className="min-h-[44px] px-4 py-2.5 bg-[#C89B3C] hover:bg-[#B2882E] text-[#1A2420] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Mua Combo ({comboProducts.length} món)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate(comboCta.collection_href)}
            className="min-h-[44px] px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/40 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Xem Combo Gợi Ý</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-white/85 pt-1">
        <a
          href="tel:0767518592"
          className="inline-flex items-center gap-1.5 hover:text-[#F5D98E] font-semibold"
        >
          <Phone className="w-3.5 h-3.5 text-[#F5D98E]" />
          <span>Gọi Hotline 0767.518.592</span>
        </a>
        <a
          href="https://zalo.me/0767518592"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 hover:text-[#F5D98E] font-semibold"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#F5D98E]" />
          <span>Nhắn Zalo tư vấn ngay</span>
        </a>
      </div>
    </section>
  );
};

// ============================================================================
// 3b. <PhucThoPracticeBox /> — Mid-Article "Góc Thực Hành Phúc Thọ" Box
// ============================================================================

interface PhucThoPracticeBoxProps {
  product: Product;
  customBadge?: string;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const PhucThoPracticeBox: React.FC<PhucThoPracticeBoxProps> = ({
  product,
  customBadge,
  onAddToCart,
  onNavigate,
}) => {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const variant = product.variants[0];
  const price = variant?.price || 0;
  const inStock = (variant?.inventory_quantity ?? 1) > 0;
  const cleanTitle = formatProductTitle(product.title);
  const imgSrc = resolveProductImageSrc(product.images[0]);
  const enriched = useMemo(() => enrichProductV2(product), [product]);
  const firstStep = enriched.v2.prep_steps[0];
  const shortGuide = firstStep
    ? `${firstStep.title}: ${firstStep.detail}`
    : `Chế biến nhanh trong khoảng ${enriched.v2.prep_minutes} phút, phù hợp áp dụng ngay vào thực đơn thực dưỡng hằng ngày.`;

  const handleQuickAdd = async () => {
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await HaravanApi.addToCartApi({
        product_id: product.id,
        variant_id: variant?.id,
        handle: product.handle,
        quantity: 1,
      });
    } finally {
      onAddToCart(product, 1, variant?.id);
      setAdding(false);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    }
  };

  return (
    <aside
      aria-label="Góc Thực Hành Phúc Thọ"
      className="my-7 bg-[#FAF7F2] border border-[#B8863B]/45 border-l-4 border-l-[#B8863B] p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2D4A3E] inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#B8863B]" />
          <span>Góc Thực Hành Phúc Thọ</span>
        </p>
        {customBadge && (
          <span className="text-[10.5px] font-semibold text-[#8F6322] bg-white border border-[#B8863B]/40 px-2 py-0.5">
            {customBadge}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <a
          href={`/products/${product.handle}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/products/${product.handle}`);
          }}
          className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-white border border-[#E5DEC9] overflow-hidden p-2 block"
        >
          <img
            src={imgSrc}
            alt={cleanTitle}
            loading="lazy"
            className="w-full h-full object-contain"
          />
          <PhucThoWatermarkSeal
            variant="seal"
            position="bottom-right"
            opacity={0.2}
            tone="cream"
            size={34}
            className="bottom-1 right-1"
          />
        </a>

        <div className="flex-1 min-w-0 space-y-1.5">
          <a
            href={`/products/${product.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${product.handle}`);
            }}
            className="block font-editorial text-[15.5px] sm:text-[16.5px] font-bold text-[#2C2A26] hover:text-[#2D4A3E] leading-snug"
          >
            {cleanTitle}
          </a>
          <p className="text-[13.5px] text-[#4B5563] leading-relaxed line-clamp-2">
            {shortGuide}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="space-y-0.5">
              <span className="block text-base font-bold text-[#2D4A3E] tabular-nums">
                {price > 0 ? formatVND(price) : 'Liên hệ'}
              </span>
              <span className="block text-[11px] text-[#2D4A3E]/80">
                Không chất bảo quản · Tư vấn Zalo 0767.518.592
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!inStock || adding}
                onClick={handleQuickAdd}
                className="min-h-[40px] px-3.5 bg-[#2D4A3E] hover:bg-[#1E362C] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {added ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#F5D98E]" />
                    <span>Đã thêm</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{adding ? 'Đang thêm...' : 'Thêm vào giỏ'}</span>
                  </>
                )}
              </button>
              <a
                href={`/products/${product.handle}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/products/${product.handle}`);
                }}
                className="min-h-[40px] px-3 bg-white border border-[#2D4A3E]/30 hover:border-[#2D4A3E] text-[#2D4A3E] text-xs font-semibold inline-flex items-center transition-colors"
              >
                Chi tiết
              </a>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

// ============================================================================
// 3c. <ArticleVerificationSeal /> — End-of-Article Brand Verification Stamp
// ============================================================================

export const ArticleVerificationSeal: React.FC = () => (
  <section
    aria-label="Xác thực nội dung Thực Dưỡng Hiện Đại Phúc Thọ"
    className="my-8 bg-[#FAF7F2] border border-[#2D4A3E]/20 border-t-2 border-t-[#B8863B] p-5 sm:p-6"
  >
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
      <PhucThoWatermarkSeal
        variant="seal"
        position="inline"
        opacity={0.85}
        tone="sage"
        size={78}
      />

      <div className="flex-1 space-y-1.5 min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8863B]">
          Ăn Lành · Hưởng Phúc · Sống Thọ
        </p>
        <h3 className="font-editorial text-base sm:text-lg font-bold text-[#2D4A3E] leading-snug">
          Xác thực nội dung · Thực Dưỡng Hiện Đại Phúc Thọ
        </h3>
        <p className="text-xs sm:text-[13px] text-[#2C2A26]/85 leading-relaxed">
          GPKD <strong>089185004882</strong> · Zalo/Hotline{' '}
          <a href="tel:0767518592" className="font-semibold text-[#2D4A3E] hover:underline">
            0767.518.592
          </a>{' '}
          –{' '}
          <a href="tel:0858816070" className="font-semibold text-[#2D4A3E] hover:underline">
            0858.816.070
          </a>
        </p>
        <p className="text-[11.5px] sm:text-xs text-[#52605A] leading-relaxed">
          Ấp 1, Xã Bình Hưng, TP. Hồ Chí Minh · thucduonghiendaiphuctho@gmail.com
        </p>
      </div>

      <a
        href="https://zalo.me/0767518592"
        target="_blank"
        rel="noopener noreferrer"
        className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#2D4A3E] hover:bg-[#1E362C] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
      >
        <MessageCircle className="w-4 h-4 text-[#F5D98E]" />
        <span>Zalo 0767.518.592</span>
      </a>
    </div>
  </section>
);

// ============================================================================
// 4. Safe Deterministic Markdown + [[PRODUCT_EMBED:...]] Shortcode Parser
//    Zero dangerouslySetInnerHTML!
// ============================================================================

export interface TocHeading {
  id: string;
  text: string;
}

export function extractTocHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const lines = markdown.split('\n');
  let idx = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('## ')) {
      idx += 1;
      headings.push({
        id: `section-${idx}`,
        text: trimmed.slice(3).trim(),
      });
    }
  }
  return headings;
}

function renderInlineMarkdown(
  text: string,
  onNavigate: (path: string) => void
): React.ReactNode[] {
  // Tokenizes [label](url), **bold**, *italic* deterministically
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, i) => {
    if (!part) return null;

    // Markdown Link: [label](url)
    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      const isInternal = href.startsWith('/');
      const isSafeExternal = /^https?:\/\//i.test(href);
      if (isInternal) {
        return (
          <a
            key={i}
            href={href}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(href);
            }}
            className="font-semibold text-[#2D5A27] underline decoration-[#C89B3C] decoration-2 underline-offset-2 hover:text-[#9A7221]"
          >
            {label}
          </a>
        );
      }
      if (isSafeExternal) {
        return (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#2D5A27] underline underline-offset-2 hover:text-[#C89B3C]"
          >
            {label}
          </a>
        );
      }
      return <span key={i}>{label}</span>;
    }

    // Bold: **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-[#111827]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic: *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic text-[#374151]">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

interface MarkdownArticleRendererProps {
  article: HealthArticleRecord;
  allProducts: Product[];
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const MarkdownArticleRenderer: React.FC<MarkdownArticleRendererProps> = ({
  article,
  allProducts,
  onAddToCart,
  onNavigate,
}) => {
  const blocks = useMemo(() => {
    const rawLines = article.content_markdown.split('\n');
    const parsed: Array<
      | { type: 'h2'; id: string; text: string }
      | { type: 'h3'; text: string }
      | { type: 'p'; text: string }
      | { type: 'blockquote'; text: string }
      | { type: 'ul'; items: string[] }
      | { type: 'ol'; items: string[] }
      | { type: 'table'; headers: string[]; rows: string[][] }
      | { type: 'embed'; handles: string[]; title: string }
    > = [];

    let i = 0;
    let h2Index = 0;
    while (i < rawLines.length) {
      const line = rawLines[i].trim();
      if (!line) {
        i += 1;
        continue;
      }

      // Shortcode: [[PRODUCT_EMBED:h1,h2|title="..."]]
      const embedMatch = /^\[\[PRODUCT_EMBED:([^|\]]+)(?:\|title="([^"]+)")?\]\]$/.exec(line);
      if (embedMatch) {
        const handles = embedMatch[1]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const title = embedMatch[2] || 'Giải pháp gợi ý từ Phúc Thọ';
        parsed.push({ type: 'embed', handles, title });
        i += 1;
        continue;
      }

      // Heading 2
      if (line.startsWith('## ')) {
        h2Index += 1;
        parsed.push({ type: 'h2', id: `section-${h2Index}`, text: line.slice(3).trim() });
        i += 1;
        continue;
      }

      // Heading 3
      if (line.startsWith('### ')) {
        parsed.push({ type: 'h3', text: line.slice(4).trim() });
        i += 1;
        continue;
      }

      // Blockquote
      if (line.startsWith('> ')) {
        const quoteLines: string[] = [];
        while (i < rawLines.length && rawLines[i].trim().startsWith('> ')) {
          quoteLines.push(rawLines[i].trim().slice(2).trim());
          i += 1;
        }
        parsed.push({ type: 'blockquote', text: quoteLines.join(' ') });
        continue;
      }

      // Markdown Table
      if (line.startsWith('|') && i + 1 < rawLines.length && rawLines[i + 1].trim().startsWith('|')) {
        const parseRow = (r: string) =>
          r
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());
        const headers = parseRow(line);
        i += 2; // Skip separator row | --- | --- |
        const rows: string[][] = [];
        while (i < rawLines.length && rawLines[i].trim().startsWith('|')) {
          rows.push(parseRow(rawLines[i]));
          i += 1;
        }
        parsed.push({ type: 'table', headers, rows });
        continue;
      }

      // Unordered List
      if (line.startsWith('- ')) {
        const items: string[] = [];
        while (i < rawLines.length && rawLines[i].trim().startsWith('- ')) {
          items.push(rawLines[i].trim().slice(2).trim());
          i += 1;
        }
        parsed.push({ type: 'ul', items });
        continue;
      }

      // Ordered List
      if (/^\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (i < rawLines.length && /^\d+\.\s+/.test(rawLines[i].trim())) {
          items.push(rawLines[i].trim().replace(/^\d+\.\s+/, ''));
          i += 1;
        }
        parsed.push({ type: 'ol', items });
        continue;
      }

      // Paragraph
      const paraLines: string[] = [line];
      i += 1;
      while (
        i < rawLines.length &&
        rawLines[i].trim() !== '' &&
        !rawLines[i].trim().startsWith('#') &&
        !rawLines[i].trim().startsWith('>') &&
        !rawLines[i].trim().startsWith('|') &&
        !rawLines[i].trim().startsWith('- ') &&
        !rawLines[i].trim().startsWith('[[PRODUCT_EMBED:') &&
        !/^\d+\.\s+/.test(rawLines[i].trim())
      ) {
        paraLines.push(rawLines[i].trim());
        i += 1;
      }
      parsed.push({ type: 'p', text: paraLines.join(' ') });
    }
    return parsed;
  }, [article.content_markdown]);

  // Resolve 1 curated featured product for the mid-article "Góc Thực Hành Phúc Thọ" box
  const practicePick = useMemo(() => {
    const byHandle = new Map(allProducts.map((p) => [p.handle.toLowerCase(), p]));
    for (const link of article.product_links) {
      const prod = byHandle.get(link.product_handle.toLowerCase());
      if (prod) return { product: prod, badge: link.custom_badge };
    }
    for (const handle of article.combo_cta.product_handles) {
      const prod = byHandle.get(handle.toLowerCase());
      if (prod) return { product: prod, badge: 'Gợi ý thực hành' };
    }
    return allProducts[0] ? { product: allProducts[0], badge: 'Gợi ý thực hành' } : null;
  }, [allProducts, article.product_links, article.combo_cta.product_handles]);

  // Insert mid-article "Góc Thực Hành Phúc Thọ" before section-2 (or midpoint)
  // and contextual 4:3 detail photography right before section-3 for editorial pacing
  const hasSection2 = blocks.some((b) => b.type === 'h2' && b.id === 'section-2');
  const fallbackPracticeIdx = Math.max(2, Math.floor(blocks.length * 0.4));
  let practiceInserted = false;
  let detailInserted = false;

  return (
    <div className="space-y-5 text-[16px] sm:text-[17px] text-[#1F2937] leading-[1.78]">
      {blocks.map((block, idx) => {
        const shouldRenderPracticeBefore =
          !practiceInserted &&
          Boolean(practicePick) &&
          (hasSection2
            ? block.type === 'h2' && block.id === 'section-2'
            : idx === fallbackPracticeIdx);
        if (shouldRenderPracticeBefore) practiceInserted = true;

        const shouldRenderDetailBefore =
          !detailInserted && block.type === 'h2' && block.id === 'section-3';
        if (shouldRenderDetailBefore) detailInserted = true;

        return (
          <React.Fragment key={idx}>
            {shouldRenderPracticeBefore && practicePick && (
              <PhucThoPracticeBox
                product={practicePick.product}
                customBadge={practicePick.badge}
                onAddToCart={onAddToCart}
                onNavigate={onNavigate}
              />
            )}

            {shouldRenderDetailBefore && article.infographic_url && (
              <figure className="my-7 bg-[#F9F6F0] border border-[#E5DEC9] p-3 sm:p-4 space-y-2.5">
                <div className="relative aspect-[4/3] overflow-hidden bg-white">
                  <img
                    src={article.infographic_url}
                    alt={article.infographic_alt}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <PhucThoWatermarkSeal
                    variant="seal"
                    position="bottom-right"
                    opacity={0.18}
                    tone="cream"
                    size={56}
                  />
                </div>
                <figcaption className="text-xs sm:text-[13.5px] text-[#4B5563] leading-relaxed px-1">
                  <strong className="text-[#2D5A27]">Minh họa chuyên môn:</strong>{' '}
                  {article.infographic_caption}
                </figcaption>
              </figure>
            )}

            {block.type === 'h2' && (
              <h2
                id={block.id}
                className="font-editorial text-xl sm:text-2xl font-bold text-[#2D5A27] pt-4 scroll-mt-24 leading-snug"
              >
                {block.text}
              </h2>
            )}

            {block.type === 'h3' && (
              <h3 className="font-editorial text-lg font-bold text-[#1F2937] pt-2">
                {block.text}
              </h3>
            )}

            {block.type === 'p' && <p>{renderInlineMarkdown(block.text, onNavigate)}</p>}

            {block.type === 'blockquote' && (
              <blockquote className="my-6 bg-[#F9F6F0] border-l-4 border-[#C89B3C] px-5 py-4 font-editorial italic text-[15.5px] sm:text-[16.5px] text-[#1F2937] leading-relaxed">
                {renderInlineMarkdown(block.text, onNavigate)}
              </blockquote>
            )}

            {block.type === 'ul' && (
              <ul className="space-y-2.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#2D5A27] shrink-0 mt-1.5" />
                    <span>{renderInlineMarkdown(item, onNavigate)}</span>
                  </li>
                ))}
              </ul>
            )}

            {block.type === 'ol' && (
              <ol className="space-y-2.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-3">
                    <span className="w-6 h-6 bg-[#2D5A27] text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {j + 1}
                    </span>
                    <span>{renderInlineMarkdown(item, onNavigate)}</span>
                  </li>
                ))}
              </ol>
            )}

            {block.type === 'table' && (
              <div className="my-6 overflow-x-auto border border-[#DCE4DC] bg-white">
                <table className="w-full text-left border-collapse text-sm sm:text-[15px]">
                  <thead>
                    <tr className="bg-[#2D5A27] text-white">
                      {block.headers.map((h, hi) => (
                        <th key={hi} className="px-4 py-3 font-bold whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEFE9]">
                    {block.rows.map((row, ri) => (
                      <tr key={ri} className={ri % 2 === 1 ? 'bg-[#F9F6F0]/70' : 'bg-white'}>
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={`px-4 py-3 align-top leading-relaxed ${
                              ci === 0 ? 'font-semibold text-[#111827]' : 'text-[#374151]'
                            }`}
                          >
                            {renderInlineMarkdown(cell, onNavigate)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {block.type === 'embed' && (
              <ProductEmbedGrid
                title={block.title}
                handles={block.handles}
                allProducts={allProducts}
                productLinks={article.product_links}
                onAddToCart={onAddToCart}
                onNavigate={onNavigate}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ============================================================================
// 5. <RelatedArticlesForProduct /> — Reverse Link on /products/:handle
//    Queries /api/articles/by-product/:handle (article_products table)
// ============================================================================

interface RelatedArticlesForProductProps {
  productHandle: string;
  onNavigate: (path: string) => void;
}

export const RelatedArticlesForProduct: React.FC<RelatedArticlesForProductProps> = ({
  productHandle,
  onNavigate,
}) => {
  const [articles, setArticles] = useState<
    Array<{
      id: number;
      slug: string;
      title: string;
      meta_description: string;
      cluster_name: string;
      cover_image_url: string;
      cover_image_alt: string;
      reading_minutes: number;
      custom_badge?: string | null;
    }>
  >([]);

  useEffect(() => {
    let active = true;
    HaravanApi.getRelatedArticlesByProduct(productHandle).then((rows) => {
      if (active) setArticles(rows);
    });
    return () => {
      active = false;
    };
  }, [productHandle]);

  if (articles.length === 0) return null;

  return (
    <section
      aria-label="Kiến thức khoa học và Cách dùng hiệu quả"
      className="bg-[#F9F6F0] border border-[#C89B3C]/55 p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#C89B3C]/30 pb-3.5">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7221] inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>Cẩm Nang Sức Khỏe · Chuẩn Khoa Học</span>
          </p>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2D5A27]">
            Kiến Thức Khoa Học &amp; Cách Dùng Hiệu Quả
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/cam-nang-suc-khoe')}
          className="text-xs font-bold text-[#2D5A27] hover:text-[#9A7221] inline-flex items-center gap-1 cursor-pointer"
        >
          <span>Xem tất cả 20 bài chuyên môn</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {articles.map((art) => (
          <article
            key={art.id}
            className="bg-white border border-[#E5DEC9] hover:border-[#2D5A27] transition-colors flex flex-col justify-between overflow-hidden"
          >
            <div>
              <a
                href={`/cam-nang-suc-khoe/${art.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/cam-nang-suc-khoe/${art.slug}`);
                }}
                className="block aspect-[16/9] bg-[#FAF9F6] overflow-hidden"
              >
                <img
                  src={art.cover_image_url}
                  alt={art.cover_image_alt}
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </a>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C646D]">
                  <span className="font-bold text-[#2D5A27]">{art.cluster_name}</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    {art.reading_minutes} phút
                  </span>
                </div>
                <h3 className="font-editorial text-sm sm:text-[15px] font-bold text-[#1F2937] hover:text-[#2D5A27] leading-snug line-clamp-2">
                  <a
                    href={`/cam-nang-suc-khoe/${art.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cam-nang-suc-khoe/${art.slug}`);
                    }}
                  >
                    {art.title}
                  </a>
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed line-clamp-2">
                  {art.meta_description}
                </p>
              </div>
            </div>

            <div className="px-4 pb-4">
              <a
                href={`/cam-nang-suc-khoe/${art.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/cam-nang-suc-khoe/${art.slug}`);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D5A27] hover:text-[#9A7221]"
              >
                <span>Đọc bài hướng dẫn</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
