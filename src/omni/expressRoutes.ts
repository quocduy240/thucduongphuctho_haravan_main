/**
 * Express Omnichannel Router for Local Dev & Preview Server (`server.ts`)
 * 100% API parity with Cloudflare Worker `src/omni/routes.ts`.
 */
import type { Express, Request, Response, NextFunction } from 'express';
import type {
  AdminUser,
  OmniMessage,
  OmniPublicCommentItem,
  OmniThread,
  OmniThreadStatus,
  OmniWebhookLog,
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

interface AdminAuthedRequest extends Request {
  adminUser?: AdminUser;
}

interface OmniExpressContext {
  requireAdminAuth: (req: AdminAuthedRequest, res: Response, next: NextFunction) => void;
  recordAudit?: (
    admin: AdminUser | undefined,
    action: string,
    entityType: string,
    entityId: string,
    summary: string
  ) => void;
}

export function registerOmniExpressRoutes(app: Express, ctx: OmniExpressContext): void {
  const configs: OmniChannelConfigInternal[] = createDefaultOmniChannelConfigs();
  const threads: OmniThread[] = [];
  const messages: OmniMessage[] = [];
  const webhookLogs: OmniWebhookLog[] = [];
  let nextLogId = 1;

  // Rate-limit sliding window for POST /api/omni/public-comments (5 req / IP / 10 min)
  const commentRateMap = new Map<string, number[]>();

  // Seed 1 initial public Q&A on web so storefront Q&A is immediately helpful (zero private platform data)
  const seedThreadId = 'seed-web-qa-01';
  const seedCreatedAt = new Date(Date.now() - 3600 * 1000 * 5).toISOString();
  const seedReplyAt = new Date(Date.now() - 3600 * 1000 * 4).toISOString();
  threads.push({
    id: seedThreadId,
    channel: 'web',
    thread_type: 'comment',
    external_thread_id: 'web_seed_01',
    product_id: null,
    product_sku: 'PT-CDS-60',
    product_title: 'Canh Dưỡng Sinh 60 Gói',
    customer_name: 'Chị Hương Giang (TP.HCM)',
    customer_external_id: null,
    customer_avatar: null,
    status: 'replied',
    unread_count: 0,
    last_message_preview:
      'Dạ Canh Dưỡng Sinh Phúc Thọ dùng tốt nhất trước bữa ăn sáng 15–20 phút ạ!',
    last_message_at: seedReplyAt,
    created_at: seedCreatedAt,
  });
  messages.push(
    {
      id: 'seed-msg-in-01',
      thread_id: seedThreadId,
      direction: 'in',
      sender_name: 'Chị Hương Giang (TP.HCM)',
      external_msg_id: 'web_seed_in_01',
      body: 'Shop ơi cho mình hỏi người mới bắt đầu ăn thực dưỡng nên uống Canh Dưỡng Sinh vào lúc nào trong ngày để dễ hấp thu nhất ạ?',
      is_public_approved: 1,
      delivery_status: 'received',
      created_at: seedCreatedAt,
    },
    {
      id: 'seed-msg-out-01',
      thread_id: seedThreadId,
      direction: 'out',
      sender_name: 'Thực Dưỡng Phúc Thọ · Quản trị viên',
      external_msg_id: 'web_seed_out_01',
      body: 'Dạ chào chị Hương Giang! Canh Dưỡng Sinh Phúc Thọ dùng tốt nhất vào buổi sáng trước ăn 15–20 phút (pha 1 gói với 150ml nước sôi 90°C, ủ 5 phút). Chị cần tư vấn thực đơn theo thể trạng có thể kết bạn Zalo 0767.518.592 để shop đồng hành 1-1 nhé ạ!',
      is_public_approved: 1,
      delivery_status: 'sent',
      created_at: seedReplyAt,
    }
  );

  const pushLog = (
    channel: string,
    eventType: string,
    httpStatus: number,
    payloadPreview: string,
    errorDetail: string | null = null
  ) => {
    webhookLogs.unshift({
      id: nextLogId++,
      channel,
      event_type: eventType,
      http_status: httpStatus,
      payload_preview: truncatePreview(payloadPreview, 500),
      error_detail: errorDetail ? truncatePreview(errorDetail, 500) : null,
      created_at: new Date().toISOString(),
    });
    if (webhookLogs.length > 100) webhookLogs.length = 100;
  };

  const ingestInbound = (
    event: NormalizedInboundEvent,
    options?: { isPublicApproved?: number }
  ): { thread: OmniThread; message: OmniMessage } => {
    const now = new Date().toISOString();
    let thread = threads.find(
      (t) => t.channel === event.channel && t.external_thread_id === event.external_thread_id
    );
    if (!thread) {
      thread = {
        id: generateUuid(),
        channel: event.channel,
        thread_type: event.thread_type,
        external_thread_id: event.external_thread_id,
        external_post_id: event.external_post_id ?? null,
        product_id: event.product_id ?? null,
        product_sku: event.product_sku ?? null,
        product_title: event.product_title ?? null,
        customer_name: event.customer_name || 'Khách hàng',
        customer_external_id: event.customer_external_id ?? null,
        customer_avatar: event.customer_avatar ?? null,
        status: 'open',
        unread_count: 1,
        last_message_preview: event.body.slice(0, 160),
        last_message_at: now,
        created_at: now,
      };
      threads.unshift(thread);
    } else {
      thread.status = 'open';
      thread.unread_count += 1;
      thread.last_message_preview = event.body.slice(0, 160);
      thread.last_message_at = now;
    }

    const dup = messages.find(
      (m) => m.thread_id === thread!.id && m.external_msg_id === event.external_msg_id
    );
    if (dup) return { thread, message: dup };

    const msg: OmniMessage = {
      id: generateUuid(),
      thread_id: thread.id,
      direction: 'in',
      sender_name: event.customer_name || 'Khách hàng',
      external_msg_id: event.external_msg_id,
      body: event.body,
      is_public_approved: options?.isPublicApproved ?? (event.channel === 'web' ? 1 : 0),
      delivery_status: 'received',
      error_message: null,
      created_at: now,
    };
    messages.push(msg);
    return { thread, message: msg };
  };

  // --------------------------------------------------------------------------
  // 1. PUBLIC STOREFRONT ROUTES
  // --------------------------------------------------------------------------
  app.get('/api/omni/public-config', (_req: Request, res: Response) => {
    res.json(buildOmniPublicConfig(configs));
  });

  app.get('/api/omni/public-comments', (req: Request, res: Response) => {
    const productId = String(req.query.product_id || '').trim();
    const publicThreads = threads
      .filter((t) => {
        if (productId && String(t.product_id || '') !== productId) return false;
        const threadMsgs = messages.filter(
          (m) => m.thread_id === t.id && (t.channel === 'web' || m.is_public_approved === 1)
        );
        return threadMsgs.length > 0;
      })
      .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))
      .slice(0, 40);

    const comments: OmniPublicCommentItem[] = publicThreads.map((t) => ({
      thread_id: t.id,
      channel: t.channel,
      product_id: t.product_id ?? null,
      product_title: t.product_title ?? null,
      customer_name: sanitizePlainText(t.customer_name, 120),
      created_at: t.created_at,
      messages: messages
        .filter((m) => m.thread_id === t.id && (t.channel === 'web' || m.is_public_approved === 1))
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((m) => ({
          id: m.id,
          direction: m.direction,
          sender_name: sanitizePlainText(m.sender_name, 120),
          body: sanitizePlainText(m.body, 2000),
          created_at: m.created_at,
        })),
    }));

    res.json({ comments });
  });

  app.post('/api/omni/public-comments', (req: Request, res: Response) => {
    const ip =
      String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
      req.socket.remoteAddress ||
      'local';
    const nowMs = Date.now();
    const recent = (commentRateMap.get(ip) || []).filter((ts) => nowMs - ts < 10 * 60 * 1000);
    if (recent.length >= 5) {
      res
        .status(429)
        .json({ error: 'Bạn vừa gửi nhiều bình luận liên tiếp. Vui lòng thử lại sau ít phút.' });
      return;
    }
    recent.push(nowMs);
    commentRateMap.set(ip, recent);

    const body = (req.body || {}) as {
      customer_name?: string;
      phone?: string;
      body?: string;
      product_id?: string | number | null;
      product_sku?: string | null;
      product_title?: string | null;
    };

    const customerName = sanitizePlainText(body.customer_name, 100);
    const commentText = sanitizePlainText(body.body, 1500);
    const phoneDigits = sanitizePlainText(body.phone, 20).replace(/[^\d+]/g, '');

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Vui lòng nhập họ tên của bạn (tối thiểu 2 ký tự).' });
      return;
    }
    if (!commentText || commentText.length < 4) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi hoặc bình luận.' });
      return;
    }

    const ingested = ingestInbound(
      {
        channel: 'web',
        thread_type: 'comment',
        external_thread_id: `web_${Date.now()}_${generateUuid().slice(0, 8)}`,
        external_msg_id: `web_msg_${generateUuid().slice(0, 10)}`,
        product_id: body.product_id ? String(body.product_id) : null,
        product_sku: body.product_sku ? sanitizePlainText(body.product_sku, 60) : null,
        product_title: body.product_title ? sanitizePlainText(body.product_title, 180) : null,
        customer_name: customerName,
        customer_external_id: phoneDigits || null,
        body: commentText,
        event_type: 'web_public_comment',
      },
      { isPublicApproved: 1 }
    );

    res.status(201).json({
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
    });
  });

  // --------------------------------------------------------------------------
  // 2. MULTI-PLATFORM WEBHOOK RECEIVERS
  // --------------------------------------------------------------------------
  app.get('/api/webhooks/facebook', (req: Request, res: Response) => {
    const mode = String(req.query['hub.mode'] || '');
    const verifyToken = String(req.query['hub.verify_token'] || '');
    const challenge = String(req.query['hub.challenge'] || '');
    const fbCfg = configs.find((c) => c.channel === 'facebook');
    if (mode === 'subscribe' && fbCfg && constantTimeEqual(verifyToken, fbCfg.webhook_secret)) {
      pushLog('facebook', 'webhook_verify', 200, 'Verified Meta hub.challenge');
      res.type('text/plain').status(200).send(challenge);
      return;
    }
    pushLog('facebook', 'webhook_verify', 403, 'Invalid verify_token', 'Token mismatch');
    res.status(403).json({ error: 'Verify token không hợp lệ.' });
  });

  const handleWebhookPost = async (req: Request, res: Response, configChannel: string) => {
    const cfg = configs.find((c) => c.channel === configChannel);
    if (!cfg) {
      res.status(404).json({ error: 'Unknown webhook channel' });
      return;
    }

    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    let verified = false;
    if (configChannel === 'facebook') {
      verified = await verifyFacebookSignature(
        rawBody,
        String(req.headers['x-hub-signature-256'] || ''),
        cfg
      );
    } else if (configChannel === 'zalo_oa') {
      verified = await verifyZaloWebhookRequest(rawBody, req.headers, cfg);
    } else if (configChannel === 'pancake_bridge') {
      verified = verifyPancakeBridgeSecret(String(req.headers['x-webhook-secret'] || ''), cfg);
    } else if (configChannel === 'shopee') {
      verified = await verifyShopeeWebhook(
        `${req.protocol}://${req.get('host')}${req.originalUrl}`,
        rawBody,
        String(req.headers.authorization || ''),
        String(req.headers['x-webhook-secret'] || ''),
        cfg
      );
    } else if (configChannel === 'lazada') {
      verified = await verifyLazadaWebhook(
        rawBody,
        String(req.headers.authorization || ''),
        String(req.headers['x-webhook-secret'] || ''),
        cfg
      );
    } else if (configChannel === 'tiktok') {
      verified = await verifyTikTokWebhook(
        rawBody,
        String(req.headers.authorization || ''),
        String(req.headers['x-webhook-secret'] || ''),
        cfg
      );
    }

    if (!verified) {
      pushLog(configChannel, 'signature_rejected', 401, rawBody, 'Chữ ký webhook không hợp lệ');
      res.status(401).json({ error: 'Chữ ký webhook không hợp lệ.' });
      return;
    }

    const payload = (typeof req.body === 'object' && req.body ? req.body : {}) as Record<
      string,
      unknown
    >;
    let events: NormalizedInboundEvent[] = [];
    if (configChannel === 'facebook') events = normalizeFacebookWebhook(payload);
    else if (configChannel === 'zalo_oa') events = normalizeZaloWebhook(payload);
    else if (configChannel === 'pancake_bridge') events = normalizePancakeBridgeWebhook(payload);
    else if (configChannel === 'shopee') events = normalizeShopeeWebhook(payload);
    else if (configChannel === 'lazada') events = normalizeLazadaWebhook(payload);
    else if (configChannel === 'tiktok') events = normalizeTikTokWebhook(payload);

    for (const ev of events) {
      ingestInbound(ev);
    }

    cfg.last_webhook_at = new Date().toISOString();
    cfg.last_sync_status = 'connected';
    cfg.last_error = null;
    cfg.updated_at = cfg.last_webhook_at;
    pushLog(configChannel, events[0]?.event_type || 'webhook_received', 200, rawBody);

    res.status(200).json({ ok: true, received: true });
  };

  app.post('/api/webhooks/facebook', (req, res) => void handleWebhookPost(req, res, 'facebook'));
  app.post('/api/webhooks/zalo', (req, res) => void handleWebhookPost(req, res, 'zalo_oa'));
  app.post('/api/webhooks/bridge', (req, res) => void handleWebhookPost(req, res, 'pancake_bridge'));
  app.post('/api/webhooks/shopee', (req, res) => void handleWebhookPost(req, res, 'shopee'));
  app.post('/api/webhooks/lazada', (req, res) => void handleWebhookPost(req, res, 'lazada'));
  app.post('/api/webhooks/tiktok', (req, res) => void handleWebhookPost(req, res, 'tiktok'));

  // --------------------------------------------------------------------------
  // 3. PROTECTED ADMIN OMNICHANNEL ROUTES (/api/admin/omni/*)
  // --------------------------------------------------------------------------
  app.get('/api/admin/omni/configs', ctx.requireAdminAuth, (_req: AdminAuthedRequest, res: Response) => {
    res.json({ configs: configs.map(sanitizeConfigForAdmin) });
  });

  app.put(
    '/api/admin/omni/configs/:channel',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      const channel = String(req.params.channel || '');
      if (!isValidConfigChannel(channel)) {
        res.status(400).json({ error: 'Kênh không hợp lệ.' });
        return;
      }
      const existing = configs.find((c) => c.channel === channel);
      if (!existing) {
        res.status(404).json({ error: 'Không tìm thấy cấu hình kênh.' });
        return;
      }

      const body = (req.body || {}) as {
        is_enabled?: number | boolean;
        connection_mode?: 'direct' | 'bridge';
        config_parsed?: Record<string, string>;
        access_token?: string;
        refresh_token?: string;
        token_expires_at?: string | null;
      };

      const mergedParsed = { ...parseConfigJsonSafe(existing.config_json) };
      if (body.config_parsed && typeof body.config_parsed === 'object') {
        for (const [k, v] of Object.entries(body.config_parsed)) {
          const valStr = String(v ?? '').trim();
          if (valStr.startsWith('••••')) continue;
          mergedParsed[k] = valStr;
        }
      }

      if (body.is_enabled !== undefined) {
        existing.is_enabled = body.is_enabled === true || body.is_enabled === 1 ? 1 : 0;
      }
      if (body.connection_mode === 'bridge' || body.connection_mode === 'direct') {
        existing.connection_mode = body.connection_mode;
      }
      if (
        typeof body.access_token === 'string' &&
        body.access_token.trim().length > 0 &&
        !body.access_token.trim().startsWith('••••')
      ) {
        existing.access_token = body.access_token.trim();
      }
      if (
        typeof body.refresh_token === 'string' &&
        body.refresh_token.trim().length > 0 &&
        !body.refresh_token.trim().startsWith('••••')
      ) {
        existing.refresh_token = body.refresh_token.trim();
      }
      if (body.token_expires_at !== undefined) {
        existing.token_expires_at = body.token_expires_at;
      }

      existing.config_json = JSON.stringify(mergedParsed);
      if (
        existing.is_enabled === 1 &&
        (channel === 'zalo_personal' || existing.access_token || mergedParsed.oa_id || mergedParsed.page_id)
      ) {
        existing.last_sync_status = 'connected';
      }
      existing.updated_at = new Date().toISOString();

      ctx.recordAudit?.(
        req.adminUser,
        'OMNI_CONFIG_UPDATE',
        'omni_channel',
        channel,
        `Cập nhật cấu hình kênh ${channel} (enabled=${existing.is_enabled})`
      );

      res.json({ ok: true, config: sanitizeConfigForAdmin(existing) });
    }
  );

  app.post(
    '/api/admin/omni/configs/:channel/regenerate-secret',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      const channel = String(req.params.channel || '');
      if (!isValidConfigChannel(channel)) {
        res.status(400).json({ error: 'Kênh không hợp lệ.' });
        return;
      }
      const existing = configs.find((c) => c.channel === channel);
      if (!existing) {
        res.status(404).json({ error: 'Không tìm thấy cấu hình kênh.' });
        return;
      }
      existing.webhook_secret = `pt_${channel}_${generateUuid().replace(/-/g, '').slice(0, 20)}`;
      existing.updated_at = new Date().toISOString();
      res.json({ ok: true, config: sanitizeConfigForAdmin(existing) });
    }
  );

  app.post(
    '/api/admin/omni/configs/:channel/test',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      const channel = String(req.params.channel || '');
      if (!isValidConfigChannel(channel)) {
        res.status(400).json({ error: 'Kênh không hợp lệ.' });
        return;
      }
      const existing = configs.find((c) => c.channel === channel);
      if (!existing) {
        res.status(404).json({ error: 'Không tìm thấy cấu hình kênh.' });
        return;
      }

      const sampleEvent = buildSampleTestEvent(channel);
      const ingested = ingestInbound(sampleEvent, { isPublicApproved: 0 });
      const now = new Date().toISOString();
      existing.last_webhook_at = now;
      existing.last_sync_status = 'connected';
      existing.last_error = null;
      existing.updated_at = now;

      pushLog(
        channel,
        sampleEvent.event_type,
        200,
        JSON.stringify({
          test: true,
          customer: sampleEvent.customer_name,
          body: sampleEvent.body,
        })
      );

      res.json({
        ok: true,
        thread: ingested.thread,
        message: ingested.message,
        config: sanitizeConfigForAdmin(existing),
      });
    }
  );

  app.get('/api/admin/omni/logs', ctx.requireAdminAuth, (_req: AdminAuthedRequest, res: Response) => {
    res.json({ logs: webhookLogs.slice(0, 50) });
  });

  app.get('/api/admin/omni/threads', ctx.requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    const channel = String(req.query.channel || '').trim();
    const status = String(req.query.status || '').trim();
    const q = String(req.query.q || '').trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 30) || 30));

    const filtered = threads
      .filter((t) => {
        if (channel && channel !== 'all' && t.channel !== channel) return false;
        if (status && status !== 'all' && t.status !== status) return false;
        if (q) {
          const hay = `${t.customer_name} ${t.last_message_preview || ''} ${t.product_title || ''} ${t.product_sku || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))
      .slice(0, limit);

    const unreadByChannel: Record<string, number> = {};
    let totalUnread = 0;
    for (const t of threads) {
      unreadByChannel[t.channel] = (unreadByChannel[t.channel] || 0) + t.unread_count;
      totalUnread += t.unread_count;
    }

    res.json({
      threads: filtered,
      total_unread: totalUnread,
      unread_by_channel: unreadByChannel,
    });
  });

  app.get(
    '/api/admin/omni/threads/:id/messages',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      const thread = threads.find((t) => t.id === req.params.id);
      if (!thread) {
        res.status(404).json({ error: 'Không tìm thấy luồng hội thoại.' });
        return;
      }
      thread.unread_count = 0;
      const list = messages
        .filter((m) => m.thread_id === thread.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      res.json({ thread, messages: list });
    }
  );

  app.post(
    '/api/admin/omni/threads/:id/reply',
    ctx.requireAdminAuth,
    async (req: AdminAuthedRequest, res: Response) => {
      const thread = threads.find((t) => t.id === req.params.id);
      if (!thread) {
        res.status(404).json({ error: 'Không tìm thấy luồng hội thoại.' });
        return;
      }
      const replyText = sanitizePlainText((req.body as { body?: string } | undefined)?.body, 2000);
      if (!replyText) {
        res.status(400).json({ error: 'Vui lòng nhập nội dung trả lời.' });
        return;
      }

      const configMap = new Map(configs.map((c) => [c.channel as string, c]));
      const dispatchRes = await dispatchOutboundReply(thread, replyText, configMap);

      const now = new Date().toISOString();
      const msg: OmniMessage = {
        id: generateUuid(),
        thread_id: thread.id,
        direction: 'out',
        sender_name: `${req.adminUser?.full_name || 'Quản trị viên'} · Thực Dưỡng Phúc Thọ`,
        external_msg_id: dispatchRes.external_msg_id ?? `out_${Date.now()}`,
        body: replyText,
        is_public_approved: thread.channel === 'web' ? 1 : 0,
        delivery_status: dispatchRes.delivery_status,
        error_message: dispatchRes.error_message,
        created_at: now,
      };
      messages.push(msg);

      thread.status = 'replied';
      thread.unread_count = 0;
      thread.last_message_preview = replyText.slice(0, 160);
      thread.last_message_at = now;

      res.json({ ok: true, message: msg, thread });
    }
  );

  app.patch(
    '/api/admin/omni/messages/:id/approve',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      const msg = messages.find((m) => m.id === req.params.id);
      if (!msg) {
        res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
        return;
      }
      const body = (req.body || {}) as { is_public_approved?: number | boolean };
      msg.is_public_approved =
        body.is_public_approved === true || body.is_public_approved === 1 ? 1 : 0;
      res.json({ ok: true, message: msg });
    }
  );

  app.patch(
    '/api/admin/omni/threads/:id/status',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      const thread = threads.find((t) => t.id === req.params.id);
      if (!thread) {
        res.status(404).json({ error: 'Không tìm thấy luồng hội thoại.' });
        return;
      }
      const body = (req.body || {}) as { status?: OmniThreadStatus };
      const nextStatus: OmniThreadStatus =
        body.status === 'resolved' || body.status === 'replied' || body.status === 'open'
          ? body.status
          : 'resolved';
      thread.status = nextStatus;
      if (nextStatus === 'resolved') thread.unread_count = 0;
      res.json({ ok: true, thread });
    }
  );
}
