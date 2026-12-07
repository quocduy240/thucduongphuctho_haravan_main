import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarClock,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  ClipboardList,
} from 'lucide-react';
import type {
  InventoryBatch,
  StockDocument,
  StockDocumentType,
  Warehouse,
  WmsImportPreviewRow,
} from '../../types/commerce';
import type { InventorySkuItem } from './AdminCollectionsInventoryTab';
import { formatVND } from '../../utils/commerceRules';
import { PhucThoApi } from '../../services/api';

interface AdminWmsFefoPanelsProps {
  adminToken: string;
  activePanel: 'batches' | 'documents' | 'import-export';
  skuItems: InventorySkuItem[];
  onReloadInventory: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function triggerCsvDownload(csvText: string, filename: string) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const SAMPLE_CSV_TEMPLATE = `sku,batch_code,expiry_date,quantity,unit_cost,warehouse_code
PT-GAO-LUT-1KG,LOT-2026-06A,2026-12-31,20,45000,WH-MAIN
SKU-KHONG-TON-TAI,LOT-ERR,2026-99-99,-5,0,WH-MAIN`;

export const AdminWmsFefoPanels: React.FC<AdminWmsFefoPanelsProps> = ({
  adminToken,
  activePanel,
  skuItems,
  onReloadInventory,
  onNotify,
}) => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [batchSummary, setBatchSummary] = useState({
    total_batches: 0,
    total_on_hand: 0,
    total_reserved: 0,
    total_available: 0,
    expiring_30d_count: 0,
    expired_count: 0,
  });
  const [batchQuery, setBatchQuery] = useState('');
  const [expiringFilter, setExpiringFilter] = useState<'all' | '30' | '60'>('all');

  const [documents, setDocuments] = useState<StockDocument[]>([]);
  const [docType, setDocType] = useState<StockDocumentType>('purchase_in');
  const [docVariantId, setDocVariantId] = useState('');
  const [docBatchCode, setDocBatchCode] = useState('');
  const [docExpiryDate, setDocExpiryDate] = useState('');
  const [docQty, setDocQty] = useState('10');
  const [docUnitCost, setDocUnitCost] = useState('');
  const [docSupplier, setDocSupplier] = useState('');
  const [docNote, setDocNote] = useState('');
  const [autoApprove, setAutoApprove] = useState(true);
  const [creatingDoc, setCreatingDoc] = useState(false);

