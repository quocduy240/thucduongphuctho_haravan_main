import React, { useState, useEffect, useCallback } from 'react';
import {
  Save,
  Copy,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Send,
  KeyRound,
  BookOpen,
  Inbox,
  ShieldCheck,
} from 'lucide-react';
import type {
  AdminUser,
  OmniChannelConfig,
  OmniConfigChannelKey,
  OmniWebhookLog,
} from '../../types/commerce';
import { isFullPrivilegedRole } from '../../data/adminUsers';
import { PhucThoApi } from '../../services/api';

interface AdminOmnichannelSettingsTabProps {
  adminToken: string;
  currentAdmin: AdminUser;
  onNotify: (msg: string) => void;
  onOpenStorefrontWithDrawer?: () => void;
}

interface ChannelFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  type?: 'text' | 'password';
  target: 'config_parsed' | 'access_token' | 'refresh_token';
}

interface ChannelGuideSpec {
  webhookPath: string | null;
  highlightNote?: string;
  steps: string[];
  fields: ChannelFieldSpec[];
}

const CHANNEL_GUIDES: Record<OmniConfigChannelKey, ChannelGuideSpec> = {
  zalo_personal: {
    webhookPath: null,
    steps: [
      'Bước 1: Nhập số điện thoại Zalo chính (0767518592) và số phụ (0858816070).',
      'Bước 2: Nhập dòng chữ kêu gọi hiển thị trên nút nổi (mặc định: "Kết bạn Zalo tư vấn ngay").',
      'Bước 3: Bật công tắc và bấm Lưu cấu hình — hệ thống tự tạo liên kết https://zalo.me/{phone} và mã QR trên frontend.',
    ],
    fields: [
      { key: 'phone', label: 'Số Zalo chính', placeholder: '0767518592', target: 'config_parsed' },
      { key: 'secondary_phone', label: 'Số Zalo phụ', placeholder: '0858816070', target: 'config_parsed' },
      {
        key: 'label',
        label: 'Nhãn nút kết bạn nổi',
        placeholder: 'Kết bạn Zalo tư vấn ngay',
        target: 'config_parsed',
      },
    ],
  },
  zalo_oa: {
    webhookPath: '/api/webhooks/zalo',
    steps: [
      'Bước 1: Truy cập https://developers.zalo.me/, tạo ứng dụng và liên kết với Zalo OA đã xác thực của cửa hàng.',
      'Bước 2: Vào mục Webhook trên Zalo Developers, dán Webhook URL đã sao chép ở trên và bật các sự kiện: user_send_text, user_send_image, follow.',
      'Bước 3: Cấp quyền Official Account Access Token cho ứng dụng, sau đó nhập OA ID, App ID, Secret Key và Access Token vào form bên trái.',
      'Bước 4: Bấm Lưu cấu hình → Kiểm tra kết nối, rồi dùng Zalo cá nhân nhắn thử 1 câu tới OA để thấy tin hiện ngay trong Admin Drawer trên frontend.',
    ],
    fields: [
      { key: 'oa_id', label: 'Zalo OA ID (hiển thị Widget Chat trên web)', placeholder: 'VD: 1234567890123456', target: 'config_parsed' },
      { key: 'app_id', label: 'Zalo App ID', placeholder: 'VD: 4123456789', target: 'config_parsed' },
      { key: 'secret_key', label: 'Zalo Secret Key (xác thực MAC)', placeholder: 'Nhập để cập nhật mới', type: 'password', target: 'config_parsed' },
      { key: 'welcome_message', label: 'Lời chào khung chat Zalo OA', placeholder: 'Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn!', target: 'config_parsed' },
      { key: 'access_token', label: 'OA Access Token (trả lời 2 chiều)', placeholder: 'Dán OA Access Token', type: 'password', target: 'access_token' },
      { key: 'refresh_token', label: 'OA Refresh Token (tự gia hạn mỗi 3 giờ)', placeholder: 'Dán Refresh Token (tùy chọn)', type: 'password', target: 'refresh_token' },
    ],
  },
  facebook: {
    webhookPath: '/api/webhooks/facebook',
    steps: [
      'Bước 1: Truy cập https://developers.facebook.com/, tạo App loại Business, thêm hai sản phẩm Webhooks và Messenger.',
      'Bước 2: Tại mục Webhooks chọn đối tượng Page, dán Webhook URL và Verify Token sao chép từ trang này.',
      'Bước 3: Tích chọn đăng ký hai trường feed (kéo bình luận bài viết) và messages (kéo tin nhắn Messenger).',
      'Bước 4: Nhập Page ID, Page Username (để tạo nút m.me/...), App Secret và Page Access Token vào form rồi bấm Lưu cấu hình.',
    ],
    fields: [
      { key: 'page_id', label: 'Facebook Page ID', placeholder: 'VD: 109876543210', target: 'config_parsed' },
      { key: 'page_username', label: 'Page Username (tạo nút m.me/...)', placeholder: 'VD: thucduongphuctho', target: 'config_parsed' },
      { key: 'app_id', label: 'Meta App ID', placeholder: 'VD: 987654321', target: 'config_parsed' },
      { key: 'app_secret', label: 'App Secret (kiểm tra X-Hub-Signature-256)', placeholder: 'Nhập App Secret', type: 'password', target: 'config_parsed' },
      { key: 'access_token', label: 'Page Access Token (trả lời bình luận & Messenger)', placeholder: 'Dán Page Access Token', type: 'password', target: 'access_token' },
    ],
  },
  pancake_bridge: {
    webhookPath: '/api/webhooks/bridge',
    highlightNote:
      'Khuyên dùng chế độ này nếu gian hàng Shopee chưa đạt Shop Yêu Thích / Shopee Mall (điều kiện tự đăng ký Open API của Shopee Việt Nam) hoặc chưa duyệt xong scope Customer Service của TikTok Shop.',
    steps: [
      'Bước 1: Đăng nhập Pancake và kết nối sẵn các gian hàng Shopee, Lazada, TikTok, Facebook, Zalo.',
      'Bước 2: Trong Pancake vào Cấu hình → Ứng dụng → Webhook/API, dán Webhook URL (.../api/webhooks/bridge) và thêm Header X-Webhook-Secret bằng chuỗi bí mật ở trên.',
      'Bước 3: Lấy API Key từ Pancake dán vào ô cấu hình trên trang này và nhập danh sách ID gian hàng cần đồng bộ.',
      'Bước 4: Bấm Lưu cấu hình → Kiểm tra kết nối. Toàn bộ bình luận và tin nhắn từ các sàn sẽ chảy tự động về khung trả lời trên frontend.',
    ],
    fields: [
      { key: 'api_base_url', label: 'API Base URL (HTTPS công khai)', placeholder: 'https://pages.fm/api/public_api/v1', target: 'config_parsed' },
      { key: 'shop_ids', label: 'Danh sách Shop / Page IDs (phân tách bằng dấu phẩy)', placeholder: 'VD: sp_10234, fb_99812, tt_44120', target: 'config_parsed' },
      { key: 'access_token', label: 'Pancake API Key', placeholder: 'Dán API Key Pancake', type: 'password', target: 'access_token' },
    ],
  },
  shopee: {
    webhookPath: '/api/webhooks/shopee',
    steps: [
      'Bước 1: Đăng nhập Shopee Open Platform (yêu cầu gian hàng đạt Shop Yêu Thích hoặc Shopee Mall).',
      'Bước 2: Cấu hình Push Mechanism trỏ về Webhook URL (.../api/webhooks/shopee).',
      'Bước 3: Nhập Partner ID, Partner Key, Shop ID và Access Token vào biểu mẫu; hệ thống gọi v2.product.reply_comment để trả lời bình luận/đánh giá.',
      'Bước 4: Bấm Lưu cấu hình → Kiểm tra kết nối (Test Webhook). Cron 3 giờ sẽ tự theo dõi thời hạn token 4 giờ của Shopee.',
    ],
    fields: [
      { key: 'partner_id', label: 'Partner ID', placeholder: 'VD: 2001234', target: 'config_parsed' },
      { key: 'partner_key', label: 'Partner Key (ký HMAC-SHA256)', placeholder: 'Nhập Partner Key', type: 'password', target: 'config_parsed' },
      { key: 'shop_id', label: 'Shop ID', placeholder: 'VD: 55123456', target: 'config_parsed' },
      { key: 'env', label: 'Môi trường (live / sandbox)', placeholder: 'live', target: 'config_parsed' },
      { key: 'access_token', label: 'Shopee Access Token', placeholder: 'Dán Access Token', type: 'password', target: 'access_token' },
      { key: 'refresh_token', label: 'Shopee Refresh Token', placeholder: 'Dán Refresh Token', type: 'password', target: 'refresh_token' },
    ],
  },
  lazada: {
    webhookPath: '/api/webhooks/lazada',
    steps: [
      'Bước 1: Đăng nhập Lazada Open Platform (LazOP 2.0) và tạo ứng dụng Seller In-house.',
      'Bước 2: Dán Webhook URL (.../api/webhooks/lazada) vào cấu hình Lazada Push (đánh giá mới & tin nhắn IM).',
      'Bước 3: Nhập App Key, App Secret, Seller ID và Access Token để hệ thống gọi /review/seller/reply/add và Instant Messaging API.',
      'Bước 4: Bấm Lưu cấu hình → Kiểm tra kết nối để kiểm thử nhận bình luận ngay.',
    ],
    fields: [
      { key: 'app_key', label: 'Lazada App Key', placeholder: 'VD: 123456', target: 'config_parsed' },
      { key: 'app_secret', label: 'Lazada App Secret', placeholder: 'Nhập App Secret', type: 'password', target: 'config_parsed' },
      { key: 'seller_id', label: 'Seller ID', placeholder: 'VD: VN102938', target: 'config_parsed' },
      { key: 'region', label: 'Khu vực (vn)', placeholder: 'vn', target: 'config_parsed' },
      { key: 'access_token', label: 'Lazada Access Token', placeholder: 'Dán Access Token', type: 'password', target: 'access_token' },
    ],
  },
  tiktok: {
    webhookPath: '/api/webhooks/tiktok',
    steps: [
      'Bước 1: Đăng nhập TikTok Shop Partner Center và đăng ký phê duyệt scope seller.customer_service.',
      'Bước 2: Cấu hình Webhook URL (.../api/webhooks/tiktok) cho sự kiện New Conversation Started và New Message Received.',
      'Bước 3: Nhập App Key, App Secret, Shop Cipher và Access Token vào form bên trái.',
      'Bước 4: Bấm Lưu cấu hình → Kiểm tra kết nối để xác nhận luồng tư vấn 2 chiều.',
    ],
    fields: [
      { key: 'app_key', label: 'TikTok App Key', placeholder: 'VD: 6a8b9c...', target: 'config_parsed' },
      { key: 'app_secret', label: 'TikTok App Secret', placeholder: 'Nhập App Secret', type: 'password', target: 'config_parsed' },
      { key: 'shop_cipher', label: 'Shop Cipher', placeholder: 'VD: ROW_xxxxxx', target: 'config_parsed' },
      { key: 'access_token', label: 'TikTok Access Token', placeholder: 'Dán Access Token', type: 'password', target: 'access_token' },
    ],
  },
};

