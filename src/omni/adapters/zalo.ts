/**
 * Zalo Official Account (OA) Webhook Normalizer & 2-Way Outbound Reply Adapter
 * Pure Web Standard APIs (Cloudflare Workers + Node 22).
 */
import type { OmniThread } from '../../types/commerce';
import {
  constantTimeEqual,
  parseConfigJsonSafe,
  sanitizePlainText,
  sha256Hex,
  type NormalizedInboundEvent,
  type OmniChannelConfigInternal,
  type OutboundReplyResult,
} from '../shared';

export async function verifyZaloWebhookRequest(
  rawBody: string,
  headers: Headers | Record<string, string | string[] | undefined>,
  config: OmniChannelConfigInternal
): Promise<boolean> {
  const getHeader = (name: string): string => {
    if (headers instanceof Headers) return (headers.get(name) || '').trim();
    const key = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
    const val = key ? headers[key] : '';
    return (Array.isArray(val) ? val[0] : val || '').trim();
  };

  const cfg = parseConfigJsonSafe(config.config_json);
  const secretKey = (cfg.secret_key || config.webhook_secret || '').trim();
  if (!secretKey) return false;

  // Support either Zalo OA X-ZEvent-Signature (`mac=<sha256(appId+data+timestamp+secret)>`) or X-Webhook-Secret
  const directSecret = getHeader('x-webhook-secret');
  if (directSecret && constantTimeEqual(directSecret, config.webhook_secret)) {
    return true;
  }

  const sigHeader = getHeader('x-zevent-signature');
  if (!sigHeader) return false;

  const providedMac = sigHeader.startsWith('mac=') ? sigHeader.slice(4).trim() : sigHeader;
  try {
    const payload = JSON.parse(rawBody) as { app_id?: string; timestamp?: string | number };
    const appId = String(payload.app_id || cfg.app_id || '');
    const timestamp = String(payload.timestamp || '');
    const expected = await sha256Hex(`${appId}${rawBody}${timestamp}${secretKey}`);
    return constantTimeEqual(providedMac.toLowerCase(), expected.toLowerCase());
  } catch {
    return false;
  }
}

export function normalizeZaloWebhook(payload: Record<string, unknown>): NormalizedInboundEvent[] {
  const eventName = String(payload.event_name || '');
  const sender = (payload.sender || {}) as Record<string, unknown>;
  const message = (payload.message || {}) as Record<string, unknown>;
  const follower = (payload.follower || {}) as Record<string, unknown>;

  const userId = String(sender.id || follower.id || '').trim();
  if (!userId) return [];

  if (eventName === 'user_send_text' || eventName === 'user_send_image') {
    const text =
      sanitizePlainText(message.text, 2000) ||
      (eventName === 'user_send_image' ? '[Khách hàng đã gửi hình ảnh qua Zalo OA]' : '');
    if (!text) return [];
    const msgId = String(message.msg_id || `zalo_${Date.now()}`);
    return [
      {
        channel: 'zalo_oa',
        thread_type: 'chat',
        external_thread_id: `zalo_oa_${userId}`,
        external_msg_id: msgId,
        customer_name: sanitizePlainText(sender.name || `Khách Zalo #${userId.slice(-4)}`, 120),
        customer_external_id: userId,
        body: text,
        event_type: eventName,
      },
    ];
  }

  if (eventName === 'follow') {
    return [
      {
        channel: 'zalo_oa',
        thread_type: 'chat',
        external_thread_id: `zalo_oa_${userId}`,
        external_msg_id: `follow_${userId}_${String(payload.timestamp || Date.now())}`,
        customer_name: sanitizePlainText(`Khách mới quan tâm OA #${userId.slice(-4)}`, 120),
        customer_external_id: userId,
        body: 'Khách hàng vừa bấm Quan tâm Zalo Official Account Phúc Thọ.',
        event_type: 'follow',
      },
    ];
  }

  return [];
}

export async function sendZaloOaReply(
  thread: OmniThread,
  replyText: string,
  config: OmniChannelConfigInternal
): Promise<OutboundReplyResult> {
  const token = (config.access_token || '').trim();
  const recipientId = (thread.customer_external_id || '').trim();

  if (!token) {
    return {
      delivery_status: 'failed',
      error_message: 'Chưa cấu hình Access Token cho Zalo OA trong /admin/omnichannel-settings.',
    };
  }
  if (!recipientId || recipientId.startsWith('ext_user_')) {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `local_test_zalo_${Date.now()}`,
    };
  }

  try {
    const res = await fetch('https://openapi.zalo.me/v3.0/oa/message/cs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: token,
      },
      body: JSON.stringify({
        recipient: { user_id: recipientId },
        message: { text: replyText },
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: number;
      message?: string;
      data?: { message_id?: string };
    };
    if (!res.ok || (typeof data.error === 'number' && data.error !== 0)) {
      return {
        delivery_status: 'failed',
        error_message: data.message || `Zalo OA API trả về mã lỗi HTTP ${res.status}`,
      };
    }
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: data.data?.message_id || `zalo_out_${Date.now()}`,
    };
  } catch (err) {
    return {
      delivery_status: 'failed',
      error_message: err instanceof Error ? err.message : 'Lỗi kết nối Zalo OA API.',
    };
  }
}
