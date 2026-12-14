import type { NotificationChannelKey, NotificationEventKey } from '../types/commerce';

export interface CloudflareEmailBinding {
  send(msg: {
    to: string | string[];
    from: string | { email: string; name: string };
    subject: string;
    text?: string;
    html?: string;
  }): Promise<{ messageId: string }>;
}

export interface ChannelSendResult {
  status: 'sent' | 'failed' | 'skipped';
  error: string | null;
}

const CHAT_ID_REGEX = /^-?\d{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ZALO_UID_REGEX = /^\d{5,30}$/;
const ALLOWED_EVENTS: ReadonlyArray<NotificationEventKey> = ['order_created', 'daily_summary'];

export interface ValidatedChannelPayload {
  is_enabled: number;
  config: {
    chat_ids?: string[];
    recipients?: string[];
    from_address?: string;
    user_ids?: string[];
  };
  events: NotificationEventKey[];
  secret?: string; // undefined => keep existing secret
}

export function validateChannelConfigInput(
  channel: NotificationChannelKey,
  body: Record<string, unknown>
): { ok: true; value: ValidatedChannelPayload } | { ok: false; error: string } {
  const is_enabled = body.is_enabled === true || body.is_enabled === 1 ? 1 : 0;
  const rawEvents = Array.isArray(body.events) ? body.events : ['order_created', 'daily_summary'];
  const events = rawEvents.filter((e): e is NotificationEventKey =>
    ALLOWED_EVENTS.includes(e as NotificationEventKey)
  );
  const rawCfg =
    body.config && typeof body.config === 'object' && !Array.isArray(body.config)
      ? (body.config as Record<string, unknown>)
      : {};

  if (channel === 'telegram') {
    const rawIds = Array.isArray(rawCfg.chat_ids)
      ? rawCfg.chat_ids.map((x) => String(x || '').trim()).filter(Boolean)
      : [];
    if (rawIds.length > 10) {
      return { ok: false, error: 'Tối đa 10 chat ID Telegram.' };
    }
    for (const id of rawIds) {
      if (!CHAT_ID_REGEX.test(id)) {
        return {
          ok: false,
          error: `Chat ID Telegram "${id}" không hợp lệ (chỉ gồm chữ số, có thể bắt đầu bằng dấu -).`,
        };
      }
    }
    let secret: string | undefined;
    if (typeof body.secret === 'string') {
      const trimmed = body.secret.trim();
      if (trimmed && !trimmed.startsWith('••••')) {
        if (trimmed.length < 10 || trimmed.length > 200) {
          return { ok: false, error: 'Bot token Telegram không hợp lệ.' };
        }
        secret = trimmed;
      }
    }
    return {
      ok: true,
      value: { is_enabled, config: { chat_ids: [...new Set(rawIds)] }, events, secret },
    };
  }

  if (channel === 'email') {
    const rawRec = Array.isArray(rawCfg.recipients)
      ? rawCfg.recipients.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean)
      : [];
    if (rawRec.length > 5) {
      return { ok: false, error: 'Tối đa 5 địa chỉ email nhận thông báo.' };
    }
    for (const email of rawRec) {
      if (!EMAIL_REGEX.test(email)) {
        return { ok: false, error: `Địa chỉ email nhận "${email}" không hợp lệ.` };
      }
    }
    const fromAddress =
      typeof rawCfg.from_address === 'string' && rawCfg.from_address.trim()
        ? rawCfg.from_address.trim().toLowerCase()
        : 'thongbao@thucduongphuctho.net';
    if (!EMAIL_REGEX.test(fromAddress)) {
      return { ok: false, error: `Địa chỉ email gửi "${fromAddress}" không hợp lệ.` };
    }
    return {
      ok: true,
      value: {
        is_enabled,
        config: { recipients: [...new Set(rawRec)], from_address: fromAddress },
        events,
      },
    };
  }

  if (channel === 'zalo_oa') {
    const rawUids = Array.isArray(rawCfg.user_ids)
      ? rawCfg.user_ids.map((x) => String(x || '').trim()).filter(Boolean)
      : [];
    if (rawUids.length > 5) {
      return { ok: false, error: 'Tối đa 5 Zalo user_id nhận thông báo.' };
    }
    for (const uid of rawUids) {
      if (!ZALO_UID_REGEX.test(uid)) {
        return {
          ok: false,
          error: `Zalo user_id "${uid}" không hợp lệ (chỉ gồm 5–30 chữ số).`,
        };
      }
    }
    return {
      ok: true,
      value: { is_enabled, config: { user_ids: [...new Set(rawUids)] }, events },
    };
  }

  return { ok: false, error: 'Kênh thông báo không hợp lệ.' };
}

