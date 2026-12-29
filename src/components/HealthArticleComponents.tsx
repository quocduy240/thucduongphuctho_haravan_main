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
  Gift,
  Truck,
  Plus,
} from 'lucide-react';
import type { Product, StoreSettings } from '../types/commerce';
import type {
  ArticleComboCta,
  ArticleProductLink,
  ArticleSafetyBox,
  HealthArticleRecord,
} from '../data/healthArticles20';
import { HEALTH_ARTICLES_20 } from '../data/healthArticles20';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { enrichProductV2 } from '../data/v2Catalog';
import { formatProductTitle, formatVND, normalizeVietnamese } from '../utils/commerceRules';
import {
  buildRewardsSummaryLine,
  formatShortK,
  getFreeshipThreshold,
  getGiftReward,
} from '../utils/rewardText';
import { PhucThoApi } from '../services/api';
import {
  PhucThoWatermarkSeal,
  ProductAuthenticBadge,
} from './PhucThoWatermarkSeal';
import {
  SevenDayMealPlan,
  MealPlanLeadMagnet,
  ArticleTrustStrip,
  ConversionBadgePill,
  buildContextualZaloUrl,
} from './HealthConversionWidgets';
import { computeContextualVideoInjections } from '../utils/contextualVideoEmbed';
import { ContextualVideoMicroEmbed } from './ContextualVideoMicroEmbed';
import { HealthInteractiveWidget } from './HealthInteractiveWidgets';
import { resolveArticleImageSrc } from '../data/healthArticlesMeta';

export { resolveArticleImageSrc };

function normalizeMatchKey(input: string): string {
  return normalizeVietnamese(input)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function resolveProductByNameOrHandle(
  query: string,
  allProducts: Product[]
): Product | null {
  const clean = query.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();

  // 1. Exact handle match
  const exactHandle = allProducts.find((p) => p.handle.toLowerCase() === lower);
  if (exactHandle) return exactHandle;

  const normQuery = normalizeMatchKey(clean);
  if (!normQuery) return null;

  // 2. Exact normalized title match
  const exactTitle = allProducts.find((p) => normalizeMatchKey(p.title) === normQuery);
  if (exactTitle) return exactTitle;

  // 3. Contains match (either direction)
  const containsMatch = allProducts.find((p) => {
    const nt = normalizeMatchKey(p.title);
    return nt.includes(normQuery) || normQuery.includes(nt);
  });
  if (containsMatch) return containsMatch;

  // 4. Token overlap scoring for slight variant differences (e.g. 300g vs 300gr)
  const queryTokens = normQuery
    .replace(/\b(\d+)gr\b/g, '$1g')
    .split(' ')
    .filter((t) => t.length >= 2);
  let best: Product | null = null;
  let bestScore = 0;
  for (const prod of allProducts) {
    const prodNorm = normalizeMatchKey(prod.title).replace(/\b(\d+)gr\b/g, '$1g');
    const prodTokens = new Set(prodNorm.split(' '));
    let hits = 0;
    for (const tok of queryTokens) {
      if (prodTokens.has(tok)) hits += 1;
    }
    const score = queryTokens.length > 0 ? hits / queryTokens.length : 0;
    if (score > bestScore && score >= 0.6) {
      bestScore = score;
      best = prod;
    }
  }
  return best;
}

function parseShortcodeAttrs(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /(\w+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(attrStr)) !== null) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}

// ============================================================================
// 1. <ProductEmbedCard /> & <ProductEmbedGrid />
//    Renders [[PRODUCT_EMBED:h1,h2,h3|title="..."]] live from catalog/D1
// ============================================================================

