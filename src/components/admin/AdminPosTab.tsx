import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  ScanBarcode,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  PauseCircle,
  Printer,
  CheckCircle2,
  Truck,
  User,
  QrCode,
  Banknote,
  Wallet,
  CreditCard,
  AlertTriangle,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  BankConfig,
  Customer,
  InventoryBatch,
  Order,
  PaymentMethod,
  PosCartItemPayload,
  PosHeldCart,
  Product,
  ShipmentCarrierCode,
  StoreSettings,
  Warehouse,
} from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';
import { PhucThoApi } from '../../services/api';

interface AdminPosTabProps {
  adminToken: string;
  settings: StoreSettings | null;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const CASH_HINTS = [50000, 100000, 200000, 500000];

export const AdminPosTab: React.FC<AdminPosTabProps> = ({
  adminToken,
  settings,
  onReload,
  onNotify,
}) => {
  const [loading, setLoading] = useState(true);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState<number>(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [heldCarts, setHeldCarts] = useState<PosHeldCart[]>([]);
  const [bankConfig, setBankConfig] = useState<BankConfig | null>(null);

  // Left catalog filters
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [expiringOnly, setExpiringOnly] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Center cart state
  const [activeHeldCartId, setActiveHeldCartId] = useState<number | null>(null);
  const [cartItems, setCartItems] = useState<PosCartItemPayload[]>([]);
  const [orderDiscount, setOrderDiscount] = useState('0');
  const [note, setNote] = useState('');

  // Right customer & payment state
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [cashReceived, setCashReceived] = useState('');
  const [splitPaidAmount, setSplitPaidAmount] = useState('');
  const [withShipment, setWithShipment] = useState(false);
  const [shipCarrier, setShipCarrier] = useState<ShipmentCarrierCode>('ghn');
  const [shipFee, setShipFee] = useState('30000');
  const [shipWeight, setShipWeight] = useState('500');
  const [shipAddress, setShipAddress] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await PhucThoApi.getPosBootstrap(adminToken);
      setWarehouses(res.warehouses);
      if (res.warehouses.length > 0) setWarehouseId(res.warehouses[0].id);
      setProducts(res.products);
      setBatches(res.batches);
      setCustomers(res.customers);
      setHeldCarts(res.held_carts);
      setBankConfig(res.bank_config);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải dữ liệu POS.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, onNotify]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (!loading) {
      searchRef.current?.focus();
    }
  }, [loading]);

  // Batches grouped by variant_id (already sorted FEFO from server)
  const batchesByVariant = useMemo(() => {
    const map = new Map<number, InventoryBatch[]>();
    for (const b of batches) {
      if (b.warehouse_id !== warehouseId) continue;
      const list = map.get(b.variant_id) || [];
      list.push(b);
      map.set(b.variant_id, list);
    }
    return map;
  }, [batches, warehouseId]);

  // Flattened sellable SKUs for fast barcode/keyword lookup
  const sellableSkus = useMemo(() => {
    return products.flatMap((p) =>
      p.variants.map((v) => {
        const vBatches = (batchesByVariant.get(v.id) || []).filter(
          (b) => (b.available_qty ?? 0) > 0 && (b.days_to_expiry === null || (b.days_to_expiry ?? 0) >= 0)
        );
        const available = vBatches.reduce((s, b) => s + (b.available_qty ?? 0), 0);
        const fefoBatch = vBatches[0] || null;
        return {
          product: p,
          variant: v,
          available,
          fefoBatch,
          vBatches,
          imageSrc: p.images[0]?.src || '',
        };
      })
    );
  }, [products, batchesByVariant]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.product_type) set.add(p.product_type);
    });
    return Array.from(set).sort();
  }, [products]);

  const filteredSkus = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sellableSkus.filter((entry) => {
      if (categoryFilter !== 'all' && entry.product.product_type !== categoryFilter) return false;
      if (expiringOnly) {
        const d = entry.fefoBatch?.days_to_expiry;
        if (d === null || d === undefined || d > 45) return false;
      }
      if (!q) return true;
      return (
        entry.variant.sku.toLowerCase().includes(q) ||
        (entry.variant.barcode || '').toLowerCase().includes(q) ||
        entry.product.title.toLowerCase().includes(q) ||
        entry.variant.title.toLowerCase().includes(q)
      );
    });
  }, [sellableSkus, query, categoryFilter, expiringOnly]);

  const addSkuToCart = useCallback(
    (entry: (typeof sellableSkus)[number]) => {
      if (entry.available <= 0) {
        onNotify(`SKU ${entry.variant.sku} đã hết tồn khả dụng hoặc hết hạn.`);
        return;
      }
      setCartItems((prev) => {
        const existing = prev.find((i) => i.variant_id === entry.variant.id);
        if (existing) {
          if (existing.quantity + 1 > entry.available) {
            onNotify(`Chỉ còn ${entry.available} sản phẩm khả dụng cho ${entry.variant.sku}.`);
            return prev;
          }
          return prev.map((i) =>
            i.variant_id === entry.variant.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [
          ...prev,
          {
            product_id: entry.product.id,
            variant_id: entry.variant.id,
            title: entry.product.title,
            variant_title: entry.variant.title,
            sku: entry.variant.sku,
            barcode: entry.variant.barcode || entry.variant.sku,
            unit_price: entry.variant.price,
            discount_amount: 0,
            quantity: 1,
            batch_id: entry.fefoBatch?.id ?? null,
            batch_code: entry.fefoBatch?.batch_code ?? null,
            expiry_date: entry.fefoBatch?.expiry_date ?? null,
            image_src: entry.imageSrc,
          },
        ];
      });
    },
    [onNotify]
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      const q = query.trim().toLowerCase();
      const exact =
        sellableSkus.find(
          (s) =>
            s.variant.sku.toLowerCase() === q || (s.variant.barcode || '').toLowerCase() === q
        ) || (filteredSkus.length === 1 ? filteredSkus[0] : null);
      if (exact) {
        addSkuToCart(exact);
        setQuery('');
      }
    }
  };

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const matchedCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers.slice(0, 6);
    return customers
      .filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [customers, customerSearch]);

  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, it) => sum + Math.max(0, it.unit_price * it.quantity - (it.discount_amount || 0)),
        0
      ),
    [cartItems]
  );
  const discountNum = Math.max(0, Number(orderDiscount) || 0);
  const shipFeeNum = withShipment ? Math.max(0, Number(shipFee) || 0) : 0;
  const grandTotal = Math.max(0, subtotal - discountNum + shipFeeNum);

  const cashReceivedNum = Math.max(0, Number(cashReceived) || 0);
  const cashChange = Math.max(0, cashReceivedNum - grandTotal);

  const effectivePaidAmount = useMemo(() => {
    if (paymentMethod === 'DEBT' || paymentMethod === 'COD') return 0;
    if (paymentMethod === 'SPLIT') {
      return Math.min(grandTotal, Math.max(0, Number(splitPaidAmount) || 0));
    }
    return grandTotal;
  }, [paymentMethod, grandTotal, splitPaidAmount]);

  const effectiveDebtAmount =
    paymentMethod === 'COD' ? 0 : Math.max(0, grandTotal - effectivePaidAmount);

  const handleHoldCart = useCallback(async () => {
    if (cartItems.length === 0) {
      onNotify('Chưa có sản phẩm nào trong giỏ để lưu tạm.');
      return;
    }
    try {
      const res = await PhucThoApi.savePosHeldCart(adminToken, {
        id: activeHeldCartId || undefined,
        customer_id: selectedCustomer?.id ?? null,
        customer_name: selectedCustomer?.full_name || walkInName || null,
        customer_phone: selectedCustomer?.phone || walkInPhone || null,
        items: cartItems,
        discount_amount: discountNum,
        note,
      });
      setCartItems([]);
      setActiveHeldCartId(null);
      setOrderDiscount('0');
      setNote('');
      onNotify(`Đã lưu tạm "${res.held_cart.cart_label}" (F2).`);
      await loadBootstrap();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể lưu tạm đơn POS.');
    }
  }, [
    cartItems,
    adminToken,
    activeHeldCartId,
    selectedCustomer,
    walkInName,
    walkInPhone,
    discountNum,
    note,
    onNotify,
    loadBootstrap,
  ]);

  const handleRestoreHeldCart = (hc: PosHeldCart) => {
    setActiveHeldCartId(hc.id);
    setCartItems(hc.items || []);
    setOrderDiscount(String(hc.discount_amount || 0));
    setNote(hc.note || '');
    setSelectedCustomerId(hc.customer_id || null);
    setWalkInName(hc.customer_name || '');
    setWalkInPhone(hc.customer_phone || '');
  };

  const handleDeleteHeldCart = async (id: number) => {
    try {
      await PhucThoApi.deletePosHeldCart(adminToken, id);
      if (activeHeldCartId === id) setActiveHeldCartId(null);
      setHeldCarts((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa đơn tạm.');
    }
  };

  const handleCheckout = useCallback(async () => {
    if (cartItems.length === 0) {
      onNotify('Giỏ hàng POS đang trống.');
      return;
    }
    if (effectiveDebtAmount > 0 && !selectedCustomer && !walkInPhone.trim()) {
      onNotify('Vui lòng chọn khách hàng hoặc nhập SĐT khách khi ghi công nợ.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await PhucThoApi.checkoutPos(adminToken, {
        warehouse_id: warehouseId,
        items: cartItems,
        customer_id: selectedCustomer?.id ?? null,
        customer_name: selectedCustomer?.full_name || walkInName.trim() || undefined,
        customer_phone: selectedCustomer?.phone || walkInPhone.trim() || undefined,
        discount_amount: discountNum,
        shipping_fee: shipFeeNum,
        payment_method: paymentMethod,
        paid_amount: effectivePaidAmount,
        note: note.trim() || undefined,
        held_cart_id: activeHeldCartId,
        shipping_address: withShipment ? shipAddress.trim() || undefined : undefined,
        create_shipment: withShipment
          ? {
              carrier: shipCarrier,
              weight_grams: Number(shipWeight) || 500,
              cod_amount: paymentMethod === 'COD' ? grandTotal : 0,
            }
          : undefined,
      });

      setReceiptOrder(res.order);
      setCartItems([]);
      setActiveHeldCartId(null);
      setOrderDiscount('0');
      setCashReceived('');
      setSplitPaidAmount('');
      setNote('');
      setWithShipment(false);
      onNotify(
        `Đã thanh toán đơn POS ${res.order.order_code} (${formatVND(res.order.total_price)})${
          res.shipment ? ` · Vận đơn ${res.shipment.tracking_code}` : ''
        }.`
      );
      await Promise.all([loadBootstrap(), onReload()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Thanh toán POS thất bại.');
    } finally {
      setSubmitting(false);
    }
  }, [
    cartItems,
    effectiveDebtAmount,
    selectedCustomer,
    walkInPhone,
    walkInName,
    adminToken,
    warehouseId,
    discountNum,
    shipFeeNum,
    paymentMethod,
    effectivePaidAmount,
    note,
    activeHeldCartId,
    withShipment,
    shipAddress,
    shipCarrier,
    shipWeight,
    grandTotal,
    onNotify,
    loadBootstrap,
    onReload,
  ]);

  // Keyboard shortcuts: F2 Hold Cart, F9 Checkout
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        handleHoldCart();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (!submitting && cartItems.length > 0) handleCheckout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHoldCart, handleCheckout, submitting, cartItems.length]);

  return (
    <div className="space-y-3">
      {/* Top POS Bar: Warehouse, Held Carts & Shortcuts */}
      <div className="bg-white border border-[#E5E2DC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D4A3E] uppercase">
            <ShoppingBag className="w-4 h-4 text-[#B8863B]" />
            <span>POS Bán Hàng Tại Quầy (FEFO)</span>
          </div>
          <select
            value={warehouseId}
            onChange={(e) => setWarehouseId(Number(e.target.value))}
            className="h-8 px-2.5 text-xs border border-[#D8D3C8] bg-[#FAF7F2] font-semibold"
          >
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} — {w.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadBootstrap}
            className="inline-flex items-center gap-1 h-8 px-2.5 border border-[#D8D3C8] text-xs font-semibold hover:bg-[#FAF7F2] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới tồn</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {heldCarts.map((hc) => (
            <div
              key={hc.id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 border ${
                activeHeldCartId === hc.id
                  ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                  : 'bg-[#FAF7F2] text-[#2C2A26] border-[#D8D3C8]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleRestoreHeldCart(hc)}
                className="font-semibold cursor-pointer"
              >
                {hc.cart_label} ({hc.items?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => handleDeleteHeldCart(hc.id)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                title="Xóa đơn tạm"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          <span className="text-[#78716C] hidden xl:inline">
            Phím tắt: <strong>F2</strong> Lưu tạm · <strong>F9</strong> Thanh toán
          </span>
        </div>
      </div>

      {/* 3-Column POS Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        {/* LEFT COLUMN (5 cols): Barcode Search & Product Grid */}
        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] p-3 space-y-3">
          <div className="relative">
            <ScanBarcode className="w-4 h-4 text-[#2D4A3E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Quét mã vạch / nhập SKU hoặc tên sản phẩm (Enter để thêm)..."
              className="w-full h-10 pl-9 pr-3 text-xs border-2 border-[#2D4A3E] focus:outline-none bg-[#FAF7F2]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 px-2 border border-[#D8D3C8] bg-white"
            >
              <option value="all">Tất cả nhóm hàng ({sellableSkus.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 px-2.5 h-8 border border-[#FDE68A] bg-[#FEF3C7]/60 text-[#92400E] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={expiringOnly}
                onChange={(e) => setExpiringOnly(e.target.checked)}
                className="accent-[#B45309]"
              />
              <span>Lô cận hạn (&le;45 ngày)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredSkus.slice(0, 60).map((entry) => {
              const soon =
                entry.fefoBatch?.days_to_expiry !== null &&
                entry.fefoBatch?.days_to_expiry !== undefined &&
                entry.fefoBatch.days_to_expiry <= 30;
              return (
                <button
                  key={entry.variant.id}
                  type="button"
                  disabled={entry.available <= 0}
                  onClick={() => addSkuToCart(entry)}
                  className="text-left p-2.5 border border-[#E5E2DC] hover:border-[#2D4A3E] hover:bg-[#FAF7F2] transition-colors flex gap-2.5 cursor-pointer disabled:opacity-45"
                >
                  {entry.imageSrc && (
                    <img
                      src={entry.imageSrc}
                      alt={entry.product.title}
                      className="w-12 h-12 object-cover border border-[#E5E2DC] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-bold text-[#2C2A26] line-clamp-2 leading-tight">
                      {entry.product.title}
                    </p>
                    <p className="text-[10px] font-mono text-[#78716C] truncate">
                      {entry.variant.sku}
                      {entry.variant.title !== 'Default Title' ? ` · ${entry.variant.title}` : ''}
                    </p>
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-xs font-extrabold text-[#2D4A3E] tabular-nums">
                        {formatVND(entry.variant.price)}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 tabular-nums ${
                          entry.available <= 5
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : 'bg-[#EAF3EE] text-[#2D4A3E]'
                        }`}
                      >
                        Tồn: {entry.available}
                      </span>
                    </div>
                    {entry.fefoBatch && (
                      <p
                        className={`text-[10px] font-mono ${
                          soon ? 'text-[#C2410C] font-bold' : 'text-[#6B665F]'
                        }`}
                      >
                        FEFO: {entry.fefoBatch.batch_code}
                        {entry.fefoBatch.expiry_date ? ` · HSD ${entry.fefoBatch.expiry_date}` : ''}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
            {filteredSkus.length === 0 && (
              <div className="col-span-2 py-10 text-center text-xs text-[#78716C]">
                Không tìm thấy sản phẩm phù hợp.
              </div>
            )}
          </div>
        </div>

        {/* CENTER COLUMN (4 cols): Active POS Cart & FEFO Batch Assignment */}
        <div className="lg:col-span-4 bg-white border border-[#E5E2DC] p-3 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
            <h3 className="text-xs font-extrabold uppercase text-[#2D4A3E]">
              Giỏ hàng tại quầy ({cartItems.reduce((s, i) => s + i.quantity, 0)} SP)
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleHoldCart}
                disabled={cartItems.length === 0}
                className="inline-flex items-center gap-1 px-2 py-1 border border-[#B8863B] text-[#92400E] hover:bg-[#FEF3C7] text-[11px] font-bold cursor-pointer disabled:opacity-40"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>Lưu tạm (F2)</span>
              </button>
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCartItems([]);
                    setActiveHeldCartId(null);
                  }}
                  className="px-2 py-1 text-[11px] text-[#991B1B] hover:bg-[#FEE2E2] font-semibold cursor-pointer"
                >
                  Xóa hết
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-[#F0ECE4] max-h-[470px] overflow-y-auto">
            {cartItems.map((item) => {
              const skuMeta = sellableSkus.find((s) => s.variant.id === item.variant_id);
              const vBatches = skuMeta?.vBatches || [];
              return (
                <div key={item.variant_id} className="py-2.5 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#2C2A26] leading-snug">{item.title}</p>
                      <p className="text-[10px] font-mono text-[#78716C]">
                        {item.sku} · {formatVND(item.unit_price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCartItems((prev) => prev.filter((x) => x.variant_id !== item.variant_id))
                      }
                      className="text-[#991B1B] p-1 hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* FEFO Batch Selector */}
                  {vBatches.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className="text-[#6B665F] shrink-0">Lô FEFO:</span>
                      <select
                        value={item.batch_id || ''}
                        onChange={(e) => {
                          const bId = Number(e.target.value) || null;
                          const matched = vBatches.find((b) => b.id === bId);
                          setCartItems((prev) =>
                            prev.map((x) =>
                              x.variant_id === item.variant_id
                                ? {
                                    ...x,
                                    batch_id: bId,
                                    batch_code: matched?.batch_code || null,
                                    expiry_date: matched?.expiry_date || null,
                                  }
                                : x
                            )
                          );
                        }}
                        className="flex-1 h-6 px-1.5 border border-[#D8D3C8] bg-[#FAF7F2] font-mono text-[10px]"
                      >
                        {vBatches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.batch_code} (HSD {b.expiry_date || 'N/A'} · Còn {b.available_qty})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="inline-flex items-center border border-[#D8D3C8]">
                      <button
                        type="button"
                        onClick={() =>
                          setCartItems((prev) =>
                            prev
                              .map((x) =>
                                x.variant_id === item.variant_id
                                  ? { ...x, quantity: x.quantity - 1 }
                                  : x
                              )
                              .filter((x) => x.quantity > 0)
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const maxAvail = skuMeta?.available || 999;
                          if (item.quantity + 1 > maxAvail) {
                            onNotify(`Không đủ tồn kho khả dụng (tối đa ${maxAvail}).`);
                            return;
                          }
                          setCartItems((prev) =>
                            prev.map((x) =>
                              x.variant_id === item.variant_id
                                ? { ...x, quantity: x.quantity + 1 }
                                : x
                            )
                          );
                        }}
                        className="w-7 h-7 flex items-center justify-center hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={item.discount_amount || 0}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setCartItems((prev) =>
                            prev.map((x) =>
                              x.variant_id === item.variant_id ? { ...x, discount_amount: val } : x
                            )
                          );
                        }}
                        title="Giảm giá dòng (₫)"
                        placeholder="Giảm ₫"
                        className="w-20 h-7 px-1.5 text-right border border-[#D8D3C8] text-[11px] tabular-nums"
                      />
                      <span className="font-extrabold text-[#2D4A3E] tabular-nums min-w-[78px] text-right">
                        {formatVND(
                          Math.max(0, item.unit_price * item.quantity - (item.discount_amount || 0))
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {cartItems.length === 0 && (
              <div className="py-14 text-center text-xs text-[#78716C] space-y-1">
                <ShoppingBag className="w-7 h-7 mx-auto opacity-30" />
                <p>Quét mã vạch hoặc bấm chọn sản phẩm bên trái</p>
              </div>
            )}
          </div>

          <div className="border-t border-[#E5E2DC] pt-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#57534E]">Giảm giá toàn đơn (₫)</span>
              <input
                type="number"
                min={0}
                value={orderDiscount}
                onChange={(e) => setOrderDiscount(e.target.value)}
                className="w-28 h-8 px-2 text-right border border-[#D8D3C8] tabular-nums"
              />
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú đơn hàng / dặn dò đóng gói..."
              className="w-full h-8 px-2.5 border border-[#D8D3C8] text-xs"
            />
          </div>
        </div>

        {/* RIGHT COLUMN (3 cols): Customer, Payment & Checkout */}
        <div className="lg:col-span-3 bg-white border border-[#E5E2DC] p-3 space-y-3 text-xs">
          {/* Customer Picker */}
          <div className="space-y-2 border-b border-[#E5E2DC] pb-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold uppercase text-[#2D4A3E] inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> Khách hàng
              </span>
              {selectedCustomer && (
                <button
                  type="button"
                  onClick={() => setSelectedCustomerId(null)}
                  className="text-[11px] text-[#991B1B] hover:underline cursor-pointer"
                >
                  Đổi khách
                </button>
              )}
            </div>

            {selectedCustomer ? (
              <div className="bg-[#FAF7F2] border border-[#D8D3C8] p-2.5 space-y-0.5">
                <p className="font-bold text-[#2C2A26]">{selectedCustomer.full_name}</p>
                <p className="text-[11px] text-[#57534E]">
                  {selectedCustomer.phone || selectedCustomer.email} · Nhóm:{' '}
                  <strong className="uppercase">{selectedCustomer.customer_group || 'retail'}</strong>
                </p>
                <p className="text-[11px] font-bold text-[#C2410C] tabular-nums">
                  Công nợ hiện tại: {formatVND(selectedCustomer.debt_balance || 0)}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Tìm khách theo SĐT / Tên..."
                    className="w-full h-8 pl-8 pr-2 border border-[#D8D3C8]"
                  />
                </div>
                {customerSearch.trim() && matchedCustomers.length > 0 && (
                  <div className="border border-[#E5E2DC] divide-y divide-[#F0ECE4] max-h-32 overflow-y-auto">
                    {matchedCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCustomerId(c.id);
                          setCustomerSearch('');
                        }}
                        className="w-full text-left px-2.5 py-1.5 hover:bg-[#FAF7F2] flex justify-between cursor-pointer"
                      >
                        <span className="font-semibold truncate">{c.full_name}</span>
                        <span className="text-[10px] text-[#6B665F]">{c.phone}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    placeholder="Khách lẻ (Tên)"
                    className="h-8 px-2 border border-[#D8D3C8]"
                  />
                  <input
                    type="text"
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    placeholder="SĐT khách"
                    className="h-8 px-2 border border-[#D8D3C8]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="space-y-2 border-b border-[#E5E2DC] pb-3">
            <p className="font-extrabold uppercase text-[#2D4A3E]">Phương thức thanh toán</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { key: 'CASH' as PaymentMethod, label: 'Tiền mặt', icon: Banknote },
                { key: 'BANK_TRANSFER_VIETQR' as PaymentMethod, label: 'VietQR BIDV', icon: QrCode },
                { key: 'DEBT' as PaymentMethod, label: 'Ghi công nợ', icon: Wallet },
                { key: 'SPLIT' as PaymentMethod, label: 'Kết hợp', icon: CreditCard },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setPaymentMethod(m.key)}
                    className={`flex items-center gap-1.5 px-2.5 py-2 border font-bold cursor-pointer ${
                      active
                        ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                        : 'bg-[#FAF7F2] text-[#2C2A26] border-[#D8D3C8]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'CASH' && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-[11px] text-[#57534E]">Tiền khách đưa (₫)</label>
                <input
                  type="number"
                  min={0}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={String(grandTotal)}
                  className="w-full h-8 px-2.5 border border-[#D8D3C8] tabular-nums font-bold"
                />
                <div className="grid grid-cols-4 gap-1">
                  {CASH_HINTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashReceived(String(amt))}
                      className="py-1 text-[10px] font-bold bg-[#FAF7F2] border border-[#D8D3C8] hover:border-[#2D4A3E] cursor-pointer"
                    >
                      {amt / 1000}k
                    </button>
                  ))}
                </div>
                {cashReceivedNum > 0 && (
                  <div className="flex justify-between text-[11px] font-bold text-[#2D4A3E]">
                    <span>Tiền thối lại:</span>
                    <span className="tabular-nums">{formatVND(cashChange)}</span>
                  </div>
                )}
              </div>
            )}

            {paymentMethod === 'SPLIT' && (
              <div className="space-y-1 pt-1">
                <label className="block text-[11px] text-[#57534E]">
                  Số tiền trả trước (Phần còn lại ghi công nợ)
                </label>
                <input
                  type="number"
                  min={0}
                  max={grandTotal}
                  value={splitPaidAmount}
                  onChange={(e) => setSplitPaidAmount(e.target.value)}
                  className="w-full h-8 px-2.5 border border-[#D8D3C8] tabular-nums font-bold"
                />
                <p className="text-[11px] text-[#C2410C] font-semibold tabular-nums">
                  Ghi công nợ: {formatVND(effectiveDebtAmount)}
                </p>
              </div>
            )}

            {paymentMethod === 'BANK_TRANSFER_VIETQR' && bankConfig && grandTotal > 0 && (
              <div className="bg-[#FAF7F2] border border-[#D8D3C8] p-2 text-center space-y-1">
                <p className="text-[10px] font-bold text-[#2D4A3E]">
                  {bankConfig.bank_name} · STK {bankConfig.account_no}
                </p>
                <img
                  src={`https://img.vietqr.io/image/${bankConfig.bank_bin}-${bankConfig.account_no}-compact2.png?amount=${grandTotal}&addInfo=${encodeURIComponent('POS PHUC THO')}&accountName=${encodeURIComponent(bankConfig.account_name)}`}
                  alt="VietQR BIDV Phúc Thọ"
                  className="w-36 h-36 mx-auto border border-[#E5E2DC] bg-white object-contain"
                />
              </div>
            )}
          </div>

          {/* Optional Create Shipment right from POS */}
          <div className="space-y-2 border-b border-[#E5E2DC] pb-3">
            <label className="flex items-center gap-2 font-bold text-[#2D4A3E] cursor-pointer">
              <input
                type="checkbox"
                checked={withShipment}
                onChange={(e) => setWithShipment(e.target.checked)}
                className="accent-[#2D4A3E]"
              />
              <Truck className="w-3.5 h-3.5" />
              <span>Tạo vận đơn giao hàng ngay</span>
            </label>
            {withShipment && (
              <div className="space-y-1.5 bg-[#FAF7F2] p-2 border border-[#E5E2DC]">
                <select
                  value={shipCarrier}
                  onChange={(e) => setShipCarrier(e.target.value as ShipmentCarrierCode)}
                  className="w-full h-8 px-2 border border-[#D8D3C8] bg-white"
                >
                  <option value="ghn">Giao Hàng Nhanh (GHN)</option>
                  <option value="ghtk">Giao Hàng Tiết Kiệm (GHTK)</option>
                  <option value="viettel_post">Viettel Post</option>
                  <option value="vnpost">VNPost</option>
                  <option value="self_delivery">Cửa hàng tự giao</option>
                </select>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    value={shipWeight}
                    onChange={(e) => setShipWeight(e.target.value)}
                    placeholder="Khối lượng (g)"
                    className="h-8 px-2 border border-[#D8D3C8]"
                  />
                  <input
                    type="number"
                    value={shipFee}
                    onChange={(e) => setShipFee(e.target.value)}
                    placeholder="Phí ship (₫)"
                    className="h-8 px-2 border border-[#D8D3C8]"
                  />
                </div>
                <input
                  type="text"
                  value={shipAddress}
                  onChange={(e) => setShipAddress(e.target.value)}
                  placeholder="Địa chỉ giao hàng..."
                  className="w-full h-8 px-2 border border-[#D8D3C8]"
                />
              </div>
            )}
          </div>

          {/* Summary & Checkout CTA */}
          <div className="space-y-1.5 tabular-nums">
            <div className="flex justify-between text-[#57534E]">
              <span>Tạm tính:</span>
              <span>{formatVND(subtotal)}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-[#2D4A3E]">
                <span>Giảm giá:</span>
                <span>-{formatVND(discountNum)}</span>
              </div>
            )}
            {shipFeeNum > 0 && (
              <div className="flex justify-between text-[#57534E]">
                <span>Phí giao hàng:</span>
                <span>{formatVND(shipFeeNum)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-[#2C2A26] pt-1 border-t border-[#E5E2DC]">
              <span>TỔNG CỘNG:</span>
              <span className="text-[#2D4A3E]">{formatVND(grandTotal)}</span>
            </div>
            {effectiveDebtAmount > 0 && (
              <div className="flex items-center gap-1 text-[11px] text-[#C2410C] font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Sẽ ghi công nợ: {formatVND(effectiveDebtAmount)}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={submitting || cartItems.length === 0}
            onClick={handleCheckout}
            className="w-full h-11 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {submitting
                ? 'Đang xuất kho FEFO...'
                : withShipment
                  ? 'Thanh toán & Tạo vận đơn (F9)'
                  : 'Thanh toán & In hóa đơn (F9)'}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Printable POS Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
          <div className="bg-white border border-[#D8D3C8] w-full max-w-md p-5 print:border-none print:max-w-none">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E2DC] print:hidden">
              <span className="text-xs font-extrabold uppercase text-[#2D4A3E]">
                Hóa đơn bán lẻ POS — {receiptOrder.order_code}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2D4A3E] text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In hóa đơn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptOrder(null)}
                  className="p-1 text-[#57534E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-xs space-y-2.5 text-[#1F2937]">
              <div className="text-center border-b border-dashed border-[#9CA3AF] pb-2">
                <h2 className="text-sm font-extrabold uppercase text-[#2D4A3E]">
                  {settings?.brand_name || 'Thực Dưỡng Hiện Đại Phúc Thọ'}
                </h2>
                <p className="text-[11px]">{settings?.address || 'Ấp 1, Xã Bình Hưng, TP.HCM'}</p>
                <p className="text-[11px]">Hotline/Zalo: {settings?.hotlines || '0767.518.592 - 0858.816.070'}</p>
              </div>

              <div className="flex justify-between text-[11px]">
                <span>Mã HĐ: <strong className="font-mono">{receiptOrder.order_code}</strong></span>
                <span>{new Date(receiptOrder.created_at).toLocaleString('vi-VN')}</span>
              </div>
              <p className="text-[11px]">
                Khách hàng: <strong>{receiptOrder.customer_name}</strong>{' '}
                {receiptOrder.customer_phone ? `(${receiptOrder.customer_phone})` : ''}
              </p>

              <table className="w-full border-t border-b border-dashed border-[#9CA3AF] text-[11px]">
                <thead>
                  <tr className="text-left">
                    <th className="py-1">Sản phẩm</th>
                    <th className="py-1 text-center">SL</th>
                    <th className="py-1 text-right">T.Tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {receiptOrder.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-1 pr-2">{it.title_snapshot}</td>
                      <td className="py-1 text-center tabular-nums">{it.quantity}</td>
                      <td className="py-1 text-right tabular-nums">
                        {formatVND(it.unit_price * it.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-0.5 text-right tabular-nums">
                <p>Tạm tính: {formatVND(receiptOrder.subtotal_price)}</p>
                {receiptOrder.discount_amount > 0 && (
                  <p>Giảm giá: -{formatVND(receiptOrder.discount_amount)}</p>
                )}
                <p className="text-sm font-extrabold text-[#2D4A3E]">
                  Tổng cộng: {formatVND(receiptOrder.total_price)}
                </p>
                <p className="text-[11px]">
                  Đã thanh toán: {formatVND(receiptOrder.paid_amount ?? receiptOrder.total_price)} ·
                  Công nợ: {formatVND(receiptOrder.debt_amount ?? 0)}
                </p>
              </div>

              <p className="text-center text-[11px] pt-2 border-t border-dashed border-[#9CA3AF]">
                Ăn Lành · Hưởng Phúc · Sống Thọ — Cảm ơn Quý khách!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
