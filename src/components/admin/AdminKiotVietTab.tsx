import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownLeft,
  Webhook,
  Database,
  FileSpreadsheet,
  Upload,
  Download,
  GitCompareArrows,
  Play,
  History,
  CheckSquare,
  Square,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  AdminUser,
  HaravanDryRunMatchRow,
  HaravanImportMode,
  HaravanParsedProduct,
  KiotVietImportPreviewRow,
  KvEntityMapping,
  KvSyncConfig,
  KvSyncJob,
  KvWebhookEvent,
  SyncHaravanRunRecord,
} from '../../types/commerce';
import { isFullPrivilegedRole } from '../../data/adminUsers';
import { PhucThoApi } from '../../services/api';

interface AdminKiotVietTabProps {
  adminToken: string;
  currentAdmin: AdminUser;
  onNotify: (msg: string) => void;
  onReload?: () => Promise<void>;
}

type FeatureSection = 'bridge' | 'kiotviet-csv' | 'haravan-sync';

const ENTITY_OPTIONS = [
  { key: 'product', label: 'Sản phẩm (Products)' },
  { key: 'inventory', label: 'Tồn kho (Inventory)' },
  { key: 'order', label: 'Đơn hàng (Orders)' },
  { key: 'invoice', label: 'Hóa đơn POS (Invoices)' },
  { key: 'customer', label: 'Khách hàng (Customers)' },
];

const SAMPLE_KIOTVIET_CSV = `Mã hàng,Tên hàng,Loại hàng,Nhóm hàng,ĐVT,Giá bán,Giá vốn,Tồn kho
PT-DM-01,Dưỡng Mệnh Phúc Thọ 500g,Hàng hóa,Thực phẩm nền tảng,Hộp 500g,285000,190000,45
PT-CDT-01,Canh Dưỡng Sinh Túi Lọc,Hàng hóa,Trà & Canh dưỡng sinh,Hộp 60 gói,360000,245000,32
DV-SHIP,Phí giao hàng nội thành,Dịch vụ,Vận chuyển,Lần,30000,0,0`;

const SAMPLE_HARAVAN_CSV = `Handle,Title,Body (HTML),Vendor,Type,Tags,Variant SKU,Variant Price,Variant Compare At Price,Variant Grams,Image Src
canh-duong-sinh-60-goi,Canh Dưỡng Sinh 60 gói,<p>Canh dưỡng sinh thực dưỡng nguyên bản hộp 60 gói tiện lợi.</p>,Phúc Thọ,Trà & Canh,"thuc-duong,canh-duong-sinh",PT-CDT-01,360000,390000,300,
bot-san-day-nguyen-chat-500g,Bột Sắn Dây Nguyên Chất 500g,<p>Bột sắn dây nguyên chất lọc nhiều nước, sấy tự nhiên 0,5kg.</p>,Phúc Thọ,Tinh bột thực dưỡng,"san-day,500g",PT-BSD-500,195000,220000,500,`;

