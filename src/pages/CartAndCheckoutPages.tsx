import React, { useState, useMemo, useEffect } from 'react';
import {
  Trash2,
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  Truck,
  QrCode,
  Tag,
  Gift,
  Plus,
  CalendarClock,
  Copy,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  MessageCircle,
} from 'lucide-react';
import type {
  CartItem,
  Customer,
  Order,
  PaymentMethod,
  Product,
  Promotion,
  StoreSettings,
} from '../types/commerce';
import type { AddressDirectory, LegacyAddressNote } from '../utils/address/addressTypes';
import { filterUnits } from '../utils/address/shippingAddress';
import { LegacyAddressHelper } from '../components/LegacyAddressHelper';
import {
  formatVND,
  calculateOrderTotals,
  formatProductTitle,
} from '../utils/commerceRules';
import { getEffectiveCartRewards } from '../utils/cartRewards';
import { FALLBACK_PRODUCT_IMAGE } from '../data/catalogMedia';
import { computeReorderSchedule, evaluateCartV2, enrichProductV2 } from '../data/v2Catalog';
import { track } from '../utils/analytics';
import { getFreeshipThreshold, getGiftReward } from '../utils/rewardText';
import { PhucThoApi } from '../services/api';
import { ProductCard } from '../components/ProductCard';

