import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import {
  Phone,
  MessageCircle,
  X,
  CheckCircle2,
  ArrowUp,
  Headphones,
  Inbox,
  QrCode,
  ExternalLink,
  Copy,
  Sparkles,
} from 'lucide-react';
import type { AdminUser, OmniPublicConfig, Product, StoreSettings } from '../types/commerce';
import { PhucThoApi } from '../services/api';
import { track } from '../utils/analytics';

const QuickQaExperience = lazy(() =>
  import('./QuickQaExperience').then((m) => ({ default: m.QuickQaExperience })),
);

interface OmniConsultationDockProps {
  settings: StoreSettings;
  allProducts?: Product[];
  currentPath?: string;
  zaloUrlOverride?: string;
  adminToken: string | null;
  adminUser: AdminUser | null;
  adminUnreadCount: number;
  onAdminUnreadUpdate: (count: number) => void;
  onOpenAdminDrawer: () => void;
  onNavigate?: (path: string) => void;
  onQuickAddProduct?: (product: Product) => void;
}

const formatPhoneDisplay = (digits: string) => {
  const clean = digits.replace(/\D/g, '');
  if (clean.length === 10) {
    return `${clean.slice(0, 4)}.${clean.slice(4, 7)}.${clean.slice(7)}`;
  }
  return digits;
};