interface ProductEmbedCardProps {
  product: Product;
  customBadge?: string;
  checked?: boolean;
  onToggleCheck?: () => void;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const ProductEmbedCard: React.FC<ProductEmbedCardProps> = ({
  product,
  customBadge,
  checked,
  onToggleCheck,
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
      await PhucThoApi.addToCartApi({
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
    <div
      className={`bg-white border transition-colors flex flex-col justify-between p-4 shadow-[0_2px_10px_rgba(45,90,39,0.04)] ${
        checked === false
          ? 'border-[#D8D3C5] opacity-75'
          : 'border-[#C89B3C]/65 hover:border-[#2D5A27]'
      }`}
    >
      <div className="space-y-3">
        {typeof checked === 'boolean' && onToggleCheck && (
          <label className="flex items-center gap-2 text-xs font-semibold text-[#2D4A3E] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checked}
              onChange={onToggleCheck}
              className="w-4 h-4 accent-[#2D4A3E] cursor-pointer"
            />
            <span>{checked ? 'Đã chọn mua món này' : 'Bỏ chọn (nhà đã có sẵn)'}</span>
          </label>
        )}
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
  onBatchAddToCart?: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onOpenFiveNoModal?: () => void;
  onNavigate: (path: string) => void;
}

export const ProductEmbedGrid: React.FC<ProductEmbedGridProps> = ({
  title,
  handles,
  allProducts,
  productLinks = [],
  onAddToCart,
  onBatchAddToCart,
  onOpenFiveNoModal,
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

  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    resolvedProducts.map((p) => p.id)
  );

  useEffect(() => {
    setSelectedIds(resolvedProducts.map((p) => p.id));
  }, [resolvedProducts]);

  if (resolvedProducts.length === 0) return null;

  const toggleProduct = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedProducts = resolvedProducts.filter((p) => selectedIds.includes(p.id));
  const selectedSum = selectedProducts.reduce(
    (sum, p) => sum + (p.variants[0]?.price || 0),
    0
  );
  const qualifiesComboDiscount = selectedProducts.length >= 3;
  const discountedSelectedSum = qualifiesComboDiscount
    ? Math.round(selectedSum * 0.92)
    : selectedSum;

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
            <span>Kiểm tra tủ bếp trước khi đặt · Chọn món còn thiếu</span>
          </p>
          <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#2D5A27]">
            {title}
          </h3>
        </div>
        {onOpenFiveNoModal ? (
          <ConversionBadgePill onClick={onOpenFiveNoModal} />
        ) : (
          <span className="text-[11px] font-semibold text-[#2D5A27] bg-white px-2.5 py-1 border border-[#C89B3C]/50">
            Chính hãng · 5 Không · Giao toàn quốc
          </span>
        )}
      </div>

      <div className={`grid ${gridColsClass} gap-4`}>
        {resolvedProducts.map((prod) => (
          <ProductEmbedCard
            key={prod.id}
            product={prod}
            customBadge={badgeMap.get(prod.handle.toLowerCase())}
            checked={resolvedProducts.length > 1 ? selectedIds.includes(prod.id) : undefined}
            onToggleCheck={
              resolvedProducts.length > 1 ? () => toggleProduct(prod.id) : undefined
            }
            onAddToCart={onAddToCart}
            onNavigate={onNavigate}
          />
        ))}
      </div>

      {/* Interactive Checklist Real-Time Summary Bar */}
      {resolvedProducts.length > 1 && onBatchAddToCart && (
        <div className="pt-3 border-t border-[#C89B3C]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 border">
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-bold text-[#2D4A3E]">
              Đã chọn {selectedProducts.length}/{resolvedProducts.length} món:{' '}
              <span className="text-[#C85A32] tabular-nums">
                {formatVND(discountedSelectedSum)}
              </span>
              {qualifiesComboDiscount && (
                <span className="ml-1.5 text-xs font-normal text-[#6B7280] line-through tabular-nums">
                  {formatVND(selectedSum)}
                </span>
              )}
            </p>
            <p className="text-[11.5px] text-[#52605A]">
              {selectedProducts.length === 0
                ? 'Hãy tick chọn ít nhất 1 món bạn cần bổ sung.'
                : qualifiesComboDiscount
                  ? 'Đủ 3 món — Tự động áp dụng mã COMBO8 giảm thêm 8%!'
                  : 'Đã có sẵn gạo lứt ở nhà? Chỉ cần tick chọn các món bạn còn thiếu.'}
            </p>
          </div>
          <button
            type="button"
            disabled={selectedProducts.length === 0}
            onClick={() =>
              onBatchAddToCart(
                selectedProducts.map((p) => ({ product: p, quantity: 1 })),
                qualifiesComboDiscount
              )
            }
            className="min-h-[42px] px-4 bg-[#2D4A3E] hover:bg-[#1E362C] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 text-[#F5D98E]" />
            <span>Thêm {selectedProducts.length} món đã chọn vào giỏ</span>
          </button>
        </div>
      )}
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
  articleTitle?: string;
  allProducts: Product[];
  settings?: StoreSettings | null;
  onAddSingleProduct?: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onBuyComboCheckout?: (items: { product: Product; quantity: number }[]) => void;
  onNavigate: (path: string) => void;
}

export const ConsultationCTA: React.FC<ConsultationCTAProps> = ({
  comboCta,
  articleTitle,
  allProducts,
  settings,
  onAddSingleProduct,
  onBatchAddToCart,
  onBuyComboCheckout,
  onNavigate,
}) => {
  const [addedAddonIds, setAddedAddonIds] = useState<number[]>([]);

  const byHandle = useMemo(
    () => new Map(allProducts.map((p) => [p.handle.toLowerCase(), p])),
    [allProducts]
  );

  const comboProducts = useMemo(
    () =>
      comboCta.product_handles
        .map((h) => byHandle.get(h.toLowerCase()))
        .filter((p): p is Product => Boolean(p)),
    [comboCta.product_handles, byHandle]
  );

  // 2 High-Converting 1-Click Add-ons to bridge any remaining Freeship gap
  const quickAddons = useMemo(() => {
    const preferred = [
      {
        handle: 'chao-gao-lut-rong-bien-45gr',
        pitch: 'Bữa xế 3 phút tiện lợi · Chạm mốc Freeship',
      },
      {
        handle: 'dau-lang-do-huu-co-c-lavie-200g',
        pitch: 'Bổ sung đủ đạm thực vật dùng trọn tháng',
      },
      {
        handle: 'canh-rong-bien-1-2-3-ngon-55g',
        pitch: 'Canh rong biển thanh nhẹ 3 phút',
      },
    ];
    return preferred
      .map((item) => {
        const prod = byHandle.get(item.handle);
        return prod ? { product: prod, pitch: item.pitch } : null;
      })
      .filter((x): x is { product: Product; pitch: string } => Boolean(x))
      .slice(0, 2);
  }, [byHandle]);

  const comboOriginalPrice = comboProducts.reduce(
    (sum, p) => sum + (p.variants[0]?.price || 0),
    0
  );
  const qualifiesCombo8 = comboProducts.length >= 2 && comboOriginalPrice > 0;
  const comboDiscountedPrice = qualifiesCombo8
    ? Math.round(comboOriginalPrice * 0.92)
    : comboOriginalPrice;
  const comboSavings = Math.max(0, comboOriginalPrice - comboDiscountedPrice);

  const addonAddedValue = quickAddons.reduce(
    (sum, a) =>
      addedAddonIds.includes(a.product.id) ? sum + (a.product.variants[0]?.price || 0) : sum,
    0
  );
  const effectiveOriginal = comboOriginalPrice + addonAddedValue;
  const effectiveAfterCombo8 = comboDiscountedPrice + addonAddedValue;

  const giftReward = getGiftReward(settings);
  const freeshipThreshold = getFreeshipThreshold(settings);
  const giftThreshold = giftReward?.threshold ?? null;
  const giftUnlocked = giftThreshold !== null && effectiveOriginal >= giftThreshold;
  const freeshipUnlockedOriginal =
    freeshipThreshold !== null && effectiveOriginal >= freeshipThreshold;
  const remainingOriginalFreeship =
    freeshipThreshold !== null ? Math.max(0, freeshipThreshold - effectiveOriginal) : 0;
  const remainingAfterCombo8Freeship =
    freeshipThreshold !== null ? Math.max(0, freeshipThreshold - effectiveAfterCombo8) : 0;
  const progressDenominator = freeshipThreshold ?? giftThreshold ?? 1;
  const progressPct = Math.min(100, Math.round((effectiveOriginal / progressDenominator) * 100));
  const giftMarkerPct =
    giftThreshold !== null && progressDenominator > 0 && giftThreshold < progressDenominator
      ? Math.min(92, Math.max(8, Math.round((giftThreshold / progressDenominator) * 100)))
      : null;

  const contextualZalo = buildContextualZaloUrl(articleTitle || comboCta.title);

  const handleQuickAddon = (prod: Product) => {
    if (onAddSingleProduct) {
      onAddSingleProduct(prod, 1, prod.variants[0]?.id);
    } else {
      onBatchAddToCart([{ product: prod, quantity: 1 }], false);
    }
    setAddedAddonIds((prev) => (prev.includes(prod.id) ? prev : [...prev, prod.id]));
  };

  return (
    <section
      aria-label="Tư vấn thực đơn và Combo gợi ý"
      className="my-8 bg-[#2D4A3E] text-white p-5 sm:p-7 border-t-4 border-[#B8863B] space-y-5"
    >
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5D98E]">
          Combo Liệu Trình
          {freeshipThreshold !== null && freeshipThreshold > 0
            ? ` & Tối Ưu Freeship ${formatShortK(freeshipThreshold)}`
            : ''}
        </p>
        <h3 className="font-editorial text-xl sm:text-2xl font-bold leading-snug">
          {comboCta.title}
        </h3>
        <p className="text-[14.5px] text-white/90 leading-relaxed">{comboCta.subtitle}</p>
      </div>

      {/* Dynamic Multi-Milestone Progress Bar driven by StoreSettings */}
      {comboOriginalPrice > 0 && (giftReward || freeshipThreshold !== null) && (
        <div className="bg-white/10 border border-white/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
            {giftReward && giftThreshold !== null && (
              <div className="flex items-center gap-2 font-semibold">
                <Gift className="w-4 h-4 text-[#F5D98E] shrink-0" />
                <span>
                  {giftUnlocked
                    ? `✓ Đã mở khóa ${giftReward.label} (từ ${formatVND(giftThreshold)})`
                    : `Thêm ${formatVND(giftThreshold - effectiveOriginal)} để nhận ${giftReward.label}`}
                </span>
              </div>
            )}
            {freeshipThreshold !== null && freeshipThreshold > 0 && (
              <div className="flex items-center gap-1.5 font-bold text-[#F5D98E] tabular-nums">
                <Truck className="w-4 h-4 shrink-0" />
                <span>
                  {freeshipUnlockedOriginal
                    ? `✓ Đã đạt mốc Freeship ${formatShortK(freeshipThreshold)}!`
                    : `Chỉ còn thiếu ${formatVND(remainingOriginalFreeship)} để Freeship`}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="relative w-full h-2.5 bg-white/20 overflow-hidden">
              <div
                className="h-full bg-[#C89B3C] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
              {giftMarkerPct !== null && (
                <span
                  className="absolute top-0 bottom-0 w-0.5 bg-white/90"
                  style={{ left: `${giftMarkerPct}%` }}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/80 tabular-nums">
              <span>Giá bộ: {formatVND(effectiveOriginal)}</span>
              {giftReward && giftThreshold !== null && (
                <span className={giftUnlocked ? 'text-[#F5D98E] font-bold' : ''}>
                  {formatShortK(giftThreshold)} · {giftReward.label}
                </span>
              )}
              {freeshipThreshold !== null && freeshipThreshold > 0 && (
                <span className={freeshipUnlockedOriginal ? 'text-[#F5D98E] font-bold' : ''}>
                  {formatShortK(freeshipThreshold)} · Freeship
                </span>
              )}
            </div>
            {qualifiesCombo8 && freeshipThreshold !== null && remainingAfterCombo8Freeship > 0 && (
              <p className="text-[11.5px] text-white/85">
                Sau khi giảm thêm 8% mã <strong className="text-[#F5D98E]">COMBO8</strong> (còn{' '}
                <strong className="tabular-nums">{formatVND(effectiveAfterCombo8)}</strong>): thêm{' '}
                <strong className="text-[#F5D98E] tabular-nums">
                  {formatVND(remainingAfterCombo8Freeship)}
                </strong>{' '}
                từ 1–2 món nhỏ bên dưới để vừa giảm giá vừa Freeship toàn quốc.
              </p>
            )}
          </div>

          {/* 1-Click Add-on Cards to reach Freeship effortlessly */}
          {quickAddons.length > 0 && freeshipThreshold !== null && freeshipThreshold > 0 && (
            <div className="pt-2 border-t border-white/15 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5D98E]">
                Gợi ý thêm nhanh 1-click để đạt Freeship {formatShortK(freeshipThreshold)}:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickAddons.map(({ product: addon, pitch }) => {
                  const addonPrice = addon.variants[0]?.price || 0;
                  const alreadyAdded = addedAddonIds.includes(addon.id);
                  return (
                    <div
                      key={addon.id}
                      className="bg-white text-[#1F2937] p-2.5 flex items-center gap-2.5 border border-[#E5DEC9]"
                    >
                      <img
                        src={resolveProductImageSrc(addon.images[0])}
                        alt={formatProductTitle(addon.title)}
                        loading="lazy"
                        className="w-11 h-11 object-contain bg-[#FAF7F2] border border-[#E5DEC9] p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#2D4A3E] line-clamp-1">
                          {formatProductTitle(addon.title)}
                        </p>
                        <p className="text-[10.5px] text-[#52605A] line-clamp-1">{pitch}</p>
                        <p className="text-xs font-bold text-[#C85A32] tabular-nums">
                          {formatVND(addonPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickAddon(addon)}
                        className={`min-h-[34px] px-2.5 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                          alreadyAdded
                            ? 'bg-[#EDF3F0] text-[#2D4A3E] border border-[#2D4A3E]/30'
                            : 'bg-[#2D4A3E] hover:bg-[#1E362C] text-white'
                        }`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{alreadyAdded ? 'Đã thêm' : 'Thêm'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Primary Action Buttons (Auto-apply COMBO8) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {comboProducts.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onBatchAddToCart(
                comboProducts.map((p) => ({ product: p, quantity: 1 })),
                qualifiesCombo8
              )
            }
            className="min-h-[46px] px-5 py-2.5 bg-[#C89B3C] hover:bg-[#B2882E] text-[#1A2420] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span>
              {qualifiesCombo8
                ? `MUA COMBO (${formatVND(comboDiscountedPrice)} · Tiết kiệm ${formatVND(comboSavings)})`
                : `Thêm bộ (${comboProducts.length} món)`}
            </span>
          </button>
        )}

        {comboProducts.length > 0 && onBuyComboCheckout && (
          <button
            type="button"
            onClick={() =>
              onBuyComboCheckout(comboProducts.map((p) => ({ product: p, quantity: 1 })))
            }
            className="min-h-[46px] px-4 py-2.5 bg-white text-[#2D4A3E] hover:bg-[#FAF7F2] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Thanh toán ngay (Mã COMBO8)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate(comboCta.collection_href)}
          className="min-h-[46px] px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/35 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>Xem thêm cùng mục tiêu</span>
        </button>
      </div>

      {/* Contextual 1-1 Consultation Strip */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-white/90 pt-2 border-t border-white/15">
        <a
          href="tel:0767518592"
          className="inline-flex items-center gap-1.5 hover:text-[#F5D98E] font-semibold"
        >
          <Phone className="w-3.5 h-3.5 text-[#F5D98E]" />
          <span>Hotline 0767.518.592 – 0858.816.070</span>
        </a>
        <a
          href={contextualZalo}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 hover:text-[#F5D98E] font-semibold"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#F5D98E]" />
          <span>Nhắn Zalo tư vấn khẩu phần &amp; lịch nhắc 25–30 ngày</span>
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
  tip?: string;
  articleTitle?: string;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const PhucThoPracticeBox: React.FC<PhucThoPracticeBoxProps> = ({
  product,
  customBadge,
  tip,
  articleTitle,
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
  const shortGuide = tip?.trim()
    ? tip.trim()
    : firstStep
    ? `${firstStep.title}: ${firstStep.detail}`
    : `Chế biến nhanh trong khoảng ${enriched.v2.prep_minutes} phút, phù hợp áp dụng ngay vào thực đơn thực dưỡng hằng ngày.`;
  const zaloHref = buildContextualZaloUrl(articleTitle || cleanTitle);

  const handleQuickAdd = async () => {
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await PhucThoApi.addToCartApi({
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
          <p className={`text-[13.5px] text-[#4B5563] leading-relaxed ${tip ? '' : 'line-clamp-2'}`}>
            {shortGuide}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="space-y-0.5">
              <span className="block text-base font-bold text-[#2D4A3E] tabular-nums">
                {price > 0 ? formatVND(price) : 'Liên hệ'}
              </span>
              <span className="block text-[11px] text-[#2D4A3E]/80">
                Không chất bảo quản · Đồng kiểm toàn quốc
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                href={zaloHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 bg-white hover:bg-[#EDF3F0] border border-[#2D4A3E]/40 text-[#2D4A3E] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#2D5A27]" />
                <span>Zalo 0767.518.592</span>
              </a>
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

export const ArticleVerificationSeal: React.FC<{ zaloHref?: string }> = ({
  zaloHref = 'https://zalo.me/0767518592',
}) => (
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
        href={zaloHref}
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

// ============================================================================
// 3c. <SafetyWarningBox /> — Mandatory YMYL Safety Box in H2.4
// ============================================================================

export const SafetyWarningBox: React.FC<{ safetyBox: ArticleSafetyBox }> = ({ safetyBox }) => (
  <aside
    aria-label={safetyBox.title}
    className="my-7 bg-[#FFFBEB] border border-[#D97706]/55 border-l-4 border-l-[#B45309] p-5 space-y-3"
  >
    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9A3412] inline-flex items-center gap-2">
      <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0" />
      <span>{safetyBox.title}</span>
    </p>
    <ul className="space-y-2 text-[13.5px] sm:text-[14.5px] text-[#78350F] leading-relaxed">
      {safetyBox.points.map((pt, idx) => (
        <li key={idx} className="flex items-start gap-2.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] shrink-0 mt-2" />
          <span>{pt}</span>
        </li>
      ))}
    </ul>
  </aside>
);

// ============================================================================
// 3d. <KitchenCombo8Box /> — Renders [kitchen_combo8 products="...|...|..." bundle_title="..."]
// ============================================================================

const KitchenCombo8Box: React.FC<{
  bundleTitle: string;
  products: Product[];
  onBatchAddToCart?: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onBuyComboCheckout?: (items: { product: Product; quantity: number }[]) => void;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}> = ({
  bundleTitle,
  products,
  onBatchAddToCart,
  onBuyComboCheckout,
  onAddToCart,
  onNavigate,
}) => {
  const [addedCombo, setAddedCombo] = useState(false);
  if (products.length === 0) return null;

  const originalTotal = products.reduce((sum, p) => sum + (p.variants[0]?.price || 0), 0);
  const qualifies = products.length >= 3;
  const discountedTotal = qualifies ? Math.round(originalTotal * 0.92) : originalTotal;
  const savings = originalTotal - discountedTotal;

  const handleAddAll = () => {
    if (onBatchAddToCart) {
      onBatchAddToCart(
        products.map((p) => ({ product: p, quantity: 1 })),
        qualifies
      );
    } else {
      products.forEach((p) => onAddToCart(p, 1, p.variants[0]?.id));
    }
    setAddedCombo(true);
    window.setTimeout(() => setAddedCombo(false), 2000);
  };

  return (
    <section
      aria-label={bundleTitle}
      className="my-7 bg-[#2D4A3E] text-white border border-[#C89B3C] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5D98E] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Combo Gian Bếp Thực Hành · Tự Động Áp Mã COMBO8</span>
          </p>
          <h3 className="font-editorial text-lg sm:text-xl font-bold leading-snug">
            {bundleTitle}
          </h3>
        </div>
        {qualifies && (
          <div className="bg-white/10 border border-[#C89B3C]/60 px-3 py-1.5 text-right tabular-nums">
            <span className="block text-[11px] line-through text-white/70">
              {formatVND(originalTotal)}
            </span>
            <span className="block text-base font-bold text-[#F5D98E]">
              {formatVND(discountedTotal)}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {products.map((p) => (
          <a
            key={p.id}
            href={`/products/${p.handle}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/products/${p.handle}`);
            }}
            className="bg-white text-[#1F2937] p-3 border border-[#E5DEC9] hover:border-[#C89B3C] transition-colors flex items-center gap-3"
          >
            <img
              src={resolveProductImageSrc(p.images[0])}
              alt={formatProductTitle(p.title)}
              loading="lazy"
              className="w-14 h-14 object-contain bg-[#FAF7F2] border border-[#E5DEC9] p-1 shrink-0"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-[#2D4A3E] line-clamp-2 leading-snug">
                {formatProductTitle(p.title)}
              </p>
              <p className="text-xs font-bold text-[#C85A32] tabular-nums">
                {formatVND(p.variants[0]?.price || 0)}
              </p>
            </div>
          </a>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleAddAll}
          className="min-h-[44px] px-4 py-2 bg-[#C89B3C] hover:bg-[#B2882E] text-[#1A2420] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          {addedCombo ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Đã thêm trọn bộ vào giỏ!</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              <span>
                {qualifies
                  ? `Thêm bộ 3 món (${formatVND(discountedTotal)} · Tiết kiệm ${formatVND(savings)})`
                  : `Thêm bộ (${products.length} món)`}
              </span>
            </>
          )}
        </button>

        {onBuyComboCheckout && (
          <button
            type="button"
            onClick={() =>
              onBuyComboCheckout(products.map((p) => ({ product: p, quantity: 1 })))
            }
            className="min-h-[44px] px-4 py-2 bg-white hover:bg-[#FAF7F2] text-[#2D4A3E] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Thanh toán ngay (COMBO8)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </section>
  );
};

// ============================================================================
// 3e. <FreeshipBundleBox /> — Renders [freeship_bundle products="SP1|SP2" goal="..."]
// ============================================================================

const FreeshipBundleBox: React.FC<{
  goal: string;
  products: Product[];
  settings?: StoreSettings | null;
  onBatchAddToCart?: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}> = ({ goal, products, settings, onBatchAddToCart, onAddToCart, onNavigate }) => {
  const [addedIds, setAddedIds] = useState<number[]>([]);
  const [addedPair, setAddedPair] = useState(false);
  if (products.length === 0) return null;

  const giftReward = getGiftReward(settings);
  const freeshipThreshold = getFreeshipThreshold(settings);
  const pairTotal = products.reduce((sum, p) => sum + (p.variants[0]?.price || 0), 0);
  const denominator = freeshipThreshold ?? giftReward?.threshold ?? 1;
  const progressPct = Math.min(100, Math.round((pairTotal / denominator) * 100));
  const unlockedGift = giftReward !== null && pairTotal >= giftReward.threshold;
  const unlockedFreeship = freeshipThreshold !== null && pairTotal >= freeshipThreshold;

  const handleAddPair = () => {
    if (onBatchAddToCart) {
      onBatchAddToCart(
        products.map((p) => ({ product: p, quantity: 1 })),
        false
      );
    } else {
      products.forEach((p) => onAddToCart(p, 1, p.variants[0]?.id));
    }
    setAddedPair(true);
    window.setTimeout(() => setAddedPair(false), 2000);
  };

  return (
    <section
      aria-label="Gợi ý nâng giỏ Freeship và Quà tặng"
      className="my-6 bg-[#F9F6F0] border border-[#C89B3C]/65 p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7221] inline-flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-[#2D5A27]" />
            <span>Gợi Ý Nâng Giỏ Tiết Kiệm Phí Vận Chuyển</span>
          </p>
          <p className="font-editorial text-base font-bold text-[#2D5A27]">{goal}</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold">
          {giftReward && (
            <span
              className={`px-2 py-0.5 border inline-flex items-center gap-1 ${
                unlockedGift
                  ? 'bg-[#EEF5EC] text-[#2D5A27] border-[#2D5A27]/40'
                  : 'bg-white text-[#6B7280] border-[#DCE4DC]'
              }`}
            >
              <Gift className="w-3 h-3" />
              <span>Quà {formatShortK(giftReward.threshold)}</span>
            </span>
          )}
          {freeshipThreshold !== null && freeshipThreshold > 0 && (
            <span
              className={`px-2 py-0.5 border inline-flex items-center gap-1 ${
                unlockedFreeship
                  ? 'bg-[#EEF5EC] text-[#2D5A27] border-[#2D5A27]/40'
                  : 'bg-white text-[#6B7280] border-[#DCE4DC]'
              }`}
            >
              <Truck className="w-3 h-3" />
              <span>Freeship {formatShortK(freeshipThreshold)}</span>
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <div className="w-full h-2 bg-[#E5DEC9] overflow-hidden">
          <div
            className="h-full bg-[#2D5A27] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#5C646D] tabular-nums">
          <span>
            Tổng cặp gợi ý: <strong className="text-[#2D5A27]">{formatVND(pairTotal)}</strong>
          </span>
          {freeshipThreshold !== null && freeshipThreshold > 0 && (
            <span>
              {unlockedFreeship
                ? `Đủ điều kiện Freeship ${formatShortK(freeshipThreshold)}${giftReward ? ` + ${giftReward.label}` : ''}!`
                : `Thêm ${formatVND(freeshipThreshold - pairTotal)} nữa để Freeship toàn quốc`}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {products.map((p) => {
          const isAdded = addedIds.includes(p.id);
          return (
            <div
              key={p.id}
              className="bg-white border border-[#E5DEC9] p-3 flex items-center gap-3"
            >
              <a
                href={`/products/${p.handle}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/products/${p.handle}`);
                }}
                className="w-12 h-12 shrink-0 bg-[#FAF7F2] border border-[#E5DEC9] p-1 block"
              >
                <img
                  src={resolveProductImageSrc(p.images[0])}
                  alt={formatProductTitle(p.title)}
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
              </a>
              <div className="flex-1 min-w-0">
                <a
                  href={`/products/${p.handle}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/products/${p.handle}`);
                  }}
                  className="block text-xs font-bold text-[#2D4A3E] hover:underline line-clamp-1"
                >
                  {formatProductTitle(p.title)}
                </a>
                <p className="text-xs font-bold text-[#C85A32] tabular-nums">
                  {formatVND(p.variants[0]?.price || 0)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAddToCart(p, 1, p.variants[0]?.id);
                  setAddedIds((prev) => (prev.includes(p.id) ? prev : [...prev, p.id]));
                }}
                className={`min-h-[34px] px-2.5 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                  isAdded
                    ? 'bg-[#EEF5EC] text-[#2D5A27] border border-[#2D5A27]/40'
                    : 'bg-[#2D5A27] hover:bg-[#23471E] text-white'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>{isAdded ? 'Đã thêm' : 'Thêm'}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="pt-0.5">
        <button
          type="button"
          onClick={handleAddPair}
          className="min-h-[40px] px-4 bg-[#2D5A27] hover:bg-[#23471E] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>{addedPair ? 'Đã thêm cặp sản phẩm vào giỏ!' : `Thêm nhanh cặp ${products.length} món (${formatVND(pairTotal)})`}</span>
        </button>
      </div>
    </section>
  );
};

interface MarkdownArticleRendererProps {
  article: HealthArticleRecord;
  allProducts: Product[];
  settings?: StoreSettings | null;
  onAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart?: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
  onBuyComboCheckout?: (items: { product: Product; quantity: number }[]) => void;
  onOpenFiveNoModal?: () => void;
  onNavigate: (path: string) => void;
}

export const MarkdownArticleRenderer: React.FC<MarkdownArticleRendererProps> = ({
  article,
  allProducts,
  settings,
  onAddToCart,
  onBatchAddToCart,
  onBuyComboCheckout,
  onOpenFiveNoModal,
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
      | { type: 'image'; alt: string; src: string }
      | { type: 'product_practice'; productName: string; tip: string }
      | { type: 'interactive_widget'; widgetType: string; title: string }
      | { type: 'safety_box' }
      | { type: 'kitchen_combo8'; productNames: string[]; bundleTitle: string }
      | { type: 'freeship_bundle'; productNames: string[]; goal: string }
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

      // Markdown Image: ![alt](src)
      const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line);
      if (imgMatch) {
        parsed.push({ type: 'image', alt: imgMatch[1].trim(), src: imgMatch[2].trim() });
        i += 1;
        continue;
      }

      // Shortcode: [product_practice product_name="..." tip="..."]
      if (line.startsWith('[product_practice ') && line.endsWith(']')) {
        const attrs = parseShortcodeAttrs(line);
        parsed.push({
          type: 'product_practice',
          productName: attrs.product_name || '',
          tip: attrs.tip || '',
        });
        i += 1;
        continue;
      }

      // Shortcode: [interactive_widget type="..." title="..."]
      if (line.startsWith('[interactive_widget ') && line.endsWith(']')) {
        const attrs = parseShortcodeAttrs(line);
        parsed.push({
          type: 'interactive_widget',
          widgetType: attrs.type || '',
          title: attrs.title || '',
        });
        i += 1;
        continue;
      }

      // Shortcode: [safety_box]
      if (line === '[safety_box]') {
        parsed.push({ type: 'safety_box' });
        i += 1;
        continue;
      }

      // Shortcode: [kitchen_combo8 products="SP1|SP2|SP3" bundle_title="..."]
      if (line.startsWith('[kitchen_combo8 ') && line.endsWith(']')) {
        const attrs = parseShortcodeAttrs(line);
        const productNames = (attrs.products || '')
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean);
        parsed.push({
          type: 'kitchen_combo8',
          productNames,
          bundleTitle: attrs.bundle_title || 'Combo 3 món giảm 8% với mã COMBO8',
        });
        i += 1;
        continue;
      }

      // Shortcode: [freeship_bundle products="SP1|SP2" goal="..."]
      if (line.startsWith('[freeship_bundle ') && line.endsWith(']')) {
        const attrs = parseShortcodeAttrs(line);
        const productNames = (attrs.products || '')
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean);
        parsed.push({
          type: 'freeship_bundle',
          productNames,
          goal:
            attrs.goal ||
            buildRewardsSummaryLine(settings, 'short') ||
            'Gợi ý nâng giỏ tiết kiệm phí vận chuyển',
        });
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
        !rawLines[i].trim().startsWith('![') &&
        !rawLines[i].trim().startsWith('[product_practice ') &&
        !rawLines[i].trim().startsWith('[interactive_widget ') &&
        !rawLines[i].trim().startsWith('[kitchen_combo8 ') &&
        !rawLines[i].trim().startsWith('[freeship_bundle ') &&
        rawLines[i].trim() !== '[safety_box]' &&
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

  // Compute up to 2 chapter-linked contextual video micro-embeds via PhucThoContextualEmbedEngine
  const videoInjectionByBlock = useMemo(() => {
    const plainBlocks = blocks.map((b) => {
      if (b.type === 'p') return b.text;
      if (b.type === 'ul' || b.type === 'ol') return b.items.join(' ');
      return '';
    });
    const injections = computeContextualVideoInjections(
      plainBlocks,
      `${article.title} ${article.primary_keyword} ${article.cluster_name}`
    );
    return new Map(injections.map((inj) => [inj.blockIndex, inj]));
  }, [blocks, article.title, article.primary_keyword, article.cluster_name]);

  // Insert mid-article "Góc Thực Hành Phúc Thọ" before section-2 (or midpoint)
  // and contextual 4:3 detail photography right before section-3 for Batch 1 articles
  // (Batch 2 articles place [product_practice] and ![...](...) explicitly via shortcodes)
  const hasExplicitPractice = blocks.some((b) => b.type === 'product_practice');
  const hasExplicitDiagram = blocks.some((b) => b.type === 'image');
  const hasExplicitSafetyBox = blocks.some((b) => b.type === 'safety_box');
  const hasSection2 = blocks.some((b) => b.type === 'h2' && b.id === 'section-2');
  const fallbackPracticeIdx = Math.max(2, Math.floor(blocks.length * 0.4));
  let practiceInserted = hasExplicitPractice;
  let detailInserted = hasExplicitDiagram;

  return (
    <div className="space-y-5 text-[16px] sm:text-[17px] text-[#1F2937] leading-[1.78]">
      {blocks.map((block, idx) => {
        const videoInjection = videoInjectionByBlock.get(idx);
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
                articleTitle={article.title}
                onAddToCart={onAddToCart}
                onNavigate={onNavigate}
              />
            )}

            {shouldRenderDetailBefore && article.infographic_url && (() => {
              const resolvedInfoSrc = resolveArticleImageSrc(article.infographic_url);
              const isPreBranded = resolvedInfoSrc.startsWith('/blog-assets/');
              return (
                <figure className="my-7 bg-[#F9F6F0] border border-[#E5DEC9] p-3 sm:p-4 space-y-2.5">
                  <div className="relative aspect-[16/10] overflow-hidden bg-white">
                    <img
                      src={resolvedInfoSrc}
                      alt={article.infographic_alt}
                      loading="lazy"
                      decoding="async"
                      width={880}
                      height={550}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied) return;
                        img.dataset.fallbackApplied = '1';
                        img.src =
                          article.fallback_infographic_url ||
                          article.fallback_cover_url ||
                          '/blog-assets/bai-01-cover.jpg';
                      }}
                      className="w-full h-full object-cover"
                    />
                    {!isPreBranded && (
                      <PhucThoWatermarkSeal
                        variant="seal"
                        position="bottom-right"
                        opacity={0.18}
                        tone="cream"
                        size={56}
                      />
                    )}
                  </div>
                  <figcaption className="text-xs sm:text-[13.5px] text-[#4B5563] leading-relaxed px-1">
                    <strong className="text-[#2D5A27]">Minh họa chuyên môn:</strong>{' '}
                    {article.infographic_caption}
                  </figcaption>
                </figure>
              );
            })()}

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

            {block.type === 'table' &&
              (article.id === 6 ? (
                <>
                  <SevenDayMealPlan />
                  <MealPlanLeadMagnet article={article} />
                </>
              ) : (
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
              ))}

            {block.type === 'embed' && (
              <>
                <ProductEmbedGrid
                  title={block.title}
                  handles={block.handles}
                  allProducts={allProducts}
                  productLinks={article.product_links}
                  onAddToCart={onAddToCart}
                  onBatchAddToCart={onBatchAddToCart}
                  onOpenFiveNoModal={onOpenFiveNoModal}
                  onNavigate={onNavigate}
                />
                <ArticleTrustStrip
                  articleTitle={article.title}
                  zaloUrl={buildContextualZaloUrl(article.title)}
                  hotline="0767.518.592"
                />
              </>
            )}

            {block.type === 'image' && (() => {
              const resolvedImgSrc = resolveArticleImageSrc(block.src);
              const isPreBranded = resolvedImgSrc.startsWith('/blog-assets/');
              const jpgSibling = resolvedImgSrc.endsWith('.webp')
                ? resolvedImgSrc.replace(/\.webp$/i, '.jpg')
                : undefined;
              return (
                <figure className="my-7 bg-[#F9F6F0] border border-[#E5DEC9] p-3 sm:p-4 space-y-2.5">
                  <div className="relative aspect-[16/10] overflow-hidden bg-white">
                    <img
                      src={resolvedImgSrc}
                      alt={block.alt || article.infographic_alt}
                      loading="lazy"
                      decoding="async"
                      width={880}
                      height={550}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied === '2') return;
                        if (!img.dataset.fallbackApplied && jpgSibling && img.src !== jpgSibling) {
                          img.dataset.fallbackApplied = '1';
                          img.src = jpgSibling;
                          return;
                        }
                        img.dataset.fallbackApplied = '2';
                        img.src =
                          article.fallback_infographic_url ||
                          article.fallback_cover_url ||
                          '/blog-assets/bai-01-cover.jpg';
                      }}
                      className="w-full h-full object-cover"
                    />
                    {!isPreBranded && (
                      <PhucThoWatermarkSeal
                        variant="seal"
                        position="bottom-right"
                        opacity={0.18}
                        tone="cream"
                        size={56}
                      />
                    )}
                  </div>
                  <figcaption className="text-xs sm:text-[13.5px] text-[#4B5563] leading-relaxed px-1">
                    <strong className="text-[#2D5A27]">Minh họa chuyên môn:</strong>{' '}
                    {block.alt || article.infographic_caption}
                  </figcaption>
                </figure>
              );
            })()}

            {block.type === 'product_practice' &&
              (() => {
                const matched =
                  resolveProductByNameOrHandle(block.productName, allProducts) ||
                  practicePick?.product ||
                  null;
                if (!matched) return null;
                const badge = article.product_links.find(
                  (l) => l.product_handle.toLowerCase() === matched.handle.toLowerCase()
                )?.custom_badge;
                return (
                  <PhucThoPracticeBox
                    product={matched}
                    customBadge={badge || 'Gợi ý thực hành chuẩn khoa học'}
                    tip={block.tip}
                    articleTitle={article.title}
                    onAddToCart={onAddToCart}
                    onNavigate={onNavigate}
                  />
                );
              })()}

            {block.type === 'interactive_widget' && (
              <HealthInteractiveWidget type={block.widgetType} title={block.title} />
            )}

            {block.type === 'safety_box' && article.safety_box && (
              <SafetyWarningBox safetyBox={article.safety_box} />
            )}

            {block.type === 'kitchen_combo8' &&
              (() => {
                const resolved = block.productNames
                  .map((name) => resolveProductByNameOrHandle(name, allProducts))
                  .filter((p): p is Product => Boolean(p));
                return (
                  <>
                    <KitchenCombo8Box
                      bundleTitle={block.bundleTitle}
                      products={resolved}
                      onBatchAddToCart={onBatchAddToCart}
                      onBuyComboCheckout={onBuyComboCheckout}
                      onAddToCart={onAddToCart}
                      onNavigate={onNavigate}
                    />
                    <ArticleTrustStrip
                      articleTitle={article.title}
                      zaloUrl={buildContextualZaloUrl(article.title)}
                      hotline="0767.518.592"
                    />
                  </>
                );
              })()}

            {block.type === 'freeship_bundle' &&
              (() => {
                const resolved = block.productNames
                  .map((name) => resolveProductByNameOrHandle(name, allProducts))
                  .filter((p): p is Product => Boolean(p));
                return (
                  <FreeshipBundleBox
                    goal={block.goal}
                    products={resolved}
                    settings={settings}
                    onBatchAddToCart={onBatchAddToCart}
                    onAddToCart={onAddToCart}
                    onNavigate={onNavigate}
                  />
                );
              })()}

            {videoInjection && (
              <ContextualVideoMicroEmbed
                injection={videoInjection}
                allProducts={allProducts}
                onNavigate={onNavigate}
                onRequestAddToCart={onAddToCart}
              />
            )}
          </React.Fragment>
        );
      })}

      {!hasExplicitSafetyBox && article.safety_box && (
        <SafetyWarningBox safetyBox={article.safety_box} />
      )}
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
    PhucThoApi.getRelatedArticlesByProduct(productHandle).then((rows) => {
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
          <span>Xem tất cả {HEALTH_ARTICLES_20.length} bài chuyên môn</span>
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
                  src={resolveArticleImageSrc(art.cover_image_url)}
                  alt={art.cover_image_alt}
                  loading="lazy"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.dataset.fallbackApplied) return;
                    img.dataset.fallbackApplied = '1';
                    const localMatch = HEALTH_ARTICLES_20.find((a) => a.id === art.id);
                    img.src = localMatch?.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                  }}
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