const formatVnd = (value: number | null | undefined) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${Math.round(value).toLocaleString('vi-VN')}₫`;
};

const triggerTextDownload = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

export const AdminKiotVietTab: React.FC<AdminKiotVietTabProps> = ({
  adminToken,
  currentAdmin,
  onNotify,
  onReload,
}) => {
  const canEditConfig = isFullPrivilegedRole(currentAdmin.role);
  const [featureSection, setFeatureSection] = useState<FeatureSection>('bridge');

  // --- Sub-tab 1: KiotViet 2-Way Bridge (OAuth2 + Webhook) ---
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);

  const [config, setConfig] = useState<KvSyncConfig | null>(null);
  const [stats, setStats] = useState({
    mappings_count: 0,
    pending_jobs: 0,
    success_jobs: 0,
    failed_jobs: 0,
    dead_letter_jobs: 0,
    webhook_events_count: 0,
  });
  const [jobs, setJobs] = useState<KvSyncJob[]>([]);
  const [webhooks, setWebhooks] = useState<KvWebhookEvent[]>([]);
  const [mappings, setMappings] = useState<KvEntityMapping[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [bridgeSubTab, setBridgeSubTab] = useState<'jobs' | 'webhooks' | 'mappings'>('jobs');

  // --- Sub-tab 2: KiotViet Excel/CSV Import & Orders Export ---
  const [kvCsvText, setKvCsvText] = useState('');
  const [kvFilename, setKvFilename] = useState('');
  const [kvPreviewLoading, setKvPreviewLoading] = useState(false);
  const [kvApplyLoading, setKvApplyLoading] = useState(false);
  const [kvExportingOrders, setKvExportingOrders] = useState(false);
  const [kvPreviewRows, setKvPreviewRows] = useState<KiotVietImportPreviewRow[]>([]);
  const [kvPreviewSummary, setKvPreviewSummary] = useState<{
    total_rows: number;
    matched_count: number;
    new_sku_count: number;
    skipped_service_count: number;
    error_count: number;
  } | null>(null);
  const [kvSelectedSkus, setKvSelectedSkus] = useState<string[]>([]);
  const [kvConfirmApply, setKvConfirmApply] = useState(false);

  // --- Sub-tab 3: Haravan 1-Way 4-Tier Dry-Run, Batch Sync & Rollback ---
  const [hrvInputText, setHrvInputText] = useState('');
  const [hrvFilename, setHrvFilename] = useState('');
  const [hrvInputFormat, setHrvInputFormat] = useState<'auto' | 'csv' | 'json'>('auto');
  const [hrvDryRunLoading, setHrvDryRunLoading] = useState(false);
  const [hrvParsedProducts, setHrvParsedProducts] = useState<HaravanParsedProduct[]>([]);
  const [hrvMatches, setHrvMatches] = useState<HaravanDryRunMatchRow[]>([]);
  const [hrvCandidates, setHrvCandidates] = useState<
    Array<{ id: number; title: string; sku: string; handle: string; is_public: number; price: number }>
  >([]);
  const [hrvSummary, setHrvSummary] = useState<{
    total: number;
    matched_count: number;
    unmatched_count: number;
    tier0_count: number;
    tier1_count: number;
    tier2_count: number;
    tier3_count: number;
  } | null>(null);
  const [hrvManualOverrides, setHrvManualOverrides] = useState<Record<string, number | null>>({});
  const [hrvMode, setHrvMode] = useState<HaravanImportMode>('patch_missing');
  const [hrvMirrorImages, setHrvMirrorImages] = useState(true);
  const [hrvRunning, setHrvRunning] = useState(false);
  const [hrvProgress, setHrvProgress] = useState<{
    processed: number;
    total: number;
    matched: number;
    created: number;
    imagesSynced: number;
    hidden: number;
    runId: string | null;
  } | null>(null);
  const [hrvRuns, setHrvRuns] = useState<SyncHaravanRunRecord[]>([]);
  const [hrvMappingsCount, setHrvMappingsCount] = useState(0);
  const [hrvConfirmRollbackId, setHrvConfirmRollbackId] = useState<string | null>(null);
  const [hrvRollingBackId, setHrvRollingBackId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, jobsRes, hrvRunsRes] = await Promise.all([
        PhucThoApi.getKiotVietConfig(adminToken),
        PhucThoApi.getKiotVietJobs(adminToken, statusFilter),
        PhucThoApi.getHaravanSyncRuns(adminToken).catch(() => ({
          runs: [] as SyncHaravanRunRecord[],
          mappings_count: 0,
        })),
      ]);
      setConfig(cfgRes.config);
      setStats(cfgRes.stats);
      setJobs(jobsRes.jobs);
      setWebhooks(jobsRes.webhook_events);
      setMappings(jobsRes.mappings);
      setHrvRuns(hrvRunsRes.runs || []);
      setHrvMappingsCount(hrvRunsRes.mappings_count || 0);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải cấu hình đồng bộ KiotViet.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, statusFilter, onNotify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // --- Handlers: Sub-tab 1 (Bridge) ---
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || !canEditConfig) return;
    setSaving(true);
    try {
      const res = await PhucThoApi.updateKiotVietConfig(adminToken, config);
      setConfig(res.config);
      onNotify('Đã lưu cấu hình đồng bộ 2 chiều KiotViet.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu cấu hình KiotViet.');
    } finally {
      setSaving(false);
    }
  };

  const handleTrigger = async (entityType: string, direction: 'push' | 'pull') => {
    const key = `${direction}:${entityType}`;
    setTriggering(key);
    try {
      const res = await PhucThoApi.triggerKiotVietSync(adminToken, {
        entity_type: entityType,
        direction,
      });
      onNotify(
        `Tác vụ ${direction.toUpperCase()} ${entityType} (#${res.job.id}) kết thúc với trạng thái: ${res.job.status.toUpperCase()}.`
      );
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể kích hoạt đồng bộ KiotViet.');
    } finally {
      setTriggering(null);
    }
  };

  const handleRetryJob = async (jobId: number) => {
    setRetryingId(jobId);
    try {
      const res = await PhucThoApi.retryKiotVietJob(adminToken, jobId);
      onNotify(
        `Đã chạy lại Job #${jobId} (Lần ${res.job.retry_count}/${res.job.max_retries}) -> ${res.job.status.toUpperCase()}.`
      );
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi chạy lại job đồng bộ.');
    } finally {
      setRetryingId(null);
    }
  };

  // --- Handlers: Sub-tab 2 (KiotViet CSV/Excel) ---
  const handleKvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setKvCsvText(text);
      setKvFilename(file.name);
      setKvPreviewRows([]);
      setKvPreviewSummary(null);
      setKvSelectedSkus([]);
      setKvConfirmApply(false);
      onNotify(`Đã đọc file "${file.name}". Bấm "Phân tích & Xem trước" để đối soát SKU.`);
    } catch {
      onNotify('Không thể đọc nội dung file CSV/TSV.');
    } finally {
      e.target.value = '';
    }
  };

  const handleKvPreview = async () => {
    if (!kvCsvText.trim()) {
      onNotify('Vui lòng tải file CSV/TSV hoặc dán bảng từ Excel KiotViet trước.');
      return;
    }
    setKvPreviewLoading(true);
    setKvConfirmApply(false);
    try {
      const res = await PhucThoApi.kiotVietImport(adminToken, {
        mode: 'preview',
        csv_text: kvCsvText,
      });
      const rows = res.rows || [];
      setKvPreviewRows(rows);
      setKvPreviewSummary(res.summary);
      const matchedSkus = rows
        .filter((r) => r.status === 'matched_update' && (r.matched_sku || r.sku))
        .map((r) => (r.matched_sku || r.sku).toUpperCase());
      setKvSelectedSkus(Array.from(new Set(matchedSkus)));
      onNotify(
        `Đã đối soát ${res.summary.total_rows} dòng: ${res.summary.matched_count} SKU khớp sẵn sàng cập nhật, ${res.summary.skipped_service_count} dòng dịch vụ tự bỏ qua.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi phân tích file KiotViet.');
    } finally {
      setKvPreviewLoading(false);
    }
  };

  const toggleKvSkuSelection = (skuKey: string) => {
    const normalized = skuKey.toUpperCase();
    setKvSelectedSkus((prev) =>
      prev.includes(normalized) ? prev.filter((item) => item !== normalized) : [...prev, normalized]
    );
  };

  const toggleAllKvMatched = () => {
    const allMatched = Array.from(
      new Set(
        kvPreviewRows
          .filter((r) => r.status === 'matched_update' && (r.matched_sku || r.sku))
          .map((r) => (r.matched_sku || r.sku).toUpperCase())
      )
    );
    if (kvSelectedSkus.length === allMatched.length) {
      setKvSelectedSkus([]);
    } else {
      setKvSelectedSkus(allMatched);
    }
  };

  const handleKvApply = async () => {
    if (kvSelectedSkus.length === 0) {
      onNotify('Vui lòng chọn ít nhất 1 SKU khớp để áp dụng cập nhật.');
      return;
    }
    setKvApplyLoading(true);
    try {
      const res = await PhucThoApi.kiotVietImport(adminToken, {
        mode: 'apply',
        csv_text: kvCsvText,
        selected_skus: kvSelectedSkus,
      });
      setKvConfirmApply(false);
      onNotify(
        `Đã áp dụng cập nhật ${res.updated_count ?? 0} sản phẩm theo mã SKU chuẩn (bỏ qua ${res.skipped_count ?? 0} dòng).`
      );
      await Promise.all([loadAll(), onReload ? onReload() : Promise.resolve()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể áp dụng cập nhật KiotViet.');
    } finally {
      setKvApplyLoading(false);
    }
  };

  const handleExportKiotVietOrders = async () => {
    setKvExportingOrders(true);
    try {
      const { csvText, filename } = await PhucThoApi.downloadKiotVietOrdersCsv(adminToken);
      triggerTextDownload(csvText, filename, 'text/csv;charset=utf-8;');
      onNotify(`Đã xuất file "${filename}" chuẩn cột nhập đơn KiotViet.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xuất CSV đơn hàng KiotViet.');
    } finally {
      setKvExportingOrders(false);
    }
  };

  // --- Handlers: Sub-tab 3 (Haravan 1-Way Sync) ---
  const handleHrvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setHrvInputText(text);
      setHrvFilename(file.name);
      if (file.name.toLowerCase().endsWith('.json')) {
        setHrvInputFormat('json');
      } else {
        setHrvInputFormat('csv');
      }
      setHrvParsedProducts([]);
      setHrvMatches([]);
      setHrvSummary(null);
      setHrvManualOverrides({});
      onNotify(`Đã đọc file Haravan "${file.name}". Bấm "Chạy Dry-Run Đối soát 4 Tầng" để xem kết quả.`);
    } catch {
      onNotify('Không thể đọc file Haravan.');
    } finally {
      e.target.value = '';
    }
  };

  const handleHrvDryRun = async () => {
    const raw = hrvInputText.trim();
    if (!raw) {
      onNotify('Vui lòng tải file Haravan CSV/JSON hoặc dán nội dung trước khi chạy Dry-Run.');
      return;
    }
    setHrvDryRunLoading(true);
    try {
      const looksJson =
        hrvInputFormat === 'json' ||
        (hrvInputFormat === 'auto' && (raw.startsWith('{') || raw.startsWith('[')));
      const res = await PhucThoApi.runHaravanDryRun(
        adminToken,
        looksJson ? { json_text: raw } : { csv_text: raw }
      );
      setHrvParsedProducts(res.parsed_products || []);
      setHrvMatches(res.matches || []);
      setHrvCandidates(res.candidates || []);
      setHrvSummary(res.summary);
      setHrvRuns(res.runs || hrvRuns);
      setHrvManualOverrides({});
      setHrvProgress(null);
      onNotify(
        `Dry-Run hoàn tất ${res.summary.total} sản phẩm: ${res.summary.matched_count} khớp (T0:${res.summary.tier0_count}, T1:${res.summary.tier1_count}, T2:${res.summary.tier2_count}, T3:${res.summary.tier3_count}), ${res.summary.unmatched_count} chưa khớp.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi chạy Dry-Run đối soát Haravan.');
    } finally {
      setHrvDryRunLoading(false);
    }
  };

  const handleRunHaravanBatches = async () => {
    if (hrvParsedProducts.length === 0) {
      onNotify('Hãy chạy Dry-Run trước khi thực thi đồng bộ Haravan.');
      return;
    }
    setHrvRunning(true);
    const total = hrvParsedProducts.length;
    let activeRunId: string | undefined;
    let matchedTotal = 0;
    let createdTotal = 0;
    let imagesTotal = 0;
    let hiddenTotal = 0;
    const processedIds = new Set<number>();

    try {
      if (hrvMode === 'one_way_cutover') {
        const startRes = await PhucThoApi.startHaravanCutover(adminToken);
        activeRunId = startRes.run.id;
      }

      setHrvProgress({
        processed: 0,
        total,
        matched: 0,
        created: 0,
        imagesSynced: 0,
        hidden: 0,
        runId: activeRunId || null,
      });

      const itemsWithOverrides: HaravanParsedProduct[] = hrvParsedProducts.map((item) => {
        const key = item.haravan_product_id || item.handle;
        if (Object.prototype.hasOwnProperty.call(hrvManualOverrides, key)) {
          return {
            ...item,
            manual_d1_product_id: hrvManualOverrides[key],
          };
        }
        return item;
      });

      const BATCH_SIZE = 5;
      for (let i = 0; i < itemsWithOverrides.length; i += BATCH_SIZE) {
        const chunk = itemsWithOverrides.slice(i, i + BATCH_SIZE);
        const isLastBatch = i + BATCH_SIZE >= itemsWithOverrides.length;
        const res = await PhucThoApi.runHaravanImportBatch(adminToken, {
          items: chunk,
          mode: hrvMode,
          run_id: activeRunId,
          mirror_images: hrvMirrorImages,
          finalize_cutover: hrvMode === 'one_way_cutover' && isLastBatch,
          imported_d1_ids: isLastBatch ? Array.from(processedIds) : undefined,
        });

        for (const id of res.processed_d1_ids || []) {
          processedIds.add(id);
        }
        matchedTotal += res.matched_count || 0;
        createdTotal += res.created_count || 0;
        imagesTotal += res.images_synced_count || 0;
        hiddenTotal += res.hidden_count || 0;

        setHrvProgress({
          processed: Math.min(i + chunk.length, total),
          total,
          matched: matchedTotal,
          created: createdTotal,
          imagesSynced: imagesTotal,
          hidden: hiddenTotal,
          runId: activeRunId || res.run?.id || null,
        });
      }

      onNotify(
        `Đồng bộ Haravan (${hrvMode}) hoàn tất: ${matchedTotal} khớp cập nhật, ${createdTotal} tạo mới, ${imagesTotal} ảnh mirror về R2${hiddenTotal > 0 ? `, ${hiddenTotal} SP ẩn khi cutover` : ''}.`
      );
      await Promise.all([loadAll(), onReload ? onReload() : Promise.resolve()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi trong quá trình chạy batch đồng bộ Haravan.');
    } finally {
      setHrvRunning(false);
    }
  };

  const handleRollbackRun = async (runId: string) => {
    setHrvRollingBackId(runId);
    try {
      const res = await PhucThoApi.rollbackHaravanCutover(adminToken, runId);
      setHrvConfirmRollbackId(null);
      onNotify(
        `Đã Rollback phiên ${runId}: khôi phục ${res.restored_products_count} sản phẩm & ${res.restored_collections_count} danh mục.`
      );
      await Promise.all([loadAll(), onReload ? onReload() : Promise.resolve()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể Rollback phiên đồng bộ Haravan.');
    } finally {
      setHrvRollingBackId(null);
    }
  };

  const statusBadge = (st: KvSyncJob['status']) => {
    switch (st) {
      case 'success':
        return 'bg-[#EAF3EE] text-[#2D4A3E]';
      case 'failed':
        return 'bg-[#FEF3C7] text-[#92400E]';
      case 'dead_letter':
        return 'bg-[#FEE2E2] text-[#991B1B]';
      case 'processing':
        return 'bg-[#DBEAFE] text-[#1E40AF]';
      default:
        return 'bg-[#F3F4F6] text-[#4B5563]';
    }
  };

  const matchTierBadge = (method: HaravanDryRunMatchRow['match_method']) => {
    switch (method) {
      case 'manual_override':
      case 'saved_map':
        return { label: 'Tier 0 · Map/Thủ công', cls: 'bg-[#EDE9FE] text-[#5B21B6]' };
      case 'sku_or_slug_exact':
        return { label: 'Tier 1 · SKU/Handle 100%', cls: 'bg-[#EAF3EE] text-[#2D4A3E]' };
      case 'normalized_name':
        return { label: 'Tier 2 · Tên+Quy cách 95%', cls: 'bg-[#DBEAFE] text-[#1E40AF]' };
      case 'token_jaccard':
        return { label: 'Tier 3 · Jaccard ≥ 72%', cls: 'bg-[#FEF3C7] text-[#92400E]' };
      default:
        return { label: 'Chưa khớp', cls: 'bg-[#FEE2E2] text-[#991B1B]' };
    }
  };

  if (loading && !config) {
    return (
      <div className="bg-white border border-[#E5E2DC] p-8 text-center text-xs text-[#78716C]">
        Đang tải trung tâm Đồng bộ KiotViet &amp; Haravan...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top-Level 3-Feature Switcher (Single Canonical SKU Architecture) */}
      <div className="bg-white border border-[#E5E2DC] p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFeatureSection('bridge')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              featureSection === 'bridge'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#F0ECE4]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>1. Cầu nối KiotViet 2 Chiều (API/Webhook)</span>
          </button>
          <button
            type="button"
            onClick={() => setFeatureSection('kiotviet-csv')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              featureSection === 'kiotviet-csv'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#F0ECE4]'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>2. Đọc/Xuất Excel &amp; CSV KiotViet</span>
          </button>
          <button
            type="button"
            onClick={() => setFeatureSection('haravan-sync')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              featureSection === 'haravan-sync'
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-[#FAF7F2] text-[#57534E] hover:bg-[#F0ECE4]'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>3. Đối soát &amp; Đồng bộ Haravan 1 Chiều</span>
            {hrvRuns.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-[#B8863B] text-white">
                {hrvRuns.length}
              </span>
            )}
          </button>
        </div>

        <div className="text-[11px] text-[#57534E] flex items-center gap-2">
          <span className="px-2 py-1 bg-[#FAF7F2] border border-[#E5E2DC] font-mono">
            Khóa chuẩn duy nhất: <strong>sku</strong>
          </span>
          <span className="px-2 py-1 bg-[#EAF3EE] text-[#2D4A3E] font-semibold">
            {hrvMappingsCount} ánh xạ Haravan
          </span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SUB-TAB 1: KIOTVIET 2-WAY BRIDGE (OAUTH2 + WEBHOOK + RETRY QUEUE)    */}
      {/* ==================================================================== */}
      {featureSection === 'bridge' && (
        <div className="space-y-4">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white border border-[#E5E2DC] p-3.5">
              <p className="text-[11px] font-semibold text-[#6B665F]">Trạng thái Secrets Server</p>
              <p className="text-xs font-bold mt-1.5 inline-flex items-center gap-1.5">
                {config?.credentials_configured ? (
                  <span className="text-[#2D4A3E] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã cấu hình OAuth2
                  </span>
                ) : (
                  <span className="text-[#C2410C] inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Chưa nạp Env Secrets
                  </span>
                )}
              </p>
            </div>
            <div className="bg-white border border-[#E5E2DC] p-3.5">
              <p className="text-[11px] font-semibold text-[#6B665F]">Jobs Thành công</p>
              <p className="text-xl font-extrabold text-[#2D4A3E] tabular-nums mt-1">
                {stats.success_jobs}
              </p>
            </div>
            <div className="bg-white border border-[#E5E2DC] p-3.5">
              <p className="text-[11px] font-semibold text-[#6B665F]">Đang chờ / Lỗi retry</p>
              <p className="text-xl font-extrabold text-[#B45309] tabular-nums mt-1">
                {stats.pending_jobs + stats.failed_jobs}
              </p>
            </div>
            <div className="bg-white border border-[#E5E2DC] p-3.5">
              <p className="text-[11px] font-semibold text-[#6B665F]">Dead-Letter (Cần xử lý)</p>
              <p className="text-xl font-extrabold text-[#991B1B] tabular-nums mt-1">
                {stats.dead_letter_jobs}
              </p>
            </div>
            <div className="bg-white border border-[#E5E2DC] p-3.5">
              <p className="text-[11px] font-semibold text-[#6B665F]">Webhook Events đã nhận</p>
              <p className="text-xl font-extrabold text-[#2C2A26] tabular-nums mt-1">
                {stats.webhook_events_count}
              </p>
            </div>
          </div>

          {/* Config + Manual Triggers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <form
              onSubmit={handleSaveConfig}
              className="lg:col-span-7 bg-white border border-[#E5E2DC] p-4 space-y-3.5 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
                <div className="flex items-center gap-2 text-[#2D4A3E] font-extrabold uppercase">
                  <ShieldCheck className="w-4 h-4 text-[#B8863B]" />
                  <span>Cấu hình Đồng bộ 2 Chiều KiotViet (OAuth 2.0)</span>
                </div>
                <span className="text-[10px] font-mono text-[#78716C]">
                  Webhook: /api/webhooks/kiotviet
                </span>
              </div>

              {config && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                        Tên gian hàng (Retailer)
                      </label>
                      <input
                        type="text"
                        disabled={!canEditConfig}
                        value={config.retailer}
                        onChange={(e) => setConfig({ ...config, retailer: e.target.value })}
                        placeholder="VD: thucduongphuctho"
                        className="w-full h-9 px-2.5 border border-[#D8D3C8] disabled:bg-[#F3F4F6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                        Nguồn tồn kho chuẩn (Master)
                      </label>
                      <select
                        disabled={!canEditConfig}
                        value={config.inventory_source}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            inventory_source: e.target.value === 'kiotviet' ? 'kiotviet' : 'system',
                          })
                        }
                        className="w-full h-9 px-2 border border-[#D8D3C8] bg-white disabled:bg-[#F3F4F6]"
                      >
                        <option value="system">Hệ thống Phúc Thọ (Khuyến nghị FEFO)</option>
                        <option value="kiotviet">KiotViet làm gốc (Webhook ghi đè)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                        Chu kỳ quét dự phòng (phút)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        disabled={!canEditConfig}
                        value={config.polling_interval_minutes}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            polling_interval_minutes: Number(e.target.value) || 15,
                          })
                        }
                        className="w-full h-9 px-2.5 border border-[#D8D3C8] tabular-nums disabled:bg-[#F3F4F6]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {[
                      { field: 'is_enabled' as const, label: 'Bật đồng bộ tự động' },
                      { field: 'sync_products' as const, label: 'Đồng bộ Sản phẩm' },
                      { field: 'sync_inventory' as const, label: 'Đồng bộ Tồn kho' },
                      { field: 'sync_orders' as const, label: 'Đồng bộ Đơn Web' },
                      { field: 'sync_invoices' as const, label: 'Đồng bộ Hóa đơn POS' },
                      { field: 'sync_customers' as const, label: 'Đồng bộ Khách hàng' },
                    ].map((toggle) => (
                      <label
                        key={toggle.field}
                        className="flex items-center gap-2 p-2 border border-[#E5E2DC] bg-[#FAF7F2] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          disabled={!canEditConfig}
                          checked={config[toggle.field] === 1}
                          onChange={(e) =>
                            setConfig({ ...config, [toggle.field]: e.target.checked ? 1 : 0 })
                          }
                          className="accent-[#2D4A3E]"
                        />
                        <span className="font-semibold text-[#2C2A26]">{toggle.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="bg-[#FAF7F2] border border-[#E5E2DC] p-2.5 text-[11px] text-[#57534E]">
                    Khóa bí mật <code>KIOTVIET_CLIENT_ID</code>, <code>KIOTVIET_CLIENT_SECRET</code> và{' '}
                    <code>KIOTVIET_WEBHOOK_SECRET</code> được lưu hoàn toàn ở biến môi trường Cloudflare
                    Worker / Server (không hiển thị trên trình duyệt). Mọi webhook từ KiotViet đều tự
                    gắn <code>sync_source=kiotviet_webhook</code> để chống lặp vô hạn 2 chiều.
                  </div>

                  {canEditConfig && (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình KiotViet'}</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </form>

            {/* Manual Sync Triggers */}
            <div className="lg:col-span-5 bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
                <span className="font-extrabold uppercase text-[#2D4A3E]">
                  Kích hoạt đồng bộ thủ công
                </span>
                <button
                  type="button"
                  onClick={loadAll}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Làm mới
                </button>
              </div>
              <div className="divide-y divide-[#F0ECE4]">
                {ENTITY_OPTIONS.map((ent) => (
                  <div key={ent.key} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2C2A26]">{ent.label}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={triggering !== null}
                        onClick={() => handleTrigger(ent.key, 'push')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                        <span>{triggering === `push:${ent.key}` ? '...' : 'Đẩy (Push)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={triggering !== null}
                        onClick={() => handleTrigger(ent.key, 'pull')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#2C2A26] text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        <ArrowDownLeft className="w-3 h-3" />
                        <span>{triggering === `pull:${ent.key}` ? '...' : 'Kéo (Pull)'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#78716C]">
                Lịch retry tự động khi lỗi mạng/API: <strong>10s → 30s → 90s → 270s → 810s</strong>. Sau
                5 lần thất bại sẽ chuyển sang <strong>Dead-Letter</strong> để quản trị viên kiểm tra và
                bấm <strong>Chạy lại</strong>.
              </p>
            </div>
          </div>

          {/* Sync Jobs, Webhooks & Mappings Sub-tabs */}
          <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBridgeSubTab('jobs')}
                className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  bridgeSubTab === 'jobs' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                Hàng đợi Jobs ({jobs.length})
              </button>
              <button
                type="button"
                onClick={() => setBridgeSubTab('webhooks')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  bridgeSubTab === 'webhooks' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                <Webhook className="w-3.5 h-3.5" />
                <span>Webhook Events ({webhooks.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setBridgeSubTab('mappings')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  bridgeSubTab === 'mappings' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Ánh xạ ID ({mappings.length})</span>
              </button>
            </div>

            {bridgeSubTab === 'jobs' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 px-2.5 text-xs border border-[#D8D3C8] bg-white"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="pending">Pending</option>
                <option value="success">Success</option>
                <option value="failed">Failed (Đang retry)</option>
                <option value="dead_letter">Dead-Letter</option>
              </select>
            )}
          </div>

          {bridgeSubTab === 'jobs' && (
            <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                    <th className="py-2.5 px-4 font-bold">Job / Thời gian</th>
                    <th className="py-2.5 px-3 font-bold">Chiều &amp; Đối tượng</th>
                    <th className="py-2.5 px-3 font-bold">Trạng thái</th>
                    <th className="py-2.5 px-3 font-bold">Retry</th>
                    <th className="py-2.5 px-3 font-bold">Chi tiết lỗi / Lần thử kế</th>
                    <th className="py-2.5 px-4 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE4] text-xs">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-2.5 px-4">
                        <p className="font-mono font-bold text-[#2C2A26]">#{job.id}</p>
                        <p className="text-[10px] text-[#78716C]">
                          {new Date(job.updated_at).toLocaleString('vi-VN')}
                        </p>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-bold uppercase text-[#2D4A3E]">{job.direction}</span> ·{' '}
                        <span className="font-semibold">{job.entity_type}</span> ({job.entity_id})
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadge(job.status)}`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums font-semibold">
                        {job.retry_count} / {job.max_retries}
                      </td>
                      <td className="py-2.5 px-3 max-w-sm">
                        {job.last_error ? (
                          <p className="text-[11px] text-[#991B1B] break-words">{job.last_error}</p>
                        ) : (
                          <span className="text-[11px] text-[#2D4A3E]">Thành công</span>
                        )}
                        {job.next_retry_at && (
                          <p className="text-[10px] text-[#78716C]">
                            Thử lại lúc: {new Date(job.next_retry_at).toLocaleTimeString('vi-VN')}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {job.status !== 'success' && (
                          <button
                            type="button"
                            disabled={retryingId === job.id}
                            onClick={() => handleRetryJob(job.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{retryingId === job.id ? '...' : 'Chạy lại'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {jobs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#78716C]">
                        Chưa có tác vụ đồng bộ KiotViet nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {bridgeSubTab === 'webhooks' && (
            <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                    <th className="py-2.5 px-4 font-bold">Event Key (Chống trùng)</th>
                    <th className="py-2.5 px-3 font-bold">Sự kiện</th>
                    <th className="py-2.5 px-3 font-bold">HMAC Signature</th>
                    <th className="py-2.5 px-3 font-bold">Kết quả xử lý</th>
                    <th className="py-2.5 px-4 font-bold">Thời gian nhận</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE4] text-xs">
                  {webhooks.map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-2.5 px-4 font-mono text-[11px]">{ev.event_key.slice(0, 28)}</td>
                      <td className="py-2.5 px-3 font-semibold">{ev.event_type}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold ${
                            ev.signature_valid === 1
                              ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                              : 'bg-[#FEE2E2] text-[#991B1B]'
                          }`}
                        >
                          {ev.signature_valid === 1 ? 'Hợp lệ' : 'Sai chữ ký'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold uppercase text-[11px]">{ev.processed_status}</span>
                        {ev.error_message && (
                          <p className="text-[10px] text-[#78716C]">{ev.error_message}</p>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-[#6B665F]">
                        {new Date(ev.received_at).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                  {webhooks.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-[#78716C]">
                        Chưa có webhook event nào từ KiotViet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {bridgeSubTab === 'mappings' && (
            <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
              {mappings.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#78716C]">
                  Bảng ánh xạ ID 2 chiều (kv_entity_mappings) sẽ tự động ghi nhận khi đồng bộ thành công
                  với gian hàng KiotViet.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                      <th className="py-2.5 px-4 font-bold">Đối tượng</th>
                      <th className="py-2.5 px-3 font-bold">Local ID</th>
                      <th className="py-2.5 px-3 font-bold">KiotViet ID</th>
                      <th className="py-2.5 px-3 font-bold">Mã SKU / Code</th>
                      <th className="py-2.5 px-4 font-bold">Cập nhật lúc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4] text-xs">
                    {mappings.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 px-4 font-semibold uppercase text-[#2D4A3E]">
                          {m.entity_type}
                        </td>
                        <td className="py-2.5 px-3 font-mono">{m.local_id}</td>
                        <td className="py-2.5 px-3 font-mono">{m.kiotviet_id}</td>
                        <td className="py-2.5 px-3 font-mono font-bold">
                          {m.kiotviet_code || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-[#6B665F]">
                          {new Date(m.last_synced_at).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 2: KIOTVIET EXCEL/CSV IMPORT (PREVIEW -> APPLY) & ORDERS CSV */}
      {/* ==================================================================== */}
      {featureSection === 'kiotviet-csv' && (
        <div className="space-y-4">
          {/* Header & One-Click Orders Export */}
          <div className="bg-white border border-[#E5E2DC] p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#2D4A3E] uppercase flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#B8863B]" />
                <span>Nhập hàng hóa từ Excel/CSV KiotViet (Preview → Apply)</span>
              </h3>
              <p className="text-xs text-[#57534E] mt-1">
                Khớp theo mã <strong>SKU chuẩn duy nhất</strong> (tự động bỏ qua dòng Dịch vụ/Vận
                chuyển, bảo toàn 100% sản phẩm hiện có và chỉ cập nhật giá bán, giá vốn, tồn kho FEFO
                sau khi bạn xác nhận).
              </p>
            </div>
            <button
              type="button"
              disabled={kvExportingOrders}
              onClick={handleExportKiotVietOrders}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[#B8863B] hover:bg-[#9C6F2E] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {kvExportingOrders ? 'Đang xuất...' : 'Xuất CSV Đơn hàng Chuẩn KiotViet'}
              </span>
            </button>
          </div>

          {/* Step 1: Upload / Paste KiotViet CSV */}
          <div className="bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#FAF7F2] hover:bg-[#F0ECE4] border border-[#D8D3C8] text-[#2C2A26] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#2D4A3E]" />
                  <span>Chọn file .CSV / .TSV KiotViet</span>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt"
                    onChange={handleKvFileChange}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setKvCsvText(SAMPLE_KIOTVIET_CSV);
                    setKvFilename('mau-kiotviet-kiem-thu.csv');
                    setKvPreviewRows([]);
                    setKvPreviewSummary(null);
                    setKvSelectedSkus([]);
                  }}
                  className="h-8 px-3 border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#57534E] font-semibold cursor-pointer"
                >
                  Nạp mẫu kiểm thử
                </button>
                {kvFilename && (
                  <span className="text-[11px] font-mono text-[#2D4A3E] bg-[#EAF3EE] px-2 py-1">
                    {kvFilename}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={kvPreviewLoading || !kvCsvText.trim()}
                onClick={handleKvPreview}
                className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{kvPreviewLoading ? 'Đang đối soát...' : 'Bước 1: Phân tích & Xem trước'}</span>
              </button>
            </div>

            <textarea
              rows={5}
              value={kvCsvText}
              onChange={(e) => setKvCsvText(e.target.value)}
              placeholder="Dán trực tiếp bảng copy từ Excel KiotViet (Tab-separated) hoặc nội dung file CSV (các cột: Mã hàng, Tên hàng, Loại hàng, Giá bán, Giá vốn, Tồn kho)..."
              className="w-full p-3 border border-[#D8D3C8] font-mono text-[11px] bg-[#FAF7F2]/50 focus:outline-none focus:border-[#2D4A3E]"
            />
          </div>

          {/* Step 2: Preview Summary + Interactive Apply Table */}
          {kvPreviewSummary && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[11px] text-[#6B665F] font-semibold">Tổng dòng đọc được</p>
                  <p className="text-lg font-extrabold text-[#2C2A26] tabular-nums">
                    {kvPreviewSummary.total_rows}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[11px] text-[#6B665F] font-semibold">Khớp SKU cập nhật</p>
                  <p className="text-lg font-extrabold text-[#2D4A3E] tabular-nums">
                    {kvPreviewSummary.matched_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[11px] text-[#6B665F] font-semibold">Mã mới (chưa có trong DB)</p>
                  <p className="text-lg font-extrabold text-[#B45309] tabular-nums">
                    {kvPreviewSummary.new_sku_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[11px] text-[#6B665F] font-semibold">Dịch vụ tự bỏ qua</p>
                  <p className="text-lg font-extrabold text-[#6B665F] tabular-nums">
                    {kvPreviewSummary.skipped_service_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[11px] text-[#6B665F] font-semibold">Dòng lỗi định dạng</p>
                  <p className="text-lg font-extrabold text-[#991B1B] tabular-nums">
                    {kvPreviewSummary.error_count}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E5E2DC] p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={toggleAllKvMatched}
                    className="inline-flex items-center gap-1.5 font-bold text-[#2D4A3E] hover:underline cursor-pointer"
                  >
                    {kvSelectedSkus.length > 0 ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                    <span>Đã chọn {kvSelectedSkus.length} SKU khớp để áp dụng</span>
                  </button>
                </div>

                {!kvConfirmApply ? (
                  <button
                    type="button"
                    disabled={kvApplyLoading || kvSelectedSkus.length === 0}
                    onClick={() => setKvConfirmApply(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Bước 2: Áp dụng cập nhật ({kvSelectedSkus.length} SKU)</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-[#FEF3C7] border border-[#F59E0B] px-3 py-1.5">
                    <span className="font-semibold text-[#92400E]">
                      Xác nhận cập nhật giá &amp; tồn kho cho {kvSelectedSkus.length} SKU?
                    </span>
                    <button
                      type="button"
                      disabled={kvApplyLoading}
                      onClick={handleKvApply}
                      className="px-3 py-1 bg-[#2D4A3E] text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {kvApplyLoading ? 'Đang ghi...' : 'Xác nhận Apply'}
                    </button>
                    <button
                      type="button"
                      disabled={kvApplyLoading}
                      onClick={() => setKvConfirmApply(false)}
                      className="px-2.5 py-1 border border-[#D8D3C8] bg-white text-[#57534E] font-semibold cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                      <th className="py-2.5 px-3 w-10 text-center">Chọn</th>
                      <th className="py-2.5 px-3 font-bold">SKU / Tên hàng KiotViet</th>
                      <th className="py-2.5 px-3 font-bold">Khớp trong Hệ thống</th>
                      <th className="py-2.5 px-3 font-bold text-right">Giá bán (Cũ → Mới)</th>
                      <th className="py-2.5 px-3 font-bold text-right">Giá vốn (Cũ → Mới)</th>
                      <th className="py-2.5 px-3 font-bold text-right">Tồn kho (Cũ → Mới)</th>
                      <th className="py-2.5 px-3 font-bold">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4] text-xs">
                    {kvPreviewRows.map((row) => {
                      const skuKey = (row.matched_sku || row.sku || '').toUpperCase();
                      const selectable = row.status === 'matched_update' && skuKey.length > 0;
                      const isChecked = selectable && kvSelectedSkus.includes(skuKey);
                      return (
                        <tr key={`${row.row_number}-${row.sku}`} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-2.5 px-3 text-center">
                            {selectable ? (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleKvSkuSelection(skuKey)}
                                className="accent-[#2D4A3E] cursor-pointer"
                              />
                            ) : (
                              <span className="text-[#A8A29E]">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-mono font-bold text-[#2C2A26]">{row.sku || '(Trống)'}</p>
                            <p className="text-[11px] text-[#57534E]">{row.title}</p>
                          </td>
                          <td className="py-2.5 px-3">
                            {row.matched_product_id ? (
                              <div>
                                <p className="font-semibold text-[#2D4A3E]">{row.matched_title}</p>
                                <p className="text-[10px] font-mono text-[#78716C]">
                                  ID #{row.matched_product_id} · SKU: {row.matched_sku} ({row.match_method})
                                </p>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#78716C]">{row.reason}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <span className="text-[#78716C]">{formatVnd(row.current_price)}</span>
                            <span className="mx-1 text-[#A8A29E]">→</span>
                            <span className="font-bold text-[#2C2A26]">{formatVnd(row.price)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <span className="text-[#78716C]">{formatVnd(row.current_cost)}</span>
                            <span className="mx-1 text-[#A8A29E]">→</span>
                            <span className="font-semibold text-[#57534E]">{formatVnd(row.cost_price)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <span className="text-[#78716C]">{row.current_stock ?? '—'}</span>
                            <span className="mx-1 text-[#A8A29E]">→</span>
                            <span className="font-bold text-[#2D4A3E]">{row.stock_qty ?? '—'}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                                row.status === 'matched_update'
                                  ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                                  : row.status === 'skipped_service'
                                    ? 'bg-[#F3F4F6] text-[#4B5563]'
                                    : row.status === 'new_sku'
                                      ? 'bg-[#FEF3C7] text-[#92400E]'
                                      : 'bg-[#FEE2E2] text-[#991B1B]'
                              }`}
                            >
                              {row.status === 'matched_update'
                                ? 'Sẵn sàng cập nhật'
                                : row.status === 'skipped_service'
                                  ? 'Bỏ qua dịch vụ'
                                  : row.status === 'new_sku'
                                    ? 'Mã mới'
                                    : 'Lỗi'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 3: HARAVAN 1-WAY 4-TIER DRY-RUN, BATCH SYNC & ROLLBACK       */}
      {/* ==================================================================== */}
      {featureSection === 'haravan-sync' && (
        <div className="space-y-4">
          {/* Step 1: Upload / Paste Haravan CSV or JSON */}
          <div className="bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 border-b border-[#E5E2DC] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#2D4A3E] uppercase flex items-center gap-2">
                  <GitCompareArrows className="w-4 h-4 text-[#B8863B]" />
                  <span>Bước 1: Nạp nguồn Haravan (CSV/JSON) &amp; Đối soát 4 Tầng</span>
                </h3>
                <p className="text-[11px] text-[#57534E] mt-1">
                  Bộ lọc quy cách 100% deterministic tự động chuẩn hóa đơn vị (0,5kg → 500g) và chặn
                  ghép nhầm trọng lượng khác nhau (110g ≠ 450g, 200g ≠ 1kg). Luôn kế thừa mã{' '}
                  <strong>sku</strong> chuẩn duy nhất.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#FAF7F2] hover:bg-[#F0ECE4] border border-[#D8D3C8] text-[#2C2A26] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#2D4A3E]" />
                  <span>Tải file Haravan .CSV / .JSON</span>
                  <input
                    type="file"
                    accept=".csv,.json,.txt"
                    onChange={handleHrvFileChange}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setHrvInputText(SAMPLE_HARAVAN_CSV);
                    setHrvFilename('mau-haravan-kiem-thu.csv');
                    setHrvInputFormat('csv');
                  }}
                  className="h-8 px-3 border border-[#D8D3C8] hover:border-[#2D4A3E] text-[#57534E] font-semibold cursor-pointer"
                >
                  Nạp mẫu kiểm thử
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#57534E]">Định dạng đầu vào:</span>
                {(['auto', 'csv', 'json'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setHrvInputFormat(fmt)}
                    className={`px-2.5 py-1 font-bold uppercase text-[10px] cursor-pointer ${
                      hrvInputFormat === fmt
                        ? 'bg-[#2D4A3E] text-white'
                        : 'bg-[#FAF7F2] text-[#57534E] border border-[#E5E2DC]'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
                {hrvFilename && (
                  <span className="text-[11px] font-mono text-[#2D4A3E] bg-[#EAF3EE] px-2 py-0.5">
                    {hrvFilename}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={hrvDryRunLoading || !hrvInputText.trim()}
                onClick={handleHrvDryRun}
                className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>
                  {hrvDryRunLoading ? 'Đang chạy Dry-Run...' : 'Chạy Dry-Run Đối soát 4 Tầng'}
                </span>
              </button>
            </div>

            <textarea
              rows={5}
              value={hrvInputText}
              onChange={(e) => setHrvInputText(e.target.value)}
              placeholder="Dán nội dung Haravan Products Export CSV hoặc Haravan JSON ({ products: [...] })..."
              className="w-full p-3 border border-[#D8D3C8] font-mono text-[11px] bg-[#FAF7F2]/50 focus:outline-none focus:border-[#2D4A3E]"
            />
          </div>

          {/* Step 2: 4-Tier Dry-Run Mapping Table + Execution Mode */}
          {hrvSummary && (
            <div className="space-y-3">
              {/* Tier Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#6B665F]">Tổng SP Haravan</p>
                  <p className="text-lg font-extrabold text-[#2C2A26] tabular-nums">{hrvSummary.total}</p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#5B21B6]">Tier 0 (Map/Tay)</p>
                  <p className="text-lg font-extrabold text-[#5B21B6] tabular-nums">
                    {hrvSummary.tier0_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#2D4A3E]">Tier 1 (SKU/Slug)</p>
                  <p className="text-lg font-extrabold text-[#2D4A3E] tabular-nums">
                    {hrvSummary.tier1_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#1E40AF]">Tier 2 (Tên+Spec)</p>
                  <p className="text-lg font-extrabold text-[#1E40AF] tabular-nums">
                    {hrvSummary.tier2_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#92400E]">Tier 3 (Jaccard)</p>
                  <p className="text-lg font-extrabold text-[#92400E] tabular-nums">
                    {hrvSummary.tier3_count}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E2DC] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#991B1B]">Chưa khớp</p>
                  <p className="text-lg font-extrabold text-[#991B1B] tabular-nums">
                    {hrvSummary.unmatched_count}
                  </p>
                </div>
              </div>

              {/* Execution Settings & Batch Runner */}
              <div className="bg-white border border-[#E5E2DC] p-4 space-y-3 text-xs">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="space-y-2">
                    <p className="font-extrabold uppercase text-[#2D4A3E]">
                      Bước 2 &amp; 3: Cấu hình chế độ đồng bộ (tối đa 5 SP/request)
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      {(
                        [
                          {
                            id: 'patch_missing',
                            label: 'Chỉ vá dữ liệu thiếu (An toàn)',
                          },
                          {
                            id: 'upsert_all',
                            label: 'Cập nhật & Tạo mới SP chưa khớp',
                          },
                          {
                            id: 'one_way_cutover',
                            label: 'Cutover 1 chiều (có Snapshot Rollback)',
                          },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.id}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 border cursor-pointer ${
                            hrvMode === opt.id
                              ? 'border-[#2D4A3E] bg-[#EAF3EE] text-[#2D4A3E] font-bold'
                              : 'border-[#E5E2DC] bg-[#FAF7F2] text-[#57534E]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="haravan-mode"
                            checked={hrvMode === opt.id}
                            onChange={() => setHrvMode(opt.id)}
                            className="accent-[#2D4A3E]"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>

                    <label className="inline-flex items-center gap-2 pt-1 cursor-pointer text-[#2C2A26]">
                      <input
                        type="checkbox"
                        checked={hrvMirrorImages}
                        onChange={(e) => setHrvMirrorImages(e.target.checked)}
                        className="accent-[#2D4A3E]"
                      />
                      <ImageIcon className="w-3.5 h-3.5 text-[#B8863B]" />
                      <span className="font-semibold">
                        Tự động tải &amp; lưu ảnh về Cloudflare R2 (
                        <code>/media/products/{'{sku_key}'}/{'{sku_key}'}-01.webp</code>, ≤ 5MB)
                      </span>
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={hrvRunning || hrvParsedProducts.length === 0}
                    onClick={handleRunHaravanBatches}
                    className="inline-flex items-center justify-center gap-2 h-10 px-5 bg-[#2D4A3E] hover:bg-[#1E332B] text-white font-bold cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {hrvRunning
                        ? 'Đang chạy Batch...'
                        : `Thực thi Đồng bộ (${hrvParsedProducts.length} SP)`}
                    </span>
                  </button>
                </div>

                {hrvProgress && (
                  <div className="bg-[#FAF7F2] border border-[#E5E2DC] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between text-[11px] font-semibold">
                      <span className="text-[#2D4A3E]">
                        Tiến độ Batch: {hrvProgress.processed} / {hrvProgress.total} sản phẩm
                        {hrvProgress.runId ? ` · Run ID: ${hrvProgress.runId}` : ''}
                      </span>
                      <span className="tabular-nums text-[#57534E]">
                        Khớp: <strong>{hrvProgress.matched}</strong> · Tạo mới:{' '}
                        <strong>{hrvProgress.created}</strong> · Ảnh R2:{' '}
                        <strong>{hrvProgress.imagesSynced}</strong>
                        {hrvProgress.hidden > 0 && (
                          <>
                            {' '}
                            · Ẩn Cutover: <strong>{hrvProgress.hidden}</strong>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#E5E2DC] overflow-hidden">
                      <div
                        className="h-full bg-[#2D4A3E] transition-all duration-300"
                        style={{
                          width: `${Math.round((hrvProgress.processed / Math.max(1, hrvProgress.total)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive 4-Tier Mapping & Override Table */}
              <div className="bg-white border border-[#E5E2DC] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                      <th className="py-2.5 px-3 font-bold">Sản phẩm Haravan</th>
                      <th className="py-2.5 px-3 font-bold">Quy cách / Giá</th>
                      <th className="py-2.5 px-3 font-bold">Kết quả 4-Tầng</th>
                      <th className="py-2.5 px-3 font-bold">Ghép nối D1 (Override Tier 0)</th>
                      <th className="py-2.5 px-3 font-bold">SKU chuẩn &amp; R2 Key</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4] text-xs">
                    {hrvMatches.map((row) => {
                      const overrideKey = row.haravan_product_id || row.haravan_handle;
                      const hasOverride = Object.prototype.hasOwnProperty.call(
                        hrvManualOverrides,
                        overrideKey
                      );
                      const effectiveD1Id = hasOverride
                        ? hrvManualOverrides[overrideKey]
                        : row.matched_d1_product_id;
                      const badge = hasOverride
                        ? effectiveD1Id
                          ? { label: 'Tier 0 · Đã chọn tay', cls: 'bg-[#EDE9FE] text-[#5B21B6]' }
                          : { label: 'Bỏ ghép (Tạo mới)', cls: 'bg-[#FEE2E2] text-[#991B1B]' }
                        : matchTierBadge(row.match_method);
                      const selectedCandidate = hrvCandidates.find((c) => c.id === effectiveD1Id);
                      const displaySku = selectedCandidate?.sku || row.inherited_sku;

                      return (
                        <tr key={overrideKey} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-2.5 px-3 max-w-xs">
                            <p className="font-bold text-[#2C2A26]">{row.haravan_title}</p>
                            <p className="text-[10px] font-mono text-[#78716C]">
                              Handle: {row.haravan_handle}
                              {row.haravan_sku ? ` · HRV SKU: ${row.haravan_sku}` : ''}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-bold text-[#2D4A3E] tabular-nums">
                              {formatVnd(row.price)}
                            </p>
                            <p className="text-[10px] text-[#78716C]">
                              {row.spec_tokens.length > 0 ? row.spec_tokens.join(', ') : 'Không rõ quy cách'}{' '}
                              · {row.images_count} ảnh
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-block px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                            {!hasOverride && row.confidence > 0 && (
                              <p className="text-[10px] text-[#78716C] mt-0.5 tabular-nums">
                                Độ tin cậy: {Math.round(row.confidence * 100)}%
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 min-w-[230px]">
                            <select
                              value={effectiveD1Id ?? ''}
                              onChange={(e) => {
                                const val = e.target.value ? Number(e.target.value) : null;
                                setHrvManualOverrides((prev) => ({
                                  ...prev,
                                  [overrideKey]: val,
                                }));
                              }}
                              className="w-full h-8 px-2 border border-[#D8D3C8] bg-white text-[11px]"
                            >
                              <option value="">-- Không ghép (Chưa khớp / Tạo mới) --</option>
                              {hrvCandidates.map((cand) => (
                                <option key={cand.id} value={cand.id}>
                                  [{cand.sku || `#${cand.id}`}] {cand.title}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[10px]">
                            <p className="font-bold text-[#2D4A3E]">{displaySku || '—'}</p>
                            <p className="text-[#78716C] truncate max-w-[220px]" title={row.r2_primary_path}>
                              {row.r2_primary_path}
                            </p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Haravan Sync Runs History & 1-Click Rollback */}
          <div className="bg-white border border-[#E5E2DC] overflow-hidden">
            <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E5E2DC] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#2D4A3E]">
                <History className="w-4 h-4 text-[#B8863B]" />
                <span>Lịch sử phiên Đồng bộ Haravan &amp; Rollback 1 chạm</span>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Làm mới
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF7F2]/60 border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                    <th className="py-2.5 px-4 font-bold">Run ID / Thời gian</th>
                    <th className="py-2.5 px-3 font-bold">Trạng thái</th>
                    <th className="py-2.5 px-3 font-bold text-right">Khớp</th>
                    <th className="py-2.5 px-3 font-bold text-right">Tạo mới</th>
                    <th className="py-2.5 px-3 font-bold text-right">Ảnh R2</th>
                    <th className="py-2.5 px-4 font-bold text-right">Rollback Snapshot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE4] text-xs">
                  {hrvRuns.map((run) => {
                    const isRolledBack = run.status === 'rolled_back';
                    const isConfirming = hrvConfirmRollbackId === run.id;
                    return (
                      <tr key={run.id} className="hover:bg-[#FAF7F2]/60">
                        <td className="py-2.5 px-4">
                          <p className="font-mono font-bold text-[#2C2A26]">{run.id}</p>
                          <p className="text-[10px] text-[#78716C]">
                            {new Date(run.started_at).toLocaleString('vi-VN')}
                            {run.notes ? ` · ${run.notes}` : ''}
                          </p>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                              run.status === 'completed'
                                ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                                : run.status === 'rolled_back'
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : 'bg-[#DBEAFE] text-[#1E40AF]'
                            }`}
                          >
                            {run.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                          {run.matched_count}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                          {run.created_count}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                          {run.images_synced_count}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {isRolledBack ? (
                            <span className="text-[11px] text-[#78716C] italic">Đã khôi phục</span>
                          ) : isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={hrvRollingBackId === run.id}
                                onClick={() => handleRollbackRun(run.id)}
                                className="px-2.5 py-1 bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                {hrvRollingBackId === run.id ? '...' : 'Xác nhận Rollback'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setHrvConfirmRollbackId(null)}
                                className="px-2 py-1 border border-[#D8D3C8] bg-white text-[#57534E] text-[11px] cursor-pointer"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setHrvConfirmRollbackId(run.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D8D3C8] hover:border-[#991B1B] hover:text-[#991B1B] text-[#2C2A26] text-[11px] font-bold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Rollback 1 chạm</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {hrvRuns.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#78716C]">
                        Chưa có phiên Cutover/Đồng bộ Haravan nào. Công cụ chỉ chạy khi quản trị viên
                        chủ động tải file và bấm thực thi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
