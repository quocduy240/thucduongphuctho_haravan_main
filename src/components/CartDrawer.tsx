import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Gift,
  Truck,
  Sparkles,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import type { CartItem, Product, StoreSettings } from '../types/commerce';
import { formatVND, formatProductTitle } from '../utils/commerceRules';
import { FALLBACK_PRODUCT_IMAGE } from '../data/catalogMedia';
import { evaluateCartV2, type CartEvaluationV2 } from '../data/v2Catalog';
import { PhucThoApi } from '../services/api';
import { formatShortK, getFreeshipThreshold, getGiftReward } from '../utils/rewardText';

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  allProducts: Product[];
  settings?: StoreSettings | null;
  onClose: () => void;
  onUpdateQty: (variantId: number, qty: number) => void;
  onRemoveItem: (variantId: number) => void;
  onQuickAddProduct: (product: Product, quantity: number, variantId?: number) => void;
  onNavigate: (path: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  cart,
  allProducts,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
  onNavigate,
}) => {
  const localEvaluation = useMemo(
    () => evaluateCartV2(cart, allProducts, settings),
    [cart, allProducts, settings]
  );
  const [evaluation, setEvaluation] = useState<CartEvaluationV2>(localEvaluation);

  // Sync with authoritative POST /api/v2/cart/evaluate when open or cart changes
  useEffect(() => {
    setEvaluation(localEvaluation);
    if (!isOpen) return;

    let active = true;
    PhucThoApi.evaluateV2Cart(cart, allProducts)
      .then((res) => {
        if (active) setEvaluation(res);
      })
      .catch(() => {
        // Keep deterministic local evaluation
      });

    return () => {
      active = false;
    };
  }, [isOpen, cart, allProducts, localEvaluation]);

  // Close drawer on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGo = (path: string) => {
    onClose();
    onNavigate(path);
  };

  const handleUpsellAdd = (productId: number, variantId: number) => {
    const prod = allProducts.find((p) => p.id === productId);
    if (prod) {
      onQuickAddProduct(prod, 1, variantId);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ngăn kéo giỏ hàng"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Right Slide-out Panel */}
      <div className="relative z-10 w-full max-w-[440px] bg-white h-full shadow-2xl flex flex-col border-l border-[var(--border-subtle)]">
        {/* Header */}
        <div className="px-5 py-4 bg-[var(--color-primary)] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" />
            <h2 className="font-serif-display text-lg font-bold">
              Giỏ hàng của bạn ({evaluation.item_count})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng giỏ hàng"
            className="tap-44 flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Multi-Tier Rewards Progress Bar */}
        <div className="px-5 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] space-y-2.5 shrink-0">
          {(() => {
            const tiers = evaluation.tiers || [];
            const unlockedCount = tiers.filter((t) => t.unlocked).length;
            const allUnlocked = tiers.length > 0 ? unlockedCount === tiers.length : evaluation.freeship_unlocked;
            const fallbackFreeship = getFreeshipThreshold(settings);
            const fallbackGift = getGiftReward(settings);
            const maxThreshold =
              tiers.length > 0
                ? tiers[tiers.length - 1].threshold
                : fallbackFreeship ?? fallbackGift?.threshold ?? 1;

            return (
              <>
                <div className="flex items-start gap-2.5 text-[13px] leading-snug">
                  {allUnlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                  ) : evaluation.gift_unlocked ? (
                    <Truck className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                  ) : (
                    <Gift className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
                  )}

                  <div className="flex-1">
                    {allUnlocked || evaluation.next_milestone_missing <= 0 ? (
                      <p className="font-bold text-[var(--color-primary)]">
                        {evaluation.next_milestone_label ||
                          `Chúc mừng! Đơn hàng đã mở khóa toàn bộ ưu đãi giỏ hàng.`}
                      </p>
                    ) : (
                      <p className="text-[var(--text-main)]">
                        {unlockedCount > 0 && (
                          <span className="font-semibold text-[var(--color-primary)]">
                            Đã mở khóa {unlockedCount} ưu đãi!{' '}
                          </span>
                        )}
                        Còn thiếu{' '}
                        <strong className="text-[var(--color-accent)] tabular-nums">
                          {formatVND(evaluation.next_milestone_missing)}
                        </strong>{' '}
                        để được <strong>{evaluation.next_milestone_label}</strong>.
                      </p>
                    )}
                  </div>
                </div>

                {/* Dynamic Milestone Progress Track */}
                <div className="space-y-1.5">
                  <div className="relative w-full h-2.5 bg-[#D4E2DB] overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-primary)] transition-all duration-300"
                      style={{ width: `${evaluation.progress_percent}%` }}
                    />
                    {tiers.slice(0, -1).map((tier) => {
                      const pct =
                        maxThreshold > 0
                          ? Math.min(96, Math.max(4, Math.round((tier.threshold / maxThreshold) * 100)))
                          : 50;
                      return (
                        <span
                          key={tier.id}
                          className="absolute top-0 bottom-0 w-0.5 bg-white"
                          style={{ left: `${pct}%` }}
                          aria-hidden="true"
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                    <span>0₫</span>
                    {tiers.length > 0 ? (
                      tiers.map((tier) => (
                        <span
                          key={tier.id}
                          className={
                            tier.unlocked ? 'text-[var(--color-primary)] font-bold' : ''
                          }
                        >
                          {tier.unlocked ? '✓ ' : ''}
                          {Math.round(tier.threshold / 1000)}K · {tier.label}
                        </span>
                      ))
                    ) : (
                      <>
                        {fallbackGift && (
                          <span className={evaluation.gift_unlocked ? 'text-[var(--color-primary)] font-bold' : ''}>
                            {formatShortK(fallbackGift.threshold)} · {fallbackGift.label}
                          </span>
                        )}
                        {fallbackFreeship !== null && fallbackFreeship > 0 && (
                          <span className={evaluation.freeship_unlocked ? 'text-[var(--color-primary)] font-bold' : ''}>
                            {formatShortK(fallbackFreeship)} · Freeship
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            );
          })()}
        </div>

        {/* Scrollable Body: Cart Items + 2 Quick Small-Ticket Upsells */}
        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-4">
              <ShoppingBag className="w-12 h-12 text-[var(--text-muted)]/40 mx-auto" />
              <p className="font-serif-display text-lg font-bold text-[var(--color-primary)]">
                Giỏ hàng đang trống
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Chọn sản phẩm theo 6 Mục tiêu sức khỏe hoặc thêm nhanh các món ăn liền dưỡng sinh bên dưới.
              </p>
              <button
                type="button"
                onClick={() => handleGo('/collections/all')}
                className="min-h-[44px] px-6 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Khám phá sản phẩm
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]/70">
              {cart.map((item) => (
                <div key={item.variant_id} className="p-4 flex gap-3.5 items-start">
                  <img
                    src={item.image_src || FALLBACK_PRODUCT_IMAGE}
                    alt={formatProductTitle(item.title)}
                    className="w-16 h-16 object-contain border border-[var(--border-subtle)] bg-white p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <a
                      href={`/products/${item.handle}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleGo(`/products/${item.handle}`);
                      }}
                      className="text-sm font-bold text-[var(--text-main)] hover:text-[var(--color-primary)] line-clamp-2 leading-snug"
                    >
                      {formatProductTitle(item.title)}
                    </a>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {item.variant_title}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[var(--border-subtle)]">
                        <button
                          type="button"
                          aria-label="Giảm số lượng"
                          onClick={() => onUpdateQty(item.variant_id, item.quantity - 1)}
                          className="tap-44 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-surface)] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Tăng số lượng"
                          onClick={() => onUpdateQty(item.variant_id, item.quantity + 1)}
                          className="tap-44 flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-surface)] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums">
                        {formatVND(item.price * item.quantity)}
                      </span>

                      <button
                        type="button"
                        aria-label={`Xóa ${item.title}`}
                        onClick={() => onRemoveItem(item.variant_id)}
                        className="tap-44 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--color-accent)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 2 Quick-Add Small-Ticket Upsell Suggestions (15k–45k) */}
          {evaluation.upsell_suggestions.length > 0 && (
            <div className="p-4 bg-[var(--bg-page)] border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                <span>Thêm nhanh món nhỏ (15K–45K) để đạt ưu đãi</span>
              </div>

              <div className="space-y-2.5">
                {evaluation.upsell_suggestions.map((upsell) => (
                  <div
                    key={upsell.variant_id}
                    className="bg-white border border-[var(--border-subtle)] p-2.5 flex items-center gap-3"
                  >
                    <img
                      src={upsell.image_src}
                      alt={upsell.title}
                      className="w-12 h-12 object-contain bg-white border border-[var(--border-subtle)]/60 p-0.5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[var(--text-main)] line-clamp-1">
                        {upsell.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {upsell.tagline}
                      </p>
                      <p className="text-xs font-bold text-[var(--color-accent)] tabular-nums mt-0.5">
                        {formatVND(upsell.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUpsellAdd(upsell.product_id, upsell.variant_id)}
                      className="tap-44 px-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                    >
                      + Thêm
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        {cart.length > 0 && (
          <div className="p-4 sm:p-5 bg-white border-t border-[var(--border-subtle)] space-y-3 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[var(--text-muted)]">Tạm tính:</span>
              <span className="text-xl font-bold text-[var(--color-accent)] tabular-nums">
                {formatVND(evaluation.subtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleGo('/cart')}
                className="min-h-[44px] border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Xem giỏ hàng
              </button>
              <button
                type="button"
                onClick={() => handleGo('/checkout')}
                className="min-h-[44px] bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Thanh toán</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
