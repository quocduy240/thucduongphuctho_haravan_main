/**
 * Cloudflare Workers Omnichannel Router (D1 + KV + Web Standard APIs)
 * Handles:
 *  - Public Storefront API (/api/omni/public-config, /api/omni/public-comments)
 *  - Multi-Platform Webhook Receivers (/api/webhooks/facebook|zalo|bridge|shopee|lazada|tiktok)
 *  - Admin Omnichannel Management & 2-Way Reply API (/api/admin/omni/*)
 *  - Scheduled Cron token refresh helper
 */
import type {
  AdminUser,
  OmniMessage,
  OmniPublicCommentItem,
  OmniThread,
  OmniThreadStatus,
  OmniWebhookLog,
  Product,
} from '../types/commerce';
import {
  buildOmniPublicConfig,
  buildSampleTestEvent,
  constantTimeEqual,
  createDefaultOmniChannelConfigs,
  generateUuid,
  isValidConfigChannel,
  parseConfigJsonSafe,
  sanitizeConfigForAdmin,
  sanitizePlainText,
  truncatePreview,
  type NormalizedInboundEvent,
  type OmniChannelConfigInternal,
} from './shared';
import { verifyZaloWebhookRequest, normalizeZaloWebhook } from './adapters/zalo';
import { verifyFacebookSignature, normalizeFacebookWebhook } from './adapters/facebook';
import { verifyPancakeBridgeSecret, normalizePancakeBridgeWebhook } from './adapters/pancakeBridge';
import { verifyShopeeWebhook, normalizeShopeeWebhook } from './adapters/shopee';
import { verifyLazadaWebhook, normalizeLazadaWebhook } from './adapters/lazada';
import { verifyTikTokWebhook, normalizeTikTokWebhook } from './adapters/tiktok';
import { dispatchOutboundReply } from './adapters/index';

export interface OmniD1Prepared {
  bind(...values: unknown[]): OmniD1Prepared;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success?: boolean; meta?: { last_row_id?: number; changes?: number } }>;
}

export interface OmniD1Like {
  prepare(query: string): OmniD1Prepared;
}

export interface OmniKvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface OmniWorkerEnv {
  DB?: OmniD1Like;
  KV?: OmniKvLike;
}

export interface OmniWorkerCtx {
  waitUntil?(promise: Promise<unknown>): void;
}

export interface OmniWorkerHandlerParams {
  env: OmniWorkerEnv;
  ctx?: OmniWorkerCtx;
  request: Request;
  url: URL;
  pathname: string;
  method: string;
  currentAdmin: AdminUser | null;
  jsonResponse: (data: unknown, status?: number) => Response;
  loadProducts?: () => Promise<Product[]>;
  recordAudit?: (
    admin: AdminUser | null,
    action: string,
    entityType: string,
    entityId: string,
    summary: string
  ) => Promise<void>;
}

let omniTablesBootstrapped = false;

