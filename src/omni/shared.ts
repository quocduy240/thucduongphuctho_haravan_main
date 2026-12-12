/**
 * Pure Web Standard Omnichannel Shared Engine (Cloudflare Workers + Node 22 compatible)
 * Zero Node-only imports, zero LLM calls, 100% deterministic.
 */
import type {
  OmniChannelConfig,
  OmniConfigChannelKey,
  OmniPublicConfig,
  OmniThreadChannel,
  OmniThreadType,
} from '../types/commerce';

export interface OmniChannelConfigInternal extends OmniChannelConfig {
  access_token: string | null;
  refresh_token: string | null;
}

export interface NormalizedInboundEvent {
  channel: OmniThreadChannel;
  thread_type: OmniThreadType;
  external_thread_id: string;
  external_post_id?: string | null;
  external_msg_id: string;
  product_id?: string | null;
  product_sku?: string | null;
  product_title?: string | null;
  customer_name: string;
  customer_external_id?: string | null;
  customer_avatar?: string | null;
  body: string;
  event_type: string;
}

export interface OutboundReplyResult {
  delivery_status: 'sent' | 'failed';
  error_message: string | null;
  external_msg_id?: string | null;
}

export const OMNI_CONFIG_CHANNELS: OmniConfigChannelKey[] = [
  'zalo_personal',
  'zalo_oa',
  'facebook',
  'pancake_bridge',
  'shopee',
  'lazada',
  'tiktok',
];

export const OMNI_QUICK_REPLIES = [
  {
    id: 'rice',
    label: 'Cách nấu gạo lứt mềm dẻo',
    text: 'Dạ chào anh/chị! Gạo lứt Phúc Thọ mình chỉ cần vo nhẹ 1 lần, ngâm 4–6 tiếng (hoặc qua đêm), nấu tỉ lệ 1 gạo : 1.5–1.8 nước kèm 1 nhúm nhỏ muối biển hầm để hạt cơm mềm dẻo và thơm ngọt tự nhiên ạ.',
  },
  {
    id: 'soup',
    label: 'Cách dùng bột/canh dưỡng sinh',
    text: 'Dạ Canh Dưỡng Sinh & Bột ngũ cốc Phúc Thọ mình dùng tốt nhất vào buổi sáng hoặc xế chiều trước ăn 15–20 phút, pha nước sôi ấm 80–90°C khuấy đều. Anh/chị nhắn thêm nhu cầu sức khỏe để shop tư vấn liều dùng phù hợp nhất ạ!',
  },
  {
    id: 'shipping',
    label: 'Chính sách giao hàng & Freeship',
    text: 'Dạ Thực Dưỡng Phúc Thọ giao nhanh toàn quốc 1–3 ngày (nội thành TP.HCM giao trong ngày). Đơn từ 350.000₫ tặng Trà Lá Sen, đơn từ 500.000₫ được Miễn phí vận chuyển toàn quốc ạ.',
  },
  {
    id: 'zalo',
    label: 'Mời kết bạn Zalo 0767.518.592',
    text: 'Dạ để được tư vấn thực đơn thực dưỡng 1-1 chi tiết theo thể trạng, anh/chị kết bạn Zalo trực tiếp với Phúc Thọ qua số 0767.518.592 (hoặc 0858.816.070) nhé ạ!',
  },
];

