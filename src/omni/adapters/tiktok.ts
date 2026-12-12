/**
 * TikTok Shop Customer Service API Webhook Verifier, Normalizer & Outbound Reply Adapter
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

export async function verifyTikTokWebhook(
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

export function normalizeTikTokWebhook(
  payload: Record<string, unknown>
): NormalizedInboundEvent[] {
  const data = (payload.data || payload) as Record<string, unknown>;
  const rawContent = data.content ?? data.message ?? payload.body;
  let text = '';
  if (typeof rawContent === 'string') {
    try {
      const parsed = JSON.parse(rawContent) as { content?: string; text?: string };
      text = sanitizePlainText(parsed.content || parsed.text || rawContent, 2000);
    } catch {
      text = sanitizePlainText(rawContent, 2000);
    }
  } else if (rawContent && typeof rawContent === 'object') {
    const obj = rawContent as { content?: string; text?: string };
    text = sanitizePlainText(obj.content || obj.text, 2000);
  }
  if (!text) return [];

  const convId = String(
    data.conversation_id || payload.conversation_id || `tiktok_${Date.now()}`
  ).trim();
  const msgId = String(data.message_id || `tt_msg_${Date.now()}`).trim();

  return [
    {
      channel: 'tiktok',
      thread_type: 'chat',
      external_thread_id: convId,
      external_post_id: data.video_id ? String(data.video_id) : null,
      external_msg_id: msgId,
      product_id: data.product_id ? String(data.product_id) : null,
      product_title: data.product_name ? sanitizePlainText(data.product_name, 180) : null,
      customer_name: sanitizePlainText(
        data.buyer_nickname || data.sender_name || 'Khách hàng TikTok Shop',
        120
      ),
      customer_external_id: data.buyer_user_id ? String(data.buyer_user_id) : null,
      body: text,
      event_type: String(payload.type || 'tiktok_cs_message'),
    },
  ];
}

export async function sendTikTokReply(
  thread: OmniThread,
  replyText: string,
  config: OmniChannelConfigInternal
): Promise<OutboundReplyResult> {
  if (thread.external_thread_id.startsWith('test_')) {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `local_test_tiktok_${Date.now()}`,
    };
  }

  const cfg = parseConfigJsonSafe(config.config_json);
  const appKey = (cfg.app_key || '').trim();
  const appSecret = (cfg.app_secret || '').trim();
  const shopCipher = (cfg.shop_cipher || '').trim();
  const accessToken = (config.access_token || '').trim();

  if (!appKey || !appSecret || !shopCipher || !accessToken) {
    return {
      delivery_status: 'failed',
      error_message:
        'Thiếu App Key / App Secret / Shop Cipher hoặc Access Token TikTok Shop. Hãy cấu hình tại /admin/omnichannel-settings hoặc bật Cổng trung gian Pancake.',
    };
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const convId = encodeURIComponent(thread.external_thread_id);
  const path = `/customer_service/202309/conversations/${convId}/messages`;
  const bodyObj = {
    type: 'TEXT',
    content: JSON.stringify({ content: replyText }),
  };
  const bodyStr = JSON.stringify(bodyObj);
  const signStr = `${appSecret}${path}app_key${appKey}shop_cipher${shopCipher}timestamp${timestamp}${bodyStr}${appSecret}`;
  const sign = await hmacSha256Hex(appSecret, signStr);

  const qs = new URLSearchParams({
    app_key: appKey,
    shop_cipher: shopCipher,
    timestamp,
    sign,
  });

  try {
    const res = await fetch(`https://open-api.tiktokglobalshop.com${path}?${qs.toString()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tts-access-token': accessToken,
      },
      body: bodyStr,
    });
    const data = (await res.json().catch(() => ({}))) as {
      code?: number;
      message?: string;
      data?: { message_id?: string };
    };
    if (!res.ok || (typeof data.code === 'number' && data.code !== 0)) {
      return {
        delivery_status: 'failed',
        error_message: data.message || `TikTok Shop API lỗi HTTP ${res.status}`,
      };
    }
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: data.data?.message_id || `tt_out_${Date.now()}`,
    };
  } catch (err) {
    return {
      delivery_status: 'failed',
      error_message: err instanceof Error ? err.message : 'Lỗi kết nối TikTok Shop API.',
    };
  }
}