export async function ensureOmniD1Tables(db: OmniD1Like): Promise<void> {
  if (omniTablesBootstrapped) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS omni_channel_configs (
      channel TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      connection_mode TEXT NOT NULL DEFAULT 'direct',
      is_enabled INTEGER NOT NULL DEFAULT 0,
      webhook_secret TEXT NOT NULL,
      config_json TEXT NOT NULL DEFAULT '{}',
      access_token TEXT,
      refresh_token TEXT,
      token_expires_at TEXT,
      last_webhook_at TEXT,
      last_sync_status TEXT DEFAULT 'not_configured',
      last_error TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS omni_threads (
      id TEXT PRIMARY KEY,
      channel TEXT NOT NULL,
      thread_type TEXT NOT NULL DEFAULT 'comment',
      external_thread_id TEXT NOT NULL,
      external_post_id TEXT,
      product_id TEXT,
      product_sku TEXT,
      product_title TEXT,
      customer_name TEXT NOT NULL DEFAULT 'Khách hàng',
      customer_external_id TEXT,
      customer_avatar TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      unread_count INTEGER NOT NULL DEFAULT 1,
      last_message_preview TEXT,
      last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(channel, external_thread_id)
    )`,
    `CREATE TABLE IF NOT EXISTS omni_messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL REFERENCES omni_threads(id) ON DELETE CASCADE,
      direction TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      external_msg_id TEXT,
      body TEXT NOT NULL,
      media_r2_key TEXT,
      is_public_approved INTEGER NOT NULL DEFAULT 0,
      delivery_status TEXT NOT NULL DEFAULT 'received',
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(thread_id, external_msg_id)
    )`,
    `CREATE TABLE IF NOT EXISTS omni_webhook_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      event_type TEXT,
      http_status INTEGER NOT NULL,
      payload_preview TEXT,
      error_detail TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_omni_threads_channel_time ON omni_threads(channel, last_message_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_omni_threads_status_time ON omni_threads(status, last_message_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_omni_threads_sku ON omni_threads(product_sku)`,
    `CREATE INDEX IF NOT EXISTS idx_omni_messages_thread_time ON omni_messages(thread_id, created_at ASC)`,
    `CREATE INDEX IF NOT EXISTS idx_omni_messages_public ON omni_messages(is_public_approved, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_omni_logs_time ON omni_webhook_logs(created_at DESC)`,
  ];

  for (const sql of statements) {
    await db.prepare(sql).run();
  }

  for (const cfg of createDefaultOmniChannelConfigs()) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO omni_channel_configs
         (channel, display_name, connection_mode, is_enabled, webhook_secret, config_json, last_sync_status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        cfg.channel,
        cfg.display_name,
        cfg.connection_mode,
        cfg.is_enabled,
        cfg.webhook_secret,
        cfg.config_json,
        cfg.last_sync_status,
        cfg.updated_at
      )
      .run();
  }

  omniTablesBootstrapped = true;
}

async function loadAllConfigsD1(db: OmniD1Like): Promise<OmniChannelConfigInternal[]> {
  await ensureOmniD1Tables(db);
  const res = await db
    .prepare('SELECT * FROM omni_channel_configs ORDER BY channel ASC')
    .all<OmniChannelConfigInternal>();
  const rows = res.results || [];
  if (rows.length === 0) return createDefaultOmniChannelConfigs();
  return rows;
}

async function logWebhookEventD1(
  db: OmniD1Like,
  channel: string,
  eventType: string,
  httpStatus: number,
  payloadPreview: string,
  errorDetail: string | null = null
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO omni_webhook_logs (channel, event_type, http_status, payload_preview, error_detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      channel,
      eventType,
      httpStatus,
      truncatePreview(payloadPreview, 500),
      errorDetail ? truncatePreview(errorDetail, 500) : null,
      new Date().toISOString()
    )
    .run();
}

async function ingestInboundEventD1(
  db: OmniD1Like,
  event: NormalizedInboundEvent,
  options?: { isPublicApproved?: number }
): Promise<{ thread: OmniThread; message: OmniMessage }> {
  const now = new Date().toISOString();
  const existing = await db
    .prepare('SELECT * FROM omni_threads WHERE channel = ? AND external_thread_id = ?')
    .bind(event.channel, event.external_thread_id)
    .first<OmniThread>();

  let threadId = existing?.id || generateUuid();
  const preview = event.body.slice(0, 160);

  if (!existing) {
    await db
      .prepare(
        `INSERT INTO omni_threads
         (id, channel, thread_type, external_thread_id, external_post_id, product_id, product_sku, product_title,
          customer_name, customer_external_id, customer_avatar, status, unread_count, last_message_preview, last_message_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 1, ?, ?, ?)`
      )
      .bind(
        threadId,
        event.channel,
        event.thread_type,
        event.external_thread_id,
        event.external_post_id ?? null,
        event.product_id ?? null,
        event.product_sku ?? null,
        event.product_title ?? null,
        event.customer_name || 'Khách hàng',
        event.customer_external_id ?? null,
        event.customer_avatar ?? null,
        preview,
        now,
        now
      )
      .run();
  } else {
    await db
      .prepare(
        `UPDATE omni_threads
         SET status = 'open',
             unread_count = unread_count + 1,
             last_message_preview = ?,
             last_message_at = ?
         WHERE id = ?`
      )
      .bind(preview, now, threadId)
      .run();
  }

  const msgId = generateUuid();
  const approved = options?.isPublicApproved ?? (event.channel === 'web' ? 1 : 0);
  await db
    .prepare(
      `INSERT OR IGNORE INTO omni_messages
       (id, thread_id, direction, sender_name, external_msg_id, body, is_public_approved, delivery_status, created_at)
       VALUES (?, ?, 'in', ?, ?, ?, ?, 'received', ?)`
    )
    .bind(
      msgId,
      threadId,
      event.customer_name || 'Khách hàng',
      event.external_msg_id,
      event.body,
      approved,
      now
    )
    .run();

  const updatedThread = (await db
    .prepare('SELECT * FROM omni_threads WHERE id = ?')
    .bind(threadId)
    .first<OmniThread>())!;
  const insertedMsg = (await db
    .prepare('SELECT * FROM omni_messages WHERE thread_id = ? ORDER BY created_at DESC LIMIT 1')
    .bind(threadId)
    .first<OmniMessage>())!;

  return { thread: updatedThread, message: insertedMsg };
}

async function checkPublicCommentRateLimitKv(
  kv: OmniKvLike | undefined,
  clientIp: string
): Promise<boolean> {
  if (!kv) return true;
  const key = `omni_cmt_rl:${clientIp}`;
  try {
    const raw = await kv.get(key);
    const count = raw ? Number(raw) : 0;
    if (Number.isFinite(count) && count >= 5) {
      return false;
    }
    await kv.put(key, String((Number.isFinite(count) ? count : 0) + 1), {
      expirationTtl: 600,
    });
    return true;
  } catch {
    return true;
  }
}

export async function handleOmniPublicAndWebhookWorker(
  params: OmniWorkerHandlerParams
): Promise<Response | null> {
  const { env, ctx, request, url, pathname, method, jsonResponse } = params;
  const db = env.DB;

  // --------------------------------------------------------------------------
  // 1. PUBLIC STOREFRONT ENDPOINTS (/api/omni/*)
  // --------------------------------------------------------------------------
  if (pathname === '/api/omni/public-config' && method === 'GET') {
    const configs = db ? await loadAllConfigsD1(db) : createDefaultOmniChannelConfigs();
    return jsonResponse(buildOmniPublicConfig(configs));
  }

  if (pathname === '/api/omni/public-comments' && method === 'GET') {
    if (!db) return jsonResponse({ comments: [] });
    await ensureOmniD1Tables(db);
    const productId = (url.searchParams.get('product_id') || '').trim();

    const msgRowsRes = productId
      ? await db
          .prepare(
            `SELECT m.id, m.thread_id, m.direction, m.sender_name, m.body, m.created_at,
                    t.channel, t.product_id, t.product_title, t.customer_name, t.created_at AS thread_created_at
             FROM omni_messages m
             JOIN omni_threads t ON t.id = m.thread_id
             WHERE (t.channel = 'web' OR m.is_public_approved = 1)
               AND t.product_id = ?
             ORDER BY t.last_message_at DESC, m.created_at ASC
             LIMIT 120`
          )
          .bind(productId)
          .all<Record<string, unknown>>()
      : await db
          .prepare(
            `SELECT m.id, m.thread_id, m.direction, m.sender_name, m.body, m.created_at,
                    t.channel, t.product_id, t.product_title, t.customer_name, t.created_at AS thread_created_at
             FROM omni_messages m
             JOIN omni_threads t ON t.id = m.thread_id
             WHERE (t.channel = 'web' OR m.is_public_approved = 1)
             ORDER BY t.last_message_at DESC, m.created_at ASC
             LIMIT 120`
          )
          .all<Record<string, unknown>>();

    const grouped = new Map<string, OmniPublicCommentItem>();
    for (const row of msgRowsRes.results || []) {
      const tid = String(row.thread_id);
      if (!grouped.has(tid)) {
        grouped.set(tid, {
          thread_id: tid,
          channel: String(row.channel) as OmniPublicCommentItem['channel'],
          product_id: row.product_id ? String(row.product_id) : null,
          product_title: row.product_title ? String(row.product_title) : null,
          customer_name: sanitizePlainText(row.customer_name || 'Khách hàng', 120),
          created_at: String(row.thread_created_at || row.created_at),
          messages: [],
        });
      }
      grouped.get(tid)!.messages.push({
        id: String(row.id),
        direction: row.direction === 'out' ? 'out' : 'in',
        sender_name: sanitizePlainText(row.sender_name || 'Khách hàng', 120),
        body: sanitizePlainText(row.body || '', 2000),
        created_at: String(row.created_at),
      });
    }

    return jsonResponse({ comments: Array.from(grouped.values()).slice(0, 40) });
  }

  if (pathname === '/api/omni/public-comments' && method === 'POST') {
    if (!db) return jsonResponse({ error: 'Cơ sở dữ liệu chưa sẵn sàng.' }, 503);
    await ensureOmniD1Tables(db);

    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';
    const allowed = await checkPublicCommentRateLimitKv(env.KV, clientIp);
    if (!allowed) {
      return jsonResponse(
        { error: 'Bạn vừa gửi nhiều bình luận liên tiếp. Vui lòng thử lại sau ít phút.' },
        429
      );
    }

    const body = (await request.json().catch(() => null)) as {
      customer_name?: string;
      phone?: string;
      body?: string;
      product_id?: string | number | null;
      product_sku?: string | null;
      product_title?: string | null;
    } | null;

    const customerName = sanitizePlainText(body?.customer_name, 100);
    const commentText = sanitizePlainText(body?.body, 1500);
    const phoneDigits = sanitizePlainText(body?.phone, 20).replace(/[^\d+]/g, '');

    if (!customerName || customerName.length < 2) {
      return jsonResponse({ error: 'Vui lòng nhập họ tên của bạn (tối thiểu 2 ký tự).' }, 400);
    }
    if (!commentText || commentText.length < 4) {
      return jsonResponse({ error: 'Vui lòng nhập nội dung câu hỏi hoặc bình luận.' }, 400);
    }

    const threadExternalId = `web_${Date.now()}_${generateUuid().slice(0, 8)}`;
    const ingested = await ingestInboundEventD1(
      db,
      {
        channel: 'web',
        thread_type: 'comment',
        external_thread_id: threadExternalId,
        external_msg_id: `web_msg_${generateUuid().slice(0, 10)}`,
        product_id: body?.product_id ? String(body.product_id) : null,
        product_sku: body?.product_sku ? sanitizePlainText(body.product_sku, 60) : null,
        product_title: body?.product_title ? sanitizePlainText(body.product_title, 180) : null,
        customer_name: customerName,
        // Keep phone internal to customer_external_id (never exposed in GET /api/omni/public-comments)
        customer_external_id: phoneDigits || null,
        body: commentText,
        event_type: 'web_public_comment',
      },
      { isPublicApproved: 1 }
    );

    return jsonResponse(
      {
        ok: true,
        comment: {
          thread_id: ingested.thread.id,
          channel: 'web',
          product_id: ingested.thread.product_id,
          product_title: ingested.thread.product_title,
          customer_name: ingested.thread.customer_name,
          created_at: ingested.thread.created_at,
          messages: [
            {
              id: ingested.message.id,
              direction: 'in',
              sender_name: ingested.message.sender_name,
              body: ingested.message.body,
              created_at: ingested.message.created_at,
            },
          ],
        },
      },
      201
    );
  }

  // --------------------------------------------------------------------------
  // 2. MULTI-PLATFORM WEBHOOK RECEIVERS (/api/webhooks/*)
  // --------------------------------------------------------------------------
  if (pathname === '/api/webhooks/facebook' && method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const verifyToken = url.searchParams.get('hub.verify_token') || '';
    const challenge = url.searchParams.get('hub.challenge') || '';
    if (!db) return new Response('DB unavailable', { status: 503 });
    const configs = await loadAllConfigsD1(db);
    const fbCfg = configs.find((c) => c.channel === 'facebook');
    if (mode === 'subscribe' && fbCfg && constantTimeEqual(verifyToken, fbCfg.webhook_secret)) {
      await logWebhookEventD1(db, 'facebook', 'webhook_verify', 200, 'Verified Meta hub.challenge');
      return new Response(challenge, {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    await logWebhookEventD1(db, 'facebook', 'webhook_verify', 403, 'Invalid verify_token', 'Token mismatch');
    return jsonResponse({ error: 'Verify token không hợp lệ.' }, 403);
  }

  const webhookChannelMap: Record<string, string> = {
    '/api/webhooks/facebook': 'facebook',
    '/api/webhooks/zalo': 'zalo_oa',
    '/api/webhooks/bridge': 'pancake_bridge',
    '/api/webhooks/shopee': 'shopee',
    '/api/webhooks/lazada': 'lazada',
    '/api/webhooks/tiktok': 'tiktok',
  };

  if (method === 'POST' && webhookChannelMap[pathname]) {
    const configChannel = webhookChannelMap[pathname];
    if (!db) return jsonResponse({ error: 'DB unavailable' }, 503);
    const configs = await loadAllConfigsD1(db);
    const cfg = configs.find((c) => c.channel === configChannel);
    if (!cfg) return jsonResponse({ error: 'Unknown webhook channel' }, 404);

    const rawBody = await request.text();
    let verified = false;
    if (configChannel === 'facebook') {
      const sig = request.headers.get('x-hub-signature-256') || '';
      verified = await verifyFacebookSignature(rawBody, sig, cfg);
    } else if (configChannel === 'zalo_oa') {
      verified = await verifyZaloWebhookRequest(rawBody, request.headers, cfg);
    } else if (configChannel === 'pancake_bridge') {
      verified = verifyPancakeBridgeSecret(request.headers.get('x-webhook-secret') || '', cfg);
    } else if (configChannel === 'shopee') {
      verified = await verifyShopeeWebhook(
        request.url,
        rawBody,
        request.headers.get('authorization') || '',
        request.headers.get('x-webhook-secret') || '',
        cfg
      );
    } else if (configChannel === 'lazada') {
      verified = await verifyLazadaWebhook(
        rawBody,
        request.headers.get('authorization') || '',
        request.headers.get('x-webhook-secret') || '',
        cfg
      );
    } else if (configChannel === 'tiktok') {
      verified = await verifyTikTokWebhook(
        rawBody,
        request.headers.get('authorization') || '',
        request.headers.get('x-webhook-secret') || '',
        cfg
      );
    }

    if (!verified) {
      await logWebhookEventD1(
        db,
        configChannel,
        'signature_rejected',
        401,
        rawBody,
        'Chữ ký hoặc Verify Secret không hợp lệ'
      );
      return jsonResponse({ error: 'Chữ ký webhook không hợp lệ.' }, 401);
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody || '{}') as Record<string, unknown>;
    } catch {
      await logWebhookEventD1(db, configChannel, 'invalid_json', 400, rawBody, 'JSON parse error');
      return jsonResponse({ error: 'Payload JSON không hợp lệ.' }, 400);
    }

    const work = (async () => {
      let events: NormalizedInboundEvent[] = [];
      if (configChannel === 'facebook') events = normalizeFacebookWebhook(payload);
      else if (configChannel === 'zalo_oa') events = normalizeZaloWebhook(payload);
      else if (configChannel === 'pancake_bridge') events = normalizePancakeBridgeWebhook(payload);
      else if (configChannel === 'shopee') events = normalizeShopeeWebhook(payload);
      else if (configChannel === 'lazada') events = normalizeLazadaWebhook(payload);
      else if (configChannel === 'tiktok') events = normalizeTikTokWebhook(payload);

      for (const ev of events) {
        await ingestInboundEventD1(db, ev);
      }

      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE omni_channel_configs
           SET last_webhook_at = ?, last_sync_status = 'connected', last_error = NULL, updated_at = ?
           WHERE channel = ?`
        )
        .bind(now, now, configChannel)
        .run();

      await logWebhookEventD1(
        db,
        configChannel,
        events[0]?.event_type || 'webhook_received',
        200,
        rawBody
      );
    })();

    if (ctx?.waitUntil) {
      ctx.waitUntil(work);
    } else {
      await work;
    }

    return jsonResponse({ ok: true, received: true }, 200);
  }

  return null;
}