export const OmniConsultationDock: React.FC<OmniConsultationDockProps> = ({
  settings,
  allProducts = [],
  currentPath = '/',
  zaloUrlOverride,
  adminToken,
  adminUser,
  adminUnreadCount,
  onAdminUnreadUpdate,
  onOpenAdminDrawer,
  onNavigate,
  onQuickAddProduct,
}) => {
  const isAdmin = Boolean(adminToken && adminUser);
  const isOnQuickQaPage =
    currentPath === '/hoi-nhanh' ||
    currentPath === '/hoi-dap' ||
    currentPath === '/hoi-nhanh-thuc-duong' ||
    currentPath === '/pages/hoi-nhanh';

  const [publicCfg, setPublicCfg] = useState<OmniPublicConfig>({
    zalo_personal_enabled: true,
    zalo_personal_phone: '0767518592',
    zalo_secondary_phone: '0858816070',
    zalo_personal_label: 'Kết bạn Zalo tư vấn ngay',
    zalo_oa_enabled: false,
    zalo_oa_id: '',
    welcome_message:
      'Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn sản phẩm và cách dùng!',
    messenger_enabled: false,
    messenger_url: '',
    hotline_phone: settings.primary_phone || '0767518592',
  });

  const [expanded, setExpanded] = useState(false);
  const [quickQaOpen, setQuickQaOpen] = useState(false);
  const [zaloQrOpen, setZaloQrOpen] = useState(false);
  const [zaloQrDataUrl, setZaloQrDataUrl] = useState<string>('');
  const [copiedPhone, setCopiedPhone] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Close Quick Q&A widget when navigating onto the full /hoi-nhanh page or pressing Escape
  useEffect(() => {
    if (isOnQuickQaPage && quickQaOpen) {
      setQuickQaOpen(false);
    }
  }, [isOnQuickQaPage, quickQaOpen]);

  useEffect(() => {
    if (!quickQaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickQaOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickQaOpen]);

  // Defer non-critical omnichannel public widget config fetch so it never competes with initial LCP/API load
  useEffect(() => {
    let active = true;
    const run = () => {
      PhucThoApi.getOmniPublicConfig().then((cfg) => {
        if (active) setPublicCfg(cfg);
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(run, { timeout: 1500 });
      return () => {
        active = false;
        w.cancelIdleCallback?.(idleId);
      };
    }
    const timer = window.setTimeout(run, 900);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Load official Zalo OA Chat Widget SDK ONLY when enabled and oa_id configured
  useEffect(() => {
    if (!publicCfg.zalo_oa_enabled || !publicCfg.zalo_oa_id) return;
    const existingScript = document.getElementById('zalo-oa-sdk-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'zalo-oa-sdk-script';
      script.src = 'https://sp.zalo.me/plugins/sdk.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, [publicCfg.zalo_oa_enabled, publicCfg.zalo_oa_id]);

  // Lightweight 10-second polling for Admin Omnichannel unread badge when tab is visible
  const pollAdminUnread = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await PhucThoApi.getAdminOmniThreads(adminToken, {
        status: 'open',
        limit: 10,
      });
      onAdminUnreadUpdate(res.total_unread || 0);
    } catch {
      // ignore transient network errors
    }
  }, [adminToken, onAdminUnreadUpdate]);

  useEffect(() => {
    if (!isAdmin) return;
    pollAdminUnread();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        pollAdminUnread();
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [isAdmin, pollAdminUnread]);

  const primaryZaloPhone = publicCfg.zalo_personal_phone || '0767518592';
  const secondaryZaloPhone = publicCfg.zalo_secondary_phone || '0858816070';
  const primaryZaloUrl = zaloUrlOverride || `https://zalo.me/${primaryZaloPhone}`;
  const secondaryZaloUrl = `https://zalo.me/${secondaryZaloPhone}`;

  // Generate offline scannable QR code on-demand (lazy-loads qrcode chunk only when modal opens)
  useEffect(() => {
    if (!zaloQrOpen) return;
    let active = true;
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(`https://zalo.me/${primaryZaloPhone}`, {
          width: 220,
          margin: 2,
          color: { dark: '#1E332B', light: '#FFFFFF' },
        })
      )
      .then((url) => {
        if (active) setZaloQrDataUrl(url);
      })
      .catch(() => {
        if (active) setZaloQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [zaloQrOpen, primaryZaloPhone]);

  const handleZaloActionClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    track('generate_lead', { lead_source: 'floating_zalo' });
    // On desktop screens (>= 768px), open the inline QR + Zalo quick connect dialog
    if (window.innerWidth >= 768) {
      e.preventDefault();
      setExpanded(false);
      setQuickQaOpen(false);
      setZaloQrOpen(true);
    }
  };

  const handleToggleQuickQa = () => {
    setExpanded(false);
    setZaloQrOpen(false);
    setQuickQaOpen((prev) => !prev);
  };

  const handleNavigateSafe = useCallback(
    (path: string) => {
      setQuickQaOpen(false);
      setExpanded(false);
      if (onNavigate) {
        onNavigate(path);
      } else {
        window.location.href = path;
      }
    },
    [onNavigate],
  );

  const handleExpandQuickQaToPage = useCallback(
    (currentQuery?: string) => {
      const target =
        currentQuery && currentQuery.trim()
          ? `/hoi-nhanh?q=${encodeURIComponent(currentQuery.trim())}`
          : '/hoi-nhanh';
      handleNavigateSafe(target);
    },
    [handleNavigateSafe],
  );

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(primaryZaloPhone);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() && !name.trim()) return;
    await PhucThoApi.submitLead({
      lead_type: 'CONTACT_MESSAGE',
      full_name: name,
      phone,
      message,
    });
    track('generate_lead', { lead_source: 'floating_contact_form' });
    setSubmitted(true);
    window.setTimeout(() => {
      setSubmitted(false);
      setContactOpen(false);
      setName('');
      setPhone('');
      setMessage('');
    }, 1800);
  };

  return (
    <>
      {/* Official Zalo OA Chat Widget mount container (only active when OA ID configured & enabled) */}
      {publicCfg.zalo_oa_enabled && publicCfg.zalo_oa_id && (
        <div
          className="zalo-chat-widget"
          data-oaid={publicCfg.zalo_oa_id}
          data-welcome-message={publicCfg.welcome_message}
          data-autopopup="0"
          data-width="350"
          data-height="420"
        />
      )}

      {/* Floating Quick Q&A Conversational Panel (Desktop bottom-right anchored / Mobile full-sheet) */}
      {quickQaOpen && !isOnQuickQaPage && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/35 md:hidden"
            onClick={() => setQuickQaOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Hỏi nhanh Thực Dưỡng Phúc Thọ"
            className="fixed z-50 inset-x-3 bottom-3 top-14 md:inset-auto md:right-6 md:bottom-[76px] md:w-[440px] md:h-[min(78vh,640px)] shadow-2xl border border-[#2D4A3E]/25 bg-white flex flex-col overflow-hidden"
          >
            <Suspense
              fallback={
                <div className="flex-1 flex flex-col items-center justify-center p-6 bg-[#FAF8F4] text-xs text-[#57534E] gap-2">
                  <Sparkles className="w-5 h-5 text-[#2D4A3E] animate-pulse" />
                  <span>Đang mở Trợ lý Hỏi nhanh Thực Dưỡng...</span>
                </div>
              }
            >
              <QuickQaExperience
                mode="widget"
                allProducts={allProducts}
                settings={settings}
                onNavigate={handleNavigateSafe}
                onQuickAddProduct={onQuickAddProduct}
                onCloseWidget={() => setQuickQaOpen(false)}
                onExpandToPage={handleExpandQuickQaToPage}
              />
            </Suspense>
          </div>
        </>
      )}

      {/* Mobile Compact Bottom-Right "Hỏi nhanh" Trigger (harmonized above MobileBottomBar) */}
      {!isOnQuickQaPage && !quickQaOpen && (
        <button
          type="button"
          onClick={handleToggleQuickQa}
          aria-label="Mở Hỏi nhanh Thực Dưỡng"
          className="md:hidden fixed right-3.5 bottom-[74px] z-40 h-11 px-3.5 bg-[#FAF8F4] hover:bg-[#2D4A3E] text-[#1E352B] hover:text-white border border-[#C89B3C] shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#B8863B] shrink-0" />
          <span className="text-xs font-bold tracking-tight whitespace-nowrap">Hỏi nhanh</span>
        </button>
      )}

      {/* Floating Consultation Dock (desktop >=768px for customers; admin trigger stays visible on all viewports) */}
      <div
        className={`fixed right-4 bottom-20 md:right-6 md:bottom-6 z-40 flex-col items-end gap-2 ${
          isAdmin ? 'flex' : 'hidden md:flex'
        }`}
      >
        {/* Admin Omnichannel Floating Trigger — STRICTLY VISIBLE ONLY WHEN ADMIN IS LOGGED IN */}
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdminDrawer}
            aria-label="Mở Hộp thư Đa kênh Quản trị viên"
            className="relative h-10 sm:h-11 px-3.5 bg-[#1E332B] hover:bg-[#2D4A3E] text-white border border-[#E6C98B]/40 shadow-lg flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Inbox className="w-4 h-4 text-[#E6C98B] shrink-0" />
            <span className="text-xs font-bold">Hộp thư Đa kênh</span>
            {adminUnreadCount > 0 && (
              <span className="px-1.5 py-0.5 bg-[#DC2626] text-white text-[10px] font-extrabold tabular-nums">
                {adminUnreadCount}
              </span>
            )}
          </button>
        )}

        {/* Customer Consultation Dock — Hidden on mobile (<768px) where MobileBottomBar + compact Hỏi nhanh sit */}
        <div className="hidden md:flex flex-col items-end gap-2">
          {/* Expanded Public Consultation Menu */}
          {expanded && (
            <div className="bg-white border border-[var(--border-subtle)] shadow-2xl p-2.5 w-[244px] space-y-1">
              {!isOnQuickQaPage && (
                <button
                  type="button"
                  onClick={handleToggleQuickQa}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[#1E352B] bg-[#FAF8F4] hover:bg-[#EEF4F0] transition-colors cursor-pointer text-left border border-[#E7E2D9]"
                >
                  <Sparkles className="w-4 h-4 text-[#B8863B] shrink-0" />
                  <span>Hỏi nhanh Thực Dưỡng</span>
                </button>
              )}

              {publicCfg.zalo_personal_enabled && (
                <a
                  href={primaryZaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleZaloActionClick}
                  className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors"
                >
                  <span className="w-5 h-5 bg-[#0068FF] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    Z
                  </span>
                  <span className="flex-1 truncate">{publicCfg.zalo_personal_label}</span>
                  <QrCode className="w-3.5 h-3.5 text-[var(--text-muted)] hidden md:block shrink-0" />
                </a>
              )}

              {publicCfg.messenger_enabled && publicCfg.messenger_url && (
                <a
                  href={publicCfg.messenger_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors"
                >
                  <span className="w-5 h-5 bg-[#1877F2] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    M
                  </span>
                  <span>Chat Facebook Messenger</span>
                </a>
              )}

              <a
                href={`tel:${publicCfg.hotline_phone || settings.primary_phone}`}
                onClick={() => track('generate_lead', { lead_source: 'floating_hotline' })}
                className="flex items-center gap-2.5 min-h-[44px] px-3 py-2.5 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors"
              >
                <Phone className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                <span className="tabular-nums">
                  Gọi ngay {formatPhoneDisplay(publicCfg.hotline_phone || settings.primary_phone)}
                </span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  setContactOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors cursor-pointer text-left"
              >
                <MessageCircle className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                <span>Để lại lời nhắn tư vấn</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors cursor-pointer text-left border-t border-[var(--border-subtle)]/70 pt-2"
              >
                <ArrowUp className="w-4 h-4 shrink-0" />
                <span>Lên đầu trang</span>
              </button>
            </div>
          )}

          {/* Primary Compact Consultation Dock Triggers — Harmonized [Hỏi nhanh] [Chat Zalo] [Tư vấn] */}
          <div className="flex items-center gap-2">
            {!isOnQuickQaPage && (
              <button
                type="button"
                onClick={handleToggleQuickQa}
                aria-expanded={quickQaOpen}
                aria-label={quickQaOpen ? 'Đóng Hỏi nhanh Thực Dưỡng' : 'Mở Hỏi nhanh Thực Dưỡng'}
                className={`min-h-[44px] px-3.5 shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap border ${
                  quickQaOpen
                    ? 'bg-[#1E352B] text-white border-[#1E352B]'
                    : 'bg-[#FAF8F4] hover:bg-[#2D4A3E] text-[#1E352B] hover:text-white border-[#C89B3C] hover:border-[#2D4A3E]'
                }`}
              >
                {quickQaOpen ? (
                  <X className="w-4 h-4 shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#B8863B] shrink-0" />
                )}
                <span className="text-xs font-bold">Hỏi nhanh</span>
              </button>
            )}

            {publicCfg.zalo_personal_enabled && !expanded && (
              <a
                href={primaryZaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleZaloActionClick}
                aria-label="Chat Zalo tư vấn ngay"
                className="min-h-[44px] px-3.5 bg-[#0068FF] hover:bg-[#0055D4] text-white shadow-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span className="text-xs font-extrabold">Chat Zalo</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                setQuickQaOpen(false);
                setExpanded((prev) => !prev);
              }}
              aria-expanded={expanded}
              aria-label={expanded ? 'Đóng tiện ích hỗ trợ' : 'Mở hỗ trợ tư vấn thực dưỡng'}
              className="min-h-[44px] px-3.5 sm:px-4 bg-[var(--color-primary)] hover:bg-[var(--color-accent)] text-white shadow-lg flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {expanded ? (
                <X className="w-5 h-5" />
              ) : (
                <>
                  <Headphones className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-semibold">Tư vấn</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Zalo Personal QR & 1-Tap Connect Modal */}
      {zaloQrOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="zalo-qr-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={() => setZaloQrOpen(false)}
        >
          <div
            className="bg-white w-full max-w-sm border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0068FF] text-white flex items-center justify-between">
              <h3 id="zalo-qr-dialog-title" className="font-serif-display font-bold text-base">
                Kết bạn Zalo Thực Dưỡng Phúc Thọ
              </h3>
              <button
                type="button"
                onClick={() => setZaloQrOpen(false)}
                aria-label="Đóng hộp thoại mã QR Zalo"
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Quét mã QR bằng ứng dụng Zalo trên điện thoại hoặc bấm mở Zalo Web để được tư vấn
                thực đơn thực dưỡng 1-1 ngay.
              </p>

              <div className="mx-auto w-[210px] h-[210px] bg-white border border-[var(--border-subtle)] p-2 flex items-center justify-center">
                {zaloQrDataUrl ? (
                  <img
                    src={zaloQrDataUrl}
                    alt={`Mã QR kết bạn Zalo ${formatPhoneDisplay(primaryZaloPhone)}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <QrCode className="w-16 h-16 text-[var(--color-primary)]" />
                )}
              </div>

              <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Zalo tư vấn chính:</span>
                  <div className="flex items-center gap-1.5">
                    <strong className="text-sm text-[var(--color-primary)] tabular-nums">
                      {formatPhoneDisplay(primaryZaloPhone)}
                    </strong>
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="p-1 text-[var(--color-primary)] hover:bg-white cursor-pointer"
                      title="Sao chép số điện thoại Zalo"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Zalo tư vấn phụ:</span>
                  <a
                    href={secondaryZaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[var(--text-main)] hover:text-[#0068FF] tabular-nums"
                  >
                    {formatPhoneDisplay(secondaryZaloPhone)}
                  </a>
                </div>
                {copiedPhone && (
                  <p className="text-[11px] font-semibold text-[#2D4A3E]">
                    Đã sao chép số {formatPhoneDisplay(primaryZaloPhone)}!
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2">
                <a
                  href={primaryZaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 bg-[#0068FF] hover:bg-[#0055D4] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Mở Zalo Web / App ({formatPhoneDisplay(primaryZaloPhone)})</span>
                </a>
                {publicCfg.messenger_enabled && publicCfg.messenger_url && (
                  <a
                    href={publicCfg.messenger_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 py-2 border border-[#1877F2] text-[#1877F2] hover:bg-[#EFF6FF] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Hoặc nhắn qua Facebook Messenger</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Leave a Consultation Message Modal */}
      {contactOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setContactOpen(false)}
        >
          <div
            className="bg-white w-full max-w-md border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[var(--color-primary)] text-white flex items-center justify-between">
              <span className="font-serif-display font-bold text-base">
                Để lại lời nhắn tư vấn thực dưỡng
              </span>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {submitted ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-[var(--color-primary)] mx-auto" />
                  <p className="font-bold text-[var(--color-primary)]">
                    Đã gửi lời nhắn thành công!
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Thực Dưỡng Phúc Thọ sẽ liên hệ tư vấn cho bạn trong thời gian sớm nhất.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitLead} className="space-y-3.5">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Chia sẻ nhu cầu sức khỏe hoặc món bạn đang tìm, Phúc Thọ sẽ gợi ý gạo lứt và
                    gia vị phù hợp nhất.
                  </p>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Họ và tên của bạn *"
                    className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Số điện thoại / Zalo *"
                    className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Nội dung cần tư vấn (VD: Người mới ăn thực dưỡng, kiểm soát đường huyết...)"
                    className="w-full p-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[44px] py-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Gửi yêu cầu tư vấn
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
