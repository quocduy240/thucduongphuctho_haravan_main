import React, { useState, useEffect, useCallback } from 'react';
import {
  Truck,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Download,
} from 'lucide-react';
import type {
  CodReconciliationItem,
  Order,
  Shipment,
  ShipmentCarrierCode,
  ShipmentStatus,
} from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';
import { PhucThoApi } from '../../services/api';

interface AdminShippingCodPanelsProps {
  adminToken: string;
  activePanel: 'shipments' | 'cod';
  orders: Order[];
  onReloadOrders: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const CARRIER_LABELS: Record<ShipmentCarrierCode, string> = {
  ghn: 'GHN',
  ghtk: 'GHTK',
  viettel_post: 'Viettel Post',
  vnpost: 'VNPost',
  self_delivery: 'Cửa hàng tự giao',
};

const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  created: 'Đã tạo vận đơn',
  picked: 'Đã lấy hàng',
  in_transit: 'Đang giao hàng',
  delivered: 'Giao thành công',
  returning: 'Đang hoàn hàng',
  returned: 'Đã hoàn kho',
  cancelled: 'Đã hủy',
};

export const AdminShippingCodPanels: React.FC<AdminShippingCodPanelsProps> = ({
  adminToken,
  activePanel,
  orders,
  onReloadOrders,
  onNotify,
}) => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [codItems, setCodItems] = useState<CodReconciliationItem[]>([]);
  const [codSummary, setCodSummary] = useState({
    total_items: 0,
    expected_total: 0,
    received_total: 0,
    fee_total: 0,
    discrepancy_total: 0,
    discrepancy_count: 0,
  });

  // Create shipment form
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [carrier, setCarrier] = useState<ShipmentCarrierCode>('ghn');
  const [trackingCode, setTrackingCode] = useState('');
  const [weightGrams, setWeightGrams] = useState('500');
  const [codAmount, setCodAmount] = useState('');
  const [shippingFee, setShippingFee] = useState('30000');
  const [creatingShipment, setCreatingShipment] = useState(false);

  // Create COD reconciliation form
  const [reconShipmentId, setReconShipmentId] = useState('');
  const [reconReceivedCod, setReconReceivedCod] = useState('');
  const [reconCarrierFee, setReconCarrierFee] = useState('');
  const [reconNote, setReconNote] = useState('');
  const [creatingRecon, setCreatingRecon] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        PhucThoApi.getAdminShipments(adminToken),
        PhucThoApi.getCodReconciliations(adminToken),
      ]);
      setShipments(sRes.shipments);
      setCodItems(cRes.items);
      setCodSummary(cRes.summary);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải vận đơn / đối soát COD.');
    }
  }, [adminToken, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    const oid = Number(selectedOrderId);
    if (!oid) return;
    setCreatingShipment(true);
    try {
      const res = await PhucThoApi.createAdminShipment(adminToken, {
        order_id: oid,
        carrier,
        tracking_code: trackingCode.trim() || undefined,
        weight_grams: Number(weightGrams) || 500,
        cod_amount: codAmount !== '' ? Number(codAmount) : undefined,
        shipping_fee: Number(shippingFee) || 0,
      });
      onNotify(`Đã tạo vận đơn ${res.shipment.tracking_code} (${CARRIER_LABELS[res.shipment.carrier]}).`);
      setSelectedOrderId('');
      setTrackingCode('');
      await Promise.all([loadData(), onReloadOrders()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tạo vận đơn.');
    } finally {
      setCreatingShipment(false);
    }
  };

  const handleUpdateStatus = async (shipment: Shipment, status: ShipmentStatus) => {
    try {
      await PhucThoApi.updateAdminShipmentStatus(adminToken, shipment.id, {
        status,
        restock_on_return: true,
      });
      onNotify(
        `Đã cập nhật vận đơn ${shipment.tracking_code} -> ${SHIPMENT_STATUS_LABELS[status]}${
          status === 'returned' ? ' (Đã tự động hoàn kho)' : ''
        }.`
      );
      await Promise.all([loadData(), onReloadOrders()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái vận đơn.');
    }
  };

  const handleCreateRecon = async (e: React.FormEvent) => {
    e.preventDefault();
    const sid = Number(reconShipmentId);
    if (!sid) return;
    setCreatingRecon(true);
    try {
      const res = await PhucThoApi.createCodReconciliation(adminToken, {
        items: [
          {
            shipment_id: sid,
            received_cod: Number(reconReceivedCod) || 0,
            carrier_fee: reconCarrierFee !== '' ? Number(reconCarrierFee) : undefined,
            note: reconNote.trim() || undefined,
          },
        ],
      });
      onNotify(`Đã ghi nhận phiên đối soát ${res.batch_code}.`);
      setReconShipmentId('');
      setReconReceivedCod('');
      setReconCarrierFee('');
      setReconNote('');
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi đối soát COD.');
    } finally {
      setCreatingRecon(false);
    }
  };

  const handleExportCod = async () => {
    try {
      const { csvText, filename } = await PhucThoApi.downloadWmsExportCsv(adminToken, 'cod');
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify(`Đã xuất file ${filename}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xuất CSV COD.');
    }
  };

  if (activePanel === 'shipments') {
    return (
      <div className="space-y-4 text-xs">
        <form onSubmit={handleCreateShipment} className="bg-white border border-[#E5E2DC] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
            <span className="font-extrabold uppercase text-[#2D4A3E] inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#B8863B]" />
              Tạo Vận Đơn Giao Hàng Mới (GHN / GHTK / Viettel Post / VNPost / Tự giao)
            </span>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D4A3E] cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Làm mới
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Đơn hàng *</label>
              <select
                required
                value={selectedOrderId}
                onChange={(e) => {
                  setSelectedOrderId(e.target.value);
                  const ord = orders.find((o) => o.id === Number(e.target.value));
                  if (ord) {
                    setCodAmount(String(ord.payment_method === 'COD' ? ord.total_price : 0));
                    setShippingFee(String(ord.shipping_fee || 30000));
                  }
                }}
                className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
              >
                <option value="">-- Chọn đơn hàng --</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.order_code} · {o.customer_name} ({formatVND(o.total_price)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Nhà vận chuyển</label>
              <select
                value={carrier}
                onChange={(e) => setCarrier(e.target.value as ShipmentCarrierCode)}
                className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
              >
                <option value="ghn">GHN</option>
                <option value="ghtk">GHTK</option>
                <option value="viettel_post">Viettel Post</option>
                <option value="vnpost">VNPost</option>
                <option value="self_delivery">Cửa hàng tự giao</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Mã vận đơn</label>
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Tự sinh nếu để trống"
                className="w-full h-9 px-2 border border-[#D8D3C8] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Tiền thu hộ COD (₫)</label>
              <input
                type="number"
                min={0}
                value={codAmount}
                onChange={(e) => setCodAmount(e.target.value)}
                className="w-full h-9 px-2 border border-[#D8D3C8] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Khối lượng (g)</label>
              <input
                type="number"
                min={100}
                value={weightGrams}
                onChange={(e) => setWeightGrams(e.target.value)}
                className="w-full h-9 px-2 border border-[#D8D3C8] tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creatingShipment}
              className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{creatingShipment ? 'Đang tạo...' : 'Tạo vận đơn'}</span>
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Mã vận đơn / ĐVVC</th>
                <th className="py-2.5 px-3 font-bold">Đơn hàng</th>
                <th className="py-2.5 px-3 font-bold text-right">Thu hộ COD</th>
                <th className="py-2.5 px-3 font-bold text-right">Phí ship</th>
                <th className="py-2.5 px-3 font-bold">Trạng thái vận đơn</th>
                <th className="py-2.5 px-4 font-bold text-right">Cập nhật nhanh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {shipments.map((s) => (
                <tr key={s.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4">
                    <p className="font-mono font-bold text-[#2D4A3E]">{s.tracking_code}</p>
                    <p className="text-[10px] text-[#78716C]">
                      {CARRIER_LABELS[s.carrier] || s.carrier} · {s.weight_grams}g
                    </p>
                  </td>
                  <td className="py-2.5 px-3">
                    <p className="font-mono font-semibold text-[#2C2A26]">{s.order_code}</p>
                    <p className="text-[11px] text-[#78716C]">{s.customer_name || ''}</p>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#2D4A3E]">
                    {formatVND(s.cod_amount)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#57534E]">
                    {formatVND(s.shipping_fee)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                        s.status === 'delivered'
                          ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                          : s.status === 'returned' || s.status === 'cancelled'
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {SHIPMENT_STATUS_LABELS[s.status]}
                    </span>
                    {s.restocked_on_return === 1 && (
                      <p className="text-[10px] text-[#2D4A3E] font-semibold mt-0.5">Đã hoàn kho</p>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <select
                      value={s.status}
                      onChange={(e) => handleUpdateStatus(s, e.target.value as ShipmentStatus)}
                      className="h-8 px-2 border border-[#D8D3C8] bg-white text-[11px]"
                    >
                      {Object.entries(SHIPMENT_STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {shipments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#78716C]">
                    Chưa có vận đơn nào. Tạo vận đơn từ đơn hàng bên trên hoặc từ màn hình POS.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Panel 2: COD Reconciliation
  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E5E2DC] p-3">
          <p className="text-[11px] text-[#6B665F]">COD dự kiến thu</p>
          <p className="text-lg font-extrabold text-[#2C2A26] tabular-nums">
            {formatVND(codSummary.expected_total)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] p-3">
          <p className="text-[11px] text-[#6B665F]">COD thực nhận</p>
          <p className="text-lg font-extrabold text-[#2D4A3E] tabular-nums">
            {formatVND(codSummary.received_total)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] p-3">
          <p className="text-[11px] text-[#6B665F]">Phí vận chuyển ĐVVC</p>
          <p className="text-lg font-extrabold text-[#57534E] tabular-nums">
            {formatVND(codSummary.fee_total)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] p-3">
          <p className="text-[11px] text-[#991B1B] font-semibold">
            Chênh lệch ({codSummary.discrepancy_count} đơn lệch)
          </p>
          <p
            className={`text-lg font-extrabold tabular-nums ${
              codSummary.discrepancy_total === 0 ? 'text-[#2D4A3E]' : 'text-[#991B1B]'
            }`}
          >
            {formatVND(codSummary.discrepancy_total)}
          </p>
        </div>
      </div>

      <form onSubmit={handleCreateRecon} className="bg-white border border-[#E5E2DC] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
          <span className="font-extrabold uppercase text-[#2D4A3E] inline-flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-[#B8863B]" />
            Tạo phiên Đối soát COD với đơn vị vận chuyển
          </span>
          <button
            type="button"
            onClick={handleExportCod}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] hover:border-[#2D4A3E] font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Xuất CSV COD
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Vận đơn *</label>
            <select
              required
              value={reconShipmentId}
              onChange={(e) => {
                setReconShipmentId(e.target.value);
                const sh = shipments.find((s) => s.id === Number(e.target.value));
                if (sh) {
                  setReconReceivedCod(String(sh.cod_amount));
                  setReconCarrierFee(String(sh.shipping_fee));
                }
              }}
              className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
            >
              <option value="">-- Chọn vận đơn --</option>
              {shipments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.tracking_code} ({s.order_code}) · COD {formatVND(s.cod_amount)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Tiền COD thực nhận (₫) *</label>
            <input
              type="number"
              required
              min={0}
              value={reconReceivedCod}
              onChange={(e) => setReconReceivedCod(e.target.value)}
              className="w-full h-9 px-2.5 border border-[#D8D3C8] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Phí ĐVVC trừ (₫)</label>
            <input
              type="number"
              min={0}
              value={reconCarrierFee}
              onChange={(e) => setReconCarrierFee(e.target.value)}
              className="w-full h-9 px-2.5 border border-[#D8D3C8] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Ghi chú đối soát</label>
            <input
              type="text"
              value={reconNote}
              onChange={(e) => setReconNote(e.target.value)}
              placeholder="VD: Sao kê GHN đợt 1..."
              className="w-full h-9 px-2.5 border border-[#D8D3C8]"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creatingRecon}
            className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] text-white font-bold cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{creatingRecon ? 'Đang ghi...' : 'Ghi nhận đối soát COD'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
              <th className="py-2.5 px-4 font-bold">Phiên / Mã vận đơn</th>
              <th className="py-2.5 px-3 font-bold">Đơn hàng</th>
              <th className="py-2.5 px-3 font-bold text-right">COD dự kiến</th>
              <th className="py-2.5 px-3 font-bold text-right">COD thực nhận</th>
              <th className="py-2.5 px-3 font-bold text-right">Phí ĐVVC</th>
              <th className="py-2.5 px-3 font-bold text-right">Chênh lệch</th>
              <th className="py-2.5 px-4 font-bold">Kết quả</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4]">
            {codItems.map((c) => (
              <tr key={c.id}>
                <td className="py-2.5 px-4">
                  <p className="font-mono font-bold text-[#2D4A3E]">{c.batch_code}</p>
                  <p className="text-[10px] font-mono text-[#78716C]">{c.tracking_code}</p>
                </td>
                <td className="py-2.5 px-3 font-mono">{c.order_code}</td>
                <td className="py-2.5 px-3 text-right tabular-nums">{formatVND(c.expected_cod)}</td>
                <td className="py-2.5 px-3 text-right tabular-nums font-bold">{formatVND(c.received_cod)}</td>
                <td className="py-2.5 px-3 text-right tabular-nums text-[#78716C]">{formatVND(c.carrier_fee)}</td>
                <td
                  className={`py-2.5 px-3 text-right tabular-nums font-extrabold ${
                    c.discrepancy_amount === 0 ? 'text-[#2D4A3E]' : 'text-[#991B1B]'
                  }`}
                >
                  {formatVND(c.discrepancy_amount)}
                </td>
                <td className="py-2.5 px-4">
                  {c.status === 'discrepancy' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FEE2E2] text-[#991B1B] text-[10px] font-bold">
                      <AlertTriangle className="w-3 h-3" /> Lệch COD
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#EAF3EE] text-[#2D4A3E] text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Khớp tiền
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {codItems.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-xs text-[#78716C]">
                  Chưa có bản ghi đối soát COD nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
