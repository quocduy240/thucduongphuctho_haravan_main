/**
 * Unified 2-Way Outbound Reply Dispatcher
 * Routes replies by thread.channel and honors Pancake Bridge mode when enabled.
 */
import type { OmniThread } from '../../types/commerce';
import type { OmniChannelConfigInternal, OutboundReplyResult } from '../shared';
import { sendZaloOaReply } from './zalo';
import { sendFacebookReply } from './facebook';
import { sendPancakeBridgeReply } from './pancakeBridge';
import { sendShopeeReply } from './shopee';
import { sendLazadaReply } from './lazada';
import { sendTikTokReply } from './tiktok';

export async function dispatchOutboundReply(
  thread: OmniThread,
  replyText: string,
  configsByChannel: Map<string, OmniChannelConfigInternal>
): Promise<OutboundReplyResult> {
  // 1. Web internal comment/Q&A
  if (thread.channel === 'web') {
    return {
      delivery_status: 'sent',
      error_message: null,
      external_msg_id: `web_reply_${Date.now()}`,
    };
  }

  const bridgeCfg = configsByChannel.get('pancake_bridge');
  const directCfg = configsByChannel.get(thread.channel);

  // Use Pancake Bridge when enabled and either direct channel is in 'bridge' mode or direct channel is not enabled
  const shouldUseBridge =
    bridgeCfg &&
    bridgeCfg.is_enabled === 1 &&
    (directCfg?.connection_mode === 'bridge' ||
      (!directCfg?.access_token &&
        (thread.channel === 'shopee' ||
          thread.channel === 'lazada' ||
          thread.channel === 'tiktok')));

  if (shouldUseBridge && bridgeCfg) {
    return sendPancakeBridgeReply(thread, replyText, bridgeCfg);
  }

  if (!directCfg) {
    return {
      delivery_status: 'failed',
      error_message: `Chưa tìm thấy cấu hình kênh "${thread.channel}".`,
    };
  }

  switch (thread.channel) {
    case 'zalo_oa':
      return sendZaloOaReply(thread, replyText, directCfg);
    case 'facebook':
      return sendFacebookReply(thread, replyText, directCfg);
    case 'shopee':
      return sendShopeeReply(thread, replyText, directCfg);
    case 'lazada':
      return sendLazadaReply(thread, replyText, directCfg);
    case 'tiktok':
      return sendTikTokReply(thread, replyText, directCfg);
    default:
      return {
        delivery_status: 'failed',
        error_message: `Kênh "${thread.channel}" chưa được hỗ trợ trả lời tự động.`,
      };
  }
}
