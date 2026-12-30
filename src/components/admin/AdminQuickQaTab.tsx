import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  Download,
  ExternalLink,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Database,
  Image as ImageIcon,
  Upload,
  HelpCircle,
  Save,
} from 'lucide-react';
import type {
  QuickQaAdminOverviewResponse,
  QuickQaItem,
  QuickQaUnansweredItem,
} from '../../types/quickQa';
import { PhucThoApi } from '../../services/api';
import {
  buildQuickQaCsvTemplate,
  buildUnansweredExportCsv,
} from '../../utils/quickQaEngine';

interface AdminQuickQaTabProps {
  adminToken: string | null;
  onNotify?: (msg: string) => void;
}

function downloadTextAsCsv(filename: string, csvContent: string): void {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const AdminQuickQaTab: React.FC<AdminQuickQaTabProps> = ({
  adminToken,
  onNotify,
}) => {
  const [overview, setOverview] = useState<QuickQaAdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'gaps' | 'items' | 'settings'>('gaps');

  // Config inputs
  const [sheetsFolderUrl, setSheetsFolderUrl] = useState('');
  const [mediaFolderUrl, setMediaFolderUrl] = useState('');
  const [syncInterval, setSyncInterval] = useState(30);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);

  // Quick Add / Answer Gap Editor
  const [editingGapId, setEditingGapId] = useState<string | null>(null);
  const [formTopic, setFormTopic] = useState('Nền tảng Thực Dưỡng');
  const [formQuestion, setFormQuestion] = useState('');
  const [formAliases, setFormAliases] = useState('');
  const [formShortAnswer, setFormShortAnswer] = useState('');
  const [formAnswer, setFormAnswer] = useState('');
  const [formCaution, setFormCaution] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formProducts, setFormProducts] = useState('');
  const [formArticles, setFormArticles] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    setError(null);
    try {
      const data = await PhucThoApi.getAdminQuickQaOverview(adminToken);
      setOverview(data);
      setSheetsFolderUrl(data.config.sheets_folder_url);
      setMediaFolderUrl(data.config.media_folder_url);
      setSyncInterval(data.config.auto_sync_interval_minutes || 30);
      setAutoSyncEnabled(data.config.is_auto_sync_enabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải cấu hình Hỏi nhanh.');
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    onNotify?.(msg);
  };

  const handleSyncNow = async () => {
    if (!adminToken) return;
    setSyncing(true);
    setError(null);
    try {
      const res = await PhucThoApi.syncAdminQuickQa(adminToken, { mirror_r2: true });
      notify(
        `Đồng bộ thành công: ${res.summary.sheets_scanned} file Google Sheet, ${res.summary.items_synced} câu hỏi, ${res.summary.media_indexed} ảnh MEDIA (${res.summary.r2_mirrored} ảnh tối ưu R2).`,
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đồng bộ Google Sheets thất bại.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setError(null);
    try {
      await PhucThoApi.updateAdminQuickQaConfig(adminToken, {
        sheets_folder_url: sheetsFolderUrl,
        media_folder_url: mediaFolderUrl,
        auto_sync_interval_minutes: syncInterval,
        is_auto_sync_enabled: autoSyncEnabled,
      });
      notify('Đã lưu cấu hình thư mục Google Sheets, MEDIA và chu kỳ đồng bộ.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu cấu hình.');
    }
  };

  const handleStartAnswerGap = (gap: QuickQaUnansweredItem) => {
    setEditingGapId(gap.id);
    setFormTopic(gap.matched_topic || 'Thực Dưỡng Hiện Đại');
    setFormQuestion(gap.corrected_query || gap.original_query);
    setFormAliases(
      gap.original_query !== gap.corrected_query ? gap.original_query : '',
    );
    setFormShortAnswer('');
    setFormAnswer('');
    setFormCaution('');
    setFormImageUrl('');
    setFormProducts('');
    setFormArticles('');
  };

  const handleSaveQaItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !formQuestion.trim() || !formAnswer.trim()) return;
    setSavingItem(true);
    setError(null);
    try {
      await PhucThoApi.upsertAdminQuickQaItem(adminToken, {
        topic: formTopic,
        question: formQuestion.trim(),
        aliases: formAliases
          .split(/[|;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        short_answer: formShortAnswer.trim(),
        answer: formAnswer.trim(),
        caution: formCaution.trim() || undefined,
        image_url: formImageUrl.trim() || undefined,
        product_handles: formProducts
          .split(/[,|]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        article_slugs: formArticles
          .split(/[,|]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        from_unanswered_id: editingGapId || undefined,
      });
      notify('Đã lưu câu hỏi vào kho Hỏi nhanh và làm mới bộ nhớ đệm KV!');
      setEditingGapId(null);
      setFormQuestion('');
      setFormAliases('');
      setFormShortAnswer('');
      setFormAnswer('');
      setFormCaution('');
      setFormImageUrl('');
      setFormProducts('');
      setFormArticles('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu câu hỏi.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleUploadImageR2 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    setUploadingImg(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
        reader.readAsDataURL(file);
      });
      const res = await PhucThoApi.uploadAdminQuickQaMedia(adminToken, {
        file_name: file.name,
        content_type: file.type || 'image/webp',
        base64_data: dataUrl,
      });
      setFormImageUrl(res.url);
      notify(`Đã tải ảnh tối ưu lên R2: ${res.url}`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh lên R2.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleDeleteItem = async (item: QuickQaItem) => {
    if (!adminToken || item.source === 'core') return;
    try {
      await PhucThoApi.deleteAdminQuickQaItem(adminToken, item.id);
      notify('Đã xóa câu hỏi khỏi kho.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa câu hỏi.');
    }
  };

  const handleDismissGap = async (gapId: string) => {
    if (!adminToken) return;
    try {
      await PhucThoApi.dismissAdminQuickQaUnanswered(adminToken, gapId);
      await loadOverview();
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E7E2D9] p-8 text-center text-sm text-[#78716C]">
        Đang tải phân hệ Hỏi Nhanh Thực Dưỡng...
      </div>
    );
  }

  const cfg = overview?.config;
  const pendingGaps = (overview?.unanswered || []).filter((u) => u.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Header & Primary Sync Controls */}
      <div className="bg-white border border-[#E7E2D9] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2D4A3E] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hỏi Nhanh Thực Dưỡng · Google Sheets + Cloudflare KV/R2</span>
          </p>
          <h2 className="mt-1 font-serif-display text-xl font-bold text-[#1C1917]">
            Quản trị Kho Hỏi Đáp &amp; Nâng cấp Độ Phủ Tri Thức
          </h2>
          <p className="mt-1 text-xs text-[#6B645C]">
            Tự động đồng bộ Google Sheets từ Drive, lưu đệm Cloudflare KV 24 giờ (0 truy vấn D1 khi khách hỏi) và thu thập câu hỏi mới để mở rộng độ phủ 100%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadTextAsCsv('mau-google-sheet-hoi-nhanh-phuc-tho.csv', buildQuickQaCsvTemplate())
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#D8D2C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#1C1917] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Tải mẫu CSV Google Sheet
          </button>

          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2D4A3E] hover:bg-[#1E352B] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Đang quét Google Sheets...' : 'Đồng bộ Google Sheets & MEDIA'}
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div className="p-3.5 bg-[#F2F7F4] border border-[#C8DCD0] text-xs text-[#1E3A2F] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Metrics Grid */}
      {cfg && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-[#E7E2D9] p-4">
            <p className="text-[11px] text-[#78716C] uppercase font-semibold">Độ phủ tri thức</p>
            <p className="mt-1 text-2xl font-bold text-[#2D4A3E] tabular-nums">
              {cfg.coverage_percent}%
            </p>
            <p className="text-[11px] text-[#6B645C]">
              {cfg.total_unanswered} câu hỏi mới cần bổ sung
            </p>
          </div>
          <div className="bg-white border border-[#E7E2D9] p-4">
            <p className="text-[11px] text-[#78716C] uppercase font-semibold">Tổng câu hỏi</p>
            <p className="mt-1 text-2xl font-bold text-[#1C1917] tabular-nums">
              {cfg.total_items}
            </p>
            <p className="text-[11px] text-[#6B645C] tabular-nums">
              {cfg.sheet_items} Sheet · {cfg.admin_items} Admin · {cfg.core_items} Cốt lõi
            </p>
          </div>
          <div className="bg-white border border-[#E7E2D9] p-4">
            <p className="text-[11px] text-[#78716C] uppercase font-semibold">Google Sheets</p>
            <p className="mt-1 text-2xl font-bold text-[#1C1917] tabular-nums">
              {cfg.total_sheets_scanned}
            </p>
            <a
              href={cfg.sheets_folder_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold text-[#2D4A3E] hover:underline inline-flex items-center gap-1"
            >
              Mở thư mục Drive <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="bg-white border border-[#E7E2D9] p-4">
            <p className="text-[11px] text-[#78716C] uppercase font-semibold">Ảnh MEDIA / R2</p>
            <p className="mt-1 text-2xl font-bold text-[#1C1917] tabular-nums">
              {cfg.total_media_indexed}
            </p>
            <a
              href={cfg.media_folder_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold text-[#2D4A3E] hover:underline inline-flex items-center gap-1"
            >
              Mở thư mục MEDIA <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="bg-white border border-[#E7E2D9] p-4">
            <p className="text-[11px] text-[#78716C] uppercase font-semibold">Hạ tầng Free</p>
            <p className="mt-1 text-sm font-bold text-[#2D4A3E]">
              {cfg.kv_cached ? 'Edge + KV 24h' : 'D1 Active'}
            </p>
            <p className="text-[11px] text-[#6B645C]">
              API Key: {cfg.server_api_key_configured ? 'Đã sẵn sàng' : 'Chưa cấu hình'} · R2:{' '}
              {cfg.r2_configured ? 'Bật' : 'Drive'}
            </p>
          </div>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="border-b border-[#E7E2D9] flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('gaps')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeSubTab === 'gaps'
              ? 'border-[#2D4A3E] text-[#2D4A3E]'
              : 'border-transparent text-[#6B645C] hover:text-[#1C1917]'
          }`}
        >
          Câu hỏi cần bổ sung ({pendingGaps.length}) &amp; Thêm nhanh
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('items')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeSubTab === 'items'
              ? 'border-[#2D4A3E] text-[#2D4A3E]'
              : 'border-transparent text-[#6B645C] hover:text-[#1C1917]'
          }`}
        >
          Kho câu hỏi đang hoạt động ({overview?.items.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('settings')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
            activeSubTab === 'settings'
              ? 'border-[#2D4A3E] text-[#2D4A3E]'
              : 'border-transparent text-[#6B645C] hover:text-[#1C1917]'
          }`}
        >
          Cấu hình Drive Sheets, MEDIA &amp; Lịch sử đồng bộ
        </button>
      </div>

      {/* TAB 1: Gap Inbox & Quick Answer Composer */}
      {activeSubTab === 'gaps' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Gap Queue */}
          <div className="lg:col-span-5 bg-white border border-[#E7E2D9] flex flex-col">
            <div className="p-4 border-b border-[#E7E2D9] bg-[#FAF8F4] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#2D4A3E]" />
                <h3 className="text-sm font-bold text-[#1C1917]">
                  Khách vừa hỏi chưa có trong kho ({pendingGaps.length})
                </h3>
              </div>
              {pendingGaps.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadTextAsCsv(
                      'cau-hoi-can-bo-sung-google-sheet.csv',
                      buildUnansweredExportCsv(pendingGaps),
                    )
                  }
                  className="text-[11px] font-semibold text-[#2D4A3E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Xuất CSV
                </button>
              )}
            </div>

            <div className="divide-y divide-[#F0ECE4] max-h-[540px] overflow-y-auto">
              {pendingGaps.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#78716C] space-y-2">
                  <CheckCircle2 className="w-7 h-7 text-[#2D4A3E] mx-auto" />
                  <p className="font-semibold text-[#1C1917]">Độ phủ hiện tại rất tốt!</p>
                  <p>
                    Khi có khách đặt câu hỏi mới chưa khớp độ chính xác cao trong kho, câu hỏi sẽ tự động hiện tại đây để bạn bổ sung chỉ với 1 bấm.
                  </p>
                </div>
              ) : (
                pendingGaps.map((gap) => (
                  <div key={gap.id} className="p-3.5 space-y-2 hover:bg-[#FAF8F4]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#1C1917] leading-snug">
                          {gap.corrected_query}
                        </p>
                        {gap.original_query !== gap.corrected_query && (
                          <p className="text-[11px] text-[#78716C]">
                            Gốc khách gõ: &ldquo;{gap.original_query}&rdquo;
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-[#9A5B13] tabular-nums shrink-0">
                        {gap.hit_count} lượt
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B645C]">
                      <span>{gap.matched_topic}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartAnswerGap(gap)}
                          className="px-2.5 py-1 bg-[#2D4A3E] text-white font-semibold hover:bg-[#1E352B] cursor-pointer"
                        >
                          Trả lời ngay
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissGap(gap.id)}
                          className="text-[#78716C] hover:text-[#991B1B] cursor-pointer"
                        >
                          Bỏ qua
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: Add/Edit Quick Q&A Form */}
          <form
            onSubmit={handleSaveQaItem}
            className="lg:col-span-7 bg-white border border-[#E7E2D9] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE2] pb-3">
              <h3 className="text-sm font-bold text-[#1C1917] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#2D4A3E]" />
                <span>
                  {editingGapId
                    ? 'Đang bổ sung câu trả lời cho câu hỏi khách vừa hỏi'
                    : 'Thêm nhanh câu hỏi & câu trả lời mới'}
                </span>
              </h3>
              {editingGapId && (
                <button
                  type="button"
                  onClick={() => setEditingGapId(null)}
                  className="text-xs text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                >
                  Hủy chọn
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Chủ đề / Nhóm bệnh
                </label>
                <input
                  type="text"
                  value={formTopic}
                  onChange={(e) => setFormTopic(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Từ khóa / Câu hỏi tương tự (ngăn cách bằng dấu |)
                </label>
                <input
                  type="text"
                  value={formAliases}
                  onChange={(e) => setFormAliases(e.target.value)}
                  placeholder="vd: tieu duong an sua hat|sua hat khong duong"
                  className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Câu hỏi chuẩn *
              </label>
              <input
                type="text"
                required
                value={formQuestion}
                onChange={(e) => setFormQuestion(e.target.value)}
                placeholder="VD: Người bị tiểu đường có uống được sữa hạt mè đen không?"
                className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Tóm tắt nhanh (1–2 câu nổi bật đầu câu trả lời)
              </label>
              <input
                type="text"
                value={formShortAnswer}
                onChange={(e) => setFormShortAnswer(e.target.value)}
                placeholder="Tóm tắt ngắn gọn kết luận chính..."
                className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Câu trả lời chi tiết *
              </label>
              <textarea
                rows={5}
                required
                value={formAnswer}
                onChange={(e) => setFormAnswer(e.target.value)}
                placeholder="Hướng dẫn chi tiết cách ăn, liều lượng, nguyên tắc Thực Dưỡng Hiện Đại..."
                className="w-full p-3 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Sản phẩm gợi ý (handle hoặc từ khóa, cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={formProducts}
                  onChange={(e) => setFormProducts(e.target.value)}
                  placeholder="vd: gao-lut-tim, tra-binh-minh, canh-duong-sinh"
                  className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Bài viết liên quan (slug, cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={formArticles}
                  onChange={(e) => setFormArticles(e.target.value)}
                  placeholder="vd: thuc-don-7-ngay-kiem-soat-duong-huyet"
                  className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Lưu ý an toàn y khoa (nếu có bệnh nền)
                </label>
                <input
                  type="text"
                  value={formCaution}
                  onChange={(e) => setFormCaution(e.target.value)}
                  placeholder="VD: Giữ đúng phác đồ thuốc của bác sĩ..."
                  className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Ảnh minh họa (URL R2/Drive hoặc tải trực tiếp lên R2)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="/media/quickqa/... hoặc tên ảnh MEDIA"
                    className="flex-1 min-w-0 px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                  />
                  <label className="inline-flex items-center gap-1 px-2.5 py-2 bg-[#FAF8F4] border border-[#D8D2C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2D4A3E] cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? 'Đang tải...' : 'R2'}</span>
                    <input
                      type="file"
                      accept="image/webp,image/jpeg,image/png"
                      className="hidden"
                      onChange={handleUploadImageR2}
                      disabled={uploadingImg}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingItem}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2D4A3E] hover:bg-[#1E352B] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingItem ? 'Đang lưu & cập nhật KV...' : 'Lưu vào Kho Hỏi Nhanh'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Active Q&A Items Directory */}
      {activeSubTab === 'items' && (
        <div className="bg-white border border-[#E7E2D9] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F4] border-b border-[#E7E2D9] text-[#57534E]">
                <th className="py-3 px-4 font-semibold">Câu hỏi &amp; Tóm tắt</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Chủ đề</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Nguồn</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Ảnh</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {(overview?.items || []).map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF8F4]">
                  <td className="py-3 px-4 max-w-md">
                    <p className="font-semibold text-[#1C1917] leading-snug">{item.question}</p>
                    <p className="text-[11px] text-[#6B645C] line-clamp-1 mt-0.5">
                      {item.short_answer}
                    </p>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-[#2D4A3E] font-medium">
                    {item.topic}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-[#57534E]">
                    {item.source === 'google_sheet'
                      ? `Sheet (${item.source_sheet_name || 'Drive'})`
                      : item.source === 'admin'
                        ? 'Admin thêm'
                        : 'Cốt lõi'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {item.image_url ? (
                      <ImageIcon className="w-4 h-4 text-[#2D4A3E]" />
                    ) : (
                      <span className="text-[#A8A29E]">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    {item.source !== 'core' ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item)}
                        className="text-[#991B1B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#78716C]">Mặc định</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Drive Folder Config & Sync Logs */}
      {activeSubTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveConfig}
            className="lg:col-span-6 bg-white border border-[#E7E2D9] p-5 space-y-4"
          >
            <h3 className="text-sm font-bold text-[#1C1917] flex items-center gap-1.5">
              <Database className="w-4 h-4 text-[#2D4A3E]" />
              <span>Cấu hình Thư mục Google Sheets &amp; MEDIA</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Link hoặc ID thư mục Google Drive chứa các file Google Sheets câu hỏi
              </label>
              <input
                type="text"
                value={sheetsFolderUrl}
                onChange={(e) => setSheetsFolderUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                Link hoặc ID thư mục Google Drive MEDIA (ảnh minh họa tự đồng bộ/mirror lên R2)
              </label>
              <input
                type="text"
                value={mediaFolderUrl}
                onChange={(e) => setMediaFolderUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  Chu kỳ tự động đồng bộ nền (phút)
                </label>
                <input
                  type="number"
                  min={10}
                  max={1440}
                  value={syncInterval}
                  onChange={(e) => setSyncInterval(Number(e.target.value || 30))}
                  className="w-28 px-3 py-2 text-xs border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1917] mt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSyncEnabled}
                  onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                />
                <span>Bật tự đồng bộ ngầm (Cloudflare Edge + KV 24h)</span>
              </label>
            </div>

            <button
              type="submit"
              className="px-4 py-2 bg-[#2D4A3E] hover:bg-[#1E352B] text-white text-xs font-semibold cursor-pointer"
            >
              Lưu cấu hình
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-[#E7E2D9] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1C1917]">
              Lịch sử đồng bộ Google Sheets gần nhất
            </h3>
            {(overview?.logs || []).length === 0 ? (
              <p className="text-xs text-[#78716C]">
                Chưa có lượt đồng bộ nào. Bấm &ldquo;Đồng bộ Google Sheets &amp; MEDIA&rdquo; ở góc trên để quét dữ liệu lần đầu.
              </p>
            ) : (
              <div className="divide-y divide-[#F0ECE4] max-h-72 overflow-y-auto text-xs">
                {(overview?.logs || []).map((log) => (
                  <div key={log.id} className="py-2.5 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold ${
                          log.status === 'success' ? 'text-[#2D4A3E]' : 'text-[#991B1B]'
                        }`}
                      >
                        {log.status === 'success' ? 'Thành công' : 'Lỗi đồng bộ'} ({log.trigger_source})
                      </span>
                      <span className="text-[11px] text-[#78716C] tabular-nums">
                        {new Date(log.finished_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#57534E] tabular-nums">
                      {log.sheets_scanned} Sheet · {log.items_synced} câu hỏi · {log.media_indexed}{' '}
                      ảnh MEDIA · {log.r2_mirrored} ảnh tối ưu R2
                    </p>
                    {log.error_message && (
                      <p className="text-[11px] text-[#991B1B]">{log.error_message}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