  // Import/Export state
  const [csvInput, setCsvInput] = useState('');
  const [importSupplier, setImportSupplier] = useState('Nhập lô từ file CSV');
  const [previewResult, setPreviewResult] = useState<{
    valid_rows: WmsImportPreviewRow[];
    error_rows: WmsImportPreviewRow[];
    total_rows: number;
  } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);

  const loadWmsData = useCallback(async () => {
    try {
      const [bRes, dRes] = await Promise.all([
        PhucThoApi.getWmsBatches(adminToken, {
          q: batchQuery.trim() || undefined,
          expiring_days: expiringFilter === 'all' ? undefined : Number(expiringFilter),
        }),
        PhucThoApi.getWmsDocuments(adminToken),
      ]);
      setWarehouses(bRes.warehouses);
      setBatches(bRes.batches);
      setBatchSummary(bRes.summary);
      setDocuments(dRes.documents);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải dữ liệu kho FEFO.');
    }
  }, [adminToken, batchQuery, expiringFilter, onNotify]);

  useEffect(() => {
    loadWmsData();
  }, [loadWmsData]);

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const vid = Number(docVariantId);
    if (!vid) {
      onNotify('Vui lòng chọn SKU sản phẩm.');
      return;
    }
    setCreatingDoc(true);
    try {
      const selectedSku = skuItems.find((i) => i.variant_id === vid);
      const res = await PhucThoApi.createWmsDocument(adminToken, {
        doc_type: docType,
        source_warehouse_id: warehouses[0]?.id || 1,
        target_warehouse_id: warehouses[0]?.id || 1,
        supplier_name: docSupplier.trim() || undefined,
        note: docNote.trim() || undefined,
        auto_approve: autoApprove,
        items: [
          {
            variant_id: vid,
            batch_code: docBatchCode.trim() || undefined,
            expiry_date: docExpiryDate.trim() || undefined,
            quantity: Number(docQty) || 0,
            unit_cost: Number(docUnitCost) || selectedSku?.cost_price || 0,
          },
        ],
      });
      onNotify(
        `Đã tạo phiếu ${res.document.doc_code} (${res.document.status === 'approved' ? 'Đã duyệt & cập nhật giá vốn bình quân' : 'Nháp chờ duyệt'}).`
      );
      setDocBatchCode('');
      setDocNote('');
      await Promise.all([loadWmsData(), onReloadInventory()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi tạo phiếu kho.');
    } finally {
      setCreatingDoc(false);
    }
  };

  const handleApproveDoc = async (docId: number) => {
    try {
      const res = await PhucThoApi.approveWmsDocument(adminToken, docId);
      onNotify(`Đã duyệt phiếu kho ${res.document.doc_code}.`);
      await Promise.all([loadWmsData(), onReloadInventory()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể duyệt phiếu kho.');
    }
  };

  const handlePreviewImport = async () => {
    if (!csvInput.trim()) {
      onNotify('Vui lòng tải file CSV hoặc dán dữ liệu CSV/JSON.');
      return;
    }
    setPreviewing(true);
    try {
      let payload: { csv_text?: string; rows?: Array<Record<string, unknown>> } = {
        csv_text: csvInput,
      };
      const trimmed = csvInput.trim();
      if (trimmed.startsWith('[')) {
        payload = { rows: JSON.parse(trimmed) };
      }
      const res = await PhucThoApi.previewWmsImport(adminToken, payload);
      setPreviewResult(res);
      onNotify(
        `Kiểm tra xong ${res.total_rows} dòng: ${res.valid_rows.length} hợp lệ, ${res.error_rows.length} dòng lỗi.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Dữ liệu Import không đúng định dạng.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommitImport = async () => {
    if (!previewResult || previewResult.valid_rows.length === 0) return;
    setCommitting(true);
    try {
      const res = await PhucThoApi.commitWmsImport(adminToken, {
        rows: previewResult.valid_rows,
        supplier_name: importSupplier,
      });
      onNotify(
        `Đã nhập kho thành công ${res.imported_count} dòng (${res.document.doc_code})${
          res.skipped_error_count > 0 ? `, bỏ qua ${res.skipped_error_count} dòng lỗi` : ''
        }.`
      );
      setPreviewResult(null);
      setCsvInput('');
      await Promise.all([loadWmsData(), onReloadInventory()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xác nhận Import kho.');
    } finally {
      setCommitting(false);
    }
  };

  const handleExport = async (type: 'batches' | 'documents' | 'debt' | 'cod') => {
    try {
      const { csvText, filename } = await PhucThoApi.downloadWmsExportCsv(adminToken, type);
      triggerCsvDownload(csvText, filename);
      onNotify(`Đã xuất file ${filename}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xuất file CSV.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvInput(reader.result);
        setPreviewResult(null);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  if (activePanel === 'batches') {
    return (
      <div className="space-y-3">
        {/* FEFO KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="bg-white border border-[#E5E2DC] p-3">
            <p className="text-[11px] text-[#6B665F]">Tổng số Lô FEFO</p>
            <p className="text-lg font-extrabold text-[#2C2A26] tabular-nums">{batchSummary.total_batches}</p>
          </div>
          <div className="bg-white border border-[#E5E2DC] p-3">
            <p className="text-[11px] text-[#6B665F]">Tồn vật lý (On Hand)</p>
            <p className="text-lg font-extrabold text-[#2D4A3E] tabular-nums">{batchSummary.total_on_hand}</p>
          </div>
          <div className="bg-white border border-[#E5E2DC] p-3">
            <p className="text-[11px] text-[#6B665F]">Khả dụng bán (Available)</p>
            <p className="text-lg font-extrabold text-[#2D4A3E] tabular-nums">{batchSummary.total_available}</p>
          </div>
          <div className="bg-white border border-[#E5E2DC] p-3">
            <p className="text-[11px] text-[#92400E] font-semibold">Lô cận hạn (&le;30 ngày)</p>
            <p className="text-lg font-extrabold text-[#C2410C] tabular-nums">{batchSummary.expiring_30d_count}</p>
          </div>
          <div className="bg-white border border-[#E5E2DC] p-3">
            <p className="text-[11px] text-[#991B1B] font-semibold">Lô đã hết hạn</p>
            <p className="text-lg font-extrabold text-[#991B1B] tabular-nums">{batchSummary.expired_count}</p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={batchQuery}
              onChange={(e) => setBatchQuery(e.target.value)}
              placeholder="Tìm mã lô, SKU, tên sản phẩm..."
              className="h-8 px-2.5 border border-[#D8D3C8] w-56"
            />
            <select
              value={expiringFilter}
              onChange={(e) => setExpiringFilter(e.target.value as 'all' | '30' | '60')}
              className="h-8 px-2 border border-[#D8D3C8] bg-white"
            >
              <option value="all">Tất cả hạn sử dụng</option>
              <option value="30">Cận hạn &le; 30 ngày</option>
              <option value="60">Cận hạn &le; 60 ngày</option>
            </select>
            <button
              type="button"
              onClick={loadWmsData}
              className="inline-flex items-center gap-1 h-8 px-2.5 border border-[#D8D3C8] font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleExport('batches')}
            className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#2D4A3E] text-white font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Xuất CSV Lô FEFO
          </button>
        </div>

        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Mã Lô (FEFO)</th>
                <th className="py-2.5 px-3 font-bold">SKU &amp; Sản phẩm</th>
                <th className="py-2.5 px-3 font-bold">Hạn sử dụng (HSD)</th>
                <th className="py-2.5 px-3 font-bold text-right">Giá vốn lô</th>
                <th className="py-2.5 px-3 font-bold text-right">Tồn kho</th>
                <th className="py-2.5 px-3 font-bold text-right">Đang giữ</th>
                <th className="py-2.5 px-4 font-bold text-right">Khả dụng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4] text-xs">
              {batches.slice(0, 120).map((b) => {
                const expired = (b.days_to_expiry ?? 999) < 0;
                const soon = !expired && (b.days_to_expiry ?? 999) <= 30;
                return (
                  <tr key={b.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-2.5 px-4 font-mono font-bold text-[#2D4A3E]">{b.batch_code}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-[#2C2A26]">{b.product_title || `#${b.variant_id}`}</p>
                      <p className="text-[10px] font-mono text-[#78716C]">{b.sku}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold ${
                          expired
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : soon
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#EAF3EE] text-[#2D4A3E]'
                        }`}
                      >
                        <CalendarClock className="w-3 h-3" />
                        <span>{b.expiry_date || 'Không giới hạn'}</span>
                        {b.days_to_expiry !== null && b.days_to_expiry !== undefined && (
                          <span>({expired ? 'Hết hạn' : `còn ${b.days_to_expiry}d`})</span>
                        )}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#57534E]">
                      {formatVND(b.unit_cost)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-bold">{b.on_hand_qty}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#78716C]">{b.reserved_qty}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-extrabold text-[#2D4A3E]">
                      {b.available_qty ?? 0}
                    </td>
                  </tr>
                );
              })}
              {batches.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#78716C]">
                    Không có lô hàng phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (activePanel === 'documents') {
    return (
      <div className="space-y-4">
        <form onSubmit={handleCreateDoc} className="bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
            <span className="font-extrabold uppercase text-[#2D4A3E] inline-flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4 text-[#B8863B]" />
              Tạo Phiếu Nhập GRN / Xuất hủy / Kiểm kê (Tự động tính giá vốn bình quân)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Loại phiếu</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as StockDocumentType)}
                className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
              >
                <option value="purchase_in">Nhập hàng NCC (GRN)</option>
                <option value="return_in">Nhập hoàn hàng</option>
                <option value="damage_out">Xuất hủy / Hết hạn</option>
                <option value="stocktake">Kiểm kê thực tế</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Sản phẩm (SKU) *</label>
              <select
                required
                value={docVariantId}
                onChange={(e) => {
                  setDocVariantId(e.target.value);
                  const found = skuItems.find((i) => i.variant_id === Number(e.target.value));
                  if (found) setDocUnitCost(String(found.cost_price || 0));
                }}
                className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
              >
                <option value="">-- Chọn SKU --</option>
                {skuItems.map((it) => (
                  <option key={it.variant_id} value={it.variant_id}>
                    {it.sku} — {it.product_title} (Tồn: {it.inventory_quantity})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Mã lô (Batch)</label>
              <input
                type="text"
                value={docBatchCode}
                onChange={(e) => setDocBatchCode(e.target.value)}
                placeholder="VD: LOT-2606A"
                className="w-full h-9 px-2.5 border border-[#D8D3C8] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">HSD (YYYY-MM-DD)</label>
              <input
                type="date"
                value={docExpiryDate}
                onChange={(e) => setDocExpiryDate(e.target.value)}
                className="w-full h-9 px-2 border border-[#D8D3C8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Số lượng *</label>
              <input
                type="number"
                required
                min={docType === 'stocktake' ? 0 : 1}
                value={docQty}
                onChange={(e) => setDocQty(e.target.value)}
                className="w-full h-9 px-2.5 border border-[#D8D3C8] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Đơn giá nhập (₫)</label>
              <input
                type="number"
                min={0}
                value={docUnitCost}
                onChange={(e) => setDocUnitCost(e.target.value)}
                className="w-full h-9 px-2.5 border border-[#D8D3C8] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Nhà cung cấp</label>
              <input
                type="text"
                value={docSupplier}
                onChange={(e) => setDocSupplier(e.target.value)}
                placeholder="VD: Cơ sở Thực dưỡng Phúc Thọ"
                className="w-full h-9 px-2.5 border border-[#D8D3C8]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">Ghi chú phiếu</label>
              <input
                type="text"
                value={docNote}
                onChange={(e) => setDocNote(e.target.value)}
                placeholder="Ghi chú kiểm kê / lô nhập..."
                className="w-full h-9 px-2.5 border border-[#D8D3C8]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 font-semibold text-[#2D4A3E] cursor-pointer">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-[#2D4A3E]"
              />
              <span>Duyệt &amp; cập nhật tồn kho ngay (dành cho Manager/Admin)</span>
            </label>
            <button
              type="submit"
              disabled={creatingDoc}
              className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{creatingDoc ? 'Đang lưu...' : 'Tạo phiếu kho'}</span>
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Mã phiếu</th>
                <th className="py-2.5 px-3 font-bold">Loại phiếu</th>
                <th className="py-2.5 px-3 font-bold">Nhà cung cấp / Ghi chú</th>
                <th className="py-2.5 px-3 font-bold text-right">Tổng SL</th>
                <th className="py-2.5 px-3 font-bold text-right">Giá trị</th>
                <th className="py-2.5 px-3 font-bold">Trạng thái</th>
                <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4] text-xs">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4 font-mono font-bold text-[#2D4A3E]">
                    {doc.doc_code}
                    <p className="text-[10px] font-sans font-normal text-[#78716C]">
                      {new Date(doc.created_at).toLocaleString('vi-VN')}
                    </p>
                  </td>
                  <td className="py-2.5 px-3 font-semibold uppercase text-[11px]">{doc.doc_type}</td>
                  <td className="py-2.5 px-3">
                    <p className="font-semibold text-[#2C2A26]">{doc.supplier_name || doc.reference_order_code || 'Nội bộ'}</p>
                    {doc.note && <p className="text-[11px] text-[#78716C]">{doc.note}</p>}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold">{doc.total_qty}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#2D4A3E]">
                    {formatVND(doc.total_value)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                        doc.status === 'approved'
                          ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {doc.status === 'approved' ? 'Đã duyệt' : 'Nháp'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {doc.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => handleApproveDoc(doc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Duyệt phiếu
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {documents.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#78716C]">
                    Chưa có phiếu kho nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Panel 3: Import / Export CSV & JSON (Two-Step Preview -> Commit)
  return (
    <div className="space-y-4 text-xs">
      <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] pb-2">
          <span className="font-extrabold uppercase text-[#2D4A3E] inline-flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-[#B8863B]" />
            Xuất dữ liệu báo cáo CSV (UTF-8 chuẩn Excel)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport('batches')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#2D4A3E] text-white font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Tồn kho theo Lô FEFO (.csv)
          </button>
          <button
            type="button"
            onClick={() => handleExport('documents')}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D8D3C8] hover:border-[#2D4A3E] font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Phiếu Nhập/Xuất kho (.csv)
          </button>
          <button
            type="button"
            onClick={() => handleExport('cod')}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D8D3C8] hover:border-[#2D4A3E] font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Bảng Đối soát COD (.csv)
          </button>
          <button
            type="button"
            onClick={() => handleExport('debt')}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D8D3C8] hover:border-[#2D4A3E] font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Sổ công nợ khách hàng (.csv)
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E5E2DC] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] pb-2">
          <span className="font-extrabold uppercase text-[#2D4A3E] inline-flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-[#B8863B]" />
            Import Nhập Kho Hàng Loạt (CSV / JSON) — Kiểm tra 2 bước
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const firstSku = skuItems[0]?.sku || 'PT-GAO-LUT-1KG';
                setCsvInput(SAMPLE_CSV_TEMPLATE.replace('PT-GAO-LUT-1KG', firstSku));
                setPreviewResult(null);
              }}
              className="px-2.5 py-1 border border-[#D8D3C8] text-[11px] font-semibold hover:bg-[#FAF7F2] cursor-pointer"
            >
              Chèn dữ liệu mẫu (1 hợp lệ + 1 lỗi)
            </button>
            <label className="px-2.5 py-1 bg-[#FAF7F2] border border-[#2D4A3E] text-[#2D4A3E] text-[11px] font-bold cursor-pointer">
              Chọn file .CSV/.JSON
              <input
                type="file"
                accept=".csv,.json,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <textarea
              rows={6}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Dán nội dung CSV (header: sku,batch_code,expiry_date,quantity,unit_cost,warehouse_code) hoặc mảng JSON..."
              className="w-full p-2.5 border border-[#D8D3C8] font-mono text-[11px]"
            />
          </div>
          <div className="space-y-2.5 bg-[#FAF7F2] border border-[#E5E2DC] p-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                Tên nhà cung cấp / Nguồn nhập
              </label>
              <input
                type="text"
                value={importSupplier}
                onChange={(e) => setImportSupplier(e.target.value)}
                className="w-full h-8 px-2 border border-[#D8D3C8] bg-white"
              />
            </div>
            <p className="text-[11px] text-[#6B665F]">
              Bước 1: Bấm <strong>Kiểm tra dữ liệu (Preview)</strong> để tách rõ dòng hợp lệ và dòng
              lỗi (sai SKU, sai định dạng ngày YYYY-MM-DD, số lượng âm).<br />
              Bước 2: Bấm <strong>Xác nhận Import</strong> để tự động tạo phiếu GRN và tính giá vốn
              bình quân.
            </p>
            <button
              type="button"
              disabled={previewing}
              onClick={handlePreviewImport}
              className="w-full h-9 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer"
            >
              {previewing ? 'Đang kiểm tra...' : 'Bước 1: Kiểm tra dữ liệu (Preview)'}
            </button>
          </div>
        </div>

        {previewResult && (
          <div className="space-y-3 pt-2 border-t border-[#E5E2DC]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#EAF3EE] text-[#2D4A3E] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Hợp lệ: {previewResult.valid_rows.length} dòng
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FEE2E2] text-[#991B1B] font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Lỗi: {previewResult.error_rows.length} dòng
                </span>
              </div>
              {previewResult.valid_rows.length > 0 && (
                <button
                  type="button"
                  disabled={committing}
                  onClick={handleCommitImport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B8863B] hover:bg-[#9A6F2E] text-white font-extrabold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {committing
                      ? 'Đang ghi kho...'
                      : `Bước 2: Xác nhận Import ${previewResult.valid_rows.length} dòng hợp lệ`}
                  </span>
                </button>
              )}
            </div>

            {previewResult.error_rows.length > 0 && (
              <div className="border border-[#FCA5A5] bg-[#FEF2F2] p-3 space-y-1.5">
                <p className="font-bold text-[#991B1B]">
                  Các dòng bị lỗi (sẽ không được import cho tới khi sửa):
                </p>
                {previewResult.error_rows.map((r) => (
                  <p key={r.row_number} className="text-[11px] text-[#7F1D1D]">
                    • Dòng #{r.row_number} (SKU: <code>{r.sku || '(trống)'}</code>):{' '}
                    {r.errors.join('; ')}
                  </p>
                ))}
              </div>
            )}

            {previewResult.valid_rows.length > 0 && (
              <div className="overflow-x-auto border border-[#E5E2DC]">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC]">
                      <th className="py-2 px-3">Dòng</th>
                      <th className="py-2 px-3">SKU &amp; Sản phẩm</th>
                      <th className="py-2 px-3">Mã Lô</th>
                      <th className="py-2 px-3">HSD</th>
                      <th className="py-2 px-3 text-right">SL</th>
                      <th className="py-2 px-3 text-right">Giá vốn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4]">
                    {previewResult.valid_rows.map((r) => (
                      <tr key={r.row_number}>
                        <td className="py-1.5 px-3">#{r.row_number}</td>
                        <td className="py-1.5 px-3">
                          <span className="font-mono font-bold text-[#2D4A3E]">{r.sku}</span> —{' '}
                          {r.product_title}
                        </td>
                        <td className="py-1.5 px-3 font-mono">{r.batch_code}</td>
                        <td className="py-1.5 px-3">{r.expiry_date || '—'}</td>
                        <td className="py-1.5 px-3 text-right font-bold tabular-nums">{r.quantity}</td>
                        <td className="py-1.5 px-3 text-right tabular-nums">{formatVND(r.unit_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
