import type {
  NotificationChannelConfig,
  NotificationChannelKey,
  NotificationEventKey,
  NotificationLogEntry,
  Order,
} from '../types/commerce';
import { formatVnDateTimeShort } from '../utils/vnTime';
import {
  sendEmail,
  sendTelegram,
  sendZaloOa,
  type ChannelSendResult,
  type CloudflareEmailBinding,
} from './channels';
import { buildOrderCreatedSubject, buildOrderCreatedText, maskSecret } from './messages';

export interface NotificationDbStatement {
  bind(...values: unknown[]): NotificationDbStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number; changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface NotificationDbLike {
  prepare(query: string): NotificationDbStatement;
}

export interface NotificationEnvLike {
  DB?: NotificationDbLike;
  EMAIL?: CloudflareEmailBinding;
}

interface RawChannelRow {
  channel: NotificationChannelKey;
  is_enabled: number;
  config_json: string;
  secret: string | null;
  events_json: string;
  last_test_at: string | null;
  last_status: string | null;
  last_error: string | null;
  updated_at: string;
}

export async function ensureNotificationTablesD1(db: NotificationDbLike): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS notification_channels (
        channel TEXT PRIMARY KEY,
        is_enabled INTEGER NOT NULL DEFAULT 0,
        config_json TEXT NOT NULL DEFAULT '{}',
        secret TEXT,
        events_json TEXT NOT NULL DEFAULT '["order_created","daily_summary"]',
        last_test_at TEXT,
        last_status TEXT,
        last_error TEXT,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db
    .prepare(
      `INSERT OR IGNORE INTO notification_channels (channel) VALUES ('telegram'), ('email'), ('zalo_oa')`
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS notification_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event TEXT NOT NULL,
        channel TEXT NOT NULL,
        ref_id TEXT NOT NULL,
        status TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        error TEXT,
        payload_text TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (event, channel, ref_id)
      )`
    )
    .run();
}

function parseJsonObject(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function parseEventsArray(raw: string | null | undefined): NotificationEventKey[] {
  if (!raw) return ['order_created', 'daily_summary'];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return ['order_created', 'daily_summary'];
    return arr.filter(
      (x): x is NotificationEventKey => x === 'order_created' || x === 'daily_summary'
    );
  } catch {
    return ['order_created', 'daily_summary'];
  }
}

async function getZaloOaAccessToken(db: NotificationDbLike): Promise<{
  token: string | null;
  valid: boolean;
}> {
  try {
    const row = await db
      .prepare(`SELECT access_token, token_expires_at FROM omni_channel_configs WHERE channel = 'zalo_oa'`)
      .first<{ access_token?: string | null; token_expires_at?: string | null }>();
    const token = (row?.access_token || '').trim() || null;
    if (!token) return { token: null, valid: false };
    if (row?.token_expires_at) {
      const exp = Date.parse(row.token_expires_at);
      if (Number.isFinite(exp) && exp <= Date.now()) {
        return { token, valid: false };
      }
    }
    return { token, valid: true };
  } catch {
    return { token: null, valid: false };
  }
}

export async function listNotificationChannelsD1(
  db: NotificationDbLike
): Promise<NotificationChannelConfig[]> {
  await ensureNotificationTablesD1(db);
  const rows = await db
    .prepare(
      `SELECT channel, is_enabled, config_json, secret, events_json, last_test_at, last_status, last_error, updated_at
         FROM notification_channels
        ORDER BY CASE channel WHEN 'telegram' THEN 1 WHEN 'email' THEN 2 WHEN 'zalo_oa' THEN 3 ELSE 4 END`
    )
    .all<RawChannelRow>();
  const zaloState = await getZaloOaAccessToken(db);

  return (rows.results || []).map((r) => {
    const cfg = parseJsonObject(r.config_json);
    return {
      channel: r.channel,
      is_enabled: Number(r.is_enabled || 0),
      config: {
        chat_ids: Array.isArray(cfg.chat_ids) ? cfg.chat_ids.map(String) : undefined,
        recipients: Array.isArray(cfg.recipients) ? cfg.recipients.map(String) : undefined,
        from_address: typeof cfg.from_address === 'string' ? cfg.from_address : undefined,
        user_ids: Array.isArray(cfg.user_ids) ? cfg.user_ids.map(String) : undefined,
      },
      secret_masked: r.channel === 'telegram' && r.secret ? maskSecret(r.secret) : null,
      has_secret: r.channel === 'telegram' ? Boolean(r.secret && r.secret.trim()) : undefined,
      zalo_token_ok: r.channel === 'zalo_oa' ? zaloState.valid : undefined,
      events: parseEventsArray(r.events_json),
      last_test_at: r.last_test_at,
      last_status: r.last_status,
      last_error: r.last_error,
      updated_at: r.updated_at,
    };
  });
}

async function deliverToChannel(
  env: NotificationEnvLike,
  row: RawChannelRow,
  text: string,
  subject: string,
  senderOverride?: (
    channel: NotificationChannelKey,
    row: RawChannelRow,
    text: string,
    subject: string
  ) => Promise<ChannelSendResult>
): Promise<ChannelSendResult> {
  if (senderOverride) {
    return senderOverride(row.channel, row, text, subject);
  }
  const cfg = parseJsonObject(row.config_json);
  if (row.channel === 'telegram') {
    const chatIds = Array.isArray(cfg.chat_ids) ? cfg.chat_ids.map(String) : [];
    return sendTelegram(row.secret || '', chatIds, text);
  }
  if (row.channel === 'email') {
    const recipients = Array.isArray(cfg.recipients) ? cfg.recipients.map(String) : [];
    const fromAddress =
      typeof cfg.from_address === 'string' && cfg.from_address.trim()
        ? cfg.from_address.trim()
        : 'thongbao@thucduongphuctho.net';
    return sendEmail(env.EMAIL, recipients, fromAddress, subject, text);
  }
  if (row.channel === 'zalo_oa') {
    const userIds = Array.isArray(cfg.user_ids) ? cfg.user_ids.map(String) : [];
    const zalo = env.DB ? await getZaloOaAccessToken(env.DB) : { token: null, valid: false };
    return sendZaloOa(zalo.token, userIds, text);
  }
  return { status: 'skipped', error: 'Kênh không hỗ trợ.' };
}

export async function dispatchEvent(
  env: NotificationEnvLike,
  event: NotificationEventKey,
  refId: string,
  text: string,
  subject: string,
  senderOverride?: (
    channel: NotificationChannelKey,
    row: RawChannelRow,
    text: string,
    subject: string
  ) => Promise<ChannelSendResult>
): Promise<Array<{ channel: string; status: string; error: string | null }>> {
  if (!env.DB) return [];
  await ensureNotificationTablesD1(env.DB);
  const channelsRes = await env.DB.prepare(
    `SELECT channel, is_enabled, config_json, secret, events_json, last_test_at, last_status, last_error, updated_at
       FROM notification_channels
      WHERE is_enabled = 1`
  ).all<RawChannelRow>();

  const enabledRows = (channelsRes.results || []).filter((r) =>
    parseEventsArray(r.events_json).includes(event)
  );

  if (enabledRows.length === 0) {
    // Record a skipped marker for order_created when no channel is enabled
    if (event === 'order_created') {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO notification_log (event, channel, ref_id, status, attempts, error, payload_text)
         VALUES (?, 'none', ?, 'skipped', 0, ?, ?)`
      )
        .bind(event, refId, 'Chưa bật kênh thông báo nào trong admin.', text)
        .run();
    }
    return [{ channel: 'none', status: 'skipped', error: 'Chưa bật kênh thông báo nào trong admin.' }];
  }

  const results: Array<{ channel: string; status: string; error: string | null }> = [];
  for (const row of enabledRows) {
    const ins = await env.DB.prepare(
      `INSERT OR IGNORE INTO notification_log (event, channel, ref_id, status, attempts, payload_text)
       VALUES (?, ?, ?, 'pending', 0, ?)`
    )
      .bind(event, row.channel, refId, text)
      .run();

    // Already processed / duplicate event+channel+ref_id
    if (Number(ins.meta?.changes || 0) === 0) {
      results.push({ channel: row.channel, status: 'skipped', error: 'Đã gửi trước đó (trùng ref_id).' });
      continue;
    }

    const outcome = await deliverToChannel(env, row, text, subject, senderOverride);
    await env.DB.prepare(
      `UPDATE notification_log
          SET status = ?, attempts = attempts + 1, error = ?, updated_at = datetime('now')
        WHERE event = ? AND channel = ? AND ref_id = ?`
    )
      .bind(outcome.status, outcome.error, event, row.channel, refId)
      .run();

    results.push({ channel: row.channel, status: outcome.status, error: outcome.error });
  }

  return results;
}