export async function sendTelegram(
  token: string,
  chatIds: string[],
  text: string
): Promise<ChannelSendResult> {
  const cleanToken = (token || '').trim();
  if (!cleanToken) {
    return { status: 'failed', error: 'Chưa cấu hình Telegram bot token.' };
  }
  if (!chatIds || chatIds.length === 0) {
    return { status: 'failed', error: 'Chưa có chat ID Telegram nhận tin.' };
  }

  const errors: string[] = [];
  for (const chatId of chatIds) {
    try {
      const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(cleanToken)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        description?: string;
      } | null;
      if (!resp.ok || !data?.ok) {
        errors.push(`chat ${chatId}: ${data?.description || `HTTP ${resp.status}`}`);
      }
    } catch (err) {
      errors.push(`chat ${chatId}: ${err instanceof Error ? err.message : 'Lỗi kết nối Telegram'}`);
    }
  }

  if (errors.length > 0) {
    return { status: 'failed', error: errors.join('; ').slice(0, 500) };
  }
  return { status: 'sent', error: null };
}

export async function fetchTelegramUpdates(
  token: string
): Promise<{
  ok: boolean;
  chats: Array<{ id: string; title: string; type: string }>;
  error?: string;
}> {
  const cleanToken = (token || '').trim();
  if (!cleanToken) {
    return { ok: false, chats: [], error: 'Vui lòng lưu Telegram bot token trước khi tìm chat ID.' };
  }
  try {
    const resp = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(cleanToken)}/getUpdates?limit=30`,
      {
        method: 'GET',
        signal: AbortSignal.timeout(8000),
      }
    );
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
      result?: Array<{
        message?: { chat?: { id?: number; title?: string; first_name?: string; username?: string; type?: string } };
        my_chat_member?: { chat?: { id?: number; title?: string; first_name?: string; username?: string; type?: string } };
      }>;
    } | null;
    if (!resp.ok || !data?.ok) {
      return {
        ok: false,
        chats: [],
        error: data?.description || `Telegram trả về mã lỗi HTTP ${resp.status}`,
      };
    }

    const byId = new Map<string, { id: string; title: string; type: string }>();
    for (const item of data.result || []) {
      const chat = item.message?.chat || item.my_chat_member?.chat;
      if (!chat || chat.id === undefined || chat.id === null) continue;
      const idStr = String(chat.id);
      if (!byId.has(idStr)) {
        byId.set(idStr, {
          id: idStr,
          title: chat.title || chat.first_name || chat.username || `Chat ${idStr}`,
          type: chat.type || 'private',
        });
      }
    }
    return { ok: true, chats: Array.from(byId.values()) };
  } catch (err) {
    return {
      ok: false,
      chats: [],
      error: err instanceof Error ? err.message : 'Không thể kết nối Telegram API.',
    };
  }
}

export async function sendEmail(
  emailBinding: CloudflareEmailBinding | undefined,
  recipients: string[],
  fromAddress: string,
  subject: string,
  text: string
): Promise<ChannelSendResult> {
  if (!emailBinding || typeof emailBinding.send !== 'function') {
    return {
      status: 'skipped',
      error: 'Chưa bật binding EMAIL (xem mục 5 – việc chủ shop)',
    };
  }
  if (!recipients || recipients.length === 0) {
    return { status: 'failed', error: 'Chưa có địa chỉ email nhận thông báo.' };
  }
  try {
    await emailBinding.send({
      to: recipients,
      from: {
        email: fromAddress || 'thongbao@thucduongphuctho.net',
        name: 'Phúc Thọ – Thông báo',
      },
      subject,
      text,
    });
    return { status: 'sent', error: null };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
    const msg = err instanceof Error ? err.message : String(err || 'Lỗi gửi email');
    const detail = code ? `${code}: ${msg}` : msg;
    return { status: 'failed', error: detail.slice(0, 500) };
  }
}

export async function sendZaloOa(
  accessToken: string | null | undefined,
  userIds: string[],
  text: string
): Promise<ChannelSendResult> {
  const token = (accessToken || '').trim();
  if (!token) {
    return {
      status: 'failed',
      error: 'Chưa cấu hình Access Token Zalo OA ở tab Omnichannel.',
    };
  }
  if (!userIds || userIds.length === 0) {
    return { status: 'failed', error: 'Chưa chọn Zalo user_id nhận thông báo.' };
  }

  const errors: string[] = [];
  for (const uid of userIds) {
    try {
      const resp = await fetch('https://openapi.zalo.me/v3.0/oa/message/cs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          access_token: token,
        },
        body: JSON.stringify({
          recipient: { user_id: uid },
          message: { text },
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await resp.json().catch(() => null)) as {
        error?: number;
        message?: string;
      } | null;
      if (!resp.ok || (data && typeof data.error === 'number' && data.error !== 0)) {
        errors.push(`user ${uid}: ${data?.message || `HTTP ${resp.status}`}`);
      }
    } catch (err) {
      errors.push(`user ${uid}: ${err instanceof Error ? err.message : 'Lỗi kết nối Zalo OA'}`);
    }
  }

  if (errors.length > 0) {
    return { status: 'failed', error: errors.join('; ').slice(0, 500) };
  }
  return { status: 'sent', error: null };
}
