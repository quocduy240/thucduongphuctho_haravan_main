import React, { useState, useEffect, useMemo } from 'react';
import {
  Palette,
  Power,
  Clock,
  Sun,
  Calendar,
  Eye,
  Check,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Sparkles,
  RefreshCw,
  GripVertical,
  RotateCcw,
} from 'lucide-react';
import {
  THEME_DEFINITIONS,
  THEME_BY_ID,
  INITIAL_THEME_SCHEDULER_CONFIG,
  computeThemeState,
  type ThemeId,
  type ThemeGroup,
  type ThemeMode,
  type IntervalUnit,
  type ThemeSchedulerConfig,
  type ComputedThemeState,
  type CustomThemeSchedule,
} from '../data/themes';
import { PhucThoApi } from '../services/api';

interface AdminThemeSchedulerProps {
  adminToken: string;
  activePreviewTheme: ThemeId | null;
  onPreviewTheme: (id: ThemeId | null) => void;
  onNotify: (msg: string) => void;
}

const GROUP_META: { key: ThemeGroup; title: string; subtitle: string }[] = [
  {
    key: 'tu-quy',
    title: 'Nhóm 1 — Tứ Quý (Xuân · Hạ · Thu · Đông)',
    subtitle: '4 sắc thái luân chuyển theo bốn mùa tự nhiên nhẹ nhàng, an hòa.',
  },
  {
    key: 'tu-dai',
    title: 'Nhóm 2 — Tứ Đại (Đất · Nước · Gió · Lửa)',
    subtitle: '4 nguyên tố tự nhiên mộc mạc, hài hòa cùng ảnh thực phẩm sạch.',
  },
  {
    key: 'ngu-hanh',
    title: 'Nhóm 3 — Âm Dương & Ngũ Hành',
    subtitle: 'Triết lý quân bình Âm – Dương và Kim · Mộc · Thủy · Hỏa · Thổ.',
  },
];