export function createDefaultOmniChannelConfigs(): OmniChannelConfigInternal[] {
  const now = new Date().toISOString();
  return [
    {
      channel: 'zalo_personal',
      display_name: 'Zalo Cá nhân (Kết bạn ngay)',
      connection_mode: 'direct',
      is_enabled: 1,
      webhook_secret: 'zalo_personal_static',
      config_json: JSON.stringify({
        phone: '0767518592',
        secondary_phone: '0858816070',
        label: 'Kết bạn Zalo tư vấn ngay',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'connected',
      last_error: null,
      updated_at: now,
    },
    {
      channel: 'zalo_oa',
      display_name: 'Zalo Official Account (OA)',
      connection_mode: 'direct',
      is_enabled: 0,
      webhook_secret: 'pt_zalo_verify_change_me',
      config_json: JSON.stringify({
        oa_id: '',
        app_id: '',
        secret_key: '',
        welcome_message:
          'Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn sản phẩm và cách dùng!',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'not_configured',
      last_error: null,
      updated_at: now,
    },
    {
      channel: 'facebook',
      display_name: 'Facebook Page & Messenger',
      connection_mode: 'direct',
      is_enabled: 0,
      webhook_secret: 'pt_fb_verify_change_me',
      config_json: JSON.stringify({
        page_id: '',
        page_username: '',
        app_id: '',
        app_secret: '',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'not_configured',
      last_error: null,
      updated_at: now,
    },
    {
      channel: 'pancake_bridge',
      display_name: 'Cổng trung gian Pancake (Shopee/Lazada/TikTok/FB/Zalo)',
      connection_mode: 'bridge',
      is_enabled: 0,
      webhook_secret: 'pt_bridge_secret_change_me',
      config_json: JSON.stringify({
        api_base_url: 'https://pages.fm/api/public_api/v1',
        shop_ids: '',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'not_configured',
      last_error: null,
      updated_at: now,
    },
    {
      channel: 'shopee',
      display_name: 'Shopee Open Platform (Trực tiếp)',
      connection_mode: 'direct',
      is_enabled: 0,
      webhook_secret: 'pt_shopee_secret_change_me',
      config_json: JSON.stringify({
        partner_id: '',
        partner_key: '',
        shop_id: '',
        env: 'live',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'not_configured',
      last_error: null,
      updated_at: now,
    },
    {
      channel: 'lazada',
      display_name: 'Lazada Open Platform (LazOP 2.0)',
      connection_mode: 'direct',
      is_enabled: 0,
      webhook_secret: 'pt_lazada_secret_change_me',
      config_json: JSON.stringify({
        app_key: '',
        app_secret: '',
        seller_id: '',
        region: 'vn',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'not_configured',
      last_error: null,
      updated_at: now,
    },
    {
      channel: 'tiktok',
      display_name: 'TikTok Shop Customer Service API',
      connection_mode: 'direct',
      is_enabled: 0,
      webhook_secret: 'pt_tiktok_secret_change_me',
      config_json: JSON.stringify({
        app_key: '',
        app_secret: '',
        shop_cipher: '',
      }),
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      last_webhook_at: null,
      last_sync_status: 'not_configured',
      last_error: null,
      updated_at: now,
    },
  ];
}

export function isValidConfigChannel(ch: string): ch is OmniConfigChannelKey {
  return (OMNI_CONFIG_CHANNELS as string[]).includes(ch);
}

export function parseConfigJsonSafe(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v !== undefined && v !== null) {
        out[k] = String(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function maskSecretValue(token: string | null | undefined): string {
  const clean = (token || '').trim();
  if (!clean) return '';
  if (clean.length <= 4) return '••••';
  return `••••${clean.slice(-4)}`;
}

/**
 * Strips raw secrets (`access_token`, `refresh_token`, nested `*_secret` / `*_key`)
 * before sending config objects to the Admin UI.
 */
export function sanitizeConfigForAdmin(cfg: OmniChannelConfigInternal): OmniChannelConfig {
  const rawParsed = parseConfigJsonSafe(cfg.config_json);
  const safeParsed: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawParsed)) {
    const lower = key.toLowerCase();
    if (
      (lower.includes('secret') || lower === 'partner_key') &&
      val.trim().length > 0
    ) {
      safeParsed[key] = maskSecretValue(val);
    } else {
      safeParsed[key] = val;
    }
  }

  return {
    channel: cfg.channel,
    display_name: cfg.display_name,
    connection_mode: cfg.connection_mode,
    is_enabled: cfg.is_enabled,
    webhook_secret: cfg.webhook_secret,
    config_json: JSON.stringify(safeParsed),
    config_parsed: safeParsed,
    has_access_token: Boolean(cfg.access_token && cfg.access_token.trim().length > 0),
    access_token_masked: maskSecretValue(cfg.access_token),
    has_refresh_token: Boolean(cfg.refresh_token && cfg.refresh_token.trim().length > 0),
    refresh_token_masked: maskSecretValue(cfg.refresh_token),
    token_expires_at: cfg.token_expires_at ?? null,
    last_webhook_at: cfg.last_webhook_at ?? null,
    last_sync_status: cfg.last_sync_status,
    last_error: cfg.last_error ?? null,
    updated_at: cfg.updated_at,
  };
}

/**
 * Builds the strictly public storefront widget configuration — ZERO tokens, ZERO webhook secrets.
 */
export function buildOmniPublicConfig(
  configs: OmniChannelConfigInternal[],
  fallbackPhone = '0767518592'
): OmniPublicConfig {
  const byKey = new Map<string, OmniChannelConfigInternal>();
  for (const c of configs) byKey.set(c.channel, c);

  const zaloPersonal = byKey.get('zalo_personal');
  const zaloPersonalCfg = parseConfigJsonSafe(zaloPersonal?.config_json);
  const zaloOa = byKey.get('zalo_oa');
  const zaloOaCfg = parseConfigJsonSafe(zaloOa?.config_json);
  const fb = byKey.get('facebook');
  const fbCfg = parseConfigJsonSafe(fb?.config_json);

  const primaryPhone = (zaloPersonalCfg.phone || fallbackPhone).replace(/[^\d]/g, '') || '0767518592';
  const secondaryPhone = (zaloPersonalCfg.secondary_phone || '0858816070').replace(/[^\d]/g, '') || '0858816070';
  const oaId = (zaloOaCfg.oa_id || '').trim().replace(/[^\d]/g, '');
  const fbUsername = (fbCfg.page_username || fbCfg.page_id || '').trim().replace(/[^a-zA-Z0-9._-]/g, '');

  return {
    zalo_personal_enabled: zaloPersonal ? zaloPersonal.is_enabled === 1 : true,
    zalo_personal_phone: primaryPhone,
    zalo_secondary_phone: secondaryPhone,
    zalo_personal_label:
      (zaloPersonalCfg.label || '').trim() || 'Kết bạn Zalo tư vấn ngay',
    zalo_oa_enabled: Boolean(zaloOa && zaloOa.is_enabled === 1 && oaId.length >= 6),
    zalo_oa_id: oaId,
    welcome_message:
      (zaloOaCfg.welcome_message || '').trim() ||
      'Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn sản phẩm và cách dùng!',
    messenger_enabled: Boolean(fb && fb.is_enabled === 1 && fbUsername.length > 0),
    messenger_url: fbUsername ? `https://m.me/${fbUsername}` : '',
    hotline_phone: primaryPhone,
  };
}

export function sanitizePlainText(input: unknown, maxLength = 2000): string {
  return String(input ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '‹' : '›'))
    .trim()
    .slice(0, maxLength);
}

export function truncatePreview(input: unknown, maxLength = 500): string {
  const raw = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  return raw.slice(0, maxLength);
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(message: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(message));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Validates outbound bridge API base URL to block localhost, private/link-local IPs, and non-HTTPS URLs.
 */
export function isSafeBridgeApiUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function buildSampleTestEvent(channel: OmniConfigChannelKey): NormalizedInboundEvent {
  const stamp = Date.now();
  const channelMap: Record<
    OmniConfigChannelKey,
    { threadChannel: OmniThreadChannel; type: OmniThreadType; customer: string; body: string; productTitle: string; sku: string }
  > = {
    zalo_personal: {
      threadChannel: 'zalo_oa',
      type: 'chat',
      customer: 'Chị Minh Thư (Test Zalo)',
      body: 'Shop ơi cho em hỏi gạo lứt huyết rồng ăn cho người mới bắt đầu thực dưỡng có dễ ăn không ạ?',
      productTitle: 'Gạo Lứt Huyết Rồng Hữu Cơ',
      sku: 'PT-GL-HR',
    },
    zalo_oa: {
      threadChannel: 'zalo_oa',
      type: 'chat',
      customer: 'Anh Hoàng Nam (Zalo OA)',
      body: 'Chào Thực Dưỡng Phúc Thọ, cho mình hỏi Canh Dưỡng Sinh hộp 60 gói dùng ngày mấy gói ạ?',
      productTitle: 'Canh Dưỡng Sinh 60 Gói',
      sku: 'PT-CDS-60',
    },
    facebook: {
      threadChannel: 'facebook',
      type: 'comment',
      customer: 'Nguyễn Lan Anh (Facebook)',
      body: 'Tương Tamari ủ 3 năm chai 450ml còn hàng không shop? Mình đặt 2 chai giao quận 7 nhé!',
      productTitle: 'Tương Tamari Ủ Tự Nhiên 3 Năm',
      sku: 'PT-TAMARI-450',
    },
    pancake_bridge: {
      threadChannel: 'shopee',
      type: 'comment',
      customer: 'Trần Quốc Bảo (Pancake · Shopee)',
      body: 'Bột sắn dây nguyên chất lọc nhiều nước này pha với tương tamari uống buổi sáng được không shop?',
      productTitle: 'Bột Sắn Dây Nguyên Chất 500g',
      sku: 'PT-BSD-500',
    },
    shopee: {
      threadChannel: 'shopee',
      type: 'comment',
      customer: 'Lê Thanh Thảo (Shopee)',
      body: 'Shop ơi Combo Thực Dưỡng 7 Ngày có kèm hướng dẫn nấu gạo lứt cho người tiểu đường không ạ?',
      productTitle: 'Combo Thực Dưỡng Khởi Đầu 7 Ngày',
      sku: 'PT-COMBO-7D',
    },
    lazada: {
      threadChannel: 'lazada',
      type: 'review',
      customer: 'Phạm Văn Hùng (Lazada)',
      body: 'Hàng đóng gói cẩn thận, gạo thơm dẻo. Cho mình hỏi trà gạo lứt rang uống buổi tối có mất ngủ không shop?',
      productTitle: 'Trà Gạo Lứt Đậu Đen Xanh Lòng',
      sku: 'PT-TRA-GLDD',
    },
    tiktok: {
      threadChannel: 'tiktok',
      type: 'chat',
      customer: 'Ngọc Hân (TikTok Shop)',
      body: 'Chị vừa xem clip nấu gạo lứt của Phúc Thọ trên TikTok, tư vấn giúp chị combo ăn lành giảm mỡ nhé!',
      productTitle: 'Gạo Lứt Đỏ Hữu Cơ 1kg',
      sku: 'PT-GL-DO',
    },
  };

  const sample = channelMap[channel];
  return {
    channel: sample.threadChannel,
    thread_type: sample.type,
    external_thread_id: `test_${channel}_${stamp}`,
    external_post_id: `post_${channel}_sample`,
    external_msg_id: `msg_${channel}_${stamp}`,
    product_sku: sample.sku,
    product_title: sample.productTitle,
    customer_name: sample.customer,
    customer_external_id: `ext_user_${channel}_${stamp}`,
    body: sample.body,
    event_type: `test_webhook_${channel}`,
  };
}
