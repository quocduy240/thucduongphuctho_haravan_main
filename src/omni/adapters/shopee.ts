/**
 * Shopee Open Platform v2 Webhook Verifier, Normalizer & `v2.product.reply_comment` Adapter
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

export async function verifyShopeeWebhook(
  requestUrl: string,
  rawBody: string,
  authHeader: string,
  secretHeader: string,
  config: OmniChannelConfigInternal
): Promise<boolean> {
  if (secretHeader && constantTimeEqual(secretHeader.trim(), config.webhook_secret)) {
    return true;
  }
  const cfg = parseConfigJsonSafe(config.config_json);
  const partnerKey = (cfg.partner_key || config.webhook_secret || '').trim();
  if (!partnerKey || !authHeader) return false;
  const expected = await hmacSha256Hex(partnerKey, `${requestUrl}|${rawBody}`);
  return constantTimeEqual(authHeader.trim().toLowerCase(), expected.toLowerCase());
}

export function normalizeShopeeWebhook(
  payload: Record<string, unknown>
): NormalizedInboundEvent[] {
  const data = (payload.data || payload) as Record<string, unknown>;
  const text = sanitizePlainText(
    data.comment || data.content || data.message || payload.comment || payload.body,
    2000
  );
  if (!text) return [];

  const commentId = String(
    data.comment_id || data.conversation_id || payload.comment_id || `shopee_${Date.now()}`
  ).trim();
  const itemId = data.item_id ? String(data.item_id) : null;

  return [
    {
      channel: 'shopee',
      thread_type: data.conversation_id ? 'chat' : 'comment',
      external_thread_id: commentId,
      external_post_id: itemId,
      external_msg_id: String(data.message_id || commentId),
      product_sku: data.item_sku ? sanitizePlainText(data.item_sku, 80) : null,
      product_title: data.item_name ? sanitizePlainText(data.item_name, 180) : null,
      customer_name: sanitizePlainText(
        data.buyer_username || data.buyer_name || 'Khách hàng Shopee',
        120
      ),
      customer_external_id: data.buyer_user_id ? String(data.buyer_user_id) : null,
      body: text,
      event_type: String(payload.code ?? payload.event_type ?? 'shopee_comment'),
    },
  ];
}

export async function sendShopeeReply(
  thread: OmniThread,
  replyText: string,
  config: OmniChannelConfigInternal
): Promise<OutboundReplyResult> {
  const cfg = parseConfigJsonSafe(config.config_json);
  const partnerId = (cfg.partner_id || '').trim();
  const partnerKey = (cfg.partner_key || '').trim();
  const shopId = (cfg.shop_id || '').trim();
  const accessToken = (config.access_token || '').trim();

  if (thread.external_thread_id.startsWith('test_')) {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `local_test_shopee_${Date.now()}`,
    };
  }

  if (!partnerId || !partnerKey || !shopId || !accessToken) {
    return {
      delivery_status: 'failed',
      error_message:
        'Thiếu Partner ID / Partner Key / Shop ID hoặc Access Token Shopee. Hãy cấu hình tại /admin/omnichannel-settings hoặc bật Cổng trung gian Pancake.',
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const path = '/api/v2/product/reply_comment';
  const baseStr = `${partnerId}${path}${timestamp}${accessToken}${shopId}`;
  const sign = await hmacSha256Hex(partnerKey, baseStr);
  const host =
    cfg.env === 'sandbox'
      ? 'https://partner.test-stable.shopeemobile.com'
      : 'https://partner.shopeemobile.com';
  const qs = new URLSearchParams({
    partner_id: partnerId,
    timestamp: String(timestamp),
    access_token: accessToken,
    shop_id: shopId,
    sign,
  });

  try {
    const res = await fetch(`${host}${path}?${qs.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        comment_list: [
          {
            comment_id: Number(thread.external_thread_id) || thread.external_thread_id,
            comment: replyText,
          },
        ],
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
      request_id?: string;
    };
    if (!res.ok || (data.error && data.error !== '')) {
      return {
        delivery_status: 'failed',
        error_message: data.message || data.error || `Shopee API lỗi HTTP ${res.status}`,
      };
    }
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: data.request_id || `shopee_out_${Date.now()}`,
    };
  } catch (err) {
    return {
      delivery_status: 'failed',
      error_message: err instanceof Error ? err.message : 'Lỗi kết nối Shopee Open Platform.',
    };
  }
}
