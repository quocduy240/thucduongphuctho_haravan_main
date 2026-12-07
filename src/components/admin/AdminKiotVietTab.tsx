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
} from 'lucide-react';
import type {
  AdminUser,
  KvEntityMapping,
  KvSyncConfig,
  KvSyncJob,
  KvWebhookEvent,
} from '../../types/commerce';
import { isFullPrivilegedRole } from '../../data/adminUsers';
import { PhucThoApi } from '../../services/api';

interface AdminKiotVietTabProps {
  adminToken: string;
  currentAdmin: AdminUser;
  onNotify: (msg: string) => void;
}

const ENTITY_OPTIONS = [
  { key: 'product', label: 'Sản phẩm (Products)' },
  { key: 'inventory', label: 'Tồn kho (Inventory)' },
  { key: 'order', label: 'Đơn hàng (Orders)' },
  { key: 'invoice', label: 'Hóa đơn POS (Invoices)' },
  { key: 'customer', label: 'Khách hàng (Customers)' },
];

export const AdminKiotVietTab: React.FC<AdminKiotVietTabProps> = ({
  adminToken,
  currentAdmin,
  onNotify,
}) => {
  const canEditConfig = isFullPrivilegedRole(currentAdmin.role);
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
  const [subTab, setSubTab] = useState<'jobs' | 'webhooks' | 'mappings'>('jobs');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, jobsRes] = await Promise.all([
        PhucThoApi.getKiotVietConfig(adminToken),
        PhucThoApi.getKiotVietJobs(adminToken, statusFilter),
      ]);
      setConfig(cfgRes.config);
      setStats(cfgRes.stats);
      setJobs(jobsRes.jobs);
      setWebhooks(jobsRes.webhook_events);
      setMappings(jobsRes.mappings);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải cấu hình đồng bộ KiotViet.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, statusFilter, onNotify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  if (loading && !config) {
    return (
      <div className="bg-white border border-[#E5E2DC] p-8 text-center text-xs text-[#78716C]">
        Đang tải trạng thái đồng bộ KiotViet...
      </div>
    );
  }

  return (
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
            onClick={() => setSubTab('jobs')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'jobs' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
            }`}
          >
            Hàng đợi Jobs ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('webhooks')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'webhooks' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
            }`}
          >
            <Webhook className="w-3.5 h-3.5" />
            <span>Webhook Events ({webhooks.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mappings')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
              subTab === 'mappings' ? 'bg-[#2D4A3E] text-white' : 'bg-[#FAF7F2] text-[#57534E]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Ánh xạ ID ({mappings.length})</span>
          </button>
        </div>

        {subTab === 'jobs' && (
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

      {subTab === 'jobs' && (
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

      {subTab === 'webhooks' && (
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

      {subTab === 'mappings' && (
        <div className="bg-white border border-[#E5E2DC] p-6 text-center text-xs text-[#78716C]">
          {mappings.length === 0
            ? 'Bảng ánh xạ ID 2 chiều (kv_entity_mappings) sẽ tự động ghi nhận khi đồng bộ thành công với gian hàng KiotViet.'
            : `Đã ánh xạ ${mappings.length} bản ghi giữa Phúc Thọ và KiotViet.`}
        </div>
      )}
    </div>
  );
};