function formatVnDateTime(iso: string | null): string {
  if (!iso) return 'Không hẹn giờ (đang cố định)';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatCountdown(targetIso: string | null, nowMs: number): string {
  if (!targetIso) return '—';
  const targetMs = Date.parse(targetIso);
  if (!Number.isFinite(targetMs)) return '—';
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (days > 0) return `${days} ngày ${hours}g ${mins}p`;
  if (hours > 0) return `${hours}g ${mins}p ${secs}s`;
  return `${mins}p ${secs}s`;
}

/** Convert ISO with +07:00 into HTML datetime-local value (YYYY-MM-DDTHH:mm) in VN time */
function isoToVnLocalInput(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '2027-02-01T00:00';
  const vn = new Date(ms + 7 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${vn.getUTCFullYear()}-${pad(vn.getUTCMonth() + 1)}-${pad(vn.getUTCDate())}T${pad(
    vn.getUTCHours()
  )}:${pad(vn.getUTCMinutes())}`;
}

function vnLocalInputToIso(val: string): string {
  if (!val) return '2027-02-01T00:00:00+07:00';
  return val.length === 16 ? `${val}:00+07:00` : `${val}+07:00`;
}

export const AdminThemeScheduler: React.FC<AdminThemeSchedulerProps> = ({
  adminToken,
  activePreviewTheme,
  onPreviewTheme,
  onNotify,
}) => {
  const [config, setConfig] = useState<ThemeSchedulerConfig>(INITIAL_THEME_SCHEDULER_CONFIG);
  const [liveState, setLiveState] = useState<ComputedThemeState>(() =>
    computeThemeState(INITIAL_THEME_SCHEDULER_CONFIG)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Add custom campaign schedule form state
  const [newSchedLabel, setNewSchedLabel] = useState('');
  const [newSchedTheme, setNewSchedTheme] = useState<ThemeId>('season-spring');
  const [newSchedStart, setNewSchedStart] = useState('2027-02-01T00:00');
  const [newSchedEnd, setNewSchedEnd] = useState('2027-02-15T23:59');
  const [newSchedPriority, setNewSchedPriority] = useState('20');

  useEffect(() => {
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await PhucThoApi.getAdminThemeConfig(adminToken);
      setConfig(res.config);
      setLiveState(res.state);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể tải cấu hình giao diện động từ máy chủ.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, [adminToken]);

  const draftPreviewState = useMemo(() => computeThemeState(config, nowMs), [config, nowMs]);
  const currentActiveDef =
    THEME_BY_ID.get(liveState.active_theme) || THEME_DEFINITIONS[8];

  const handleSaveConfig = async (
    nextConfig: ThemeSchedulerConfig = config,
    successText = 'Đã lưu cấu hình giao diện động và đồng bộ tức thời đến toàn bộ khách hàng!'
  ) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await PhucThoApi.updateAdminThemeConfig(adminToken, nextConfig);
      setConfig(res.config);
      setLiveState(res.state);
      onPreviewTheme(null);
      onNotify(successText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể lưu cấu hình giao diện.');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyThemeNow = async (themeId: ThemeId) => {
    const themeName = THEME_BY_ID.get(themeId)?.name || themeId;
    // Apply immediately: if auto-rotation is OFF, set default_theme; if ON in interval mode, anchor queue at themeId right now!
    let nextConfig: ThemeSchedulerConfig;
    if (!config.enabled || config.mode === 'calendar') {
      nextConfig = {
        ...config,
        enabled: false,
        default_theme: themeId,
      };
    } else {
      const restQueue = config.rotation_queue.filter((id) => id !== themeId);
      nextConfig = {
        ...config,
        enabled: true,
        mode: 'interval',
        start_anchor: new Date().toISOString(),
        rotation_queue: [themeId, ...restQueue],
      };
    }
    await handleSaveConfig(
      nextConfig,
      `Đã áp dụng ngay chủ đề "${themeName}" và phát đồng bộ tới mọi trình duyệt đang mở!`
    );
  };

  const toggleThemeInQueue = (themeId: ThemeId) => {
    setConfig((prev) => {
      const exists = prev.rotation_queue.includes(themeId);
      if (exists && prev.rotation_queue.length <= 1) {
        return prev; // Keep at least 1 theme in rotation queue
      }
      return {
        ...prev,
        rotation_queue: exists
          ? prev.rotation_queue.filter((id) => id !== themeId)
          : [...prev.rotation_queue, themeId],
      };
    });
  };

  const moveQueueItem = (index: number, direction: -1 | 1) => {
    setConfig((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.rotation_queue.length) return prev;
      const copy = [...prev.rotation_queue];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return { ...prev, rotation_queue: copy };
    });
  };

  const handleQueueDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    setConfig((prev) => {
      const copy = [...prev.rotation_queue];
      const [moved] = copy.splice(dragIndex, 1);
      copy.splice(targetIndex, 0, moved);
      return { ...prev, rotation_queue: copy };
    });
    setDragIndex(null);
  };

  const handleAddCustomSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const startIso = vnLocalInputToIso(newSchedStart);
    const endIso = vnLocalInputToIso(newSchedEnd);
    if (Date.parse(endIso) <= Date.parse(startIso)) {
      setErrorMsg('Thời điểm kết thúc phải lớn hơn thời điểm bắt đầu.');
      return;
    }
    setErrorMsg(null);
    const item: CustomThemeSchedule = {
      id: `campaign-${Date.now()}`,
      label: newSchedLabel.trim() || `Chiến dịch ${THEME_BY_ID.get(newSchedTheme)?.name || ''}`,
      theme_id: newSchedTheme,
      start_at: startIso,
      end_at: endIso,
      priority: Math.max(1, Math.min(100, Number(newSchedPriority) || 10)),
    };
    setConfig((prev) => ({
      ...prev,
      custom_schedules: [...prev.custom_schedules, item],
    }));
    setNewSchedLabel('');
  };

  const handleRemoveSchedule = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      custom_schedules: prev.custom_schedules.filter((s) => s.id !== id),
    }));
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E5E5E5] p-8 text-center text-xs text-[#666666]">
        Đang tải cấu hình bộ lập lịch giao diện động...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Live Active Status Banner */}
      <div className="bg-white border border-[#E5E5E5] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Palette className="w-5 h-5 text-[#00A63F]" />
            <h2 className="text-lg font-extrabold text-[#1E3A5F]">
              Giao Diện Động — Tứ Quý · Tứ Đại · Âm Dương Ngũ Hành
            </h2>
            <span
              className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                config.enabled ? 'bg-[#00A63F] text-white' : 'bg-[#EDEDED] text-[#666666]'
              }`}
            >
              {config.enabled ? 'Tự động xoay vòng: BẬT' : 'Tự động xoay vòng: TẮT'}
            </span>
          </div>
          <p className="text-xs text-[#555555]">
            Đang hiển thị trên Storefront:{' '}
            <strong className="text-[#1E3A5F]">{currentActiveDef.name}</strong> (
            {currentActiveDef.groupLabel}) · Đổi tiếp theo lúc:{' '}
            <strong className="tabular-nums">{formatVnDateTime(liveState.next_switch_at)}</strong>{' '}
            {liveState.next_switch_at && (
              <span className="text-[#00A63F] font-bold tabular-nums">
                (còn {formatCountdown(liveState.next_switch_at, nowMs)})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activePreviewTheme && (
            <button
              type="button"
              onClick={() => onPreviewTheme(null)}
              className="px-3.5 py-2 border border-[#F94C43] text-[#F94C43] hover:bg-[#F94C43] hover:text-white text-xs font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Tắt xem trước ({THEME_BY_ID.get(activePreviewTheme)?.name})</span>
            </button>
          )}

          <button
            type="button"
            onClick={fetchConfig}
            className="px-3.5 py-2 border border-[#E5E5E5] text-[#1E3A5F] hover:border-[#00A63F] text-xs font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tải lại</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveConfig(config)}
            className="px-5 py-2 bg-[#00A63F] hover:bg-[#008A34] disabled:opacity-60 text-white text-xs font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang đồng bộ...' : 'Lưu & Phát Đồng Bộ Ngay'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-[#F94C43]/10 border border-[#F94C43] text-[#F94C43] text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Row 1: Master Switch + Default Theme + User Override */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-[#E5E5E5] p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase text-[#1E3A5F] border-b border-[#EDEDED] pb-2 flex items-center gap-2">
            <Power className="w-4 h-4 text-[#00A63F]" />
            <span>Công Tắc Tổng &amp; Mặc Định</span>
          </h3>

          {/* Master Switch */}
          <label className="flex items-start justify-between gap-4 p-3.5 bg-[#F8F9FA] border border-[#E5E5E5] cursor-pointer">
            <div className="space-y-0.5">
              <span className="block text-xs font-bold text-[#1E3A5F]">
                Bật chế độ tự động thay đổi giao diện
              </span>
              <span className="block text-[11px] text-[#666666]">
                Khi TẮT, toàn bộ trang khách sẽ chuyển mượt về chủ đề mặc định bên dưới.
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-5 h-5 accent-[#00A63F] shrink-0 mt-0.5 cursor-pointer"
            />
          </label>

          {/* Default Theme */}
          <div className="space-y-1.5">
            <label
              htmlFor="admin-default-theme"
              className="block text-xs font-bold text-[#1E3A5F]"
            >
              Chủ đề mặc định (khi tắt tự động hoặc ngoài lịch chiến dịch)
            </label>
            <select
              id="admin-default-theme"
              value={config.default_theme}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, default_theme: e.target.value as ThemeId }))
              }
              className="w-full h-10 px-3 text-xs font-semibold border border-[#E5E5E5] bg-white"
            >
              {THEME_DEFINITIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.groupLabel}] {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Allow User Override */}
          <label className="flex items-start justify-between gap-4 p-3.5 bg-[#F8F9FA] border border-[#E5E5E5] cursor-pointer">
            <div className="space-y-0.5">
              <span className="block text-xs font-bold text-[#1E3A5F]">
                Cho phép khách hàng tự chọn sắc thái riêng
              </span>
              <span className="block text-[11px] text-[#666666]">
                Hiển thị nút chọn nhanh "Sắc thái" trên Topbar &amp; Footer (lưu cục bộ trên máy
                khách).
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.allow_user_override}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, allow_user_override: e.target.checked }))
              }
              className="w-5 h-5 accent-[#00A63F] shrink-0 mt-0.5 cursor-pointer"
            />
          </label>

          {/* Live Draft Simulation Box */}
          <div className="p-3.5 bg-[#F0FDF4] border border-[#00A63F]/35 text-xs space-y-1">
            <p className="font-bold text-[#1E4D3B] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kết quả tính toán tức thời theo cấu hình đang chỉnh:</span>
            </p>
            <p className="text-[#252A2B]">
              Chủ đề sẽ hiển thị:{' '}
              <strong>{THEME_BY_ID.get(draftPreviewState.active_theme)?.name}</strong> · Lần đổi kế
              tiếp:{' '}
              <strong className="tabular-nums">
                {formatVnDateTime(draftPreviewState.next_switch_at)}
              </strong>
            </p>
          </div>
        </div>

        {/* Mode Selector & Mode-specific Settings */}
        <div className="lg:col-span-7 bg-white border border-[#E5E5E5] p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase text-[#1E3A5F] border-b border-[#EDEDED] pb-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#00A63F]" />
            <span>Chế Độ Lập Lịch Tự Động (Múi giờ Việt Nam UTC+7)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                key: 'interval' as ThemeMode,
                title: 'Xoay vòng chu kỳ',
                desc: 'Đổi sau mỗi X Phút / Giờ / Ngày',
                icon: Clock,
              },
              {
                key: 'circadian' as ThemeMode,
                title: 'Nhịp sinh học ngày',
                desc: 'Sáng Xuân · Trưa Hạ · Chiều Thu · Tối Đông',
                icon: Sun,
              },
              {
                key: 'calendar' as ThemeMode,
                title: 'Lịch ngày giờ cụ thể',
                desc: 'Ưu tiên chiến dịch Tết, Rằm, Vu Lan...',
                icon: Calendar,
              },
            ].map((m) => {
              const Icon = m.icon;
              const selected = config.mode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, mode: m.key }))}
                  className={`p-3.5 text-left border transition-colors cursor-pointer space-y-1.5 ${
                    selected
                      ? 'bg-[#F0FDF4] border-[#00A63F] ring-1 ring-[#00A63F]'
                      : 'bg-white border-[#E5E5E5] hover:border-[#00A63F]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1E3A5F]">
                    <Icon className="w-4 h-4 text-[#00A63F]" />
                    <span>{m.title}</span>
                  </div>
                  <p className="text-[11px] text-[#666666] leading-snug">{m.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Interval Settings */}
          {config.mode === 'interval' && (
            <div className="p-4 bg-[#F8F9FA] border border-[#E5E5E5] space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">
                    Chu kỳ mỗi (1 – 365)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={config.interval_value}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        interval_value: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-full h-9 px-3 bg-white border border-[#E5E5E5] font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">Đơn vị thời gian</label>
                  <select
                    value={config.interval_unit}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        interval_unit: e.target.value as IntervalUnit,
                      }))
                    }
                    className="w-full h-9 px-2 bg-white border border-[#E5E5E5] font-semibold"
                  >
                    <option value="minutes">Phút (minutes)</option>
                    <option value="hours">Giờ (hours)</option>
                    <option value="days">Ngày (days)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">Mốc bắt đầu (Anchor)</label>
                  <input
                    type="datetime-local"
                    value={isoToVnLocalInput(config.start_anchor)}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        start_anchor: vnLocalInputToIso(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-2 bg-white border border-[#E5E5E5] tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#666666]">Chọn nhanh:</span>
                {[
                  { label: '1 phút (Test nhanh)', unit: 'minutes' as IntervalUnit, val: 1 },
                  { label: '15 phút', unit: 'minutes' as IntervalUnit, val: 15 },
                  { label: '30 phút', unit: 'minutes' as IntervalUnit, val: 30 },
                  { label: '6 giờ', unit: 'hours' as IntervalUnit, val: 6 },
                  { label: '1 ngày', unit: 'days' as IntervalUnit, val: 1 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        interval_unit: preset.unit,
                        interval_value: preset.val,
                        start_anchor: new Date().toISOString(),
                      }))
                    }
                    className="px-2.5 py-1 bg-white border border-[#E5E5E5] hover:border-[#00A63F] hover:text-[#00A63F] text-[11px] font-semibold cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Circadian Schedule Summary */}
          {config.mode === 'circadian' && (
            <div className="p-4 bg-[#F8F9FA] border border-[#E5E5E5] space-y-2.5 text-xs">
              <p className="font-bold text-[#1E3A5F]">
                4 Khung Giờ Sinh Học Thực Dưỡng (tự động tính theo giờ Việt Nam):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { time: '05:00 – 10:59', id: 'season-spring' as ThemeId, note: 'Sáng sớm — Khởi sinh' },
                  { time: '11:00 – 14:59', id: 'season-summer' as ThemeId, note: 'Buổi trưa — Nắng ấm' },
                  { time: '15:00 – 18:59', id: 'season-autumn' as ThemeId, note: 'Buổi chiều — An hòa' },
                  { time: '19:00 – 04:59', id: 'season-winter' as ThemeId, note: 'Buổi tối — Ấm áp' },
                ].map((slot) => {
                  const def = THEME_BY_ID.get(slot.id);
                  return (
                    <div
                      key={slot.time}
                      className="p-2.5 bg-white border border-[#E5E5E5] flex items-center gap-2.5"
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: def?.colorPrimary }}
                      />
                      <div>
                        <p className="font-bold text-[#1E3A5F] tabular-nums">{slot.time}</p>
                        <p className="text-[11px] text-[#666666]">
                          {def?.name} · {slot.note}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Calendar Schedules (works as high-priority override in ALL modes!) */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase text-[#1E3A5F]">
                Lịch Chiến Dịch Ngày Giờ Cụ Thể (Ưu tiên cao nhất)
              </p>
              <span className="text-[11px] text-[#666666]">
                {config.custom_schedules.length} lịch đã tạo
              </span>
            </div>

            {config.custom_schedules.length > 0 && (
              <div className="border border-[#E5E5E5] divide-y divide-[#EDEDED] text-xs">
                {config.custom_schedules.map((sched) => {
                  const def = THEME_BY_ID.get(sched.theme_id);
                  return (
                    <div
                      key={sched.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: def?.colorPrimary }}
                          />
                          <strong className="text-[#1E3A5F]">
                            {sched.label || def?.name}
                          </strong>
                          <span className="px-1.5 py-0.5 bg-[#F8F9FA] border border-[#E5E5E5] text-[10px] font-bold">
                            Ưu tiên: {sched.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#666666] tabular-nums">
                          Chủ đề: <strong>{def?.name}</strong> · Từ{' '}
                          {formatVnDateTime(sched.start_at)} → {formatVnDateTime(sched.end_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSchedule(sched.id)}
                        aria-label={`Xóa lịch ${sched.label || sched.id}`}
                        className="p-1.5 text-[#939393] hover:text-[#F94C43] self-end sm:self-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form
              onSubmit={handleAddCustomSchedule}
              className="p-3.5 bg-[#F8F9FA] border border-[#E5E5E5] grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-end"
            >
              <div className="sm:col-span-4">
                <label className="block font-bold text-[#1E3A5F] mb-1">Tên chiến dịch</label>
                <input
                  type="text"
                  value={newSchedLabel}
                  onChange={(e) => setNewSchedLabel(e.target.value)}
                  placeholder="VD: Lễ Vu Lan — Đất Mẹ"
                  className="w-full h-9 px-2.5 bg-white border border-[#E5E5E5]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-bold text-[#1E3A5F] mb-1">Chủ đề</label>
                <select
                  value={newSchedTheme}
                  onChange={(e) => setNewSchedTheme(e.target.value as ThemeId)}
                  className="w-full h-9 px-2 bg-white border border-[#E5E5E5]"
                >
                  {THEME_DEFINITIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1E3A5F] mb-1">Ưu tiên</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={newSchedPriority}
                  onChange={(e) => setNewSchedPriority(e.target.value)}
                  className="w-full h-9 px-2 bg-white border border-[#E5E5E5] tabular-nums"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full h-9 bg-[#1E3A5F] hover:bg-[#00A63F] text-white font-bold uppercase inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm lịch</span>
                </button>
              </div>
              <div className="sm:col-span-6">
                <label className="block font-bold text-[#1E3A5F] mb-1">Bắt đầu (Giờ VN)</label>
                <input
                  type="datetime-local"
                  value={newSchedStart}
                  onChange={(e) => setNewSchedStart(e.target.value)}
                  className="w-full h-9 px-2 bg-white border border-[#E5E5E5] tabular-nums"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block font-bold text-[#1E3A5F] mb-1">Kết thúc (Giờ VN)</label>
                <input
                  type="datetime-local"
                  value={newSchedEnd}
                  onChange={(e) => setNewSchedEnd(e.target.value)}
                  className="w-full h-9 px-2 bg-white border border-[#E5E5E5] tabular-nums"
                />
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Row 2: Active Rotation Queue Order (Drag & Drop + Up/Down) */}
      <div className="bg-white border border-[#E5E5E5] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEDED] pb-2">
          <h3 className="text-sm font-bold uppercase text-[#1E3A5F]">
            Thứ Tự Hàng Đợi Xoay Vòng ({config.rotation_queue.length} chủ đề đang kích hoạt)
          </h3>
          <span className="text-[11px] text-[#666666]">
            Kéo thả hoặc nhấn nút mũi tên để sắp xếp thứ tự xoay vòng
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {config.rotation_queue.map((id, idx) => {
            const def = THEME_BY_ID.get(id);
            if (!def) return null;
            return (
              <div
                key={id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleQueueDrop(idx)}
                className={`flex items-center gap-2 px-2.5 py-2 border bg-[#F8F9FA] text-xs cursor-move ${
                  dragIndex === idx ? 'opacity-50 border-[#00A63F]' : 'border-[#E5E5E5]'
                }`}
              >
                <GripVertical className="w-3.5 h-3.5 text-[#939393] shrink-0" />
                <span className="text-[10px] font-bold text-[#666666] tabular-nums w-4">
                  #{idx + 1}
                </span>
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: def.colorPrimary }}
                />
                <span className="font-semibold text-[#1E3A5F]">{def.name}</span>
                <div className="flex items-center gap-0.5 ml-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveQueueItem(idx, -1)}
                    aria-label={`Đưa ${def.name} lên trước`}
                    className="p-1 text-[#666666] hover:text-[#00A63F] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === config.rotation_queue.length - 1}
                    onClick={() => moveQueueItem(idx, 1)}
                    aria-label={`Đưa ${def.name} xuống sau`}
                    className="p-1 text-[#666666] hover:text-[#00A63F] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 3: All 14 Themes Library Grouped by Philosophy (Live Preview & Instant Apply) */}
      <div className="space-y-5">
        {GROUP_META.map((group) => {
          const themes = THEME_DEFINITIONS.filter((t) => t.group === group.key);
          return (
            <div key={group.key} className="bg-white border border-[#E5E5E5] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#1E3A5F] uppercase">{group.title}</h3>
                <p className="text-xs text-[#666666] mt-0.5">{group.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {themes.map((theme) => {
                  const inQueue = config.rotation_queue.includes(theme.id);
                  const isLive = liveState.active_theme === theme.id;
                  const isPreviewing = activePreviewTheme === theme.id;

                  return (
                    <div
                      key={theme.id}
                      className={`border p-4 flex flex-col justify-between gap-3 transition-all ${
                        isLive
                          ? 'border-[#00A63F] ring-1 ring-[#00A63F] bg-[#F0FDF4]/50'
                          : isPreviewing
                            ? 'border-[#F59E0B] ring-1 ring-[#F59E0B] bg-[#FFFBEB]/50'
                            : 'border-[#E5E5E5] bg-white'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-sm font-bold text-[#1E3A5F]">{theme.name}</h4>
                              {isLive && (
                                <span className="px-1.5 py-0.5 bg-[#00A63F] text-white text-[10px] font-bold uppercase">
                                  Đang hiển thị
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#666666] mt-0.5">{theme.moodNote}</p>
                          </div>

                          <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A5F] cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={inQueue}
                              onChange={() => toggleThemeInQueue(theme.id)}
                              className="w-4 h-4 accent-[#00A63F] cursor-pointer"
                            />
                            <span>Xoay vòng</span>
                          </label>
                        </div>

                        {/* Palette Preview Strip */}
                        <div className="grid grid-cols-4 h-7 border border-black/10 overflow-hidden">
                          <div
                            title={`Nền trang: ${theme.bgPage}`}
                            style={{ backgroundColor: theme.bgPage }}
                          />
                          <div
                            title={`Bề mặt: ${theme.bgSurface}`}
                            style={{ backgroundColor: theme.bgSurface }}
                          />
                          <div
                            title={`Chủ đạo: ${theme.colorPrimary}`}
                            style={{ backgroundColor: theme.colorPrimary }}
                          />
                          <div
                            title={`Điểm nhấn CTA: ${theme.colorAccent}`}
                            style={{ backgroundColor: theme.colorAccent }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewTheme(isPreviewing ? null : theme.id)
                          }
                          className={`py-2 px-2.5 text-[11px] font-bold uppercase border inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                            isPreviewing
                              ? 'bg-[#F59E0B] border-[#F59E0B] text-white'
                              : 'bg-white border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#F8F9FA]'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isPreviewing ? 'Đang xem thử' : 'Xem trước'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleApplyThemeNow(theme.id)}
                          className="py-2 px-2.5 bg-[#00A63F] hover:bg-[#008A34] disabled:opacity-60 text-white text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Áp dụng ngay</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
