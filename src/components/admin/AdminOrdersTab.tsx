import React, { useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Printer,
  RotateCcw,
  Save,
  X,
  CheckCircle2,
  Truck,
  Gift,
} from 'lucide-react';
import type { Order, StoreSettings } from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';
import { parseOrderRewardsSnapshot } from '../../utils/cartRewards';
import { PhucThoApi } from '../../services/api';
import { AdminShippingCodPanels } from './AdminShippingCodPanels';
import { formatShippingAddress } from '../../utils/address/shippingAddress';

interface AdminOrdersTabProps {
  adminToken: string;
  orders: Order[];
  settings: StoreSettings | null;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const FINANCIAL_LABELS: Record<string, string> = {
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
  cancelled: 'Đã hủy',
};

const FULFILLMENT_LABELS: Record<string, string> = {
  unfulfilled: 'Chờ xác nhận',
  packing: 'Đang đóng gói',
  shipping: 'Đang giao hàng',
  delivered: 'Giao thành công',
  returned: 'Hoàn trả hàng',
};

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  adminToken,
  orders,
  settings,
  onReload,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'orders' | 'shipments' | 'cod'>('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<
    Record<
      number,
      {
        financial_status: string;
        fulfillment_status: string;
        shipping_carrier: string;
        tracking_code: string;
        admin_note: string;
      }
    >
  >({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter === 'pending' && o.fulfillment_status !== 'unfulfilled') return false;
      if (statusFilter === 'packing' && o.fulfillment_status !== 'packing') return false;
      if (statusFilter === 'shipping' && o.fulfillment_status !== 'shipping') return false;
      if (statusFilter === 'delivered' && o.fulfillment_status !== 'delivered') return false;
      if (
        statusFilter === 'cancelled' &&
        o.financial_status !== 'cancelled' &&
        o.fulfillment_status !== 'returned'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        (o.tracking_code || '').toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const getDraft = (o: Order) =>
    drafts[o.id] || {
      financial_status: o.financial_status,
      fulfillment_status: o.fulfillment_status,
      shipping_carrier: o.shipping_carrier || '',
      tracking_code: o.tracking_code || '',
      admin_note: o.admin_note || '',
    };

  const setDraftField = (o: Order, field: string, value: string) => {
    const current = getDraft(o);
    setDrafts((prev) => ({
      ...prev,
      [o.id]: { ...current, [field]: value },
    }));
  };

  const handleSaveOrder = async (o: Order) => {
    const draft = getDraft(o);
    setSavingId(o.id);
    try {
      const res = await PhucThoApi.updateAdminOrder(adminToken, o.id, {
        financial_status: draft.financial_status,
        fulfillment_status: draft.fulfillment_status,
        shipping_carrier: draft.shipping_carrier || null,
        tracking_code: draft.tracking_code || null,
        admin_note: draft.admin_note || null,
      });
      const restockMsg =
        res.auto_restocked_units && res.auto_restocked_units > 0
          ? ` Tự động hoàn kho +${res.auto_restocked_units} sản phẩm.`
          : '';
      onNotify(`Đã cập nhật đơn ${o.order_code}.${restockMsg}`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật đơn hàng.');
    } finally {
      setSavingId(null);
    }
  };

  const handleManualRestock = async (o: Order) => {
    setSavingId(o.id);
    try {
      const res = await PhucThoApi.restockAdminOrder(adminToken, o.id);
      onNotify(`Đã hoàn kho +${res.restocked_units} sản phẩm cho đơn ${o.order_code}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể hoàn kho đơn này.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-tabs: Orders | Shipments | COD Reconciliation */}
      <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('orders')}
          className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'orders'
              ? 'bg-[#2D4A3E] text-white'
              : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
          }`}
        >
          Đơn hàng Web &amp; POS ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('shipments')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'shipments'
              ? 'bg-[#2D4A3E] text-white'
              : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>Vận đơn (Shipments)</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('cod')}
          className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'cod'
              ? 'bg-[#2D4A3E] text-white'
              : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
          }`}
        >
          Đối soát COD
        </button>
      </div>

      {subTab !== 'orders' ? (
        <AdminShippingCodPanels
          adminToken={adminToken}
          activePanel={subTab}
          orders={orders}
          onReloadOrders={onReload}
          onNotify={onNotify}
        />
      ) : (
        <>
      {/* Filters */}
      <div className="bg-white border border-[#E5E2DC] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên khách, SĐT, mã vận đơn..."
            className="w-full h-9 pl-9 pr-3 text-xs border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: `Tất cả (${orders.length})` },
            { key: 'pending', label: 'Chờ xác nhận' },
            { key: 'packing', label: 'Đang đóng gói' },
            { key: 'shipping', label: 'Đang giao' },
            { key: 'delivered', label: 'Hoàn tất' },
            { key: 'cancelled', label: 'Hủy / Hoàn trả' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                statusFilter === f.key
                  ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                  : 'bg-white text-[#57534E] border-[#D8D3C8] hover:bg-[#FAF7F2]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
              <th className="py-2.5 px-4 font-bold">Mã đơn / Ngày</th>
              <th className="py-2.5 px-3 font-bold">Khách hàng</th>
              <th className="py-2.5 px-3 font-bold text-right">Tổng tiền</th>
              <th className="py-2.5 px-3 font-bold">Thanh toán</th>
              <th className="py-2.5 px-3 font-bold">Giao vận</th>
              <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4] text-xs">
            {filteredOrders.map((o) => {
              const isOpen = expandedId === o.id;
              const draft = getDraft(o);
              return (
                <React.Fragment key={o.id}>
                  <tr className="hover:bg-[#FAF7F2]/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#2D4A3E] font-mono">{o.order_code}</p>
                      <p className="text-[11px] text-[#78716C]">
                        {new Date(o.created_at).toLocaleString('vi-VN')}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-[#2C2A26]">{o.customer_name}</p>
                      <p className="text-[11px] text-[#6B665F]">{o.customer_phone}</p>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      <p className="font-bold text-[#2C2A26]">{formatVND(o.total_price)}</p>
                      <p className="text-[10px] text-[#78716C]">{o.payment_method}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                          o.financial_status === 'paid'
                            ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                            : o.financial_status === 'cancelled'
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {FINANCIAL_LABELS[o.financial_status] || o.financial_status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase bg-[#F3F4F6] text-[#374151]">
                        {FULFILLMENT_LABELS[o.fulfillment_status] || o.fulfillment_status}
                      </span>
                      {o.restocked_at && (
                        <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-[#DBEAFE] text-[#1E40AF]">
                          Đã hoàn kho
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setPrintOrder(o)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#2C2A26] font-semibold mr-1.5 cursor-pointer"
                        title="In phiếu giao hàng A5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>In phiếu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : o.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF7F2] border border-[#D8D3C8] text-[#2D4A3E] font-semibold cursor-pointer"
                      >
                        <span>{isOpen ? 'Thu gọn' : 'Xử lý'}</span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>

                  {isOpen && (
                    <tr className="bg-[#FAF7F2]/80">
                      <td colSpan={6} className="p-4 border-t border-[#E5E2DC]">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                          {/* Left: Items & Address */}
                          <div className="lg:col-span-2 bg-white border border-[#E5E2DC] p-3.5 space-y-3">
                            <div>
                              <p className="text-[11px] font-bold uppercase text-[#2D4A3E] mb-1">
                                Địa chỉ giao hàng
                              </p>
                              {o.shipping_address ? (
                                <>
                                  <p className="text-xs text-[#2C2A26]">
                                    {formatShippingAddress(o.shipping_address).primary}
                                  </p>
                                  {formatShippingAddress(o.shipping_address).legacyHint && (
                                    <p className="text-xs text-[#1E40AF] bg-[#DBEAFE]/60 px-2.5 py-1.5 mt-1.5">
                                      {formatShippingAddress(o.shipping_address).legacyHint}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <p className="text-xs text-[#78716C]">{o.shipping_address_json}</p>
                              )}
                              {o.customer_note && (
                                <p className="text-xs text-[#92400E] bg-[#FEF3C7]/60 px-2.5 py-1.5 mt-2">
                                  Ghi chú khách: {o.customer_note}
                                </p>
                              )}
                            </div>

                            <div>
                              <p className="text-[11px] font-bold uppercase text-[#2D4A3E] mb-1.5">
                                Chi tiết sản phẩm ({o.items.length} dòng)
                              </p>
                              <div className="divide-y divide-[#F0ECE4] border border-[#F0ECE4]">
                                {o.items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div>
                                      <p className="font-semibold text-[#2C2A26]">
                                        {item.title_snapshot}{' '}
                                        {item.is_gift === 1 && (
                                          <span className="text-[10px] font-bold text-[#B8863B]">
                                            [QUÀ TẶNG]
                                          </span>
                                        )}
                                      </p>
                                      <p className="text-[11px] text-[#78716C]">
                                        Phân loại: {item.variant_title_snapshot} × {item.quantity}
                                      </p>
                                    </div>
                                    <span className="font-bold text-[#2D4A3E] tabular-nums">
                                      {formatVND(item.unit_price * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="mt-2 text-right text-xs space-y-0.5 tabular-nums text-[#57534E]">
                                <p>Tạm tính: {formatVND(o.subtotal_price)}</p>
                                <p>Phí giao hàng: {formatVND(o.shipping_fee)}</p>
                                {o.discount_amount > 0 && (
                                  <p className="text-[#2D4A3E]">
                                    Giảm giá ({o.promo_code}): -{formatVND(o.discount_amount)}
                                  </p>
                                )}
                                <p className="text-sm font-extrabold text-[#2C2A26]">
                                  Tổng thu: {formatVND(o.total_price)}
                                </p>
                              </div>
                              {(() => {
                                const unlockedRewards = parseOrderRewardsSnapshot(o.rewards_json);
                                if (unlockedRewards.length === 0) return null;
                                return (
                                  <div className="mt-3 p-2.5 bg-[#EAF3EE] border border-[#1E4D3B]/25 space-y-1">
                                    <p className="text-[11px] font-bold uppercase text-[#1E4D3B] flex items-center gap-1.5">
                                      <Gift className="w-3.5 h-3.5" />
                                      <span>Ưu đãi / Quà tặng mở khóa theo thang đơn hàng (Nhớ đóng kèm)</span>
                                    </p>
                                    <ul className="list-disc pl-5 text-xs text-[#1E4D3B] space-y-0.5">
                                      {unlockedRewards.map((rw, idx) => (
                                        <li key={rw.id || idx} className="font-semibold">
                                          {rw.label}
                                          {rw.type === 'discount_amount' && rw.discount_amount
                                            ? ` (-${formatVND(rw.discount_amount)})`
                                            : ''}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          {/* Right: OMS Status Update */}
                          <div className="bg-white border border-[#E5E2DC] p-3.5 space-y-3">
                            <p className="text-[11px] font-bold uppercase text-[#2D4A3E]">
                              Cập nhật xử lý đơn hàng
                            </p>
                            <div>
                              <label className="block text-[11px] text-[#57534E] mb-1">
                                Trạng thái thanh toán
                              </label>
                              <select
                                value={draft.financial_status}
                                onChange={(e) => setDraftField(o, 'financial_status', e.target.value)}
                                className="w-full h-8 px-2 text-xs border border-[#D8D3C8] bg-white"
                              >
                                <option value="pending">Chờ thanh toán</option>
                                <option value="paid">Đã thanh toán</option>
                                <option value="refunded">Đã hoàn tiền</option>
                                <option value="cancelled">Đã hủy (Tự hoàn kho)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#57534E] mb-1">
                                Trạng thái giao vận
                              </label>
                              <select
                                value={draft.fulfillment_status}
                                onChange={(e) => setDraftField(o, 'fulfillment_status', e.target.value)}
                                className="w-full h-8 px-2 text-xs border border-[#D8D3C8] bg-white"
                              >
                                <option value="unfulfilled">Chờ xác nhận</option>
                                <option value="packing">Đang đóng gói</option>
                                <option value="shipping">Đang giao hàng</option>
                                <option value="delivered">Giao thành công</option>
                                <option value="returned">Hoàn trả hàng (Tự hoàn kho)</option>
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] text-[#57534E] mb-1">
                                  Đơn vị vận chuyển
                                </label>
                                <select
                                  value={draft.shipping_carrier}
                                  onChange={(e) =>
                                    setDraftField(o, 'shipping_carrier', e.target.value)
                                  }
                                  className="w-full h-8 px-2 text-xs border border-[#D8D3C8] bg-white"
                                >
                                  <option value="">-- Chọn --</option>
                                  <option value="GHTK">GHTK</option>
                                  <option value="GHN">GHN</option>
                                  <option value="VIETTEL_POST">ViettelPost</option>
                                  <option value="AHAMOVE">Ahamove Nội Thành</option>
                                  <option value="SELF_DELIVERY">Cửa hàng tự giao</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#57534E] mb-1">
                                  Mã vận đơn
                                </label>
                                <input
                                  type="text"
                                  value={draft.tracking_code}
                                  onChange={(e) => setDraftField(o, 'tracking_code', e.target.value)}
                                  placeholder="VD: GHTK12345"
                                  className="w-full h-8 px-2 text-xs border border-[#D8D3C8]"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#57534E] mb-1">
                                Ghi chú nội bộ
                              </label>
                              <textarea
                                rows={2}
                                value={draft.admin_note}
                                onChange={(e) => setDraftField(o, 'admin_note', e.target.value)}
                                className="w-full p-2 text-xs border border-[#D8D3C8]"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2 pt-1">
                              <button
                                type="button"
                                disabled={savingId === o.id}
                                onClick={() => handleSaveOrder(o)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{savingId === o.id ? 'Đang lưu...' : 'Lưu cập nhật'}</span>
                              </button>
                              {!o.restocked_at && (
                                <button
                                  type="button"
                                  disabled={savingId === o.id}
                                  onClick={() => handleManualRestock(o)}
                                  className="inline-flex items-center gap-1 px-3 h-9 border border-[#B8863B] text-[#92400E] hover:bg-[#FEF3C7] text-xs font-semibold cursor-pointer"
                                  title="Hoàn trả số lượng tồn kho của đơn hàng này"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Hoàn kho</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-[#78716C]">
                  Chưa có đơn hàng nào khớp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
        </>
      )}

      {/* Printable A5 Delivery Slip Modal (uses window.print()) */}
      {printOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
          <div className="bg-white border border-[#D8D3C8] w-full max-w-xl p-6 print:border-none print:max-w-none print:p-0">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E2DC] print:hidden">
              <div className="flex items-center gap-2 text-[#2D4A3E] font-bold text-sm">
                <Truck className="w-4 h-4" />
                <span>Phiếu giao hàng khổ A5 — {printOrder.order_code}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2D4A3E] text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In ngay (A5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintOrder(null)}
                  className="p-1 text-[#57534E] hover:text-[#2C2A26] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Delivery Slip Printable Body */}
            <div className="space-y-4 text-xs text-[#1F2937]">
              <div className="flex items-start justify-between border-b-2 border-[#2D4A3E] pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#2D4A3E] uppercase">
                    {settings?.brand_name || 'Thực Dưỡng Hiện Đại Phúc Thọ'}
                  </h2>
                  <p className="text-[11px] text-[#4B5563]">
                    {settings?.address || 'Ấp 1, Xã Bình Hưng, TP. Hồ Chí Minh'}
                  </p>
                  <p className="text-[11px] text-[#4B5563]">
                    Hotline/Zalo: {settings?.hotlines || '0767.518.592 - 0858.816.070'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase text-[#6B7280]">Mã đơn hàng</p>
                  <p className="text-base font-extrabold font-mono text-[#111827]">
                    {printOrder.order_code}
                  </p>
                  {printOrder.tracking_code && (
                    <p className="text-[11px] font-mono text-[#2D4A3E]">
                      Vận đơn: {printOrder.shipping_carrier} · {printOrder.tracking_code}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-[#FAF7F2] p-3 border border-[#E5E2DC]">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#6B7280]">Người nhận</p>
                  <p className="font-bold text-sm text-[#111827]">{printOrder.customer_name}</p>
                  <p className="font-semibold">{printOrder.customer_phone}</p>
                  {printOrder.shipping_address && (
                    <>
                      <p className="mt-1">{formatShippingAddress(printOrder.shipping_address).primary}</p>
                      {formatShippingAddress(printOrder.shipping_address).legacyHint && (
                        <p className="mt-1 font-semibold border border-dashed border-[#111827] px-1.5 py-1">
                          {formatShippingAddress(printOrder.shipping_address).legacyHint}
                        </p>
                      )}
                    </>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase text-[#6B7280]">Thu hộ (COD)</p>
                  <p className="text-xl font-extrabold text-[#2D4A3E] tabular-nums mt-1">
                    {printOrder.financial_status === 'paid'
                      ? '0₫ (Đã thanh toán)'
                      : formatVND(printOrder.total_price)}
                  </p>
                  <p className="text-[11px] text-[#4B5563] mt-1">
                    Phương thức: {printOrder.payment_method}
                  </p>
                </div>
              </div>

              <table className="w-full border-collapse border border-[#D1D5DB]">
                <thead>
                  <tr className="bg-[#F3F4F6] text-[11px]">
                    <th className="border border-[#D1D5DB] py-1.5 px-2 text-left">Sản phẩm</th>
                    <th className="border border-[#D1D5DB] py-1.5 px-2 text-center w-14">SL</th>
                    <th className="border border-[#D1D5DB] py-1.5 px-2 text-right w-24">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {printOrder.items.map((it) => (
                    <tr key={it.id}>
                      <td className="border border-[#D1D5DB] py-1.5 px-2">
                        {it.title_snapshot} ({it.variant_title_snapshot})
                        {it.is_gift === 1 ? ' [Quà tặng]' : ''}
                      </td>
                      <td className="border border-[#D1D5DB] py-1.5 px-2 text-center tabular-nums">
                        {it.quantity}
                      </td>
                      <td className="border border-[#D1D5DB] py-1.5 px-2 text-right tabular-nums">
                        {formatVND(it.unit_price * it.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {(() => {
                const slipRewards = parseOrderRewardsSnapshot(printOrder.rewards_json);
                if (slipRewards.length === 0) return null;
                return (
                  <div className="p-2.5 border border-[#1E4D3B] bg-[#EAF3EE]/60 text-[11px] text-[#1E4D3B]">
                    <p className="font-bold uppercase">
                      Quà tặng &amp; Ưu đãi đi kèm (Kiểm tra trước khi niêm phong):
                    </p>
                    <p className="mt-0.5 font-semibold">
                      {slipRewards.map((rw) => rw.label).join(' · ')}
                    </p>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between pt-2 text-[11px] text-[#4B5563]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2D4A3E]" />
                  <span>Ăn Lành · Hưởng Phúc · Sống Thọ — Cảm ơn Quý khách!</span>
                </span>
                <span>Ngày in: {new Date().toLocaleDateString('vi-VN')}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
