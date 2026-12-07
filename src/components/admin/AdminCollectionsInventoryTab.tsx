import React, { useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  PackagePlus,
  X,
  Save,
  AlertTriangle,
  History,
  FolderTree,
  Search,
} from 'lucide-react';
import type { Collection, InventoryLog } from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';
import { PhucThoApi } from '../../services/api';
import { AdminWmsFefoPanels } from './AdminWmsFefoPanels';

const FILTER_OPTIONS = [
  { key: 'vendor', label: 'Thương hiệu (Vendor)' },
  { key: 'price', label: 'Khoảng giá (Price)' },
  { key: 'weight', label: 'Khối lượng / Quy cách' },
  { key: 'flavor', label: 'Hương vị / Đặc tính' },
];

// ============================================================================
// MODULE 3: COLLECTIONS CRUD + DYNAMIC FILTERS
// ============================================================================

interface AdminCollectionsTabProps {
  adminToken: string;
  collections: Collection[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AdminCollectionsTab: React.FC<AdminCollectionsTabProps> = ({
  adminToken,
  collections,
  onReload,
  onNotify,
}) => {
  const [editing, setEditing] = useState<Collection | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('10');
  const [isFeatured, setIsFeatured] = useState(false);
  const [allowedFilters, setAllowedFilters] = useState<string[]>(['vendor', 'price', 'weight']);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setTitle('');
    setHandle('');
    setDescription('');
    setImageUrl('');
    setSortOrder(String(collections.length + 1));
    setIsFeatured(false);
    setAllowedFilters(['vendor', 'price', 'weight']);
  };

  const openEdit = (c: Collection) => {
    setCreating(false);
    setEditing(c);
    setTitle(c.title);
    setHandle(c.handle);
    setDescription(c.description || '');
    setImageUrl(c.banner_url || '');
    setSortOrder(String(c.sort_order ?? 0));
    setIsFeatured(c.is_featured_banner === 1);
    let parsed = ['vendor', 'price', 'weight'];
    if (c.allowed_filters_json) {
      try {
        const arr = JSON.parse(c.allowed_filters_json);
        if (Array.isArray(arr)) parsed = arr;
      } catch {
        // fallback
      }
    }
    setAllowedFilters(parsed);
  };

  const toggleFilterKey = (key: string) => {
    setAllowedFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload: Partial<Collection> = {
        title: title.trim(),
        handle: handle.trim() || undefined,
        description: description.trim(),
        banner_url: imageUrl.trim() || '/media/defaults/product-placeholder.svg',
        sort_order: Number(sortOrder) || 0,
        is_featured_banner: isFeatured ? 1 : 0,
        allowed_filters_json: JSON.stringify(allowedFilters),
      };
      if (creating) {
        await PhucThoApi.createAdminCollection(adminToken, payload);
        onNotify(`Đã tạo danh mục "${title.trim()}".`);
      } else if (editing) {
        await PhucThoApi.updateAdminCollection(adminToken, editing.id, payload);
        onNotify(`Đã cập nhật danh mục "${title.trim()}".`);
      }
      await onReload();
      setCreating(false);
      setEditing(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu danh mục.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await PhucThoApi.deleteAdminCollection(adminToken, id);
      setConfirmDeleteId(null);
      onNotify('Đã xóa danh mục.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa danh mục.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E5E2DC] p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#2C2A26]">
            Quản lý Danh mục &amp; Bộ lọc thông minh (Storefront Sidebar)
          </h2>
          <p className="text-xs text-[#6B665F]">
            Bật/tắt các bộ lọc (Thương hiệu, Khoảng giá, Khối lượng, Hương vị) riêng cho từng danh mục.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-bold uppercase cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm danh mục</span>
        </button>
      </div>

      <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
              <th className="py-2.5 px-4 font-bold">Danh mục</th>
              <th className="py-2.5 px-3 font-bold">Đường dẫn (Handle)</th>
              <th className="py-2.5 px-3 font-bold">Bộ lọc được phép</th>
              <th className="py-2.5 px-3 font-bold text-center">Banner nổi bật</th>
              <th className="py-2.5 px-3 font-bold text-right">Thứ tự</th>
              <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4] text-xs">
            {collections.map((c) => {
              let filters: string[] = ['vendor', 'price', 'weight'];
              if (c.allowed_filters_json) {
                try {
                  const arr = JSON.parse(c.allowed_filters_json);
                  if (Array.isArray(arr)) filters = arr;
                } catch {
                  // default
                }
              }
              return (
                <tr key={c.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-3 px-4 font-semibold text-[#2C2A26]">{c.title}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#57534E]">/collections/{c.handle}</td>
                  <td className="py-3 px-3">
                    <div className="flex flex-wrap gap-1">
                      {filters.map((f) => (
                        <span
                          key={f}
                          className="px-1.5 py-0.5 bg-[#FAF7F2] border border-[#E5E2DC] text-[10px] font-semibold text-[#2D4A3E]"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {c.is_featured_banner === 1 ? (
                      <span className="px-2 py-0.5 bg-[#EAF3EE] text-[#2D4A3E] text-[10px] font-bold">
                        HIỂN THỊ
                      </span>
                    ) : (
                      <span className="text-[#A8A29E]">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">{c.sort_order}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#2C2A26] font-semibold mr-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Sửa</span>
                    </button>
                    {confirmDeleteId === c.id ? (
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="px-2 py-1 bg-[#DC2626] text-white font-bold cursor-pointer"
                        >
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 border border-[#D8D3C8] cursor-pointer"
                        >
                          Hủy
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        className="inline-flex items-center p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {(creating || editing) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D8D3C8] w-full max-w-lg">
            <div className="px-5 py-3.5 bg-[#2D4A3E] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-[#E6C98B]" />
                <h3 className="text-sm font-bold uppercase">
                  {creating ? 'Tạo danh mục mới' : `Chỉnh sửa danh mục: ${editing?.title}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Tên danh mục *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-9 px-3 border border-[#D8D3C8]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#57534E] mb-1">Handle (Slug URL)</label>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="Tự động tạo từ tên"
                    className="w-full h-9 px-3 font-mono border border-[#D8D3C8]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#57534E] mb-1">Thứ tự sắp xếp</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D8D3C8]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Mô tả ngắn</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">Ảnh đại diện danh mục (URL)</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/media/banners/..."
                  className="w-full h-9 px-3 border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1.5">
                  Bộ lọc cho phép trên trang danh mục (Dynamic Filters)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {FILTER_OPTIONS.map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 p-2 border border-[#E5E2DC] bg-[#FAF7F2] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={allowedFilters.includes(opt.key)}
                        onChange={() => toggleFilterKey(opt.key)}
                        className="accent-[#2D4A3E]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#2D4A3E]"
                />
                <span>Hiển thị tại khối Banner danh mục nổi bật Trang chủ</span>
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E2DC]">
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setEditing(null);
                  }}
                  className="px-4 py-2 border border-[#D8D3C8] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2D4A3E] text-white font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Đang lưu...' : 'Lưu danh mục'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MODULE 5: INVENTORY WMS + STOCK ADJUSTMENT + LOGS
// ============================================================================

export interface InventorySkuItem {
  variant_id: number;
  product_id: number;
  product_title: string;
  product_handle: string;
  variant_title: string;
  sku: string;
  price: number;
  cost_price: number;
  inventory_quantity: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  retail_value: number;
  cost_value: number;
}

interface AdminInventoryTabProps {
  adminToken: string;
  items: InventorySkuItem[];
  logs: InventoryLog[];
  summary: {
    total_skus: number;
    total_units: number;
    low_stock_count: number;
    total_retail_value: number;
    total_cost_value: number;
  };
  highlightVariantId?: number | null;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AdminInventoryTab: React.FC<AdminInventoryTabProps> = ({
  adminToken,
  items,
  logs,
  summary,
  highlightVariantId,
  onReload,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'ledger' | 'batches' | 'documents' | 'import-export' | 'logs'>('batches');
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [adjustItem, setAdjustItem] = useState<InventorySkuItem | null>(null);
  const [changeAmount, setChangeAmount] = useState('10');
  const [reason, setReason] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [threshold, setThreshold] = useState('5');
  const [saving, setSaving] = useState(false);

  const openAdjust = (item: InventorySkuItem) => {
    setAdjustItem(item);
    setChangeAmount('10');
    setReason('Nhập bổ sung hàng mới từ nhà cung cấp');
    setCostPrice(String(item.cost_price || 0));
    setThreshold(String(item.low_stock_threshold || 5));
  };

  React.useEffect(() => {
    if (highlightVariantId) {
      const found = items.find((i) => i.variant_id === highlightVariantId);
      if (found) openAdjust(found);
    }
  }, [highlightVariantId, items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (lowOnly && !i.is_low_stock) return false;
      if (!q) return true;
      return (
        i.sku.toLowerCase().includes(q) ||
        i.product_title.toLowerCase().includes(q) ||
        i.variant_title.toLowerCase().includes(q)
      );
    });
  }, [items, search, lowOnly]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || !reason.trim()) return;
    setSaving(true);
    try {
      await PhucThoApi.adjustAdminInventory(adminToken, {
        variant_id: adjustItem.variant_id,
        change_amount: Number(changeAmount) || 0,
        reason: reason.trim(),
        cost_price: Number(costPrice) >= 0 ? Number(costPrice) : undefined,
        low_stock_threshold: Number(threshold) >= 0 ? Number(threshold) : undefined,
      });
      onNotify(`Đã cập nhật tồn kho SKU ${adjustItem.sku}.`);
      setAdjustItem(null);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi điều chỉnh tồn kho.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Valuation Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E5E2DC] p-3.5">
          <p className="text-[11px] font-semibold text-[#6B665F]">Tổng SKU / Tổng tồn</p>
          <p className="text-xl font-extrabold text-[#2C2A26] tabular-nums mt-1">
            {summary.total_skus} SKU · {summary.total_units} sp
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] p-3.5">
          <p className="text-[11px] font-semibold text-[#6B665F]">SKU dưới ngưỡng cảnh báo</p>
          <p className="text-xl font-extrabold text-[#C2410C] tabular-nums mt-1">
            {summary.low_stock_count} SKU
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] p-3.5">
          <p className="text-[11px] font-semibold text-[#6B665F]">Giá trị vốn tồn kho</p>
          <p className="text-xl font-extrabold text-[#2D4A3E] tabular-nums mt-1">
            {formatVND(summary.total_cost_value)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E2DC] p-3.5">
          <p className="text-[11px] font-semibold text-[#6B665F]">Giá trị bán lẻ dự kiến</p>
          <p className="text-xl font-extrabold text-[#B8863B] tabular-nums mt-1">
            {formatVND(summary.total_retail_value)}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('batches')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'batches'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
            }`}
          >
            Lô hàng &amp; HSD (FEFO)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('documents')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'documents'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
            }`}
          >
            Phiếu Nhập/Xuất (GRN)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('import-export')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'import-export'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
            }`}
          >
            Import / Export CSV
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ledger')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'ledger'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
            }`}
          >
            Bảng SKU ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('logs')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'logs'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#ECE8E0]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Nhật ký ({logs.length})</span>
          </button>
        </div>

        {subTab === 'ledger' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm SKU, sản phẩm..."
                className="h-8 pl-8 pr-3 text-xs border border-[#D8D3C8]"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] cursor-pointer">
              <input
                type="checkbox"
                checked={lowOnly}
                onChange={(e) => setLowOnly(e.target.checked)}
                className="accent-[#C2410C]"
              />
              <span>Chỉ hiện sắp hết hàng</span>
            </label>
          </div>
        )}
      </div>

      {subTab === 'batches' || subTab === 'documents' || subTab === 'import-export' ? (
        <AdminWmsFefoPanels
          adminToken={adminToken}
          activePanel={subTab}
          skuItems={items}
          onReloadInventory={onReload}
          onNotify={onNotify}
        />
      ) : subTab === 'ledger' ? (
        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">SKU</th>
                <th className="py-2.5 px-3 font-bold">Sản phẩm &amp; Phân loại</th>
                <th className="py-2.5 px-3 font-bold text-right">Giá vốn</th>
                <th className="py-2.5 px-3 font-bold text-right">Giá bán</th>
                <th className="py-2.5 px-3 font-bold text-right">Tồn kho</th>
                <th className="py-2.5 px-3 font-bold text-right">Ngưỡng báo</th>
                <th className="py-2.5 px-4 font-bold text-right">Điều chỉnh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4] text-xs">
              {filteredItems.map((it) => (
                <tr key={it.variant_id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#57534E]">{it.sku}</td>
                  <td className="py-2.5 px-3">
                    <p className="font-semibold text-[#2C2A26]">{it.product_title}</p>
                    <p className="text-[11px] text-[#78716C]">{it.variant_title}</p>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#57534E]">
                    {formatVND(it.cost_price)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#2D4A3E]">
                    {formatVND(it.price)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        it.is_low_stock ? 'text-[#C2410C]' : 'text-[#2C2A26]'
                      }`}
                    >
                      {it.is_low_stock && <AlertTriangle className="w-3 h-3" />}
                      {it.inventory_quantity}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#78716C]">
                    {it.low_stock_threshold}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openAdjust(it)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <PackagePlus className="w-3 h-3" />
                      <span>Nhập / Xuất</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Thời gian</th>
                <th className="py-2.5 px-3 font-bold">SKU / Sản phẩm</th>
                <th className="py-2.5 px-3 font-bold text-right">Thay đổi</th>
                <th className="py-2.5 px-3 font-bold text-right">Trước → Sau</th>
                <th className="py-2.5 px-3 font-bold">Lý do &amp; Mã đơn</th>
                <th className="py-2.5 px-4 font-bold">Người thực hiện</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4] text-xs">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4 text-[11px] text-[#6B665F] whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('vi-VN')}
                  </td>
                  <td className="py-2.5 px-3">
                    <p className="font-semibold text-[#2C2A26]">{log.product_title || log.sku}</p>
                    <p className="text-[11px] font-mono text-[#78716C]">
                      {log.sku} {log.variant_title ? `· ${log.variant_title}` : ''}
                    </p>
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-bold tabular-nums ${
                      log.delta_quantity >= 0 ? 'text-[#2D4A3E]' : 'text-[#C2410C]'
                    }`}
                  >
                    {log.delta_quantity >= 0 ? `+${log.delta_quantity}` : log.delta_quantity}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#57534E]">
                    {log.quantity_before} → <strong>{log.quantity_after}</strong>
                  </td>
                  <td className="py-2.5 px-3 text-[#2C2A26]">
                    {log.note || log.reason}
                    {log.reference_order_code && (
                      <span className="ml-1.5 font-mono text-[10px] text-[#2D4A3E]">
                        ({log.reference_order_code})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-[#57534E]">{log.admin_email || 'Hệ thống'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D8D3C8] w-full max-w-md">
            <div className="px-5 py-3.5 bg-[#2D4A3E] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Điều chỉnh tồn kho — {adjustItem.sku}</h3>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="bg-[#FAF7F2] border border-[#E5E2DC] p-3">
                <p className="font-bold text-[#2C2A26]">{adjustItem.product_title}</p>
                <p className="text-[#6B665F]">
                  {adjustItem.variant_title} · Tồn hiện tại:{' '}
                  <strong className="text-[#2D4A3E]">{adjustItem.inventory_quantity}</strong>
                </p>
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">
                  Số lượng thay đổi (+ nhập kho, - xuất/hủy) *
                </label>
                <input
                  type="number"
                  required
                  value={changeAmount}
                  onChange={(e) => setChangeAmount(e.target.value)}
                  className="w-full h-9 px-3 border border-[#D8D3C8] tabular-nums"
                />
                <p className="text-[11px] text-[#6B665F] mt-1 tabular-nums">
                  Tồn sau điều chỉnh:{' '}
                  <strong>
                    {Math.max(0, adjustItem.inventory_quantity + (Number(changeAmount) || 0))}
                  </strong>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#57534E] mb-1">Giá vốn (₫)</label>
                  <input
                    type="number"
                    min={0}
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D8D3C8] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#57534E] mb-1">Ngưỡng cảnh báo</label>
                  <input
                    type="number"
                    min={0}
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    className="w-full h-9 px-3 border border-[#D8D3C8] tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#57534E] mb-1">
                  Lý do điều chỉnh (Bắt buộc ghi nhật ký) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="VD: Nhập lô gạo lứt mới ngày 06/12, kiểm kê cuối tháng..."
                  className="w-full p-2.5 border border-[#D8D3C8]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E2DC]">
                <button
                  type="button"
                  onClick={() => setAdjustItem(null)}
                  className="px-4 py-2 border border-[#D8D3C8] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-[#2D4A3E] text-white font-bold cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : 'Xác nhận cập nhật kho'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
