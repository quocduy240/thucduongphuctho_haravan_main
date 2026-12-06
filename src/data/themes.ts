export type ThemeGroup = 'tu-quy' | 'tu-dai' | 'ngu-hanh';

export type ThemeId =
  | 'season-spring'
  | 'season-summer'
  | 'season-autumn'
  | 'season-winter'
  | 'element-earth'
  | 'element-water'
  | 'element-wind'
  | 'element-fire'
  | 'wuxing-balance'
  | 'wuxing-kim'
  | 'wuxing-moc'
  | 'wuxing-thuy'
  | 'wuxing-hoa'
  | 'wuxing-tho';

export type ThemeMode = 'interval' | 'circadian' | 'calendar';
export type IntervalUnit = 'minutes' | 'hours' | 'days';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  group: ThemeGroup;
  groupLabel: string;
  bgPage: string;
  bgSurface: string;
  colorPrimary: string;
  colorPrimaryDark: string;
  colorAccent: string;
  colorAccentDark: string;
  textMain: string;
  textMuted: string;
  borderSubtle: string;
  moodNote: string;
}

export interface CustomThemeSchedule {
  id: string;
  label?: string;
  theme_id: ThemeId;
  start_at: string; // ISO string with offset e.g. 2027-02-01T00:00:00+07:00
  end_at: string;
  priority: number;
}

export interface ThemeSchedulerConfig {
  enabled: boolean;
  default_theme: ThemeId;
  mode: ThemeMode;
  interval_unit: IntervalUnit;
  interval_value: number;
  start_anchor: string;
  timezone: string;
  rotation_queue: ThemeId[];
  custom_schedules: CustomThemeSchedule[];
  allow_user_override: boolean;
  updated_at: string;
}

export interface ComputedThemeState {
  active_theme: ThemeId;
  next_switch_at: string | null;
  transition_ms: number;
  enabled: boolean;
  mode: ThemeMode;
  default_theme: ThemeId;
  allow_user_override: boolean;
  source: 'disabled_default' | 'calendar_override' | 'circadian' | 'interval' | 'calendar_default';
  active_schedule_label?: string | null;
  server_time: string;
  updated_at: string;
}