export async function notifyOrderCreated(
  env: NotificationEnvLike,
  order: Order,
  adminBaseUrl?: string
): Promise<Array<{ channel: string; status: string; error: string | null }>> {
  const text = buildOrderCreatedText(order, { adminBaseUrl });
  const subject = buildOrderCreatedSubject(order);
  return dispatchEvent(env, 'order_created', order.order_code, text, subject);
}

export async function sendTestNotificationD1(
  env: NotificationEnvLike,
  channel: NotificationChannelKey
): Promise<{ status: 'sent' | 'failed' | 'skipped'; error: string | null; text: string }> {
  if (!env.DB) {
    return { status: 'failed', error: 'Chưa kết nối cơ sở dữ liệu.', text: '' };
  }
  await ensureNotificationTablesD1(env.DB);
  const row = await env.DB.prepare(
    `SELECT channel, is_enabled, config_json, secret, events_json, last_test_at, last_status, last_error, updated_at
       FROM notification_channels
      WHERE channel = ?`
  )
    .bind(channel)
    .first<RawChannelRow>();
  if (!row) {
    return { status: 'failed', error: 'Không tìm thấy kênh thông báo.', text: '' };
  }

  const nowStr = formatVnDateTimeShort(Date.now());
  const text = `✅ Thử thông báo Phúc Thọ – ${nowStr}`;
  const subject = `[Phúc Thọ] Thử thông báo – ${nowStr}`;
  const refId = `test-${Date.now()}`;

  const outcome = await deliverToChannel(env, row, text, subject);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO notification_log (event, channel, ref_id, status, attempts, error, payload_text)
     VALUES ('test', ?, ?, ?, 1, ?, ?)`
  )
    .bind(channel, refId, outcome.status, outcome.error, text)
    .run();

  await env.DB.prepare(
    `UPDATE notification_channels
        SET last_test_at = datetime('now'), last_status = ?, last_error = ?, updated_at = datetime('now')
      WHERE channel = ?`
  )
    .bind(outcome.status, outcome.error, channel)
    .run();

  return { status: outcome.status, error: outcome.error, text };
}

export async function retrySingleNotificationLogD1(
  env: NotificationEnvLike,
  logId: number
): Promise<{ ok: boolean; status?: string; error?: string | null }> {
  if (!env.DB) return { ok: false, error: 'Chưa kết nối cơ sở dữ liệu.' };
  await ensureNotificationTablesD1(env.DB);
  const logRow = await env.DB.prepare(`SELECT * FROM notification_log WHERE id = ?`)
    .bind(logId)
    .first<NotificationLogEntry>();
  if (!logRow) return { ok: false, error: 'Không tìm thấy dòng nhật ký.' };

  const chanRow = await env.DB.prepare(
    `SELECT channel, is_enabled, config_json, secret, events_json, last_test_at, last_status, last_error, updated_at
       FROM notification_channels
      WHERE channel = ?`
  )
    .bind(logRow.channel)
    .first<RawChannelRow>();
  if (!chanRow) return { ok: false, error: 'Kênh không hợp lệ để gửi lại.' };

  const subject = `[Phúc Thọ] Gửi lại thông báo ${logRow.ref_id}`;
  const outcome = await deliverToChannel(env, chanRow, logRow.payload_text, subject);
  await env.DB.prepare(
    `UPDATE notification_log
        SET status = ?, attempts = attempts + 1, error = ?, updated_at = datetime('now')
      WHERE id = ?`
  )
    .bind(outcome.status, outcome.error, logId)
    .run();

  return { ok: outcome.status === 'sent', status: outcome.status, error: outcome.error };
}

export async function retryFailedNotificationsD1(env: NotificationEnvLike): Promise<number> {
  if (!env.DB) return 0;
  await ensureNotificationTablesD1(env.DB);
  const failed = await env.DB.prepare(
    `SELECT id FROM notification_log
      WHERE status = 'failed'
        AND attempts < 3
        AND created_at >= datetime('now', '-24 hours')
      ORDER BY id ASC
      LIMIT 20`
  ).all<{ id: number }>();

  let retried = 0;
  for (const row of failed.results || []) {
    await retrySingleNotificationLogD1(env, row.id);
    retried += 1;
  }
  return retried;
}
