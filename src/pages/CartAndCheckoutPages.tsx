import React, { useState, useMemo } from 'react';
import {
  Trash2,
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  Truck,
  QrCode,
  Tag,
  Gift,
} from 'lucide-react';
import type {
  CartItem,
  Customer,
  Order,
  PaymentMethod,
  Promotion,
} from '../types/haravan';
import { VN_PROVINCES } from '../data/vnLocations';
import { formatVND, calculateOrderTotals } from '../utils/commerceRules';
import { HaravanApi } from '../services/api';

interface CartPageProps {
  cart: CartItem[];
  onNavigate: (path: string) => void;
  onUpdateQty: (variantId: number, quantity: number) => void;
  onRemoveItem: (variantId: number) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  cart,
  onNavigate,
  onUpdateQty,
  onRemoveItem,
}) => {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeShipThreshold = 500000;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - subtotal);

  return (
    <div className="w-full bg-white pb-14">
      <div className="w-full bg-[#F2F2F2] py-2.5 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-[13px] flex items-center gap-2">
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
          <span className="text-[#939393] font-medium">Giỏ hàng của bạn</span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        <h1 className="text-2xl font-bold text-[#1E3A5F] mb-6">
          Giỏ hàng của bạn ({cart.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
        </h1>

        {cart.length === 0 ? (
          <div className="py-16 text-center border border-[#E5E5E5] bg-[#F8F9FA] space-y-4">
            <ShoppingBag className="w-12 h-12 text-[#939393] mx-auto" />
            <p className="text-base font-semibold text-[#1E3A5F]">
              Giỏ hàng của Quý khách hiện đang trống.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/collections/all')}
              className="px-6 py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Tiếp tục mua sắm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Free shipping bar */}
              <div className="p-3.5 bg-[#F8F9FA] border border-[#E5E5E5] flex items-center gap-3 text-xs">
                <Truck className="w-5 h-5 text-[#00A63F] shrink-0" />
                {remainingForFreeShip === 0 ? (
                  <span className="font-bold text-[#00A63F]">
                    Chúc mừng! Đơn hàng của bạn được MIỄN PHÍ VẬN CHUYỂN toàn quốc.
                  </span>
                ) : (
                  <span className="text-[#252A2B]">
                    Mua thêm{' '}
                    <strong className="text-[#F94C43] tabular-nums">
                      {formatVND(remainingForFreeShip)}
                    </strong>{' '}
                    để được <strong>Miễn phí vận chuyển</strong> (đơn từ 500,000₫).
                  </span>
                )}
              </div>

              <div className="border border-[#E5E5E5] divide-y divide-[#EDEDED]">
                {cart.map((item) => {
                  const giftEligible =
                    item.has_gift_promo === 1 &&
                    item.quantity >= (item.gift_min_quantity || 2);
                  return (
                    <div key={item.variant_id} className="p-4 flex flex-col sm:flex-row gap-4">
                      <img
                        src={item.image_src}
                        alt={item.title}
                        className="w-20 h-20 object-contain border border-[#EDEDED] bg-[#FAFBF9] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <a
                          href={`#/products/${item.handle}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/products/${item.handle}`);
                          }}
                          className="text-sm font-bold text-[#1E3A5F] hover:text-[#00A63F]"
                        >
                          {item.title}
                        </a>
                        <p className="text-xs text-[#939393] mt-0.5">
                          Phân loại: {item.variant_title} · Mã: {item.sku}
                        </p>
                        {item.has_gift_promo === 1 && (
                          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#00A63F]">
                            <Gift className="w-3.5 h-3.5 text-[#F94C43]" />
                            <span>
                              {giftEligible
                                ? 'Đã đủ điều kiện tặng kèm 1 ly Cháo Gạo Lứt Rong Biển 45gr!'
                                : `Mua thêm ${(item.gift_min_quantity || 2) - item.quantity} sản phẩm để nhận quà tặng đi kèm`}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="text-sm font-bold text-[#F94C43] tabular-nums">
                          {formatVND(item.price * item.quantity)}
                        </span>
                        <div className="flex items-center gap-3">
                          <div className="inline-flex items-center border border-[#E5E5E5]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.variant_id, item.quantity - 1)}
                              className="w-7 h-7 text-xs font-bold text-[#1E3A5F] hover:bg-[#F2F2F2] cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2.5 text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.variant_id, item.quantity + 1)}
                              className="w-7 h-7 text-xs font-bold text-[#1E3A5F] hover:bg-[#F2F2F2] cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.variant_id)}
                            aria-label={`Xóa ${item.title}`}
                            className="p-1.5 text-[#939393] hover:text-[#F94C43] cursor-pointer"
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
                className="inline-flex items-center gap-2 text-xs font-bold uppercase text-[#1E3A5F] hover:text-[#00A63F] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Tiếp tục mua hàng</span>
              </button>
            </div>

            <div className="lg:col-span-4 border border-[#E5E5E5] bg-[#F8F9FA] p-6 space-y-4">
              <h2 className="text-base font-bold uppercase text-[#1E3A5F] border-b border-[#E5E5E5] pb-3">
                Thông tin đơn hàng
              </h2>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#252A2B]">Tạm tính:</span>
                <span className="text-lg font-extrabold text-[#F94C43] tabular-nums">
                  {formatVND(subtotal)}
                </span>
              </div>
              <p className="text-xs text-[#939393] leading-relaxed">
                Phí vận chuyển và mã giảm giá sẽ được tính chính xác tại bước Thanh toán theo địa chỉ Tỉnh/Thành phố.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/checkout')}
                className="w-full py-3 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                TIẾN HÀNH THANH TOÁN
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
  customer: Customer | null;
  promotions: Promotion[];
  onNavigate: (path: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  cart,
  customer,
  promotions,
  onNavigate,
  onOrderSuccess,
}) => {
  const [customerName, setCustomerName] = useState(customer?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');

  // 3-Level Vietnamese Address State (Default: TP. Hồ Chí Minh -> Huyện Bình Chánh -> Xã Bình Hưng)
  const [provinceCode, setProvinceCode] = useState('79');
  const [districtCode, setDistrictCode] = useState('785');
  const [wardCode, setWardCode] = useState('27595');
  const [streetAddress, setStreetAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  // Payment method (COD selected by default per spec Section 5.4.2)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  // Coupon Code
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const activeProvince = useMemo(
    () => VN_PROVINCES.find((p) => p.code === provinceCode) || VN_PROVINCES[0],
    [provinceCode]
  );

  const activeDistrict = useMemo(
    () =>
      activeProvince.districts.find((d) => d.code === districtCode) ||
      activeProvince.districts[0],
    [activeProvince, districtCode]
  );

  const activeWard = useMemo(
    () =>
      activeDistrict.wards.find((w) => w.code === wardCode) || activeDistrict.wards[0],
    [activeDistrict, wardCode]
  );

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const calcTotals = useMemo(() => {
    return calculateOrderTotals({
      subtotal,
      provinceCode,
      promo: appliedPromo,
    });
  }, [subtotal, provinceCode, appliedPromo]);

  const handleProvinceChange = (newProvCode: string) => {
    setProvinceCode(newProvCode);
    const prov = VN_PROVINCES.find((p) => p.code === newProvCode);
    if (prov && prov.districts[0]) {
      setDistrictCode(prov.districts[0].code);
      if (prov.districts[0].wards[0]) {
        setWardCode(prov.districts[0].wards[0].code);
      }
    }
  };

  const handleDistrictChange = (newDistCode: string) => {
    setDistrictCode(newDistCode);
    const dist = activeProvince.districts.find((d) => d.code === newDistCode);
    if (dist && dist.wards[0]) {
      setWardCode(dist.wards[0].code);
    }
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
    setSubmitting(true);
    try {
      const res = await HaravanApi.createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        shipping_address: {
          recipient_name: customerName,
          phone: customerPhone,
          province_code: activeProvince.code,
          province_name: activeProvince.name,
          district_code: activeDistrict.code,
          district_name: activeDistrict.name,
          ward_code: activeWard.code,
          ward_name: activeWard.name,
          street_address: streetAddress,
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
      onOrderSuccess(res.order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Không thể hoàn tất đơn hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="max-w-[900px] mx-auto px-4 md:px-6 py-12">
        <div className="border border-[#00A63F] bg-white p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-10 h-10 text-[#00A63F] shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#00A63F]">
                ĐẶT HÀNG THÀNH CÔNG
              </p>
              <h1 className="text-2xl font-extrabold text-[#1E3A5F]">
                Mã đơn hàng: {completedOrder.order_code}
              </h1>
              <p className="text-sm text-[#252A2B] mt-1">
                Cảm ơn Quý khách <strong>{completedOrder.customer_name}</strong> đã tin tưởng lựa chọn Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ!
              </p>
            </div>
          </div>

          {/* Dynamic VietQR Box when BANK_TRANSFER_VIETQR is selected */}
          {completedOrder.payment_method === 'BANK_TRANSFER_VIETQR' &&
            completedOrder.vietqr_info && (
              <div className="p-5 bg-[#F8F9FA] border border-[#00A63F] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-4 flex flex-col items-center">
                  <img
                    src={completedOrder.vietqr_info.qr_svg_data_uri}
                    alt={`Mã VietQR đơn hàng ${completedOrder.order_code}`}
                    className="w-44 h-44 object-contain bg-white p-2 border border-[#E5E5E5]"
                  />
                  <span className="text-[11px] font-bold text-[#1E3A5F] mt-2">
                    Quét mã VietQR bằng App Ngân hàng
                  </span>
                </div>
                <div className="md:col-span-8 space-y-2 text-sm">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#00A63F]">
                    <QrCode className="w-4 h-4" />
                    <span>Thông tin chuyển khoản VietQR tự động</span>
                  </div>
                  <p>
                    Ngân hàng: <strong>{completedOrder.vietqr_info.bank_name}</strong>
                  </p>
                  <p>
                    Số tài khoản:{' '}
                    <strong className="tabular-nums text-[#1E3A5F]">
                      {completedOrder.vietqr_info.account_no}
                    </strong>
                  </p>
                  <p>
                    Chủ tài khoản: <strong>{completedOrder.vietqr_info.account_name}</strong>
                  </p>
                  <p>
                    Số tiền chuyển:{' '}
                    <strong className="text-[#F94C43] text-base tabular-nums">
                      {formatVND(completedOrder.vietqr_info.amount)}
                    </strong>
                  </p>
                  <p>
                    Nội dung chuyển khoản:{' '}
                    <strong className="bg-white px-2 py-0.5 border border-[#E5E5E5] text-[#1E3A5F]">
                      {completedOrder.vietqr_info.transfer_content}
                    </strong>
                  </p>
                </div>
              </div>
            )}

          <div className="border-t border-[#EDEDED] pt-4 space-y-2 text-sm">
            <h2 className="font-bold text-[#1E3A5F] uppercase text-xs">
              Chi tiết sản phẩm đã đặt
            </h2>
            <div className="divide-y divide-[#EDEDED]">
              {completedOrder.items.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p
                      className={`font-semibold ${
                        item.is_gift ? 'text-[#00A63F]' : 'text-[#252A2B]'
                      }`}
                    >
                      {item.title_snapshot}
                    </p>
                    <p className="text-xs text-[#939393]">
                      SL: {item.quantity} · {item.variant_title_snapshot}
                    </p>
                  </div>
                  <span className="font-bold text-[#1E3A5F] tabular-nums">
                    {item.is_gift ? 'Quà tặng 0₫' : formatVND(item.unit_price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[#EDEDED] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              <p className="text-base font-extrabold text-[#F94C43]">
                Tổng thanh toán: {formatVND(completedOrder.total_price)} (
                {completedOrder.payment_method === 'COD'
                  ? 'Thanh toán khi nhận hàng COD'
                  : 'Chuyển khoản VietQR'}
                )
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="px-4 py-2.5 border border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#F8F9FA] text-xs font-bold uppercase cursor-pointer"
              >
                Xem đơn trong Admin
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="px-5 py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase cursor-pointer"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white pb-14">
      <div className="w-full bg-[#F2F2F2] py-2.5 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-[13px] flex items-center gap-2">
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
            href="#/cart"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cart');
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Giỏ hàng
          </a>
          <span className="text-[#939393]">/</span>
          <span className="text-[#939393] font-medium">Thanh toán đơn hàng</span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        <h1 className="text-2xl font-bold text-[#1E3A5F] mb-6">
          Thông tin giao hàng & Thanh toán
        </h1>

        {cart.length === 0 ? (
          <div className="p-10 text-center border border-[#E5E5E5] bg-[#F8F9FA] space-y-3">
            <p className="text-base font-bold text-[#1E3A5F]">
              Chưa có sản phẩm nào trong giỏ hàng để thanh toán.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/collections/all')}
              className="px-5 py-2.5 bg-[#00A63F] text-white text-xs font-bold uppercase cursor-pointer"
            >
              Chọn sản phẩm thực dưỡng
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left 7 Cols: 3-Level VN Shipping Address & Payment Method */}
            <div className="lg:col-span-7 space-y-6">
              {submitError && (
                <div className="p-3.5 bg-[#F94C43]/10 border border-[#F94C43] text-[#F94C43] text-xs font-bold">
                  {submitError}
                </div>
              )}

              <div className="border border-[#E5E5E5] p-5 space-y-4">
                <h2 className="text-sm font-bold uppercase text-[#1E3A5F] border-b border-[#EDEDED] pb-2.5">
                  1. Thông tin người nhận hàng (Địa chỉ 3 cấp chuẩn Việt Nam)
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-semibold text-[#1E3A5F] mb-1"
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
                      className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-semibold text-[#1E3A5F] mb-1"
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
                      className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-semibold text-[#1E3A5F] mb-1"
                  >
                    Email nhận thông báo đơn hàng (tùy chọn)
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Nhập địa chỉ email của bạn"
                    className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                </div>

                {/* 3-Level Administrative Selectors: Tỉnh/Thành -> Quận/Huyện -> Phường/Xã */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-province"
                      className="block text-xs font-semibold text-[#1E3A5F] mb-1"
                    >
                      Tỉnh / Thành phố *
                    </label>
                    <select
                      id="checkout-province"
                      value={provinceCode}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                      className="w-full h-10 px-2.5 text-xs font-medium border border-[#E5E5E5] bg-white focus:outline-none focus:border-[#00A63F]"
                    >
                      {VN_PROVINCES.map((prov) => (
                        <option key={prov.code} value={prov.code}>
                          {prov.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-district"
                      className="block text-xs font-semibold text-[#1E3A5F] mb-1"
                    >
                      Quận / Huyện *
                    </label>
                    <select
                      id="checkout-district"
                      value={activeDistrict.code}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full h-10 px-2.5 text-xs font-medium border border-[#E5E5E5] bg-white focus:outline-none focus:border-[#00A63F]"
                    >
                      {activeProvince.districts.map((dist) => (
                        <option key={dist.code} value={dist.code}>
                          {dist.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-ward"
                      className="block text-xs font-semibold text-[#1E3A5F] mb-1"
                    >
                      Phường / Xã *
                    </label>
                    <select
                      id="checkout-ward"
                      value={activeWard.code}
                      onChange={(e) => setWardCode(e.target.value)}
                      className="w-full h-10 px-2.5 text-xs font-medium border border-[#E5E5E5] bg-white focus:outline-none focus:border-[#00A63F]"
                    >
                      {activeDistrict.wards.map((ward) => (
                        <option key={ward.code} value={ward.code}>
                          {ward.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-street"
                    className="block text-xs font-semibold text-[#1E3A5F] mb-1"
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
                    className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-note"
                    className="block text-xs font-semibold text-[#1E3A5F] mb-1"
                  >
                    Ghi chú đơn hàng
                  </label>
                  <textarea
                    id="checkout-note"
                    rows={2}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="Ghi chú thời gian giao hàng hoặc hướng dẫn chỉ đường..."
                    className="w-full p-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                </div>
              </div>

              {/* Payment Methods */}
              <div className="border border-[#E5E5E5] p-5 space-y-3">
                <h2 className="text-sm font-bold uppercase text-[#1E3A5F] border-b border-[#EDEDED] pb-2.5">
                  2. Phương thức thanh toán
                </h2>

                <label
                  className={`flex items-start gap-3 p-3.5 border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-[#00A63F] bg-[#00A63F]/5'
                      : 'border-[#E5E5E5]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-[#00A63F]"
                  />
                  <div className="text-sm">
                    <p className="font-bold text-[#1E3A5F]">
                      Thanh toán khi giao hàng (COD — Mặc định)
                    </p>
                    <p className="text-xs text-[#252A2B] mt-0.5">
                      Quý khách được đồng kiểm tra hàng trước khi thanh toán tiền mặt cho nhân viên giao hàng.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-3.5 border cursor-pointer transition-colors ${
                    paymentMethod === 'BANK_TRANSFER_VIETQR'
                      ? 'border-[#00A63F] bg-[#00A63F]/5'
                      : 'border-[#E5E5E5]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'BANK_TRANSFER_VIETQR'}
                    onChange={() => setPaymentMethod('BANK_TRANSFER_VIETQR')}
                    className="mt-1 accent-[#00A63F]"
                  />
                  <div className="text-sm">
                    <p className="font-bold text-[#1E3A5F]">
                      Chuyển khoản ngân hàng qua mã VietQR
                    </p>
                    <p className="text-xs text-[#252A2B] mt-0.5">
                      Hệ thống tự động tạo mã QR động chứa sẵn số tiền và mã đơn hàng PT2026xxxx ngay sau khi bấm hoàn tất.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Right 5 Cols: Order Summary + Coupon Engine + Submit */}
            <div className="lg:col-span-5 space-y-5">
              <div className="border border-[#E5E5E5] bg-[#F8F9FA] p-5 space-y-4">
                <h2 className="text-sm font-bold uppercase text-[#1E3A5F] border-b border-[#E5E5E5] pb-2.5">
                  Đơn hàng của bạn ({cart.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
                </h2>

                <div className="divide-y divide-[#E5E5E5] max-h-[280px] overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.variant_id} className="py-3 flex items-center gap-3">
                      <img
                        src={item.image_src}
                        alt={item.title}
                        className="w-12 h-12 object-contain bg-white border border-[#E5E5E5] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#252A2B] truncate">{item.title}</p>
                        <p className="text-[11px] text-[#939393]">
                          SL: {item.quantity} × {formatVND(item.price)}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#1E3A5F] tabular-nums">
                        {formatVND(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Coupon Box */}
                <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
                  <label
                    htmlFor="promo-code-input"
                    className="block text-xs font-bold text-[#1E3A5F]"
                  >
                    Mã giảm giá / Khuyến mãi
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="promo-code-input"
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value)}
                      placeholder="Nhập mã (VD: PHUCTHO304)"
                      className="flex-1 h-9 px-3 text-xs bg-white border border-[#E5E5E5] uppercase focus:outline-none focus:border-[#00A63F]"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyPromoCode()}
                      className="h-9 px-4 bg-[#1E3A5F] hover:bg-[#00A63F] text-white text-xs font-bold uppercase cursor-pointer whitespace-nowrap"
                    >
                      Áp dụng
                    </button>
                  </div>

                  {/* Quick Coupon Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {promotions
                      .filter((p) => p.is_active === 1 && p.code)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleApplyPromoCode(p.code!)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-dashed border-[#00A63F] text-[#00A63F] hover:bg-[#00A63F] hover:text-white transition-colors cursor-pointer"
                        >
                          <Tag className="w-3 h-3" />
                          <span>{p.code}</span>
                        </button>
                      ))}
                  </div>

                  {promoFeedback && (
                    <p className="text-xs font-bold text-[#00A63F]">{promoFeedback}</p>
                  )}
                  {promoError && <p className="text-xs font-bold text-[#F94C43]">{promoError}</p>}
                </div>

                {/* Price Breakdown */}
                <div className="pt-3 border-t border-[#E5E5E5] space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#252A2B]">Tạm tính:</span>
                    <span className="font-semibold text-[#1E3A5F]">
                      {formatVND(calcTotals.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#252A2B]">
                      Phí vận chuyển ({activeProvince.name}):
                    </span>
                    <span className="font-semibold text-[#1E3A5F]">
                      {calcTotals.shippingFee === 0
                        ? 'Miễn phí (0₫)'
                        : formatVND(calcTotals.shippingFee)}
                    </span>
                  </div>
                  {calcTotals.discountAmount > 0 && (
                    <div className="flex justify-between text-[#00A63F]">
                      <span>Giảm giá khuyến mãi:</span>
                      <span className="font-bold">-{formatVND(calcTotals.discountAmount)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#E5E5E5] flex justify-between items-baseline">
                    <span className="text-base font-bold uppercase text-[#1E3A5F]">
                      Tổng cộng:
                    </span>
                    <span
                      data-testid="checkout-total-price"
                      className="text-xl font-extrabold text-[#F94C43]"
                    >
                      {formatVND(calcTotals.totalPrice)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {submitting ? 'ĐANG XỬ LÝ ĐƠN HÀNG...' : 'HOÀN TẤT ĐẶT HÀNG'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
