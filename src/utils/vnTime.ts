const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Parse SQLite CURRENT_TIMESTAMP ('YYYY-MM-DD HH:MM:SS' as UTC), ISO string, or epoch ms.
 */
export function parseUtcTimestampMs(input: string | number | Date | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  if (input instanceof Date) {
    const ms = input.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  const s = String(input).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    const ms = Date.parse(`${s.replace(' ', 'T')}Z`);
    return Number.isFinite(ms) ? ms : null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const ms = Date.parse(`${s}T00:00:00Z`);
    return Number.isFinite(ms) ? ms : null;
  }
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? ms : null;
}

export function formatUtcSqlTimestamp(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(
    d.getUTCHours()
  )}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
}

export function formatVnDateTimeShort(input: string | number | Date | null | undefined): string {
  const ms = parseUtcTimestampMs(input);
  if (ms === null) return '';
  const vn = new Date(ms + VN_OFFSET_MS);
  return `${pad2(vn.getUTCDate())}/${pad2(vn.getUTCMonth() + 1)} ${pad2(
    vn.getUTCHours()
  )}:${pad2(vn.getUTCMinutes())}`;
}

export function formatVnDateYmd(nowMs: number, offsetDays = 0): string {
  const vn = new Date(nowMs + VN_OFFSET_MS + offsetDays * DAY_MS);
  return `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())}`;
}

export function getVnHour(nowMs: number): number {
  const vn = new Date(nowMs + VN_OFFSET_MS);
  return vn.getUTCHours();
}

/**
 * Returns UTC SQLite timestamp bounds ('YYYY-MM-DD HH:MM:SS') corresponding to
 * 00:00:00 .. 24:00:00 Vietnam time (UTC+7) for (today + offsetDays).
 */
export function vnDayRangeUtc(
  nowMs: number,
  offsetDays = 0
): { start: string; end: string; startMs: number; endMs: number } {
  const vn = new Date(nowMs + VN_OFFSET_MS);
  const startOfVnDayUtcMs =
    Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) -
    VN_OFFSET_MS +
    offsetDays * DAY_MS;
  const endOfVnDayUtcMs = startOfVnDayUtcMs + DAY_MS;
  return {
    start: formatUtcSqlTimestamp(startOfVnDayUtcMs),
    end: formatUtcSqlTimestamp(endOfVnDayUtcMs),
    startMs: startOfVnDayUtcMs,
    endMs: endOfVnDayUtcMs,
  };
}

/**
 * Returns UTC SQLite timestamp bounds for "yesterday 00:00 VN -> yesterday same clock time VN".
 */
export function vnSameTimeYesterdayUtc(
  nowMs: number
): { start: string; end: string; startMs: number; endMs: number } {
  const yesterday = vnDayRangeUtc(nowMs, -1);
  const endMs = nowMs - DAY_MS;
  return {
    start: yesterday.start,
    end: formatUtcSqlTimestamp(endMs),
    startMs: yesterday.startMs,
    endMs,
  };
}
