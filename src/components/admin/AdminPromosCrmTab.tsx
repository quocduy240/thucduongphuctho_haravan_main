import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Pin,
  Star,
  MessageSquare,
  Users,
  Mail,
  Save,
  Wallet,
  X,
} from 'lucide-react';
import type { Promotion, Product, Customer, CustomerDebtEntry, Lead, ProductReview } from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';
import { PhucThoApi } from '../../services/api';

// ============================================================================
// MODULE 6: PROMOTIONS CRUD (PERCENT, FIXED, FREESHIP, BUY_X_GET_Y)
// ============================================================================

interface AdminPromotionsTabProps {
  adminToken: string;
  promotions: Promotion[];
  products: Product[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AdminPromotionsTab: React.FC<AdminPromotionsTabProps> = ({
  adminToken,
  promotions,
  products,
  onReload,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [promoType, setPromoType] = useState<'PERCENT' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'BUY_X_GET_Y'>(
    'PERCENT'
  );
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('300000');
  const [minQuantity, setMinQuantity] = useState('2');
  const [giftVariantId, setGiftVariantId] = useState('');
  const [saving, setSaving] = useState(false);

  const allVariants = products.flatMap((p) =>
    p.variants.map((v) => ({ id: v.id, label: `${p.title} (${v.title})` }))
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await PhucThoApi.createAdminPromotion(adminToken, {
        name: name.trim(),
        code: code.trim() || undefined,
        promo_type: promoType,
        min_order_amount: Number(minOrderAmount) || 0,
        min_quantity: Number(minQuantity) || 1,
        discount_value: promoType === 'FREE_SHIPPING' ? 0 : Number(discountValue) || 0,
        gift_variant_id:
          promoType === 'BUY_X_GET_Y' && giftVariantId ? Number(giftVariantId) : null,
      });
      setName('');
      setCode('');
      onNotify('Đã tạo chương trình khuyến mãi mới.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tạo khuyến mãi.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (p: Promotion) => {
    try {
      await PhucThoApi.toggleAdminPromotion(adminToken, p.id, p.is_active !== 1);
      onNotify(`Đã ${p.is_active === 1 ? 'tạm tắt' : 'kích hoạt'} chương trình "${p.name}".`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái khuyến mãi.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await PhucThoApi.deleteAdminPromotion(adminToken, id);
      onNotify('Đã xóa chương trình khuyến mãi.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa khuyến mãi.');
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className="bg-white border border-[#E5E2DC] p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E]">
          Tạo mã giảm giá / Chương trình Mua X Tặng Y mới
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="md:col-span-2">
            <label className="block text-[11px] text-[#57534E] mb-1">Tên chương trình *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Giảm 10% đơn thực dưỡng đầu tiên"
              className="w-full h-9 px-2.5 border border-[#D8D3C8]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#57534E] mb-1">Mã Voucher (nếu có)</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="PHUCTHO10"
              className="w-full h-9 px-2.5 font-mono uppercase border border-[#D8D3C8]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#57534E] mb-1">Loại ưu đãi</label>
            <select
              value={promoType}
              onChange={(e) => setPromoType(e.target.value as typeof promoType)}
              className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
            >
              <option value="PERCENT">Giảm theo %</option>
              <option value="FIXED_AMOUNT">Giảm tiền trực tiếp (₫)</option>
              <option value="FREE_SHIPPING">Miễn phí vận chuyển</option>
              <option value="BUY_X_GET_Y">Mua X Tặng Quà Y</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#57534E] mb-1">
              {promoType === 'PERCENT' ? 'Mức giảm (%)' : 'Giá trị giảm (₫)'}
            </label>
            <input
              type="number"
              disabled={promoType === 'FREE_SHIPPING'}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full h-9 px-2.5 border border-[#D8D3C8] disabled:bg-[#F3F4F6]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#57534E] mb-1">Đơn tối thiểu (₫)</label>
            <input
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-full h-9 px-2.5 border border-[#D8D3C8]"
            />
          </div>
        </div>

        {promoType === 'BUY_X_GET_Y' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">Số lượng mua tối thiểu (X)</label>
              <input
                type="number"
                min={1}
                value={minQuantity}
                onChange={(e) => setMinQuantity(e.target.value)}
                className="w-full h-9 px-2.5 border border-[#D8D3C8]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] text-[#57534E] mb-1">Sản phẩm quà tặng (Y)</label>
              <select
                value={giftVariantId}
                onChange={(e) => setGiftVariantId(e.target.value)}
                className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
              >
                <option value="">-- Chọn biến thể quà tặng --</option>
                {allVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-bold uppercase cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Đang tạo...' : 'Tạo khuyến mãi'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
              <th className="py-2.5 px-4 font-bold">Tên chương trình</th>
              <th className="py-2.5 px-3 font-bold">Mã Code</th>
              <th className="py-2.5 px-3 font-bold">Loại / Giá trị</th>
              <th className="py-2.5 px-3 font-bold text-right">Đơn tối thiểu</th>
              <th className="py-2.5 px-3 font-bold text-center">Trạng thái</th>
              <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4] text-xs">
            {promotions.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAF7F2]/60">
                <td className="py-3 px-4 font-semibold text-[#2C2A26]">{p.name}</td>
                <td className="py-3 px-3 font-mono font-bold text-[#2D4A3E]">
                  {p.code || 'Tự động áp dụng'}
                </td>
                <td className="py-3 px-3">
                  {p.promo_type === 'PERCENT'
                    ? `Giảm ${p.discount_value}%`
                    : p.promo_type === 'FIXED_AMOUNT'
                    ? `Giảm ${formatVND(p.discount_value)}`
                    : p.promo_type === 'FREE_SHIPPING'
                    ? 'Miễn phí vận chuyển'
                    : `Mua ${p.min_quantity} tặng quà`}
                </td>
                <td className="py-3 px-3 text-right tabular-nums">
                  {formatVND(p.min_order_amount)}
                </td>
                <td className="py-3 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleToggle(p)}
                    className={`px-2.5 py-0.5 text-[10px] font-bold uppercase cursor-pointer ${
                      p.is_active === 1
                        ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                        : 'bg-[#F3F4F6] text-[#6B7280]'
                    }`}
                  >
                    {p.is_active === 1 ? 'Đang bật' : 'Đã tắt'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    title="Xóa chương trình"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// MODULE 7: CRM (CUSTOMERS, LEADS PIPELINE, PRODUCT REVIEWS & Q&A)
// ============================================================================

interface AdminCrmTabProps {
  adminToken: string;
  customers: Customer[];
  leads: Lead[];
  reviews: ProductReview[];
  products: Product[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AdminCrmTab: React.FC<AdminCrmTabProps> = ({
  adminToken,
  customers,
  leads,
  reviews,
  products,
  onReload,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'leads' | 'reviews' | 'customers'>('leads');
  const [leadNotes, setLeadNotes] = useState<Record<number, string>>({});
  const [leadStatuses, setLeadStatuses] = useState<Record<number, Lead['status']>>({});
  const [reviewReplies, setReviewReplies] = useState<Record<number, string>>({});
  const [debtModalCustomer, setDebtModalCustomer] = useState<Customer | null>(null);
  const [debtEntries, setDebtEntries] = useState<CustomerDebtEntry[]>([]);
  const [debtPayAmount, setDebtPayAmount] = useState('');
  const [debtPayMethod, setDebtPayMethod] = useState('CASH');
  const [debtPayNote, setDebtPayNote] = useState('');
  const [savingDebt, setSavingDebt] = useState(false);

  // Import external review modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importSource, setImportSource] = useState<'zalo' | 'facebook' | 'shopee' | 'tiktok' | 'lazada' | 'google'>('zalo');
  const [importAuthor, setImportAuthor] = useState('');
  const [importLocation, setImportLocation] = useState('');
  const [importProductId, setImportProductId] = useState<number>(0);
  const [importRating, setImportRating] = useState<number>(5);
  const [importContent, setImportContent] = useState('');
  const [importEvidence, setImportEvidence] = useState('');
  const [importingReview, setImportingReview] = useState(false);

  const openDebtModal = async (c: Customer) => {
    setDebtModalCustomer(c);
    setDebtPayAmount(String(c.debt_balance || 0));
    setDebtPayNote('Thu công nợ khách hàng');
    try {
      const res = await PhucThoApi.getCustomerDebtLedger(adminToken, c.id);
      setDebtEntries(res.entries);
    } catch {
      setDebtEntries([]);
    }
  };

  const handleRecordDebtPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!debtModalCustomer) return;
    const amt = Number(debtPayAmount) || 0;
    if (amt <= 0) return;
    setSavingDebt(true);
    try {
      const res = await PhucThoApi.recordCustomerDebtPayment(adminToken, debtModalCustomer.id, {
        amount: amt,
        payment_method: debtPayMethod,
        note: debtPayNote,
      });
      setDebtModalCustomer(res.customer);
      setDebtEntries((prev) => [res.entry, ...prev]);
      setDebtPayAmount(String(res.customer.debt_balance || 0));
      onNotify(`Đã thu công nợ ${formatVND(amt)} từ ${res.customer.full_name}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi thu công nợ.');
    } finally {
      setSavingDebt(false);
    }
  };

  const handleSaveLead = async (l: Lead) => {
    try {
      await PhucThoApi.updateAdminLead(adminToken, l.id, {
        status: leadStatuses[l.id] || l.status || 'new',
        admin_note: leadNotes[l.id] ?? l.admin_note ?? '',
      });
      onNotify(`Đã cập nhật trạng thái liên hệ #${l.id}.`);
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật Lead.');
    }
  };

  const handleModerateReview = async (
    r: ProductReview,
    patch: { is_approved?: number; is_pinned?: number; admin_reply?: string | null }
  ) => {
    try {
      await PhucThoApi.updateAdminReview(adminToken, r.id, patch);
      onNotify('Đã cập nhật đánh giá / câu hỏi khách hàng.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi duyệt đánh giá.');
    }
  };

  const handleDeleteReview = async (id: number) => {
    try {
      await PhucThoApi.deleteAdminReview(adminToken, id);
      onNotify('Đã xóa đánh giá.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xóa đánh giá.');
    }
  };

  const handleImportReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importAuthor.trim() || importContent.trim().length < 6 || importEvidence.trim().length < 10) {
      onNotify('Vui lòng nhập đầy đủ tên khách, nội dung (≥ 6 ký tự) và ghi chú đối chứng (≥ 10 ký tự).');
      return;
    }
    setImportingReview(true);
    try {
      await PhucThoApi.importAdminReview(adminToken, {
        source: importSource,
        author_name: importAuthor.trim(),
        author_location: importLocation.trim() || undefined,
        product_id: importProductId,
        rating: importRating,
        content: importContent.trim(),
        evidence_note: importEvidence.trim(),
      });
      setImportAuthor('');
      setImportLocation('');
      setImportProductId(0);
      setImportRating(5);
      setImportContent('');
      setImportEvidence('');
      setImportModalOpen(false);
      onNotify('Đã nhập đánh giá từ kênh ngoài và lưu nhật ký đối chứng.');
      await onReload();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi nhập đánh giá từ kênh khác.');
    } finally {
      setImportingReview(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('leads')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'leads' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Leads &amp; Tư vấn ({leads.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('reviews')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'reviews' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Đánh giá &amp; Hỏi đáp ({reviews.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('customers')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
            subTab === 'customers' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Khách hàng ({customers.length})</span>
        </button>
      </div>

      {subTab === 'leads' && (
        <div className="bg-white border border-[#E5E2DC] divide-y divide-[#F0ECE4]">
          {leads.map((l) => {
            const st = leadStatuses[l.id] || l.status || 'new';
            const note = leadNotes[l.id] ?? l.admin_note ?? '';
            return (
              <div key={l.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#FAF7F2] border border-[#E5E2DC] text-[#2D4A3E]">
                      {l.lead_type}
                    </span>
                    <span className="font-bold text-[#2C2A26]">{l.full_name || 'Khách đăng ký'}</span>
                    {l.phone && <span className="text-[#57534E]">· {l.phone}</span>}
                    {l.email && <span className="text-[#57534E]">· {l.email}</span>}
                    <span className="text-[11px] text-[#78716C]">
                      {new Date(l.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  {l.message && <p className="text-[#2C2A26] bg-[#FAF7F2] p-2 border border-[#F0ECE4]">{l.message}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={st}
                    onChange={(e) =>
                      setLeadStatuses((prev) => ({ ...prev, [l.id]: e.target.value as Lead['status'] }))
                    }
                    className="h-8 px-2 border border-[#D8D3C8] bg-white"
                  >
                    <option value="new">Mới tiếp nhận</option>
                    <option value="contacted">Đã liên hệ</option>
                    <option value="converted">Đã chốt đơn</option>
                    <option value="archived">Lưu trữ</option>
                  </select>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setLeadNotes((prev) => ({ ...prev, [l.id]: e.target.value }))}
                    placeholder="Ghi chú CSKH..."
                    className="w-44 h-8 px-2 border border-[#D8D3C8]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveLead(l)}
                    className="inline-flex items-center gap-1 h-8 px-3 bg-[#2D4A3E] text-white font-semibold cursor-pointer"
                  >
                    <Save className="w-3 h-3" />
                    <span>Lưu</span>
                  </button>
                </div>
              </div>
            );
          })}
          {leads.length === 0 && (
            <div className="p-8 text-center text-xs text-[#78716C]">Chưa có yêu cầu tư vấn nào.</div>
          )}
        </div>
      )}

      {subTab === 'reviews' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[#57534E]">
              Quản lý đánh giá thật từ Website &amp; kênh ngoài. Chỉ đơn khớp mã đơn đã giao mới có nhãn <strong>Đã mua hàng</strong>.
            </p>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#1E4D3B] hover:bg-[#163B2D] text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nhập đánh giá từ kênh khác</span>
            </button>
          </div>
          <div className="bg-white border border-[#E5E2DC] divide-y divide-[#F0ECE4]">
          {reviews.map((r) => {
            const prod = r.product_id > 0 ? products.find((p) => p.id === r.product_id) : undefined;
            const replyText = reviewReplies[r.id] ?? r.admin_reply ?? '';
            const sourceTag = (r.source || 'website').toUpperCase();
            return (
              <div key={r.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#2C2A26]">{r.author_name}</span>
                    {r.author_location && (
                      <span className="text-[#78716C]">({r.author_location})</span>
                    )}
                    <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-[#FAF7F2] border border-[#E5E2DC] text-[#57534E]">
                      {sourceTag}
                    </span>
                    {r.order_code && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#F3F4F6] text-[#374151]">
                        Đơn: {r.order_code}
                      </span>
                    )}
                    {r.review_type === 'QA' ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-[#DBEAFE] text-[#1E40AF]">
                        HỎI ĐÁP
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[#B8863B] font-bold">
                        {r.rating} <Star className="w-3 h-3 fill-current" />
                      </span>
                    )}
                    {r.is_verified_buyer === 1 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#EAF3EE] text-[#2D4A3E]">
                        Đã mua hàng
                      </span>
                    )}
                    <span className="text-[#78716C]">
                      · SP:{' '}
                      <strong>
                        {r.product_id === 0
                          ? 'Cửa hàng nói chung'
                          : prod?.title || r.product_title || `#${r.product_id}`}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleModerateReview(r, { is_approved: r.is_approved === 1 ? 0 : 1 })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        r.is_approved === 1
                          ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{r.is_approved === 1 ? 'Đã duyệt' : 'Duyệt hiển thị'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleModerateReview(r, { is_pinned: r.is_pinned === 1 ? 0 : 1 })
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] border cursor-pointer ${
                        r.is_pinned === 1
                          ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                          : 'bg-white text-[#57534E] border-[#D8D3C8]'
                      }`}
                    >
                      <Pin className="w-3 h-3" />
                      <span>{r.is_pinned === 1 ? 'Đã ghim' : 'Ghim'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(r.id)}
                      className="p-1 text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[#2C2A26] bg-[#FAF7F2] p-2.5 border border-[#F0ECE4]">{r.content}</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) =>
                      setReviewReplies((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    placeholder="Nhập phản hồi chính thức từ Thực Dưỡng Phúc Thọ..."
                    className="flex-1 h-8 px-2.5 border border-[#D8D3C8]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleModerateReview(r, { admin_reply: replyText, is_approved: 1 })
                    }
                    className="px-3 h-8 bg-[#2D4A3E] text-white font-semibold cursor-pointer"
                  >
                    Gửi phản hồi
                  </button>
                </div>
              </div>
            );
          })}
          {reviews.length === 0 && (
            <div className="p-8 text-center text-xs text-[#78716C]">Chưa có đánh giá nào.</div>
          )}
          </div>
        </div>
      )}

      {subTab === 'customers' && (
        <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Khách hàng</th>
                <th className="py-2.5 px-3 font-bold">Email / SĐT</th>
                <th className="py-2.5 px-3 font-bold text-right">Số đơn</th>
                <th className="py-2.5 px-3 font-bold text-right">Tổng chi tiêu</th>
                <th className="py-2.5 px-3 font-bold text-right">Công nợ</th>
                <th className="py-2.5 px-4 font-bold text-right">Thu công nợ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4] text-xs">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4 font-semibold text-[#2C2A26]">
                    {c.full_name}
                    {c.customer_group && (
                      <span className="ml-1.5 px-1.5 py-0.5 text-[9px] uppercase bg-[#FAF7F2] border border-[#E5E2DC] text-[#57534E]">
                        {c.customer_group}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[#57534E]">
                    {c.email} {c.phone ? `· ${c.phone}` : ''}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                    {c.orders_count}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#2D4A3E]">
                    {formatVND(c.total_spent)}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right tabular-nums font-extrabold ${
                      (c.debt_balance || 0) > 0 ? 'text-[#C2410C]' : 'text-[#78716C]'
                    }`}
                  >
                    {formatVND(c.debt_balance || 0)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openDebtModal(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Wallet className="w-3 h-3" />
                      <span>Sổ nợ / Thu tiền</span>
                    </button>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#78716C]">
                    Chưa có tài khoản khách hàng đăng ký.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Customer Debt Collection & Ledger Modal */}
      {debtModalCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D8D3C8] w-full max-w-lg max-h-[88vh] overflow-y-auto">
            <div className="px-5 py-3.5 bg-[#2D4A3E] text-white flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase">
                Sổ công nợ — {debtModalCustomer.full_name}
              </span>
              <button
                type="button"
                onClick={() => setDebtModalCustomer(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 text-xs">
              <div className="bg-[#FAF7F2] border border-[#E5E2DC] p-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#2C2A26]">{debtModalCustomer.full_name}</p>
                  <p className="text-[11px] text-[#6B665F]">{debtModalCustomer.phone || debtModalCustomer.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase text-[#6B665F]">Dư nợ hiện tại</p>
                  <p className="text-lg font-extrabold text-[#C2410C] tabular-nums">
                    {formatVND(debtModalCustomer.debt_balance || 0)}
                  </p>
                </div>
              </div>

              <form onSubmit={handleRecordDebtPayment} className="space-y-2.5 border border-[#E5E2DC] p-3">
                <p className="font-bold text-[#2D4A3E] uppercase text-[11px]">Ghi nhận phiếu thu công nợ</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">Số tiền thu (₫) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={debtPayAmount}
                      onChange={(e) => setDebtPayAmount(e.target.value)}
                      className="w-full h-8 px-2 border border-[#D8D3C8] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">Hình thức</label>
                    <select
                      value={debtPayMethod}
                      onChange={(e) => setDebtPayMethod(e.target.value)}
                      className="w-full h-8 px-2 border border-[#D8D3C8] bg-white"
                    >
                      <option value="CASH">Tiền mặt</option>
                      <option value="BANK_TRANSFER_VIETQR">Chuyển khoản BIDV</option>
                    </select>
                  </div>
                </div>
                <input
                  type="text"
                  value={debtPayNote}
                  onChange={(e) => setDebtPayNote(e.target.value)}
                  placeholder="Ghi chú thu công nợ..."
                  className="w-full h-8 px-2 border border-[#D8D3C8]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingDebt}
                    className="px-4 py-1.5 bg-[#2D4A3E] text-white font-bold cursor-pointer"
                  >
                    {savingDebt ? 'Đang ghi...' : 'Xác nhận thu tiền'}
                  </button>
                </div>
              </form>

              <div className="space-y-1.5">
                <p className="font-bold text-[#57534E] uppercase text-[11px]">
                  Lịch sử biến động công nợ ({debtEntries.length})
                </p>
                <div className="divide-y divide-[#F0ECE4] border border-[#E5E2DC] max-h-48 overflow-y-auto">
                  {debtEntries.map((entry) => (
                    <div key={entry.id} className="p-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#2C2A26]">
                          {entry.entry_type === 'payment_in' ? 'Thu công nợ' : 'Ghi nợ đơn hàng'}{' '}
                          {entry.reference_code && (
                            <span className="font-mono text-[10px] text-[#2D4A3E]">
                              ({entry.reference_code})
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-[#78716C]">
                          {entry.note} · {new Date(entry.created_at).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p
                          className={`font-bold ${
                            entry.entry_type === 'payment_in' ? 'text-[#2D4A3E]' : 'text-[#C2410C]'
                          }`}
                        >
                          {entry.entry_type === 'payment_in' ? '-' : '+'}
                          {formatVND(entry.amount)}
                        </p>
                        <p className="text-[10px] text-[#78716C]">
                          Còn: {formatVND(entry.balance_after)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {debtEntries.length === 0 && (
                    <p className="p-4 text-center text-[11px] text-[#78716C]">
                      Chưa có phát sinh công nợ nào.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Import External Channel Review Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D8D3C8] w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-3.5 bg-[#1E4D3B] text-white flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase">
                Nhập đánh giá thật từ kênh ngoài
              </span>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImportReview} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                    Kênh nguồn *
                  </label>
                  <select
                    value={importSource}
                    onChange={(e) => setImportSource(e.target.value as typeof importSource)}
                    className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
                  >
                    <option value="zalo">Zalo</option>
                    <option value="facebook">Facebook</option>
                    <option value="shopee">Shopee</option>
                    <option value="tiktok">TikTok</option>
                    <option value="lazada">Lazada</option>
                    <option value="google">Google</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                    Số sao *
                  </label>
                  <select
                    value={importRating}
                    onChange={(e) => setImportRating(Number(e.target.value))}
                    className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>
                        {s} sao
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                    Tên khách hàng *
                  </label>
                  <input
                    type="text"
                    required
                    value={importAuthor}
                    onChange={(e) => setImportAuthor(e.target.value)}
                    placeholder="VD: Chị Minh Tâm"
                    className="w-full h-9 px-2.5 border border-[#D8D3C8]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                    Khu vực (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={importLocation}
                    onChange={(e) => setImportLocation(e.target.value)}
                    placeholder="VD: Quận 7, TP.HCM"
                    className="w-full h-9 px-2.5 border border-[#D8D3C8]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                  Sản phẩm
                </label>
                <select
                  value={importProductId}
                  onChange={(e) => setImportProductId(Number(e.target.value))}
                  className="w-full h-9 px-2 border border-[#D8D3C8] bg-white"
                >
                  <option value={0}>Cửa hàng Thực Dưỡng Phúc Thọ nói chung</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                  Nội dung đánh giá gốc *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={6}
                  value={importContent}
                  onChange={(e) => setImportContent(e.target.value)}
                  placeholder="Sao chép nguyên văn đánh giá khách hàng gửi trên kênh..."
                  className="w-full p-2.5 border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                  Ghi chú đối chứng (bắt buộc ≥ 10 ký tự, lưu vào Audit Log) *
                </label>
                <input
                  type="text"
                  required
                  minLength={10}
                  value={importEvidence}
                  onChange={(e) => setImportEvidence(e.target.value)}
                  placeholder="VD: Ảnh chụp tin nhắn Zalo ngày 10/04/2026 - đơn Shopee #2604..."
                  className="w-full h-9 px-2.5 border border-[#D8D3C8]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 h-9 border border-[#D8D3C8] text-[#57534E] font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={importingReview}
                  className="px-4 h-9 bg-[#1E4D3B] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {importingReview ? 'Đang lưu...' : 'Lưu & Hiển thị công khai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