export const AdminOmnichannelSettingsTab: React.FC<AdminOmnichannelSettingsTabProps> = ({
  adminToken,
  currentAdmin,
  onNotify,
  onOpenStorefrontWithDrawer,
}) => {
  const canEdit = isFullPrivilegedRole(currentAdmin.role) || currentAdmin.role === 'manager';
  const [configs, setConfigs] = useState<OmniChannelConfig[]>([]);
  const [logs, setLogs] = useState<OmniWebhookLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedChannel, setExpandedChannel] = useState<OmniConfigChannelKey>('zalo_personal');

  // Local editable drafts per channel
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        is_enabled: number;
        connection_mode: 'direct' | 'bridge';
        config_parsed: Record<string, string>;
        access_token: string;
        refresh_token: string;
      }
    >
  >({});

  const [savingChannel, setSavingChannel] = useState<string | null>(null);
  const [testingChannel, setTestingChannel] = useState<string | null>(null);
  const [regenChannel, setRegenChannel] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://thucduongphuctho.net';

  const hydrateDrafts = (list: OmniChannelConfig[]) => {
    const next: typeof drafts = {};
    for (const c of list) {
      let parsed: Record<string, string> = {};
      if (c.config_parsed) {
        parsed = { ...c.config_parsed };
      } else {
        try {
          parsed = JSON.parse(c.config_json || '{}');
        } catch {
          parsed = {};
        }
      }
      next[c.channel] = {
        is_enabled: c.is_enabled,
        connection_mode: c.connection_mode,
        config_parsed: parsed,
        access_token: '',
        refresh_token: '',
      };
    }
    setDrafts(next);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, logRes] = await Promise.all([
        PhucThoApi.getAdminOmniConfigs(adminToken),
        PhucThoApi.getAdminOmniLogs(adminToken),
      ]);
      setConfigs(cfgRes.configs || []);
      setLogs(logRes.logs || []);
      hydrateDrafts(cfgRes.configs || []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải cấu hình Kết nối Đa kênh.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, onNotify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCopy = async (text: string, idKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(idKey);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify('Không thể sao chép vào clipboard.');
    }
  };

  const updateDraftField = (
    channel: OmniConfigChannelKey,
    field: ChannelFieldSpec,
    value: string
  ) => {
    setDrafts((prev) => {
      const cur = prev[channel];
      if (!cur) return prev;
      if (field.target === 'access_token') {
        return { ...prev, [channel]: { ...cur, access_token: value } };
      }
      if (field.target === 'refresh_token') {
        return { ...prev, [channel]: { ...cur, refresh_token: value } };
      }
      return {
        ...prev,
        [channel]: {
          ...cur,
          config_parsed: { ...cur.config_parsed, [field.key]: value },
        },
      };
    });
  };

  const handleSaveChannel = async (channel: OmniConfigChannelKey) => {
    const draft = drafts[channel];
    if (!draft || !canEdit) return;
    setSavingChannel(channel);
    try {
      const res = await PhucThoApi.updateAdminOmniConfig(adminToken, channel, {
        is_enabled: draft.is_enabled,
        connection_mode: draft.connection_mode,
        config_parsed: draft.config_parsed,
        access_token: draft.access_token.trim() || undefined,
        refresh_token: draft.refresh_token.trim() || undefined,
      });
      setConfigs((prev) => prev.map((c) => (c.channel === channel ? res.config : c)));
      setDrafts((prev) => ({
        ...prev,
        [channel]: {
          ...prev[channel],
          config_parsed: res.config.config_parsed || prev[channel].config_parsed,
          access_token: '',
          refresh_token: '',
        },
      }));
      onNotify(`Đã lưu cấu hình kênh "${res.config.display_name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi lưu cấu hình kênh.');
    } finally {
      setSavingChannel(null);
    }
  };

  const handleRegenerateSecret = async (channel: OmniConfigChannelKey) => {
    if (!canEdit) return;
    setRegenChannel(channel);
    try {
      const res = await PhucThoApi.regenerateAdminOmniSecret(adminToken, channel);
      setConfigs((prev) => prev.map((c) => (c.channel === channel ? res.config : c)));
      onNotify(`Đã tạo Verify Token / Secret mới cho ${res.config.display_name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tạo mã bí mật mới.');
    } finally {
      setRegenChannel(null);
    }
  };

  const handleTestWebhook = async (channel: OmniConfigChannelKey) => {
    setTestingChannel(channel);
    try {
      const res = await PhucThoApi.testAdminOmniWebhook(adminToken, channel);
      setConfigs((prev) => prev.map((c) => (c.channel === channel ? res.config : c)));
      const logRes = await PhucThoApi.getAdminOmniLogs(adminToken);
      setLogs(logRes.logs || []);
      onNotify(
        `Test Webhook "${res.config.display_name}" thành công! Một bình luận mẫu của ${res.thread.customer_name} đã đổ vào Hộp thư Đa kênh.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi chạy Test Webhook.');
    } finally {
      setTestingChannel(null);
    }
  };

  const statusMeta = (cfg: OmniChannelConfig) => {
    if (cfg.last_sync_status === 'connected' && cfg.is_enabled === 1) {
      return { text: 'Đã kết nối', cls: 'text-[#2D4A3E] bg-[#EAF3EE]' };
    }
    if (cfg.last_sync_status === 'error') {
      return { text: 'Lỗi Webhook', cls: 'text-[#991B1B] bg-[#FEE2E2]' };
    }
    if (cfg.is_enabled === 1) {
      return { text: 'Đang bật (Chờ kết nối)', cls: 'text-[#92400E] bg-[#FEF3C7]' };
    }
    return { text: 'Chưa cấu hình', cls: 'text-[#57534E] bg-[#F3F4F6]' };
  };

  if (loading && configs.length === 0) {
    return (
      <div className="bg-white border border-[#E5E2DC] p-8 text-center text-xs text-[#78716C]">
        Đang tải cài đặt Kết nối Đa kênh...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Overview */}
      <div className="bg-white border border-[#E5E2DC] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#2D4A3E]">
            <ShieldCheck className="w-5 h-5 text-[#B8863B]" />
            <h2 className="font-serif-display text-lg sm:text-xl font-bold">
              Cài đặt Kết nối Tư vấn Đa kênh &amp; Bình luận 2 chiều
            </h2>
          </div>
          <p className="text-xs text-[#57534E] leading-relaxed max-w-3xl">
            Tự cấu hình 7 kênh (Zalo Cá nhân, Zalo OA, Facebook/Messenger, Cổng trung gian Pancake,
            Shopee, Lazada, TikTok) ngay tại đây mà không cần sửa mã nguồn. Token bảo mật chỉ lưu và
            gọi ở máy chủ — không bao giờ lộ ra trình duyệt khách hàng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenStorefrontWithDrawer && (
            <button
              type="button"
              onClick={onOpenStorefrontWithDrawer}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Mở Frontend kèm Hộp thư Đa kênh</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 h-9 px-3 border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* 7 Channel Accordion Cards */}
      <div className="space-y-3">
        {configs.map((cfg) => {
          const guide = CHANNEL_GUIDES[cfg.channel];
          const draft = drafts[cfg.channel];
          const isOpen = expandedChannel === cfg.channel;
          const badge = statusMeta(cfg);
          const webhookUrl = guide?.webhookPath ? `${origin}${guide.webhookPath}` : null;

          return (
            <div key={cfg.channel} className="bg-white border border-[#E5E2DC]">
              {/* Accordion Header */}
              <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedChannel(isOpen ? ('' as OmniConfigChannelKey) : cfg.channel)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#2D4A3E] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#78716C] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#2C2A26] truncate">{cfg.display_name}</p>
                    <p className="text-[11px] text-[#78716C] tabular-nums">
                      {cfg.last_webhook_at
                        ? `Nhận webhook gần nhất: ${new Date(cfg.last_webhook_at).toLocaleString('vi-VN')}`
                        : 'Chưa ghi nhận sự kiện webhook'}
                      {cfg.has_access_token ? ` · Token: ${cfg.access_token_masked}` : ''}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                    {badge.text}
                  </span>

                  {draft && (
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C2A26] cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={draft.is_enabled === 1}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [cfg.channel]: {
                              ...prev[cfg.channel],
                              is_enabled: e.target.checked ? 1 : 0,
                            },
                          }))
                        }
                        className="accent-[#2D4A3E] w-4 h-4 cursor-pointer"
                      />
                      <span>{draft.is_enabled === 1 ? 'Đang bật' : 'Đang tắt'}</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Accordion Body */}
              {isOpen && draft && guide && (
                <div className="px-4 pb-5 pt-3 border-t border-[#E5E2DC] grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
                  {/* Left 7 Cols: System Endpoints + Config Form */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* System-provided Webhook URL & Verify Secret */}
                    {webhookUrl && (
                      <div className="bg-[#FAF7F2] border border-[#E5E2DC] p-3.5 space-y-2.5">
                        <p className="font-bold text-[#2D4A3E]">
                          Thông số hệ thống cấp sẵn (dán vào cổng đối tác)
                        </p>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#57534E]">
                            Webhook URL
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              readOnly
                              value={webhookUrl}
                              className="flex-1 h-8 px-2.5 bg-white border border-[#D8D3C8] font-mono text-[11px] text-[#2C2A26]"
                            />
                            <button
                              type="button"
                              onClick={() => handleCopy(webhookUrl, `url:${cfg.channel}`)}
                              className="h-8 px-2.5 border border-[#D8D3C8] bg-white hover:border-[#2D4A3E] text-[#2C2A26] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>{copiedKey === `url:${cfg.channel}` ? 'Đã chép' : 'Sao chép'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#57534E]">
                            Verify Token / Secret Header (<code>X-Webhook-Secret</code>)
                          </label>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              readOnly
                              value={cfg.webhook_secret}
                              className="flex-1 min-w-[180px] h-8 px-2.5 bg-white border border-[#D8D3C8] font-mono text-[11px] text-[#2C2A26]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(cfg.webhook_secret, `sec:${cfg.channel}`)
                              }
                              className="h-8 px-2.5 border border-[#D8D3C8] bg-white hover:border-[#2D4A3E] text-[#2C2A26] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>{copiedKey === `sec:${cfg.channel}` ? 'Đã chép' : 'Sao chép'}</span>
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                disabled={regenChannel === cfg.channel}
                                onClick={() => handleRegenerateSecret(cfg.channel)}
                                className="h-8 px-2.5 border border-[#D8D3C8] bg-white hover:border-[#B8863B] text-[#57534E] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>
                                  {regenChannel === cfg.channel ? '...' : 'Tạo mã mới'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Connection Mode Switch for Shopee/Lazada/TikTok */}
                    {(cfg.channel === 'shopee' ||
                      cfg.channel === 'lazada' ||
                      cfg.channel === 'tiktok') && (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-[#57534E]">Chế độ gửi trả lời:</span>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name={`mode-${cfg.channel}`}
                            disabled={!canEdit}
                            checked={draft.connection_mode === 'direct'}
                            onChange={() =>
                              setDrafts((prev) => ({
                                ...prev,
                                [cfg.channel]: { ...prev[cfg.channel], connection_mode: 'direct' },
                              }))
                            }
                            className="accent-[#2D4A3E]"
                          />
                          <span>Kết nối trực tiếp Open API</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name={`mode-${cfg.channel}`}
                            disabled={!canEdit}
                            checked={draft.connection_mode === 'bridge'}
                            onChange={() =>
                              setDrafts((prev) => ({
                                ...prev,
                                [cfg.channel]: { ...prev[cfg.channel], connection_mode: 'bridge' },
                              }))
                            }
                            className="accent-[#2D4A3E]"
                          />
                          <span>Đi qua Cổng trung gian Pancake</span>
                        </label>
                      </div>
                    )}

                    {/* Channel Configuration Form Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {guide.fields.map((field) => {
                        const value =
                          field.target === 'access_token'
                            ? draft.access_token
                            : field.target === 'refresh_token'
                              ? draft.refresh_token
                              : draft.config_parsed[field.key] ?? '';
                        const placeholderText =
                          field.target === 'access_token' && cfg.has_access_token
                            ? `Đã lưu (${cfg.access_token_masked}) — nhập mới để thay`
                            : field.target === 'refresh_token' && cfg.has_refresh_token
                              ? `Đã lưu (${cfg.refresh_token_masked}) — nhập mới để thay`
                              : field.placeholder;

                        return (
                          <div
                            key={field.key}
                            className={
                              field.key === 'welcome_message' || field.key === 'shop_ids'
                                ? 'sm:col-span-2'
                                : ''
                            }
                          >
                            <label className="block text-[11px] font-semibold text-[#57534E] mb-1">
                              {field.label}
                            </label>
                            <input
                              type={field.type || 'text'}
                              disabled={!canEdit}
                              value={value}
                              onChange={(e) => updateDraftField(cfg.channel, field, e.target.value)}
                              placeholder={placeholderText}
                              className="w-full h-9 px-2.5 border border-[#D8D3C8] bg-white disabled:bg-[#F3F4F6] focus:outline-none focus:border-[#2D4A3E]"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {cfg.last_error && (
                      <div className="p-2.5 bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>Lỗi gần nhất: {cfg.last_error}</span>
                      </div>
                    )}

                    {/* Actions: Save + Test Webhook */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {canEdit && (
                        <button
                          type="button"
                          disabled={savingChannel === cfg.channel}
                          onClick={() => handleSaveChannel(cfg.channel)}
                          className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] disabled:opacity-50 text-white font-bold cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>
                            {savingChannel === cfg.channel ? 'Đang lưu...' : 'Lưu cấu hình'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={testingChannel === cfg.channel}
                        onClick={() => handleTestWebhook(cfg.channel)}
                        className="inline-flex items-center gap-1.5 h-9 px-4 border border-[#2D4A3E] text-[#2D4A3E] hover:bg-[#EAF3EE] disabled:opacity-50 font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {testingChannel === cfg.channel
                            ? 'Đang gửi mẫu...'
                            : 'Kiểm tra kết nối (Test Webhook)'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Right 5 Cols: Embedded Vietnamese Step-by-Step Guide */}
                  <div className="lg:col-span-5 bg-[#FAF7F2] border border-[#E5E2DC] p-4 space-y-3">
                    <div className="flex items-center gap-2 text-[#2D4A3E] font-bold">
                      <BookOpen className="w-4 h-4 text-[#B8863B] shrink-0" />
                      <span>Hướng dẫn cài đặt từng bước</span>
                    </div>

                    {guide.highlightNote && (
                      <div className="p-3 bg-[#FEF3C7]/70 border border-[#F59E0B]/40 text-[#78350F] leading-relaxed">
                        <strong>Gợi ý triển khai nhanh:</strong> {guide.highlightNote}
                      </div>
                    )}

                    <ol className="space-y-2 text-[#2C2A26] leading-relaxed">
                      {guide.steps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Webhook Logs Table (50 newest entries) */}
      <div className="bg-white border border-[#E5E2DC] overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E5E2DC] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase text-[#2D4A3E]">
              Nhật ký sự kiện Webhook (50 dòng mới nhất)
            </h3>
            <p className="text-[11px] text-[#78716C]">
              Theo dõi mã HTTP, chữ ký xác thực và nội dung tóm tắt từ các sàn gửi về.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới nhật ký</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF7F2]/60 border-b border-[#E5E2DC] text-[11px] uppercase text-[#57534E]">
                <th className="py-2.5 px-4 font-bold">Thời gian</th>
                <th className="py-2.5 px-3 font-bold">Kênh</th>
                <th className="py-2.5 px-3 font-bold">Loại sự kiện</th>
                <th className="py-2.5 px-3 font-bold">HTTP</th>
                <th className="py-2.5 px-4 font-bold">Tóm tắt / Chi tiết lỗi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4] text-xs">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4 tabular-nums text-[11px] text-[#6B665F] whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('vi-VN')}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-[#2D4A3E] uppercase whitespace-nowrap">
                    {log.channel}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                    {log.event_type || 'webhook'}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold ${
                        log.http_status >= 200 && log.http_status < 300
                          ? 'bg-[#EAF3EE] text-[#2D4A3E]'
                          : 'bg-[#FEE2E2] text-[#991B1B]'
                      }`}
                    >
                      {log.http_status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 max-w-md">
                    {log.error_detail ? (
                      <p className="text-[11px] font-semibold text-[#991B1B] break-words">
                        {log.error_detail}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#57534E] font-mono truncate">
                        {log.payload_preview || 'OK'}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#78716C]">
                    Chưa có nhật ký webhook nào. Hãy bấm <strong>Kiểm tra kết nối (Test Webhook)</strong> ở
                    bất kỳ kênh nào phía trên để kiểm thử ngay.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
