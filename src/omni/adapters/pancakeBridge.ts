/**
 * Pancake Bridge Adapter (Shopee / Lazada / TikTok / Facebook / Zalo unified webhook & 2-way reply)
 * Pure Web Standard APIs.
 */
import type { OmniThread, OmniThreadChannel, OmniThreadType } from '../../types/commerce';
import {
  constantTimeEqual,
  isSafeBridgeApiUrl,
  parseConfigJsonSafe,
  sanitizePlainText,
  type NormalizedInboundEvent,
  type OmniChannelConfigInternal,
  type OutboundReplyResult,
} from '../shared';

export function verifyPancakeBridgeSecret(
  secretHeader: string,
  config: OmniChannelConfigInternal
): boolean {
  if (!secretHeader || !config.webhook_secret) return false;
  return constantTimeEqual(secretHeader.trim(), config.webhook_secret.trim());
}

function mapPlatformToChannel(rawPlatform: string): OmniThreadChannel {
  const p = rawPlatform.toLowerCase();
  if (p.includes('shopee')) return 'shopee';
  if (p.includes('lazada')) return 'lazada';
  if (p.includes('tiktok')) return 'tiktok';
  if (p.includes('zalo')) return 'zalo_oa';
  if (p.includes('facebook') || p === 'fb' || p.includes('messenger')) return 'facebook';
  return 'facebook';
}

export function normalizePancakeBridgeWebhook(
  payload: Record<string, unknown>
): NormalizedInboundEvent[] {
  const platformRaw = String(
    payload.platform || payload.source || payload.channel || payload.page_type || 'shopee'
  );
  const channel = mapPlatformToChannel(platformRaw);
  const rawType = String(payload.type || payload.event_type || 'comment').toLowerCase();
  const threadType: OmniThreadType =
    rawType.includes('review')
      ? 'review'
      : rawType.includes('message') || rawType.includes('inbox') || rawType.includes('chat')
        ? 'chat'
        : 'comment';

  const conversation = (payload.conversation || {}) as Record<string, unknown>;
  const message = (payload.message || payload.comment || {}) as Record<string, unknown>;
  const customer = (payload.customer || payload.from || {}) as Record<string, unknown>;

  const text = sanitizePlainText(
    message.text || message.message || payload.message_text || payload.body || payload.content,
    2000
  );
  if (!text) return [];

  const extThreadId = String(
    payload.conversation_id ||
      conversation.id ||
      payload.external_thread_id ||
      message.comment_id ||
      `bridge_${channel}_${Date.now()}`
  ).trim();
  const extMsgId = String(
    message.id || payload.message_id || `bridge_msg_${Date.now()}`
  ).trim();

  return [
    {
      channel,
      thread_type: threadType,
      external_thread_id: extThreadId,
      external_post_id: payload.post_id ? String(payload.post_id) : null,
      external_msg_id: extMsgId,
      product_id: payload.product_id ? String(payload.product_id) : null,
      product_sku: payload.product_sku ? sanitizePlainText(payload.product_sku, 80) : null,
      product_title: payload.product_title ? sanitizePlainText(payload.product_title, 180) : null,
      customer_name: sanitizePlainText(
        customer.name || payload.customer_name || `Khách ${channel.toUpperCase()}`,
        120
      ),
      customer_external_id: customer.id ? String(customer.id) : null,
      customer_avatar: typeof customer.avatar === 'string' ? customer.avatar : null,
      body: text,
      event_type: String(payload.event_type || `bridge_${channel}_${threadType}`),
    },
  ];
}

export async function sendPancakeBridgeReply(
  thread: OmniThread,
  replyText: string,
  bridgeConfig: OmniChannelConfigInternal
): Promise<OutboundReplyResult> {
  const apiKey = (bridgeConfig.access_token || '').trim();
  if (!apiKey) {
    return {
      delivery_status: 'failed',
      error_message:
        'Chưa cấu hình API Key cho Cổng trung gian Pancake trong /admin/omnichannel-settings.',
    };
  }

  if (thread.external_thread_id.startsWith('test_')) {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `local_test_bridge_${Date.now()}`,
    };
  }

  const cfg = parseConfigJsonSafe(bridgeConfig.config_json);
  const rawBase = (cfg.api_base_url || 'https://pages.fm/api/public_api/v1')
    .trim()
    .replace(/\/+$/, '');
  if (!isSafeBridgeApiUrl(rawBase)) {
    return {
      delivery_status: 'failed',
      error_message: 'Địa chỉ API Base URL của cổng trung gian không hợp lệ (chỉ chấp nhận HTTPS công khai).',
    };
  }

  const convId = encodeURIComponent(thread.external_thread_id);
  const targetUrl = `${rawBase}/conversations/${convId}/messages`;

  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'X-API-Key': apiKey,
      },
      body: JSON.stringify({
        action: thread.thread_type === 'comment' ? 'reply_comment' : 'reply_inbox',
        channel: thread.channel,
        message: replyText,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: string;
    };
    if (!res.ok) {
      return {
        delivery_status: 'failed',
        error_message: data.error || data.message || `Pancake Bridge trả về lỗi HTTP ${res.status}`,
      };
    }
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: data.id || `bridge_out_${Date.now()}`,
    };
  } catch (err) {
    return {
      delivery_status: 'failed',
      error_message: err instanceof Error ? err.message : 'Lỗi kết nối cổng trung gian Pancake.',
    };
  }
}