interface CartPageProps {
  cart: CartItem[];
  allProducts: Product[];
  settings?: StoreSettings | null;
  onNavigate: (path: string) => void;
  onUpdateQty: (variantId: number, quantity: number) => void;
  onRemoveItem: (variantId: number) => void;
  onQuickAddProduct: (product: Product, quantity: number, variantId?: number) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  cart,
  allProducts,
  settings,
  onNavigate,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
}) => {
  const evaluation = useMemo(
    () => evaluateCartV2(cart, allProducts, settings),
    [cart, allProducts, settings]
  );
  const subtotal = evaluation.subtotal;
  const progressPct = evaluation.progress_percent;

  return (
    <div className="w-full bg-[var(--bg-page)] pb-14 pt-themed">
      <div className="w-full bg-[var(--bg-surface)] py-3 border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[var(--color-primary)] font-semibold">Giỏ hàng của bạn</span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)] mb-6">
          Giỏ hàng của bạn ({cart.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
        </h1>

        {cart.length === 0 ? (
          <div className="py-16 text-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
            <ShoppingBag className="w-12 h-12 text-[#A8A196] mx-auto" />
            <p className="font-serif-display text-lg font-bold text-[var(--color-primary)]">
              Giỏ hàng của Quý khách hiện đang trống.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/collections/all')}
              className="px-6 py-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Khám phá sản phẩm thực dưỡng
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Dynamic Multi-Tier Milestone Progress Bar + 2 Small-Ticket Upsells */}
              <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3 text-xs">
                <div className="flex items-center gap-2.5">
                  {evaluation.freeship_unlocked ? (
                    <Truck className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                  ) : (
                    <Gift className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                  )}
                  <span className="font-semibold text-[#1A2420] leading-snug">
                    {evaluation.freeship_unlocked ? (
                      <strong className="text-[var(--color-primary)]">
                        {evaluation.next_milestone_label}
                      </strong>
                    ) : (
                      <>
                        Còn thiếu{' '}
                        <strong className="text-[var(--color-accent)] tabular-nums">
                          {formatVND(evaluation.next_milestone_missing)}
                        </strong>{' '}
                        để được <strong>{evaluation.next_milestone_label}</strong>
                      </>
                    )}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#DCE7E1] overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-primary)] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C646D]">
                  {evaluation.tiers && evaluation.tiers.length > 0 ? (
                    evaluation.tiers.map((tier) => (
                      <span
                        key={tier.id}
                        className={
                          tier.unlocked ? 'font-bold text-[var(--color-primary)]' : ''
                        }
                      >
                        {tier.unlocked ? '✓ ' : ''}
                        {formatVND(tier.threshold)}: {tier.label}
                      </span>
                    ))
                  ) : (
                    (() => {
                      const gift = getGiftReward(settings);
                      const freeship = getFreeshipThreshold(settings);
                      return (
                        <>
                          {gift && (
                            <span
                              className={
                                evaluation.gift_unlocked ? 'font-bold text-[var(--color-primary)]' : ''
                              }
                            >
                              {formatVND(gift.threshold)}: {gift.label}
                            </span>
                          )}
                          {freeship !== null && freeship > 0 && (
                            <span
                              className={
                                evaluation.freeship_unlocked ? 'font-bold text-[var(--color-primary)]' : ''
                              }
                            >
                              {formatVND(freeship)}: Miễn phí vận chuyển
                            </span>
                          )}
                        </>
                      );
                    })()
                  )}
                </div>

                {!evaluation.freeship_unlocked && evaluation.upsell_suggestions.length > 0 && (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {evaluation.upsell_suggestions.map((sug) => {
                      const prod = allProducts.find((p) => p.id === sug.product_id);
                      if (!prod) return null;
                      return (
                        <div
                          key={sug.product_id}
                          className="flex items-center gap-2.5 p-2 bg-white border border-[var(--border-subtle)]"
                        >
                          <img
                            src={sug.image_src || FALLBACK_PRODUCT_IMAGE}
                            alt={sug.title}
                            className="w-11 h-11 object-contain bg-[#FAFBF9] border border-[#EDF2EE] p-0.5 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#1A2420] truncate">{sug.title}</p>
                            <p className="text-[11px] font-bold text-[var(--color-accent)] tabular-nums">
                              {formatVND(sug.price)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onQuickAddProduct(prod, 1, sug.variant_id)}
                            className="h-8 px-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Thêm</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border border-[var(--border-subtle)] divide-y divide-[#EFECE4]">
                {cart.map((item) => {
                  const giftEligible =
                    item.has_gift_promo === 1 &&
                    item.quantity >= (item.gift_min_quantity || 2);
                  return (
                    <div key={item.variant_id} className="p-4 flex flex-col sm:flex-row gap-4">
                      <img
                        src={item.image_src || FALLBACK_PRODUCT_IMAGE}
                        alt={formatProductTitle(item.title)}
                        className="w-20 h-20 object-contain border border-[#EFECE4] bg-white p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <a
                          href={`/products/${item.handle}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/products/${item.handle}`);
                          }}
                          className="text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-accent)]"
                        >
                          {formatProductTitle(item.title)}
                        </a>
                        <p className="text-xs text-[#5C646D] mt-0.5">
                          Quy cách: {item.variant_title} · Mã: {item.sku}
                        </p>
                        {item.has_gift_promo === 1 && (
                          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)]">
                            <Gift className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                            <span>
                              {giftEligible
                                ? 'Đã đủ điều kiện nhận quà tặng thực dưỡng đi kèm!'
                                : `Mua thêm ${(item.gift_min_quantity || 2) - item.quantity} sản phẩm để nhận quà tặng đi kèm`}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums">
                          {formatVND(item.price * item.quantity)}
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center border border-[var(--border-subtle)]">
                            <button
                              type="button"
                              aria-label="Giảm số lượng"
                              onClick={() => onUpdateQty(item.variant_id, item.quantity - 1)}
                              className="tap-44 flex items-center justify-center text-sm font-bold text-[#22252A] hover:bg-[var(--bg-surface)] cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2.5 text-sm font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Tăng số lượng"
                              onClick={() => onUpdateQty(item.variant_id, item.quantity + 1)}
                              className="tap-44 flex items-center justify-center text-sm font-bold text-[#22252A] hover:bg-[var(--bg-surface)] cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.variant_id)}
                            aria-label={`Xóa ${item.title}`}
                            className="tap-44 flex items-center justify-center text-[#8A9199] hover:text-[var(--color-accent)] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/collections/all')}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase text-[var(--color-primary)] hover:text-[var(--color-accent)] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Tiếp tục mua hàng</span>
              </button>
            </div>

            <div className="lg:col-span-4 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <h2 className="font-serif-display text-lg font-bold text-[var(--color-primary)] border-b border-[var(--border-subtle)] pb-3">
                Thông tin đơn hàng
              </h2>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#5C646D]">Tạm tính:</span>
                <span className="text-lg font-bold text-[var(--color-accent)] tabular-nums">
                  {formatVND(subtotal)}
                </span>
              </div>
              <p className="text-xs text-[#5C646D] leading-relaxed">
                Phí vận chuyển và mã giảm giá sẽ được tính chính xác tại bước Thanh toán theo địa
                chỉ Tỉnh/Thành phố.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/checkout')}
                className="w-full py-3.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Tiến hành thanh toán
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// CheckoutPage (3-Level VN Address + COD / VietQR + Order Receipt)
// ============================================================================

interface CheckoutPageProps {
  cart: CartItem[];
  allProducts: Product[];
  customer: Customer | null;
  promotions: Promotion[];
  settings?: StoreSettings | null;
  suggestedPromoCode?: string | null;
  onNavigate: (path: string) => void;
  onQuickAddProduct?: (product: Product, quantity: number, variantId?: number) => void;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  cart,
  allProducts,
  customer,
  promotions,
  settings,
  suggestedPromoCode,
  onNavigate,
  onQuickAddProduct,
  onOrderSuccess,
}) => {
  const [customerName, setCustomerName] = useState(customer?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');

  // Địa chỉ mới 2 cấp (Tỉnh → Phường/Xã), áp dụng từ 01/07/2025.
  const [addressDirectory, setAddressDirectory] = useState<AddressDirectory | null>(null);
  const [addressLoadError, setAddressLoadError] = useState<string | null>(null);
  const [provinceCode, setProvinceCode] = useState('79');
  const [wardCode, setWardCode] = useState('');
  const [wardQuery, setWardQuery] = useState('');
  const [legacyAddress, setLegacyAddress] = useState<LegacyAddressNote | null>(null);
  const [streetAddress, setStreetAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [copiedReorderLink, setCopiedReorderLink] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Danh mục 34 tỉnh / 3.321 phường-xã chỉ tải khi vào trang thanh toán.
  useEffect(() => {
    let alive = true;
    import('../utils/address/vnCurrentDirectory')
      .then((m) => {
        if (alive) setAddressDirectory(m.vnCurrentDirectory);
      })
      .catch(() => {
        if (alive) setAddressLoadError('Không tải được danh mục địa chỉ. Vui lòng tải lại trang.');
      });
    return () => {
      alive = false;
    };
  }, []);

  const provinceOptions = useMemo(() => addressDirectory?.getProvinces() ?? [], [addressDirectory]);
  const wardOptions = useMemo(
    () => addressDirectory?.getWardsByProvince(provinceCode) ?? [],
    [addressDirectory, provinceCode]
  );
  const filteredWardOptions = useMemo(() => {
    const filtered = filterUnits(wardOptions, wardQuery);
    // Luôn giữ phường/xã đang chọn trong danh sách để <select> không bị trống.
    const selected = wardOptions.find((w) => w.code === wardCode);
    return selected && !filtered.includes(selected) ? [selected, ...filtered] : filtered;
  }, [wardOptions, wardQuery, wardCode]);
  const selectedProvince = provinceOptions.find((p) => p.code === provinceCode) ?? null;
  const activeWard = wardOptions.find((w) => w.code === wardCode) ?? null;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const checkoutTrackedRef = React.useRef(false);
  useEffect(() => {
    if (checkoutTrackedRef.current || cart.length === 0) return;
    checkoutTrackedRef.current = true;
    track('begin_checkout', {
      currency: 'VND',
      value: subtotal,
      items: cart.map((item) => ({
        item_id: item.sku || String(item.variant_id),
        item_name: formatProductTitle(item.title),
        price: item.price,
        quantity: item.quantity,
      })),
    });
  }, [cart, subtotal]);

  const effectiveCartRewards = useMemo(() => getEffectiveCartRewards(settings), [settings]);

  const calcTotals = useMemo(() => {
    return calculateOrderTotals({
      subtotal,
      provinceCode,
      promo: appliedPromo,
      freeshipThreshold: settings?.freeship_threshold,
      cartRewards: effectiveCartRewards,
    });
  }, [subtotal, provinceCode, appliedPromo, settings?.freeship_threshold, effectiveCartRewards]);

  // Auto-apply suggested promo (e.g. COMBO8 when Smart Bundle was added)
  useEffect(() => {
    if (!suggestedPromoCode || appliedPromo || subtotal <= 0) return;
    const found = promotions.find(
      (p) => p.is_active === 1 && p.code && p.code.toUpperCase() === suggestedPromoCode.toUpperCase()
    );
    if (!found) return;
    const check = calculateOrderTotals({
      subtotal,
      provinceCode,
      promo: found,
      freeshipThreshold: settings?.freeship_threshold,
      cartRewards: effectiveCartRewards,
    });
    if (!check.promoError && check.discountAmount > 0) {
      setAppliedPromo(found);
      setPromoCodeInput(found.code || suggestedPromoCode);
      setPromoFeedback(
        `Đã tự động áp dụng mã ${found.code} (Smart Bundle): Giảm ${formatVND(check.discountAmount)}`
      );
    }
  }, [
    suggestedPromoCode,
    promotions,
    subtotal,
    provinceCode,
    appliedPromo,
    settings?.freeship_threshold,
    effectiveCartRewards,
  ]);

  const handleProvinceChange = (newProvCode: string) => {
    setProvinceCode(newProvCode);
    setWardCode('');
    setWardQuery('');
  };

  /** Áp dụng gợi ý từ địa chỉ cũ (có thể đổi cả tỉnh, ví dụ Bình Dương cũ → TP.HCM). */
  const handleApplyNewAddress = (newProvCode: string, newWardCode: string) => {
    setProvinceCode(newProvCode);
    setWardCode(newWardCode);
    setWardQuery('');
  };

  const handleApplyPromoCode = (codeToApply?: string) => {
    setPromoError(null);
    setPromoFeedback(null);
    const code = (codeToApply ?? promoCodeInput).trim().toUpperCase();
    if (!code) {
      setAppliedPromo(null);
      return;
    }
    const found = promotions.find(
      (p) => p.is_active === 1 && p.code && p.code.toUpperCase() === code
    );
    if (!found) {
      setAppliedPromo(null);
      setPromoError(`Mã khuyến mãi "${code}" không tồn tại hoặc đã hết hạn.`);
      return;
    }
    const check = calculateOrderTotals({
      subtotal,
      provinceCode,
      promo: found,
      freeshipThreshold: settings?.freeship_threshold,
      cartRewards: effectiveCartRewards,
    });
    if (check.promoError) {
      setAppliedPromo(null);
      setPromoError(check.promoError);
      return;
    }
    setAppliedPromo(found);
    setPromoCodeInput(code);
    setPromoFeedback(`Đã áp dụng mã ${code}: Giảm ${formatVND(check.discountAmount)}`);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const activeProvince = selectedProvince;
    if (!activeProvince || !activeWard) {
      setSubmitError('Vui lòng chọn Tỉnh/Thành phố và Phường/Xã theo địa chỉ mới.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await PhucThoApi.createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        shipping_address: {
          address_version: 2,
          recipient_name: customerName,
          phone: customerPhone,
          province_code: activeProvince.code,
          province_name: activeProvince.name,
          ward_code: activeWard.code,
          ward_name: activeWard.name,
          street_address: streetAddress,
          ...(legacyAddress ? { legacy_address: legacyAddress } : {}),
        },
        payment_method: paymentMethod,
        promo_code: appliedPromo?.code || null,
        customer_note: customerNote,
        items: cart.map((item) => ({
          product_id: item.product_id,
          variant_id: item.variant_id,
          quantity: item.quantity,
        })),
      });
      setCompletedOrder(res.order);
      track('purchase', {
        currency: 'VND',
        transaction_id: res.order.order_code,
        value: res.order.total_price,
        payment_type: res.order.payment_method,
        items: res.order.items
          .filter((i) => !i.is_gift)
          .map((i) => ({
            item_id: i.sku_snapshot || String(i.variant_id),
            item_name: formatProductTitle(i.title_snapshot),
            price: i.unit_price,
            quantity: i.quantity,
          })),
      });
      onOrderSuccess(res.order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Không thể hoàn tất đơn hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  // Suggest 3 products sharing health_goals with ordered items (excluding purchased items)
  const thankYouSuggestions = useMemo(() => {
    if (!completedOrder) return [];
    const purchasedIds = new Set<number>(
      completedOrder.items
        .map((i) => i.product_id)
        .filter((id): id is number => typeof id === 'number' && id > 0)
    );
    const goalSet = new Set<string>();
    for (const item of completedOrder.items) {
      const matched = allProducts.find((p) => p.id === item.product_id);
      if (matched) {
        for (const g of enrichProductV2(matched).v2.health_goals) {
          goalSet.add(g.slug);
        }
      }
    }
    const candidates = allProducts
      .filter((p) => p.status === 'active' && p.is_public !== 0 && !purchasedIds.has(p.id))
      .map((p) => {
        const goals = enrichProductV2(p).v2.health_goals;
        const sharedCount = goals.filter((g) => goalSet.has(g.slug)).length;
        return { product: p, sharedCount };
      })
      .sort((a, b) => {
        if (b.sharedCount !== a.sharedCount) return b.sharedCount - a.sharedCount;
        return (b.product.is_best_seller || 0) - (a.product.is_best_seller || 0);
      });
    return candidates.slice(0, 3).map((c) => c.product);
  }, [completedOrder, allProducts]);

  if (completedOrder) {
    const reorderSchedule = computeReorderSchedule(
      completedOrder.items,
      allProducts,
      completedOrder.created_at
    );
    const reorderPath = `/?reorder=${encodeURIComponent(completedOrder.order_code)}`;
    const reorderFullUrl = `${window.location.origin}${reorderPath}`;
    const deliveryEstimateText = settings?.delivery_estimate_text?.trim() || '';
    const zaloBase = (settings?.zalo_url || 'https://zalo.me/0767518592').trim();
    const zaloSep = zaloBase.includes('?') ? '&' : '?';
    const zaloTrackOrderUrl = `${zaloBase}${zaloSep}text=${encodeURIComponent(
      `Tôi vừa đặt đơn ${completedOrder.order_code}, nhờ Phúc Thọ cập nhật giúp`
    )}`;

    const handleCopyReorder = async () => {
      try {
        await navigator.clipboard.writeText(reorderFullUrl);
        setCopiedReorderLink(true);
        window.setTimeout(() => setCopiedReorderLink(false), 2500);
      } catch {
        setCopiedReorderLink(false);
      }
    };

    return (
      <div className="max-w-[960px] mx-auto px-4 md:px-6 py-10 sm:py-12 space-y-8">
        <div className="border border-[var(--color-primary)] bg-white p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-10 h-10 text-[var(--color-primary)] shrink-0" />
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Đặt hàng thành công
              </p>
              <h1 className="font-serif-display text-2xl font-bold text-[var(--color-primary)]">
                Mã đơn hàng: {completedOrder.order_code}
              </h1>
              {deliveryEstimateText && (
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B] bg-[#F2F7F4] border border-[#CFE0D6] px-3 py-1">
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Giao dự kiến: {deliveryEstimateText}</span>
                </p>
              )}
              <p className="text-sm text-[#22252A] pt-0.5">
                Cảm ơn Quý khách <strong>{completedOrder.customer_name}</strong> đã tin tưởng lựa
                chọn Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ!
              </p>
            </div>
          </div>

          {completedOrder.payment_method === 'BANK_TRANSFER_VIETQR' &&
            completedOrder.vietqr_info && (
              <div className="p-5 bg-[var(--bg-surface)] border border-[var(--color-primary)] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-4 flex flex-col items-center">
                  <img
                    src={
                      completedOrder.vietqr_info.qr_image_url ||
                      completedOrder.vietqr_info.qr_svg_data_uri
                    }
                    onError={(e) => {
                      if (completedOrder.vietqr_info?.qr_svg_data_uri) {
                        (e.currentTarget as HTMLImageElement).src =
                          completedOrder.vietqr_info.qr_svg_data_uri;
                      }
                    }}
                    alt={`Mã VietQR BIDV đơn hàng ${completedOrder.order_code}`}
                    className="w-52 h-52 object-contain bg-white p-2 border border-[var(--border-subtle)]"
                  />
                  <span className="text-[11px] font-bold text-[var(--color-primary)] mt-2 text-center">
                    Quét mã VietQR bằng App Ngân hàng bất kỳ
                  </span>
                </div>
                <div className="md:col-span-8 space-y-2.5 text-sm">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--color-primary)]">
                    <QrCode className="w-4 h-4" />
                    <span>Thông tin chuyển khoản BIDV VietQR chuẩn Napas</span>
                  </div>
                  <p>
                    Ngân hàng:{' '}
                    <strong>
                      {completedOrder.vietqr_info.bank_name} ({completedOrder.vietqr_info.bank_id || 'BIDV'})
                    </strong>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Số tài khoản:</span>
                    <strong className="tabular-nums text-[var(--color-primary)] text-base">
                      {completedOrder.vietqr_info.account_no}
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard
                          ?.writeText(completedOrder.vietqr_info?.account_no || '8610312888')
                          .catch(() => null)
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Chép STK</span>
                    </button>
                  </div>
                  <p>
                    Chủ tài khoản: <strong>{completedOrder.vietqr_info.account_name}</strong>
                  </p>
                  <p>
                    Số tiền chuyển:{' '}
                    <strong className="text-[var(--color-accent)] text-base tabular-nums">
                      {formatVND(completedOrder.vietqr_info.amount)}
                    </strong>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Nội dung chuyển khoản:</span>
                    <strong className="bg-white px-2.5 py-0.5 border border-[var(--border-subtle)] text-[var(--color-primary)] font-mono">
                      {completedOrder.vietqr_info.transfer_content}
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard
                          ?.writeText(completedOrder.vietqr_info?.transfer_content || '')
                          .catch(() => null)
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-white border border-[var(--border-subtle)] hover:border-[var(--color-primary)] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Chép nội dung</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {/* Primary Post-Purchase Actions: Theo dõi đơn qua Zalo + Sao chép link mua lại 1 chạm ngay sau khối thanh toán */}
          <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={zaloTrackOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  track('generate_lead', { channel: 'zalo', context: 'thank_you_track' })
                }
                className="tap-44 px-5 py-2.5 bg-[#1E4D3B] hover:bg-[#16382B] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Theo dõi đơn qua Zalo</span>
              </a>
              <button
                type="button"
                onClick={handleCopyReorder}
                className="tap-44 inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                {copiedReorderLink ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Đã sao chép link mua lại 1 chạm</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Sao chép link mua lại 1 chạm</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate(reorderPath)}
                className="tap-44 inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-[var(--border-subtle)] text-[#22252A] hover:border-[var(--color-primary)] text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Thử khôi phục giỏ 1 chạm</span>
              </button>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-[#E5E0D5]">
              <CalendarClock className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#4B5563]">
                Lịch nhắc tái đặt thông minh (chu kỳ {reorderSchedule.reorder_cycle_days} ngày) cho
                mục tiêu <strong>{reorderSchedule.recommended_goal_name}</strong>: gợi ý tái đặt
                vào <strong className="text-[var(--color-primary)]">{reorderSchedule.next_reorder_display}</strong>.
              </p>
            </div>
          </div>

          <div className="border-t border-[#EFECE4] pt-4 space-y-2 text-sm">
            <h2 className="font-bold text-[var(--color-primary)] uppercase text-xs">
              Chi tiết sản phẩm đã đặt
            </h2>
            <div className="divide-y divide-[#EFECE4]">
              {completedOrder.items.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p
                      className={`font-semibold ${
                        item.is_gift ? 'text-[var(--color-primary)]' : 'text-[#22252A]'
                      }`}
                    >
                      {formatProductTitle(item.title_snapshot)}
                    </p>
                    <p className="text-xs text-[#5C646D]">
                      SL: {item.quantity} · {item.variant_title_snapshot}
                    </p>
                  </div>
                  <span className="font-bold text-[var(--color-primary)] tabular-nums">
                    {item.is_gift ? 'Quà tặng 0₫' : formatVND(item.unit_price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[#EFECE4] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm space-y-1 tabular-nums">
              <p>
                Tạm tính: <strong>{formatVND(completedOrder.subtotal_price)}</strong> · Phí giao
                hàng: <strong>{formatVND(completedOrder.shipping_fee)}</strong>
                {completedOrder.discount_amount > 0 && (
                  <>
                    {' '}
                    · Giảm giá: <strong>-{formatVND(completedOrder.discount_amount)}</strong>
                  </>
                )}
              </p>
              <p className="text-base font-bold text-[var(--color-accent)]">
                Tổng thanh toán: {formatVND(completedOrder.total_price)} (
                {completedOrder.payment_method === 'COD'
                  ? 'Thanh toán khi nhận hàng COD'
                  : 'Chuyển khoản VietQR'}
                )
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/tra-cuu-don-hang')}
                className="tap-44 px-4 py-2.5 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-bold uppercase cursor-pointer"
              >
                Tra cứu đơn trên web
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="tap-44 px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase cursor-pointer"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        </div>

        {/* Lần sau mua kèm: 3 sản phẩm cùng mục tiêu sức khỏe */}
        {thankYouSuggestions.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h2 className="font-serif-display text-xl font-bold text-[var(--color-primary)]">
                Lần sau mua kèm
              </h2>
              <span className="text-xs text-[#5C646D]">
                Cùng mục tiêu sức khỏe với đơn hàng của bạn
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {thankYouSuggestions.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onNavigate={onNavigate}
                  onQuickAdd={(prod) => onQuickAddProduct?.(prod, 1)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const totalCartQty = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="w-full bg-[var(--bg-page)] pb-24 lg:pb-14 pt-themed">
      <div className="w-full bg-[var(--bg-surface)] py-3 border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <a
            href="/cart"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cart');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Giỏ hàng
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[var(--color-primary)] font-semibold">Thanh toán đơn hàng</span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 sm:pt-8">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)] mb-5 sm:mb-6">
          Thông tin giao hàng &amp; Thanh toán
        </h1>

        {cart.length === 0 ? (
          <div className="p-10 text-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
            <p className="font-serif-display text-lg font-bold text-[var(--color-primary)]">
              Chưa có sản phẩm nào trong giỏ hàng để thanh toán.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/collections/all')}
              className="px-5 py-2.5 bg-[var(--color-primary)] text-white text-xs font-bold uppercase cursor-pointer"
            >
              Chọn sản phẩm thực dưỡng
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Collapsible Order Summary at top */}
            <div className="lg:hidden mb-5 border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                aria-expanded={mobileSummaryOpen}
                onClick={() => setMobileSummaryOpen((prev) => !prev)}
                className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="text-sm font-bold text-[var(--color-primary)] tabular-nums">
                  Đơn hàng ({totalCartQty} sản phẩm) ·{' '}
                  <span className="text-[var(--color-accent)]">
                    {formatVND(calcTotals.totalPrice)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] shrink-0">
                  <span>{mobileSummaryOpen ? 'Thu gọn' : 'Chi tiết'}</span>
                  {mobileSummaryOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {mobileSummaryOpen && (
                <div className="px-4 pb-4 border-t border-[var(--border-subtle)] divide-y divide-[#E5E0D5]">
                  {cart.map((item) => (
                    <div key={item.variant_id} className="py-2.5 flex items-center gap-3">
                      <img
                        src={item.image_src || FALLBACK_PRODUCT_IMAGE}
                        alt={formatProductTitle(item.title)}
                        className="w-11 h-11 object-contain bg-white border border-[var(--border-subtle)] p-0.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#22252A] truncate">
                          {formatProductTitle(item.title)}
                        </p>
                        <p className="text-[11px] text-[#5C646D]">
                          SL: {item.quantity} × {formatVND(item.price)}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[var(--color-primary)] tabular-nums shrink-0">
                        {formatVND(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2.5 space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between text-[#5C646D]">
                      <span>Tạm tính:</span>
                      <span className="font-semibold text-[#22252A]">
                        {formatVND(calcTotals.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#5C646D]">
                      <span>Phí vận chuyển:</span>
                      <span className="font-semibold text-[var(--color-primary)]">
                        {calcTotals.shippingFee === 0
                          ? 'Miễn phí (0₫)'
                          : formatVND(calcTotals.shippingFee)}
                      </span>
                    </div>
                    {calcTotals.discountAmount > 0 && (
                      <div className="flex justify-between text-[var(--color-primary)]">
                        <span>Giảm giá:</span>
                        <span className="font-bold">-{formatVND(calcTotals.discountAmount)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <form
              id="checkout-form"
              onSubmit={handlePlaceOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left 7 Cols: 2-Level VN Shipping Address & Payment Method */}
              <div className="lg:col-span-7 space-y-6">
                {submitError && (
                  <div className="p-3.5 bg-[var(--color-accent)]/10 border border-[#C85A32] text-[var(--color-accent)] text-xs font-bold">
                    {submitError}
                  </div>
                )}

              <div className="border border-[var(--border-subtle)] p-5 space-y-4">
                <h2 className="text-sm font-bold uppercase text-[var(--color-primary)] border-b border-[#EFECE4] pb-2.5">
                  1. Thông tin người nhận hàng
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-semibold text-[#22252A] mb-1"
                    >
                      Họ và tên người nhận *
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ví dụ: Nguyễn Văn An"
                      className="w-full h-10 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-semibold text-[#22252A] mb-1"
                    >
                      Số điện thoại liên hệ *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Ví dụ: 0908123456"
                      className="w-full h-10 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-semibold text-[#22252A] mb-1"
                  >
                    Email nhận thông báo đơn hàng (tùy chọn)
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Nhập địa chỉ email của bạn"
                    className="w-full h-10 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>

                <p className="text-[11px] leading-relaxed text-[#6B6457] bg-[#F7F5F0] px-3 py-2">
                  Địa chỉ theo đơn vị hành chính mới (từ 01/07/2025): 34 tỉnh/thành, không còn cấp Quận/Huyện.
                  Nếu bạn chỉ nhớ địa chỉ cũ, dùng mục &quot;Bạn quen dùng địa chỉ cũ?&quot; bên dưới để được gợi ý.
                </p>

                {addressLoadError && <p className="text-xs text-[#9A3412]">{addressLoadError}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-province"
                      className="block text-xs font-semibold text-[#22252A] mb-1"
                    >
                      Tỉnh / Thành phố *
                    </label>
                    <select
                      id="checkout-province"
                      required
                      value={provinceCode}
                      disabled={!addressDirectory}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                      className="w-full h-10 px-2.5 text-xs font-medium border border-[var(--border-subtle)] bg-white focus:outline-none focus:border-[var(--color-primary)]"
                    >
                      {!addressDirectory && <option value={provinceCode}>Đang tải danh mục…</option>}
                      {provinceOptions.map((prov) => (
                        <option key={prov.code} value={prov.code}>
                          {prov.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-ward"
                      className="block text-xs font-semibold text-[#22252A] mb-1"
                    >
                      Phường / Xã / Đặc khu *
                    </label>
                    <input
                      id="checkout-ward-search"
                      type="search"
                      value={wardQuery}
                      disabled={!addressDirectory}
                      onChange={(e) => setWardQuery(e.target.value)}
                      placeholder="Gõ để tìm nhanh, không cần dấu (vd: ben thanh)"
                      aria-label="Tìm phường, xã"
                      aria-controls="checkout-ward"
                      className="w-full h-9 px-3 mb-1.5 text-xs border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                    />
                    <select
                      id="checkout-ward"
                      required
                      value={wardCode}
                      disabled={!addressDirectory}
                      onChange={(e) => setWardCode(e.target.value)}
                      className="w-full h-10 px-2.5 text-xs font-medium border border-[var(--border-subtle)] bg-white focus:outline-none focus:border-[var(--color-primary)]"
                    >
                      <option value="">
                        {wardQuery && filteredWardOptions.length === 0
                          ? 'Không thấy phường/xã phù hợp'
                          : `— Chọn phường/xã (${filteredWardOptions.length}) —`}
                      </option>
                      {filteredWardOptions.map((ward) => (
                        <option key={ward.code} value={ward.code}>
                          {ward.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <LegacyAddressHelper
                  currentWardCode={wardCode}
                  onApplyNewAddress={handleApplyNewAddress}
                  onNoteChange={setLegacyAddress}
                />

                <div>
                  <label
                    htmlFor="checkout-street"
                    className="block text-xs font-semibold text-[#22252A] mb-1"
                  >
                    Số nhà, tên đường, ấp/khu phố *
                  </label>
                  <input
                    id="checkout-street"
                    type="text"
                    required
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Ví dụ: Số 15 Đường số 2, Ấp 1"
                    className="w-full h-10 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-note"
                    className="block text-xs font-semibold text-[#22252A] mb-1"
                  >
                    Ghi chú đơn hàng
                  </label>
                  <textarea
                    id="checkout-note"
                    rows={2}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="Ghi chú thời gian giao hàng hoặc hướng dẫn chỉ đường..."
                    className="w-full p-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>

              {/* Payment Methods */}
              <div className="border border-[var(--border-subtle)] p-5 space-y-3">
                <h2 className="text-sm font-bold uppercase text-[var(--color-primary)] border-b border-[#EFECE4] pb-2.5">
                  2. Phương thức thanh toán
                </h2>

                <label
                  className={`flex items-start gap-3 p-3.5 border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-[var(--color-primary)] bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'COD'}
                    onChange={() => {
                      setPaymentMethod('COD');
                      track('add_payment_info', {
                        currency: 'VND',
                        value: calcTotals.totalPrice,
                        payment_type: 'COD',
                      });
                    }}
                    className="mt-1 accent-[var(--color-primary)]"
                  />
                  <div className="text-sm">
                    <p className="font-bold text-[var(--color-primary)]">
                      Thanh toán khi giao hàng (COD — Mặc định)
                    </p>
                    <p className="text-xs text-[#5C646D] mt-0.5">
                      Quý khách được đồng kiểm tra hàng trước khi thanh toán tiền mặt cho nhân viên
                      giao hàng.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-3.5 border cursor-pointer transition-colors ${
                    paymentMethod === 'BANK_TRANSFER_VIETQR'
                      ? 'border-[var(--color-primary)] bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'BANK_TRANSFER_VIETQR'}
                    onChange={() => {
                      setPaymentMethod('BANK_TRANSFER_VIETQR');
                      track('add_payment_info', {
                        currency: 'VND',
                        value: calcTotals.totalPrice,
                        payment_type: 'BANK_TRANSFER_VIETQR',
                      });
                    }}
                    className="mt-1 accent-[var(--color-primary)]"
                  />
                  <div className="text-sm">
                    <p className="font-bold text-[var(--color-primary)]">
                      Chuyển khoản ngân hàng qua mã VietQR
                    </p>
                    <p className="text-xs text-[#5C646D] mt-0.5">
                      Hệ thống tự động tạo mã QR chứa sẵn số tiền và mã đơn hàng ngay sau khi hoàn
                      tất.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Right 5 Cols: Order Summary + Coupon Engine + Submit */}
            <div className="lg:col-span-5 space-y-5">
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
                <h2 className="font-serif-display text-base font-bold text-[var(--color-primary)] border-b border-[var(--border-subtle)] pb-2.5">
                  Đơn hàng của bạn ({cart.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
                </h2>

                <div className="divide-y divide-[#E5E0D5] max-h-[280px] overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.variant_id} className="py-3 flex items-center gap-3">
                      <img
                        src={item.image_src || FALLBACK_PRODUCT_IMAGE}
                        alt={formatProductTitle(item.title)}
                        className="w-12 h-12 object-contain bg-white border border-[var(--border-subtle)] p-0.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#22252A] truncate">
                          {formatProductTitle(item.title)}
                        </p>
                        <p className="text-[11px] text-[#5C646D]">
                          SL: {item.quantity} × {formatVND(item.price)}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[var(--color-primary)] tabular-nums">
                        {formatVND(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Coupon Box */}
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                  <label
                    htmlFor="promo-code-input"
                    className="block text-xs font-bold text-[var(--color-primary)]"
                  >
                    Mã ưu đãi / Khuyến mãi
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="promo-code-input"
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value)}
                      placeholder="Nhập mã (VD: ANLANH30K)"
                      className="flex-1 h-9 px-3 text-xs bg-white border border-[var(--border-subtle)] uppercase focus:outline-none focus:border-[var(--color-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyPromoCode()}
                      className="h-9 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase cursor-pointer whitespace-nowrap"
                    >
                      Áp dụng
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {promotions
                      .filter((p) => p.is_active === 1 && p.code)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleApplyPromoCode(p.code!)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-dashed border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-colors cursor-pointer"
                        >
                          <Tag className="w-3 h-3" />
                          <span>{p.code}</span>
                        </button>
                      ))}
                  </div>

                  {promoFeedback && (
                    <p className="text-xs font-bold text-[var(--color-primary)]">{promoFeedback}</p>
                  )}
                  {promoError && <p className="text-xs font-bold text-[var(--color-accent)]">{promoError}</p>}
                </div>

                {/* Price Breakdown */}
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#5C646D]">Tạm tính:</span>
                    <span className="font-semibold text-[#22252A]">
                      {formatVND(calcTotals.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C646D]">
                      Phí vận chuyển{selectedProvince ? ` (${selectedProvince.name})` : ''}:
                    </span>
                    <span className="font-semibold text-[var(--color-primary)]">
                      {calcTotals.shippingFee === 0
                        ? 'Miễn phí (0₫)'
                        : formatVND(calcTotals.shippingFee)}
                    </span>
                  </div>
                  {calcTotals.discountAmount > 0 && (
                    <div className="flex justify-between text-[var(--color-primary)]">
                      <span>Giảm giá khuyến mãi:</span>
                      <span className="font-bold">-{formatVND(calcTotals.discountAmount)}</span>
                    </div>
                  )}
                  {(calcTotals.unlockedRewards || []).length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]/70 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                        Ưu đãi đơn hàng đã mở khóa
                      </p>
                      {(calcTotals.unlockedRewards || []).map((rw) => (
                        <div
                          key={rw.id}
                          className="flex items-center gap-1.5 text-xs text-[var(--color-primary)] font-semibold"
                        >
                          <Gift className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0" />
                          <span>{rw.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between items-baseline">
                    <span className="text-base font-bold text-[var(--color-primary)]">Tổng cộng:</span>
                    <span
                      data-testid="checkout-total-price"
                      className="text-xl font-bold text-[var(--color-accent)]"
                    >
                      {formatVND(calcTotals.totalPrice)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {submitting ? 'Đang xử lý đơn hàng...' : 'Hoàn tất đặt hàng'}
                </button>
              </div>
            </div>
          </form>

          {/* Mobile Sticky Bottom Total Bar (72px) */}
          <div
            className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[72px] bg-white border-t border-[var(--border-subtle)] px-4 flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            <div className="min-w-0">
              <span className="block text-xs text-[var(--text-muted)] leading-tight">
                Tổng cộng
              </span>
              <span className="block text-[20px] font-bold text-[var(--color-accent)] tabular-nums leading-tight">
                {formatVND(calcTotals.totalPrice)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="min-h-[46px] px-6 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] disabled:opacity-60 text-white text-sm font-bold uppercase tracking-wider shrink-0 cursor-pointer"
            >
              {submitting ? 'Đang gửi...' : 'Đặt hàng'}
            </button>
          </div>
          </>
        )}
      </div>
    </div>
  );
};