export const THEME_DEFINITIONS: ThemeDefinition[] = [
  // Nhóm 1: Tứ Quý (Xuân – Hạ – Thu – Đông)
  {
    id: 'season-spring',
    name: 'Xuân Khởi Sinh',
    group: 'tu-quy',
    groupLabel: 'Tứ Quý',
    bgPage: '#F6F9F4',
    bgSurface: '#EBF3E8',
    colorPrimary: '#2D6A4F',
    colorPrimaryDark: '#1E4D38',
    colorAccent: '#D97736',
    colorAccentDark: '#B85E24',
    textMain: '#22252A',
    textMuted: '#54615A',
    borderSubtle: '#D9E5D6',
    moodNote: 'Xanh mạ non dịu mát, điểm nhấn lá non khởi đầu tươi mới.',
  },
  {
    id: 'season-summer',
    name: 'Hạ Nắng Ấm',
    group: 'tu-quy',
    groupLabel: 'Tứ Quý',
    bgPage: '#FDFBF5',
    bgSurface: '#F9F2E2',
    colorPrimary: '#8C4A27',
    colorPrimaryDark: '#6A361B',
    colorAccent: '#C85A32',
    colorAccentDark: '#A64623',
    textMain: '#26221E',
    textMuted: '#635A52',
    borderSubtle: '#EADFCA',
    moodNote: 'Vàng nắng rơm ấm áp, ánh sáng dịu nhẹ như nắng sớm.',
  },
  {
    id: 'season-autumn',
    name: 'Thu An Hòa',
    group: 'tu-quy',
    groupLabel: 'Tứ Quý',
    bgPage: '#FAF6F0',
    bgSurface: '#F2E9DC',
    colorPrimary: '#6B4423',
    colorPrimaryDark: '#4E3118',
    colorAccent: '#B85D19',
    colorAccentDark: '#964911',
    textMain: '#26231F',
    textMuted: '#615950',
    borderSubtle: '#E4D8C7',
    moodNote: 'Nâu hổ phách & vàng lúa chín, cảm giác sum vầy an hòa.',
  },
  {
    id: 'season-winter',
    name: 'Đông Ấm Áp',
    group: 'tu-quy',
    groupLabel: 'Tứ Quý',
    bgPage: '#F7F5F2',
    bgSurface: '#EDE8E1',
    colorPrimary: '#3B4252',
    colorPrimaryDark: '#2A303C',
    colorAccent: '#A64B2A',
    colorAccentDark: '#873A1F',
    textMain: '#22252A',
    textMuted: '#5A5F68',
    borderSubtle: '#DFD9D0',
    moodNote: 'Xám ấm & đỏ đất nung, gợi tách trà nóng ngày đông.',
  },

  // Nhóm 2: Tứ Đại (Đất – Nước – Gió – Lửa)
  {
    id: 'element-earth',
    name: 'Đất Mẹ Vững Chãi',
    group: 'tu-dai',
    groupLabel: 'Tứ Đại',
    bgPage: '#F8F5F0',
    bgSurface: '#EFE8DC',
    colorPrimary: '#5C4033',
    colorPrimaryDark: '#432D23',
    colorAccent: '#B5651D',
    colorAccentDark: '#935014',
    textMain: '#25211E',
    textMuted: '#615852',
    borderSubtle: '#E3D9C8',
    moodNote: 'Nâu đất phù sa & sắc gạo lứt mộc mạc, vân đất gốm nhẹ.',
  },
  {
    id: 'element-water',
    name: 'Nước Nguồn Tinh Khiết',
    group: 'tu-dai',
    groupLabel: 'Tứ Đại',
    bgPage: '#F4F8FA',
    bgSurface: '#E6F0F5',
    colorPrimary: '#1D4E68',
    colorPrimaryDark: '#13374B',
    colorAccent: '#2A7B9B',
    colorAccentDark: '#1E607A',
    textMain: '#1E272E',
    textMuted: '#52626D',
    borderSubtle: '#D4E3EB',
    moodNote: 'Xanh lam thanh mát, gợn sóng nước tĩnh lặng thuần khiết.',
  },
  {
    id: 'element-wind',
    name: 'Gió Lành Thư Thái',
    group: 'tu-dai',
    groupLabel: 'Tứ Đại',
    bgPage: '#F5F8F7',
    bgSurface: '#E9F0EE',
    colorPrimary: '#3D635B',
    colorPrimaryDark: '#2B4943',
    colorAccent: '#6B8E4E',
    colorAccentDark: '#54733B',
    textMain: '#212726',
    textMuted: '#566461',
    borderSubtle: '#D7E3DF',
    moodNote: 'Xanh khói sương nhẹ, đường nét thoáng rộng thư thái.',
  },
  {
    id: 'element-fire',
    name: 'Lửa Bếp Ấm Nồng',
    group: 'tu-dai',
    groupLabel: 'Tứ Đại',
    bgPage: '#FCF7F4',
    bgSurface: '#F7EAE2',
    colorPrimary: '#7A2E1D',
    colorPrimaryDark: '#5B2013',
    colorAccent: '#C84B31',
    colorAccentDark: '#A53A24',
    textMain: '#27201E',
    textMuted: '#665752',
    borderSubtle: '#ECDAD0',
    moodNote: 'Cam đất nung & hồng đào ấm, gợi gian bếp lửa gia đình.',
  },

  // Nhóm 3: Âm Dương – Ngũ Hành
  {
    id: 'wuxing-balance',
    name: 'Thực Dưỡng Hiện Đại (Quân Bình)',
    group: 'ngu-hanh',
    groupLabel: 'Âm Dương – Ngũ Hành',
    bgPage: '#F7F9F8',
    bgSurface: '#EDF3F0',
    colorPrimary: '#1F6E4A',
    colorPrimaryDark: '#155136',
    colorAccent: '#C85A32',
    colorAccentDark: '#A94724',
    textMain: '#1F2622',
    textMuted: '#52605A',
    borderSubtle: '#D8E4DE',
    moodNote: 'Xanh thảo mộc #1F6E4A trên nền sáng sạch #F7F9F8 — hài hòa Âm Dương, dễ đọc cho mọi lứa tuổi.',
  },
  {
    id: 'wuxing-kim',
    name: 'Hành Kim (Thu Liễm)',
    group: 'ngu-hanh',
    groupLabel: 'Âm Dương – Ngũ Hành',
    bgPage: '#F8F8F6',
    bgSurface: '#EEEEEC',
    colorPrimary: '#4A5568',
    colorPrimaryDark: '#333C4A',
    colorAccent: '#B7791F',
    colorAccentDark: '#946014',
    textMain: '#22252A',
    textMuted: '#5D636B',
    borderSubtle: '#DFDFDC',
    moodNote: 'Trắng ngà & vàng đồng nhạt, tinh gọn và thanh khiết.',
  },
  {
    id: 'wuxing-moc',
    name: 'Hành Mộc (Sinh Trưởng)',
    group: 'ngu-hanh',
    groupLabel: 'Âm Dương – Ngũ Hành',
    bgPage: '#F4F8F3',
    bgSurface: '#E6EFE4',
    colorPrimary: '#276749',
    colorPrimaryDark: '#1B4B35',
    colorAccent: '#C05621',
    colorAccentDark: '#9D4418',
    textMain: '#202622',
    textMuted: '#536258',
    borderSubtle: '#D6E4D3',
    moodNote: 'Xanh lục tự nhiên, nuôi dưỡng năng lượng rau củ & ngũ cốc.',
  },
  {
    id: 'wuxing-thuy',
    name: 'Hành Thủy (Tàng Trữ)',
    group: 'ngu-hanh',
    groupLabel: 'Âm Dương – Ngũ Hành',
    bgPage: '#F3F6F9',
    bgSurface: '#E4EBF2',
    colorPrimary: '#234E70',
    colorPrimaryDark: '#173751',
    colorAccent: '#8C583A',
    colorAccentDark: '#6E432A',
    textMain: '#1E252B',
    textMuted: '#54616C',
    borderSubtle: '#D4DEE8',
    moodNote: 'Xanh chàm trầm ấm, tĩnh tại, cân bằng vị mặn tự nhiên.',
  },
  {
    id: 'wuxing-hoa',
    name: 'Hành Hỏa (Ấm Áp)',
    group: 'ngu-hanh',
    groupLabel: 'Âm Dương – Ngũ Hành',
    bgPage: '#FDF6F4',
    bgSurface: '#F8E8E3',
    colorPrimary: '#822727',
    colorPrimaryDark: '#611B1B',
    colorAccent: '#C55B17',
    colorAccentDark: '#A14810',
    textMain: '#272020',
    textMuted: '#665656',
    borderSubtle: '#EDD7D0',
    moodNote: 'Đỏ gạch dịu & cam ấm, kích thích vị giác lành mạnh.',
  },
  {
    id: 'wuxing-tho',
    name: 'Hành Thổ (Dưỡng Tỳ)',
    group: 'ngu-hanh',
    groupLabel: 'Âm Dương – Ngũ Hành',
    bgPage: '#FAF6EC',
    bgSurface: '#F3EBD8',
    colorPrimary: '#744210',
    colorPrimaryDark: '#552F0A',
    colorAccent: '#B75E24',
    colorAccentDark: '#954B1A',
    textMain: '#26221C',
    textMuted: '#635A4D',
    borderSubtle: '#E6DBC2',
    moodNote: 'Vàng đất ấm & màu hạt kê, trung tâm nuôi dưỡng tỳ vị.',
  },
];

