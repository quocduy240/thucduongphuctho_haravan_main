/**
 * Facebook Page Comments (`feed`) & Messenger (`messages`) Webhook & 2-Way Adapter
 * Pure Web Standard APIs (Cloudflare Workers + Node 22).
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

export async function verifyFacebookSignature(
  rawBody: string,
  signatureHeader: string,
  config: OmniChannelConfigInternal
): Promise<boolean> {
  const cfg = parseConfigJsonSafe(config.config_json);
  const appSecret = (cfg.app_secret || config.webhook_secret || '').trim();
  if (!appSecret || !signatureHeader) return false;
  const provided = signatureHeader.startsWith('sha256=')
    ? signatureHeader.slice(7).trim()
    : signatureHeader.trim();
  const expected = await hmacSha256Hex(appSecret, rawBody);
  return constantTimeEqual(provided.toLowerCase(), expected.toLowerCase());
}

export function normalizeFacebookWebhook(
  payload: Record<string, unknown>
): NormalizedInboundEvent[] {
  const events: NormalizedInboundEvent[] = [];
  const entries = Array.isArray(payload.entry)
    ? (payload.entry as Array<Record<string, unknown>>)
    : [];

  for (const entry of entries) {
    // 1. Messenger messages
    const messaging = Array.isArray(entry.messaging)
      ? (entry.messaging as Array<Record<string, unknown>>)
      : [];
    for (const item of messaging) {
      const sender = (item.sender || {}) as Record<string, unknown>;
      const msg = (item.message || {}) as Record<string, unknown>;
      if (msg.is_echo) continue;
      const senderId = String(sender.id || '').trim();
      const text = sanitizePlainText(msg.text, 2000);
      if (!senderId || !text) continue;
      events.push({
        channel: 'facebook',
        thread_type: 'chat',
        external_thread_id: `fb_msg_${senderId}`,
        external_msg_id: String(msg.mid || `fbm_${Date.now()}`),
        customer_name: sanitizePlainText(sender.name || `Khách Messenger #${senderId.slice(-4)}`, 120),
        customer_external_id: senderId,
        body: text,
        event_type: 'messages',
      });
    }

    // 2. Page Feed comments
    const changes = Array.isArray(entry.changes)
      ? (entry.changes as Array<Record<string, unknown>>)
      : [];
    for (const change of changes) {
      if (change.field !== 'feed') continue;
      const val = (change.value || {}) as Record<string, unknown>;
      if (val.item !== 'comment' || val.verb === 'remove') continue;
      const commentId = String(val.comment_id || '').trim();
      const postId = String(val.post_id || '').trim();
      const from = (val.from || {}) as Record<string, unknown>;
      const text = sanitizePlainText(val.message, 2000);
      if (!commentId || !text) continue;

      events.push({
        channel: 'facebook',
        thread_type: 'comment',
        external_thread_id: commentId,
        external_post_id: postId || null,
        external_msg_id: commentId,
        customer_name: sanitizePlainText(from.name || 'Khách bình luận Facebook', 120),
        customer_external_id: String(from.id || ''),
        body: text,
        event_type: 'feed_comment',
      });
    }
  }

  return events;
}

export async function sendFacebookReply(
  thread: OmniThread,
  replyText: string,
  config: OmniChannelConfigInternal
): Promise<OutboundReplyResult> {
  const token = (config.access_token || '').trim();
  if (!token) {
    return {
      delivery_status: 'failed',
      error_message: 'Chưa cấu hình Page Access Token cho Facebook trong /admin/omnichannel-settings.',
    };
  }

  // Test threads created via Admin "Test Webhook" succeed locally without hitting Meta Graph API
  if (thread.external_thread_id.startsWith('test_')) {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `local_test_fb_${Date.now()}`,
    };
  }

  try {
    if (thread.thread_type === 'comment') {
      const commentId = encodeURIComponent(thread.external_thread_id);
      const res = await fetch(`https://graph.facebook.com/v21.0/${commentId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: replyText }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        error?: { message?: string };
      };
      if (!res.ok || data.error) {
        return {
          delivery_status: 'failed',
          error_message: data.error?.message || `Facebook Graph API lỗi HTTP ${res.status}`,
        };
      }
      return {
        delivery_status: 'sent',
        error_message: null,
        external_msg_id: data.id || `fb_cmt_${Date.now()}`,
      };
    }

    // Messenger chat reply
    const psid = (thread.customer_external_id || '').trim();
    if (!psid) {
      return {
        delivery_status: 'failed',
        error_message: 'Thiếu PSID người nhận Messenger trên luồng hội thoại.',
      };
    }
    const res = await fetch('https://graph.facebook.com/v21.0/me/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messaging_type: 'RESPONSE',
        recipient: { id: psid },
        message: { text: replyText },
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      message_id?: string;
      error?: { message?: string };
    };
    if (!res.ok || data.error) {
      return {
        delivery_status: 'failed',
        error_message: data.error?.message || `Facebook Messenger API lỗi HTTP ${res.status}`,
      };
    }
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: data.message_id || `fb_msg_out_${Date.now()}`,
    };
  } catch (err) {
    return {
      delivery_status: 'failed',
      error_message: err instanceof Error ? err.message : 'Lỗi kết nối Meta Graph API.',
    };
  }
}