export async function handleOmniAdminWorker(
  params: OmniWorkerHandlerParams
): Promise<Response | null> {
  const { env, request, url, pathname, method, currentAdmin, jsonResponse, recordAudit } = params;
  if (!pathname.startsWith('/api/admin/omni')) return null;

  if (!currentAdmin) {
    return jsonResponse({ error: 'Yêu cầu đăng nhập quản trị viên.' }, 401);
  }
  const db = env.DB;
  if (!db) {
    return jsonResponse({ error: 'Cloudflare D1 binding chưa sẵn sàng.' }, 503);
  }
  await ensureOmniD1Tables(db);

  // GET /api/admin/omni/configs
  if (pathname === '/api/admin/omni/configs' && method === 'GET') {
    const configs = await loadAllConfigsD1(db);
    return jsonResponse({
      configs: configs.map(sanitizeConfigForAdmin),
    });
  }

  // PUT /api/admin/omni/configs/:channel
  const putCfgMatch = pathname.match(/^\/api\/admin\/omni\/configs\/([a-z_]+)$/);
  if (putCfgMatch && method === 'PUT') {
    const channel = putCfgMatch[1];
    if (!isValidConfigChannel(channel)) {
      return jsonResponse({ error: 'Kênh không hợp lệ.' }, 400);
    }

    const existing = await db
      .prepare('SELECT * FROM omni_channel_configs WHERE channel = ?')
      .bind(channel)
      .first<OmniChannelConfigInternal>();
    if (!existing) return jsonResponse({ error: 'Không tìm thấy cấu hình kênh.' }, 404);

    const body = (await request.json().catch(() => ({}))) as {
      is_enabled?: number | boolean;
      connection_mode?: 'direct' | 'bridge';
      config_parsed?: Record<string, string>;
      access_token?: string;
      refresh_token?: string;
      token_expires_at?: string | null;
    };

    const existingParsed = parseConfigJsonSafe(existing.config_json);
    const mergedParsed: Record<string, string> = { ...existingParsed };
    if (body.config_parsed && typeof body.config_parsed === 'object') {
      for (const [k, v] of Object.entries(body.config_parsed)) {
        const valStr = String(v ?? '').trim();
        // Preserve existing secret fields if UI sent back masked placeholder
        if (valStr.startsWith('••••')) continue;
        mergedParsed[k] = valStr;
      }
    }

    const nextEnabled =
      body.is_enabled === undefined
        ? existing.is_enabled
        : body.is_enabled === true || body.is_enabled === 1
          ? 1
          : 0;
    const nextMode =
      body.connection_mode === 'bridge' || body.connection_mode === 'direct'
        ? body.connection_mode
        : existing.connection_mode;

    const nextAccessToken =
      typeof body.access_token === 'string' &&
      body.access_token.trim().length > 0 &&
      !body.access_token.trim().startsWith('••••')
        ? body.access_token.trim()
        : existing.access_token;

    const nextRefreshToken =
      typeof body.refresh_token === 'string' &&
      body.refresh_token.trim().length > 0 &&
      !body.refresh_token.trim().startsWith('••••')
        ? body.refresh_token.trim()
        : existing.refresh_token;

    const nextSyncStatus =
      nextEnabled === 1
        ? channel === 'zalo_personal' || nextAccessToken || mergedParsed.oa_id || mergedParsed.page_id
          ? 'connected'
          : 'not_configured'
        : existing.last_sync_status;

    const now = new Date().toISOString();
    await db
      .prepare(
        `UPDATE omni_channel_configs
         SET is_enabled = ?, connection_mode = ?, config_json = ?, access_token = ?,
             refresh_token = ?, token_expires_at = ?, last_sync_status = ?, updated_at = ?
         WHERE channel = ?`
      )
      .bind(
        nextEnabled,
        nextMode,
        JSON.stringify(mergedParsed),
        nextAccessToken,
        nextRefreshToken,
        body.token_expires_at ?? existing.token_expires_at ?? null,
        nextSyncStatus,
        now,
        channel
      )
      .run();

    const updated = (await db
      .prepare('SELECT * FROM omni_channel_configs WHERE channel = ?')
      .bind(channel)
      .first<OmniChannelConfigInternal>())!;

    await recordAudit?.(
      currentAdmin,
      'OMNI_CONFIG_UPDATE',
      'omni_channel',
      channel,
      `Cập nhật cấu hình kênh ${channel} (enabled=${nextEnabled}, mode=${nextMode})`
    );

    return jsonResponse({ ok: true, config: sanitizeConfigForAdmin(updated) });
  }

  // POST /api/admin/omni/configs/:channel/regenerate-secret
  const regenMatch = pathname.match(/^\/api\/admin\/omni\/configs\/([a-z_]+)\/regenerate-secret$/);
  if (regenMatch && method === 'POST') {
    const channel = regenMatch[1];
    if (!isValidConfigChannel(channel)) {
      return jsonResponse({ error: 'Kênh không hợp lệ.' }, 400);
    }
    const newSecret = `pt_${channel}_${generateUuid().replace(/-/g, '').slice(0, 20)}`;
    const now = new Date().toISOString();
    await db
      .prepare('UPDATE omni_channel_configs SET webhook_secret = ?, updated_at = ? WHERE channel = ?')
      .bind(newSecret, now, channel)
      .run();

    const updated = (await db
      .prepare('SELECT * FROM omni_channel_configs WHERE channel = ?')
      .bind(channel)
      .first<OmniChannelConfigInternal>())!;

    return jsonResponse({ ok: true, config: sanitizeConfigForAdmin(updated) });
  }

  // POST /api/admin/omni/configs/:channel/test
  const testMatch = pathname.match(/^\/api\/admin\/omni\/configs\/([a-z_]+)\/test$/);
  if (testMatch && method === 'POST') {
    const channel = testMatch[1];
    if (!isValidConfigChannel(channel)) {
      return jsonResponse({ error: 'Kênh không hợp lệ.' }, 400);
    }

    const sampleEvent = buildSampleTestEvent(channel);
    const ingested = await ingestInboundEventD1(db, sampleEvent, { isPublicApproved: 0 });
    const now = new Date().toISOString();

    await db
      .prepare(
        `UPDATE omni_channel_configs
         SET last_webhook_at = ?, last_sync_status = 'connected', last_error = NULL, updated_at = ?
         WHERE channel = ?`
      )
      .bind(now, now, channel)
      .run();

    await logWebhookEventD1(
      db,
      channel,
      sampleEvent.event_type,
      200,
      JSON.stringify({
        test: true,
        customer: sampleEvent.customer_name,
        body: sampleEvent.body,
      })
    );

    const updated = (await db
      .prepare('SELECT * FROM omni_channel_configs WHERE channel = ?')
      .bind(channel)
      .first<OmniChannelConfigInternal>())!;

    return jsonResponse({
      ok: true,
      thread: ingested.thread,
      message: ingested.message,
      config: sanitizeConfigForAdmin(updated),
    });
  }

  // GET /api/admin/omni/logs
  if (pathname === '/api/admin/omni/logs' && method === 'GET') {
    const res = await db
      .prepare('SELECT * FROM omni_webhook_logs ORDER BY id DESC LIMIT 50')
      .all<OmniWebhookLog>();
    return jsonResponse({ logs: res.results || [] });
  }

  // GET /api/admin/omni/threads?channel=&status=&q=&limit=30
  if (pathname === '/api/admin/omni/threads' && method === 'GET') {
    const channel = (url.searchParams.get('channel') || '').trim();
    const status = (url.searchParams.get('status') || '').trim();
    const q = (url.searchParams.get('q') || '').trim();
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 30) || 30));

    const where: string[] = [];
    const binds: unknown[] = [];
    if (channel && channel !== 'all') {
      where.push('channel = ?');
      binds.push(channel);
    }
    if (status && status !== 'all') {
      where.push('status = ?');
      binds.push(status);
    }
    if (q) {
      where.push('(customer_name LIKE ? OR last_message_preview LIKE ? OR product_title LIKE ? OR product_sku LIKE ?)');
      const like = `%${q}%`;
      binds.push(like, like, like, like);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const threadsRes = await db
      .prepare(`SELECT * FROM omni_threads ${whereSql} ORDER BY last_message_at DESC LIMIT ?`)
      .bind(...binds, limit)
      .all<OmniThread>();

    const unreadRes = await db
      .prepare('SELECT channel, SUM(unread_count) AS unread FROM omni_threads GROUP BY channel')
      .all<{ channel: string; unread: number }>();

    const unreadByChannel: Record<string, number> = {};
    let totalUnread = 0;
    for (const row of unreadRes.results || []) {
      const n = Number(row.unread || 0);
      unreadByChannel[row.channel] = n;
      totalUnread += n;
    }

    return jsonResponse({
      threads: threadsRes.results || [],
      total_unread: totalUnread,
      unread_by_channel: unreadByChannel,
    });
  }

  // GET /api/admin/omni/threads/:id/messages
  const msgMatch = pathname.match(/^\/api\/admin\/omni\/threads\/([^/]+)\/messages$/);
  if (msgMatch && method === 'GET') {
    const threadId = decodeURIComponent(msgMatch[1]);
    const thread = await db
      .prepare('SELECT * FROM omni_threads WHERE id = ?')
      .bind(threadId)
      .first<OmniThread>();
    if (!thread) return jsonResponse({ error: 'Không tìm thấy luồng hội thoại.' }, 404);

    await db
      .prepare('UPDATE omni_threads SET unread_count = 0 WHERE id = ?')
      .bind(threadId)
      .run();

    const msgsRes = await db
      .prepare('SELECT * FROM omni_messages WHERE thread_id = ? ORDER BY created_at ASC')
      .bind(threadId)
      .all<OmniMessage>();

    return jsonResponse({
      thread: { ...thread, unread_count: 0 },
      messages: msgsRes.results || [],
    });
  }

  // POST /api/admin/omni/threads/:id/reply
  const replyMatch = pathname.match(/^\/api\/admin\/omni\/threads\/([^/]+)\/reply$/);
  if (replyMatch && method === 'POST') {
    const threadId = decodeURIComponent(replyMatch[1]);
    const thread = await db
      .prepare('SELECT * FROM omni_threads WHERE id = ?')
      .bind(threadId)
      .first<OmniThread>();
    if (!thread) return jsonResponse({ error: 'Không tìm thấy luồng hội thoại.' }, 404);

    const body = (await request.json().catch(() => ({}))) as { body?: string };
    const replyText = sanitizePlainText(body?.body, 2000);
    if (!replyText) {
      return jsonResponse({ error: 'Vui lòng nhập nội dung trả lời.' }, 400);
    }

    const configs = await loadAllConfigsD1(db);
    const configMap = new Map(configs.map((c) => [c.channel as string, c]));
    const dispatchRes = await dispatchOutboundReply(thread, replyText, configMap);

    const now = new Date().toISOString();
    const msgId = generateUuid();
    const senderLabel = `${currentAdmin.full_name || 'Quản trị viên'} · Thực Dưỡng Phúc Thọ`;
    const isPublicApproved = thread.channel === 'web' ? 1 : 0;

    await db
      .prepare(
        `INSERT INTO omni_messages
         (id, thread_id, direction, sender_name, external_msg_id, body, is_public_approved, delivery_status, error_message, created_at)
         VALUES (?, ?, 'out', ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        msgId,
        threadId,
        senderLabel,
        dispatchRes.external_msg_id ?? `out_${Date.now()}`,
        replyText,
        isPublicApproved,
        dispatchRes.delivery_status,
        dispatchRes.error_message,
        now
      )
      .run();

    await db
      .prepare(
        `UPDATE omni_threads
         SET status = 'replied', unread_count = 0, last_message_preview = ?, last_message_at = ?
         WHERE id = ?`
      )
      .bind(replyText.slice(0, 160), now, threadId)
      .run();

    const savedMsg = (await db
      .prepare('SELECT * FROM omni_messages WHERE id = ?')
      .bind(msgId)
      .first<OmniMessage>())!;
    const updatedThread = (await db
      .prepare('SELECT * FROM omni_threads WHERE id = ?')
      .bind(threadId)
      .first<OmniThread>())!;

    return jsonResponse({
      ok: true,
      message: savedMsg,
      thread: updatedThread,
    });
  }

  // PATCH /api/admin/omni/messages/:id/approve
  const approveMatch = pathname.match(/^\/api\/admin\/omni\/messages\/([^/]+)\/approve$/);
  if (approveMatch && method === 'PATCH') {
    const messageId = decodeURIComponent(approveMatch[1]);
    const body = (await request.json().catch(() => ({}))) as { is_public_approved?: number | boolean };
    const nextVal =
      body.is_public_approved === true || body.is_public_approved === 1 ? 1 : 0;

    await db
      .prepare('UPDATE omni_messages SET is_public_approved = ? WHERE id = ?')
      .bind(nextVal, messageId)
      .run();

    const msg = await db
      .prepare('SELECT * FROM omni_messages WHERE id = ?')
      .bind(messageId)
      .first<OmniMessage>();
    if (!msg) return jsonResponse({ error: 'Không tìm thấy tin nhắn.' }, 404);
    return jsonResponse({ ok: true, message: msg });
  }

  // PATCH /api/admin/omni/threads/:id/status
  const statusMatch = pathname.match(/^\/api\/admin\/omni\/threads\/([^/]+)\/status$/);
  if (statusMatch && method === 'PATCH') {
    const threadId = decodeURIComponent(statusMatch[1]);
    const body = (await request.json().catch(() => ({}))) as { status?: OmniThreadStatus };
    const nextStatus: OmniThreadStatus =
      body.status === 'resolved' || body.status === 'replied' || body.status === 'open'
        ? body.status
        : 'resolved';

    await db
      .prepare('UPDATE omni_threads SET status = ?, unread_count = CASE WHEN ? = \'resolved\' THEN 0 ELSE unread_count END WHERE id = ?')
      .bind(nextStatus, nextStatus, threadId)
      .run();

    const thread = await db
      .prepare('SELECT * FROM omni_threads WHERE id = ?')
      .bind(threadId)
      .first<OmniThread>();
    if (!thread) return jsonResponse({ error: 'Không tìm thấy luồng hội thoại.' }, 404);
    return jsonResponse({ ok: true, thread });
  }

  return null;
}

/**
 * Cron Trigger handler (every 3 hours) to inspect expiring channel tokens (e.g. Shopee 4-hour token).
 */
export async function refreshExpiringOmniTokensD1(env: OmniWorkerEnv): Promise<void> {
  if (!env.DB) return;
  await ensureOmniD1Tables(env.DB);
  const configs = await loadAllConfigsD1(env.DB);
  const soonThreshold = Date.now() + 2 * 60 * 60 * 1000;

  for (const cfg of configs) {
    if (cfg.is_enabled !== 1 || !cfg.refresh_token) continue;
    const expMs = cfg.token_expires_at ? Date.parse(cfg.token_expires_at) : 0;
    if (cfg.token_expires_at && Number.isFinite(expMs) && expMs > soonThreshold) continue;

    if (cfg.channel === 'zalo_oa') {
      let parsedCfg: Record<string, string> = {};
      try {
        parsedCfg = JSON.parse(cfg.config_json || '{}');
      } catch {
        parsedCfg = {};
      }
      const appId = (parsedCfg.app_id || parsedCfg.oa_app_id || '').trim();
      const secretKey = (parsedCfg.secret_key || parsedCfg.app_secret || '').trim();
      if (appId && secretKey) {
        try {
          const form = new URLSearchParams({
            refresh_token: cfg.refresh_token,
            app_id: appId,
            grant_type: 'refresh_token',
          });
          const resp = await fetch('https://oauth.zaloapp.com/v4/oa/access_token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              secret_key: secretKey,
            },
            body: form.toString(),
            signal: AbortSignal.timeout(8000),
          });
          const data = (await resp.json().catch(() => null)) as {
            access_token?: string;
            refresh_token?: string;
            expires_in?: string | number;
            error_name?: string;
            error_description?: string;
          } | null;
          if (resp.ok && data?.access_token) {
            const expiresInSec = Number(data.expires_in || 90000);
            const nextExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
            await env.DB.prepare(
              `UPDATE omni_channel_configs
                  SET access_token = ?, refresh_token = ?, token_expires_at = ?,
                      last_sync_status = 'connected', last_error = NULL, updated_at = datetime('now')
                WHERE channel = 'zalo_oa'`
            )
              .bind(data.access_token, data.refresh_token || cfg.refresh_token, nextExpiresAt)
              .run();
            await logWebhookEventD1(
              env.DB,
              'zalo_oa',
              'cron_token_refresh',
              200,
              `Đã làm mới access_token Zalo OA thành công (hết hạn lúc ${nextExpiresAt}).`
            );
            continue;
          }
          await logWebhookEventD1(
            env.DB,
            'zalo_oa',
            'cron_token_refresh',
            resp.status || 500,
            `Lỗi làm mới token Zalo OA: ${data?.error_description || data?.error_name || 'Unknown error'}`
          );
          continue;
        } catch (err) {
          await logWebhookEventD1(
            env.DB,
            'zalo_oa',
            'cron_token_refresh',
            500,
            `Lỗi kết nối làm mới token Zalo OA: ${err instanceof Error ? err.message : 'Network error'}`
          );
          continue;
        }
      }
    }

    await logWebhookEventD1(
      env.DB,
      cfg.channel,
      'cron_token_check',
      200,
      `Phát hiện token kênh ${cfg.channel} sắp hết hạn lúc ${cfg.token_expires_at || 'không rõ'}.`
    );
  }
}