export const THEME_BY_ID = new Map<ThemeId, ThemeDefinition>(
  THEME_DEFINITIONS.map((t) => [t.id, t])
);

export const THEME_ID_SET = new Set<string>(THEME_DEFINITIONS.map((t) => t.id));

export const DEFAULT_ROTATION_QUEUE: ThemeId[] = [
  'season-spring',
  'season-summer',
  'season-autumn',
  'season-winter',
  'element-earth',
  'element-water',
  'element-wind',
  'element-fire',
  'wuxing-kim',
  'wuxing-moc',
  'wuxing-thuy',
  'wuxing-hoa',
  'wuxing-tho',
];

export const INITIAL_THEME_SCHEDULER_CONFIG: ThemeSchedulerConfig = {
  enabled: true,
  default_theme: 'wuxing-balance',
  mode: 'interval',
  interval_unit: 'minutes',
  interval_value: 30,
  start_anchor: '2026-12-06T00:00:00+07:00',
  timezone: 'Asia/Ho_Chi_Minh',
  rotation_queue: [...DEFAULT_ROTATION_QUEUE],
  custom_schedules: [
    {
      id: 'tet-2027',
      label: 'Tết Nguyên Đán — Xuân Khởi Sinh',
      theme_id: 'season-spring',
      start_at: '2027-02-01T00:00:00+07:00',
      end_at: '2027-02-28T23:59:59+07:00',
      priority: 10,
    },
  ],
  allow_user_override: true,
  updated_at: '2026-12-06T00:00:00+07:00',
};

