/**
 * Lazada Open Platform (LazOP 2.0) Webhook Verifier, Normalizer & Review/IM Reply Adapter
 * Pure Web Standard APIs.
 */
import type { OmniThread } from '../../types/commerce';
import {
  constantTimeEqual,
  hmacSha256Hex,
  parseConfigJsonSafe,
  sanitizePlainText,
  type NormalizedInboundEvent,
  type OmniChannelConfigInternal,
  type OutboundReplyResult,
} from '../shared';

export async function verifyLazadaWebhook(
  rawBody: string,
  authHeader: string,
  secretHeader: string,
  config: OmniChannelConfigInternal
): Promise<boolean> {
  if (secretHeader && constantTimeEqual(secretHeader.trim(), config.webhook_secret)) {
    return true;
  }
  const cfg = parseConfigJsonSafe(config.config_json);
  const appKey = (cfg.app_key || '').trim();
  const appSecret = (cfg.app_secret || config.webhook_secret || '').trim();
  if (!appSecret || !authHeader) return false;
  const expected = await hmacSha256Hex(appSecret, `${appKey}${rawBody}`);
  return constantTimeEqual(authHeader.trim().toLowerCase(), expected.toLowerCase());
}

export function normalizeLazadaWebhook(
  payload: Record<string, unknown>
): NormalizedInboundEvent[] {
  const data = (payload.data || payload) as Record<string, unknown>;
  const text = sanitizePlainText(
    data.review_content || data.content || data.message || payload.body,
    2000
  );
  if (!text) return [];

  const isIm = Boolean(data.session_id || payload.message_type === 'IM');
  const threadId = String(
    data.session_id || data.review_id || data.id || `lazada_${Date.now()}`
  ).trim();

  return [
    {
      channel: 'lazada',
      thread_type: isIm ? 'chat' : 'review',
      external_thread_id: threadId,
      external_post_id: data.item_id ? String(data.item_id) : null,
      external_msg_id: String(data.message_id || data.review_id || `lzd_${Date.now()}`),
      product_sku: data.seller_sku ? sanitizePlainText(data.seller_sku, 80) : null,
      product_title: data.product_title ? sanitizePlainText(data.product_title, 180) : null,
      customer_name: sanitizePlainText(
        data.buyer_name || data.sender_name || 'Khách hàng Lazada',
        120
      ),
      customer_external_id: data.buyer_id ? String(data.buyer_id) : null,
      body: text,
      event_type: String(payload.message_type || (isIm ? 'lazada_im' : 'lazada_review')),
    },
  ];
}

export async function sendLazadaReply(
  thread: OmniThread,
  replyText: string,
  config: OmniChannelConfigInternal
): Promise<OutboundReplyResult> {
  if (thread.external_thread_id.startsWith('test_')) {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `local_test_lazada_${Date.now()}`,
    };
  }

  const cfg = parseConfigJsonSafe(config.config_json);
  const appKey = (cfg.app_key || '').trim();
  const appSecret = (cfg.app_secret || '').trim();
  const accessToken = (config.access_token || '').trim();

  if (!appKey || !appSecret || !accessToken) {
    return {
      delivery_status: 'failed',
      error_message:
        'Thiếu App Key / App Secret hoặc Access Token Lazada (LazOP 2.0). Hãy cấu hình tại /admin/omnichannel-settings hoặc bật Cổng trung gian Pancake.',
    };
  }

  const apiPath =
    thread.thread_type === 'chat' ? '/im/message/send' : '/review/seller/reply/add';
  const timestamp = String(Date.now());
  const params: Record<string, string> =
    thread.thread_type === 'chat'
      ? {
          access_token: accessToken,
          app_key: appKey,
          session_id: thread.external_thread_id,
          template_id: '1',
          txt: replyText,
          sign_method: 'sha256',
          timestamp,
        }
      : {
          access_token: accessToken,
          app_key: appKey,
          content: replyText,
          id: thread.external_thread_id,
          sign_method: 'sha256',
          timestamp,
        };

  const sortedKeys = Object.keys(params).sort();
  const signBase = apiPath + sortedKeys.map((k) => `${k}${params[k]}`).join('');
  const sign = (await hmacSha256Hex(appSecret, signBase)).toUpperCase();
  const form = new URLSearchParams({ ...params, sign });

  try {
    const res = await fetch(`https://api.lazada.vn/rest${apiPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: form.toString(),
    });
    const data = (await res.json().catch(() => ({}))) as {
      code?: string;
      message?: string;
      request_id?: string;
    };
    if (!res.ok || (data.code && data.code !== '0')) {
      return {
        delivery_status: 'failed',
        error_message: data.message || `Lazada API lỗi mã ${data.code || res.status}`,
      };
    }
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: data.request_id || `lzd_out_${Date.now()}`,
    };
  } catch (err) {
    return {
      delivery_status: 'failed',
      error_message: err instanceof Error ? err.message : 'Lỗi kết nối Lazada Open Platform.',
    };
  }
}