export function isValidThemeId(id: unknown): id is ThemeId {
  return typeof id === 'string' && THEME_ID_SET.has(id);
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Ho_Chi_Minh is permanently UTC+7 (no DST)

function getIntervalMs(unit: IntervalUnit, value: number): number {
  const safeVal = Math.max(1, Math.floor(Number(value) || 1));
  switch (unit) {
    case 'minutes':
      return safeVal * 60 * 1000;
    case 'hours':
      return safeVal * 60 * 60 * 1000;
    case 'days':
      return safeVal * 24 * 60 * 60 * 1000;
    default:
      return 30 * 60 * 1000;
  }
}

/**
 * Computes the next circadian boundary timestamp in Asia/Ho_Chi_Minh (UTC+7):
 * - 05:00 – 10:59: Xuân / Hành Mộc (season-spring)
 * - 11:00 – 14:59: Hạ / Hành Hỏa (season-summer)
 * - 15:00 – 18:59: Thu / Hành Thổ (season-autumn)
 * - 19:00 – 04:59: Đông / Hành Thủy (season-winter)
 */
function computeCircadianSlot(nowMs: number): { theme: ThemeId; nextBoundaryMs: number } {
  const vnTime = new Date(nowMs + VN_OFFSET_MS);
  const year = vnTime.getUTCFullYear();
  const month = vnTime.getUTCMonth();
  const day = vnTime.getUTCDate();
  const hour = vnTime.getUTCHours();

  const vnMidnightUtcMs = Date.UTC(year, month, day, 0, 0, 0, 0) - VN_OFFSET_MS;

  if (hour >= 5 && hour < 11) {
    return { theme: 'season-spring', nextBoundaryMs: vnMidnightUtcMs + 11 * 3600 * 1000 };
  }
  if (hour >= 11 && hour < 15) {
    return { theme: 'season-summer', nextBoundaryMs: vnMidnightUtcMs + 15 * 3600 * 1000 };
  }
  if (hour >= 15 && hour < 19) {
    return { theme: 'season-autumn', nextBoundaryMs: vnMidnightUtcMs + 19 * 3600 * 1000 };
  }
  if (hour >= 19) {
    // Next switch at 05:00 tomorrow VN time
    return { theme: 'season-winter', nextBoundaryMs: vnMidnightUtcMs + 29 * 3600 * 1000 };
  }
  // 00:00 – 04:59 -> next switch at 05:00 today VN time
  return { theme: 'season-winter', nextBoundaryMs: vnMidnightUtcMs + 5 * 3600 * 1000 };
}

/**
 * 100% Deterministic Theme Scheduler Engine.
 * Works identically on Cloudflare Workers, Node/Express, and Browser clients with zero randomness.
 */
export function computeThemeState(
  config: ThemeSchedulerConfig,
  nowMs: number = Date.now()
): ComputedThemeState {
  const defaultTheme: ThemeId = isValidThemeId(config.default_theme)
    ? config.default_theme
    : 'wuxing-balance';

  const base = {
    transition_ms: 1200,
    enabled: Boolean(config.enabled),
    mode: config.mode,
    default_theme: defaultTheme,
    allow_user_override: Boolean(config.allow_user_override),
    server_time: new Date(nowMs).toISOString(),
    updated_at: config.updated_at,
  };

  if (!config.enabled) {
    return {
      ...base,
      active_theme: defaultTheme,
      next_switch_at: null,
      source: 'disabled_default',
      active_schedule_label: null,
    };
  }

  // Parse valid calendar schedules
  const parsedSchedules = (config.custom_schedules || [])
    .map((s) => ({
      ...s,
      startMs: Date.parse(s.start_at),
      endMs: Date.parse(s.end_at),
    }))
    .filter(
      (s) =>
        isValidThemeId(s.theme_id) &&
        Number.isFinite(s.startMs) &&
        Number.isFinite(s.endMs) &&
        s.endMs > s.startMs
    );

  // Check highest-priority active calendar schedule override
  const activeOverrides = parsedSchedules
    .filter((s) => nowMs >= s.startMs && nowMs <= s.endMs)
    .sort((a, b) => b.priority - a.priority || a.startMs - b.startMs);

  const upcomingStarts = parsedSchedules
    .filter((s) => s.startMs > nowMs)
    .map((s) => s.startMs)
    .sort((a, b) => a - b);

  if (activeOverrides.length > 0) {
    const winner = activeOverrides[0];
    // Next switch could be winner ending OR a higher-priority schedule starting sooner
    const higherUpcoming = parsedSchedules
      .filter((s) => s.startMs > nowMs && s.startMs < winner.endMs && s.priority > winner.priority)
      .map((s) => s.startMs)
      .sort((a, b) => a - b)[0];

    const nextMs = higherUpcoming ?? winner.endMs + 1000;
    return {
      ...base,
      active_theme: winner.theme_id,
      next_switch_at: new Date(nextMs).toISOString(),
      source: 'calendar_override',
      active_schedule_label: winner.label || null,
    };
  }

  if (config.mode === 'calendar') {
    return {
      ...base,
      active_theme: defaultTheme,
      next_switch_at: upcomingStarts[0] ? new Date(upcomingStarts[0]).toISOString() : null,
      source: 'calendar_default',
      active_schedule_label: null,
    };
  }

  if (config.mode === 'circadian') {
    const slot = computeCircadianSlot(nowMs);
    const nextMs = upcomingStarts[0]
      ? Math.min(slot.nextBoundaryMs, upcomingStarts[0])
      : slot.nextBoundaryMs;
    return {
      ...base,
      active_theme: slot.theme,
      next_switch_at: new Date(nextMs).toISOString(),
      source: 'circadian',
      active_schedule_label: null,
    };
  }

  // Default Mode: Deterministic Interval Rotation
  const queue = (config.rotation_queue || []).filter(isValidThemeId);
  if (queue.length === 0) {
    return {
      ...base,
      active_theme: defaultTheme,
      next_switch_at: upcomingStarts[0] ? new Date(upcomingStarts[0]).toISOString() : null,
      source: 'interval',
      active_schedule_label: null,
    };
  }

  const intervalMs = getIntervalMs(config.interval_unit, config.interval_value);
  const parsedAnchor = Date.parse(config.start_anchor);
  const anchorMs = Number.isFinite(parsedAnchor) ? parsedAnchor : Date.UTC(2026, 11, 5, 17, 0, 0);

  const step = Math.floor((nowMs - anchorMs) / intervalMs);
  const index = ((step % queue.length) + queue.length) % queue.length;
  const nextTickMs = anchorMs + (step + 1) * intervalMs;
  const nextMs = upcomingStarts[0] ? Math.min(nextTickMs, upcomingStarts[0]) : nextTickMs;

  return {
    ...base,
    active_theme: queue[index],
    next_switch_at: new Date(nextMs).toISOString(),
    source: 'interval',
    active_schedule_label: null,
  };
}

/**
 * Validates and sanitizes an Admin PUT /api/admin/theme-config payload strictly on the server.
 */
export function validateAndNormalizeThemeConfig(
  input: unknown,
  current: ThemeSchedulerConfig
): { ok: true; config: ThemeSchedulerConfig } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Dữ liệu cấu hình chủ đề không hợp lệ.' };
  }

  const raw = input as Record<string, unknown>;

  const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : current.enabled;
  const allowUserOverride =
    typeof raw.allow_user_override === 'boolean'
      ? raw.allow_user_override
      : current.allow_user_override;

  const defaultTheme =
    raw.default_theme !== undefined ? raw.default_theme : current.default_theme;
  if (!isValidThemeId(defaultTheme)) {
    return { ok: false, error: 'Chủ đề mặc định không nằm trong danh sách 14 chủ đề hợp lệ.' };
  }

  const mode = (raw.mode !== undefined ? raw.mode : current.mode) as ThemeMode;
  if (!['interval', 'circadian', 'calendar'].includes(mode)) {
    return { ok: false, error: 'Chế độ lập lịch không hợp lệ (chỉ nhận interval, circadian, calendar).' };
  }

  const intervalUnit = (
    raw.interval_unit !== undefined ? raw.interval_unit : current.interval_unit
  ) as IntervalUnit;
  if (!['minutes', 'hours', 'days'].includes(intervalUnit)) {
    return { ok: false, error: 'Đơn vị chu kỳ không hợp lệ (chỉ nhận minutes, hours, days).' };
  }

  const rawIntervalVal =
    raw.interval_value !== undefined ? Number(raw.interval_value) : current.interval_value;
  if (!Number.isInteger(rawIntervalVal) || rawIntervalVal < 1 || rawIntervalVal > 365) {
    return { ok: false, error: 'Giá trị chu kỳ phải là số nguyên từ 1 đến 365.' };
  }

  const startAnchor =
    typeof raw.start_anchor === 'string' && Number.isFinite(Date.parse(raw.start_anchor))
      ? raw.start_anchor
      : current.start_anchor;

  const timezone =
    typeof raw.timezone === 'string' && raw.timezone.trim().length > 0 && raw.timezone.length <= 50
      ? raw.timezone.trim()
      : 'Asia/Ho_Chi_Minh';

  let rotationQueue: ThemeId[] = current.rotation_queue;
  if (raw.rotation_queue !== undefined) {
    if (!Array.isArray(raw.rotation_queue)) {
      return { ok: false, error: 'Danh sách xoay vòng phải là một mảng mã chủ đề.' };
    }
    const deduped: ThemeId[] = [];
    for (const item of raw.rotation_queue) {
      if (!isValidThemeId(item)) {
        return { ok: false, error: `Mã chủ đề "${String(item)}" không hợp lệ.` };
      }
      if (!deduped.includes(item)) deduped.push(item);
    }
    if (deduped.length === 0) {
      return { ok: false, error: 'Vui lòng chọn ít nhất 1 chủ đề trong danh sách xoay vòng.' };
    }
    rotationQueue = deduped;
  }

  let customSchedules: CustomThemeSchedule[] = current.custom_schedules;
  if (raw.custom_schedules !== undefined) {
    if (!Array.isArray(raw.custom_schedules)) {
      return { ok: false, error: 'Danh sách lịch ngày giờ cụ thể không hợp lệ.' };
    }
    if (raw.custom_schedules.length > 25) {
      return { ok: false, error: 'Tối đa 25 lịch chiến dịch cụ thể.' };
    }
    const sanitized: CustomThemeSchedule[] = [];
    for (let i = 0; i < raw.custom_schedules.length; i++) {
      const item = raw.custom_schedules[i] as Record<string, unknown>;
      if (!item || typeof item !== 'object') {
        return { ok: false, error: 'Một mục trong lịch cụ thể bị sai định dạng.' };
      }
      if (!isValidThemeId(item.theme_id)) {
        return { ok: false, error: 'Chủ đề trong lịch cụ thể không hợp lệ.' };
      }
      const startStr = typeof item.start_at === 'string' ? item.start_at : '';
      const endStr = typeof item.end_at === 'string' ? item.end_at : '';
      const startMs = Date.parse(startStr);
      const endMs = Date.parse(endStr);
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
        return {
          ok: false,
          error: 'Thời điểm kết thúc phải lớn hơn thời điểm bắt đầu trong lịch cụ thể.',
        };
      }
      const priority = Math.max(1, Math.min(100, Math.round(Number(item.priority) || 10)));
      const label =
        typeof item.label === 'string' ? item.label.trim().slice(0, 100) : undefined;
      const id =
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim().slice(0, 60)
          : `sched-${i + 1}-${startMs}`;

      sanitized.push({
        id,
        label,
        theme_id: item.theme_id,
        start_at: startStr,
        end_at: endStr,
        priority,
      });
    }
    customSchedules = sanitized;
  }

  return {
    ok: true,
    config: {
      enabled,
      default_theme: defaultTheme,
      mode,
      interval_unit: intervalUnit,
      interval_value: rawIntervalVal,
      start_anchor: startAnchor,
      timezone,
      rotation_queue: rotationQueue,
      custom_schedules: customSchedules,
      allow_user_override: allowUserOverride,
      updated_at: new Date().toISOString(),
    },
  };
}
