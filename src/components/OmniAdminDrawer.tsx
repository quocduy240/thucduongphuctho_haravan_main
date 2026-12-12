import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Send,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Settings,
  ArrowLeft,
  Inbox,
} from 'lucide-react';
import type {
  AdminUser,
  OmniMessage,
  OmniThread,
  OmniThreadChannel,
  OmniThreadStatus,
} from '../types/commerce';
import { OMNI_QUICK_REPLIES } from '../omni/shared';
import { PhucThoApi } from '../services/api';

interface OmniAdminDrawerProps {
  isOpen: boolean;
  initialChannel?: OmniThreadChannel | 'all';
  adminToken: string;
  adminUser: AdminUser;
  onClose: () => void;
  onNavigateAdminSettings: () => void;
  onUnreadCountChange?: (totalUnread: number) => void;
}

const CHANNEL_TABS: Array<{ key: OmniThreadChannel | 'all'; label: string; dotColor: string }> = [
  { key: 'all', label: 'Tất cả', dotColor: '#2D4A3E' },
  { key: 'zalo_oa', label: 'Zalo OA', dotColor: '#0068FF' },
  { key: 'facebook', label: 'Facebook', dotColor: '#1877F2' },
  { key: 'shopee', label: 'Shopee', dotColor: '#EE4D2D' },
  { key: 'lazada', label: 'Lazada', dotColor: '#0F146D' },
  { key: 'tiktok', label: 'TikTok', dotColor: '#111827' },
  { key: 'web', label: 'Web', dotColor: '#2D4A3E' },
];

const CHANNEL_NAMES: Record<OmniThreadChannel, string> = {
  web: 'Website',
  zalo_oa: 'Zalo OA',
  facebook: 'Facebook',
  shopee: 'Shopee',
  lazada: 'Lazada',
  tiktok: 'TikTok Shop',
};

const formatRel = (iso: string) => {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}p trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}g trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
};

export const OmniAdminDrawer: React.FC<OmniAdminDrawerProps> = ({
  isOpen,
  initialChannel = 'all',
  adminToken,
  adminUser,
  onClose,
  onNavigateAdminSettings,
  onUnreadCountChange,
}) => {
  const [channelFilter, setChannelFilter] = useState<OmniThreadChannel | 'all'>(initialChannel);
  const [statusFilter, setStatusFilter] = useState<OmniThreadStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const [threads, setThreads] = useState<OmniThread[]>([]);
  const [unreadByChannel, setUnreadByChannel] = useState<Record<string, number>>({});
  const [selectedThread, setSelectedThread] = useState<OmniThread | null>(null);
  const [messages, setMessages] = useState<OmniMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setChannelFilter(initialChannel);
    }
  }, [isOpen, initialChannel]);

  const loadThreads = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await PhucThoApi.getAdminOmniThreads(adminToken, {
        channel: channelFilter === 'all' ? undefined : channelFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        q: searchQuery.trim() || undefined,
        limit: 40,
      });
      setThreads(res.threads || []);
      setUnreadByChannel(res.unread_by_channel || {});
      onUnreadCountChange?.(res.total_unread || 0);
    } catch {
      // keep previous threads on transient error
    } finally {
      setLoading(false);
    }
  }, [adminToken, channelFilter, statusFilter, searchQuery, onUnreadCountChange]);

  useEffect(() => {
    if (!isOpen) return;
    loadThreads();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadThreads();
      }
    }, 10000);
    return () => window.clearInterval(interval);
  }, [isOpen, loadThreads]);

  const openThread = async (thread: OmniThread) => {
    setSelectedThread(thread);
    setBannerMsg(null);
    setLoadingMsgs(true);
    try {
      const res = await PhucThoApi.getAdminOmniThreadMessages(adminToken, thread.id);
      setSelectedThread(res.thread);
      setMessages(res.messages || []);
      await loadThreads();
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể tải nội dung hội thoại.',
      });
    } finally {
      setLoadingMsgs(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !replyText.trim()) return;
    setSending(true);
    setBannerMsg(null);
    try {
      const res = await PhucThoApi.replyAdminOmniThread(
        adminToken,
        selectedThread.id,
        replyText.trim()
      );
      setReplyText('');
      setMessages((prev) => [...prev, res.message]);
      setSelectedThread(res.thread);
      setBannerMsg(
        res.message.delivery_status === 'sent'
          ? {
              type: 'ok',
              text: `Đã gửi câu trả lời về ${CHANNEL_NAMES[selectedThread.channel]}.`,
            }
          : {
              type: 'err',
              text: `Đã lưu trong hệ thống nhưng lỗi đẩy về sàn: ${res.message.error_message || 'Kiểm tra cài đặt kênh'}`,
            }
      );
      await loadThreads();
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể gửi câu trả lời.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleTogglePublicApprove = async (msg: OmniMessage) => {
    const next = msg.is_public_approved !== 1;
    try {
      const res = await PhucThoApi.approveAdminOmniMessage(adminToken, msg.id, next);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? res.message : m)));
      setBannerMsg({
        type: 'ok',
        text: next
          ? 'Đã bật hiển thị công khai bình luận này trên trang web.'
          : 'Đã ẩn bình luận này khỏi phần hiển thị công khai.',
      });
    } catch {
      setBannerMsg({ type: 'err', text: 'Không thể cập nhật trạng thái hiển thị công khai.' });
    }
  };

  const handleUpdateThreadStatus = async (status: OmniThreadStatus) => {
    if (!selectedThread) return;
    try {
      const res = await PhucThoApi.updateAdminOmniThreadStatus(
        adminToken,
        selectedThread.id,
        status
      );
      setSelectedThread(res.thread);
      await loadThreads();
    } catch {
      setBannerMsg({ type: 'err', text: 'Không thể cập nhật trạng thái hội thoại.' });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer: 480px on desktop, full width on mobile */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Hộp thư Tư vấn Đa kênh Quản trị viên"
        className="relative z-10 w-full sm:w-[480px] h-full bg-white border-l border-[#E5E2DC] shadow-2xl flex flex-col"
      >
        {/* Top Header */}
        <div className="px-4 py-3.5 bg-[#1E332B] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {selectedThread ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedThread(null);
                  setMessages([]);
                  setBannerMsg(null);
                }}
                aria-label="Quay lại danh sách hội thoại"
                className="p-1.5 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Inbox className="w-4 h-4 text-[#E6C98B] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">
                {selectedThread ? selectedThread.customer_name : 'Hộp thư Đa kênh Phúc Thọ'}
              </p>
              <p className="text-[11px] text-white/75 truncate">
                {selectedThread
                  ? `${CHANNEL_NAMES[selectedThread.channel]} · ${selectedThread.product_title || 'Tư vấn chung'}`
                  : `Quản trị: ${adminUser.full_name}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={loadThreads}
              title="Làm mới hội thoại"
              className="p-2 hover:bg-white/10 text-white/85 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateAdminSettings();
              }}
              title="Cài đặt Kết nối Đa kênh"
              className="p-2 hover:bg-white/10 text-white/85 hover:text-white cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thư đa kênh"
              className="p-2 hover:bg-white/10 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* VIEW 1: THREAD LIST + CHANNEL FILTER BAR                         */}
        {/* ================================================================ */}
        {!selectedThread ? (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Channel filter tabs */}
            <div className="px-3 py-2.5 border-b border-[#E5E2DC] bg-[#FAF7F2] space-y-2 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {CHANNEL_TABS.map((tab) => {
                  const unread =
                    tab.key === 'all'
                      ? Object.values(unreadByChannel).reduce((a, b) => a + b, 0)
                      : unreadByChannel[tab.key] || 0;
                  const active = channelFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setChannelFilter(tab.key)}
                      className={`px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#2D4A3E] text-white'
                          : 'bg-white border border-[#E5E2DC] text-[#57534E] hover:border-[#2D4A3E]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {unread > 0 && (
                        <span
                          className={`text-[10px] font-bold tabular-nums px-1 ${
                            active ? 'bg-[#B8863B] text-white' : 'bg-[#DC2626] text-white'
                          }`}
                        >
                          {unread}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên khách, SKU, nội dung..."
                    className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as OmniThreadStatus | 'all')}
                  aria-label="Lọc trạng thái hội thoại"
                  className="h-8 px-2 text-xs bg-white border border-[#D8D3C8] text-[#2C2A26]"
                >
                  <option value="all">Tất cả</option>
                  <option value="open">Chưa xử lý</option>
                  <option value="replied">Đã trả lời</option>
                  <option value="resolved">Hoàn tất</option>
                </select>
              </div>
            </div>

            {/* Thread List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#F0ECE4]">
              {threads.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#2C2A26]">
                    Chưa có hội thoại nào phù hợp bộ lọc
                  </p>
                  <p className="text-xs text-[#78716C] leading-relaxed">
                    Bạn có thể mở <strong>Cài đặt Kết nối Đa kênh</strong> trong Backend và bấm{' '}
                    <strong>Test Webhook</strong> để kiểm tra luồng Shopee, Facebook, Zalo OA ngay.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateAdminSettings();
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D4A3E] text-white text-xs font-bold cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Mở Cài đặt Kết nối Đa kênh</span>
                  </button>
                </div>
              ) : (
                threads.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openThread(t)}
                    className="w-full text-left p-3.5 hover:bg-[#FAF7F2] transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#2C2A26] truncate">{t.customer_name}</span>
                      <span className="text-[11px] text-[#78716C] tabular-nums shrink-0">
                        {formatRel(t.last_message_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#57534E]">
                      <span className="truncate">
                        <strong className="text-[#2D4A3E]">{CHANNEL_NAMES[t.channel]}</strong>
                        {t.product_sku ? ` · ${t.product_sku}` : ''}
                        {t.product_title ? ` · ${t.product_title}` : ''}
                      </span>
                      {t.unread_count > 0 ? (
                        <span className="px-1.5 py-0.5 bg-[#DC2626] text-white text-[10px] font-bold tabular-nums shrink-0">
                          {t.unread_count} mới
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#78716C] shrink-0">
                          {t.status === 'resolved'
                            ? 'Hoàn tất'
                            : t.status === 'replied'
                              ? 'Đã trả lời'
                              : 'Mở'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                      {t.last_message_preview}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          /* ============================================================== */
          /* VIEW 2: 2-WAY CONVERSATION & QUICK REPLY COMPOSER              */
          /* ============================================================== */
          <div className="flex-1 flex flex-col min-h-0">
            {/* Thread Context Bar */}
            <div className="px-4 py-2.5 bg-[#FAF7F2] border-b border-[#E5E2DC] flex items-center justify-between gap-2 text-xs shrink-0">
              <span className="text-[#57534E] truncate">
                {selectedThread.product_sku ? `SKU: ${selectedThread.product_sku} · ` : ''}
                Trạng thái:{' '}
                <strong className="text-[#2D4A3E]">
                  {selectedThread.status === 'open'
                    ? 'Chờ trả lời'
                    : selectedThread.status === 'replied'
                      ? 'Đã trả lời'
                      : 'Hoàn tất'}
                </strong>
              </span>
              {selectedThread.status !== 'resolved' ? (
                <button
                  type="button"
                  onClick={() => handleUpdateThreadStatus('resolved')}
                  className="px-2.5 py-1 border border-[#2D4A3E] text-[#2D4A3E] hover:bg-[#2D4A3E] hover:text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Đánh dấu Hoàn tất
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleUpdateThreadStatus('open')}
                  className="px-2.5 py-1 border border-[#D8D3C8] text-[#57534E] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Mở lại
                </button>
              )}
            </div>

            {bannerMsg && (
              <div
                className={`mx-3 mt-2.5 px-3 py-2 text-xs border flex items-start gap-2 shrink-0 ${
                  bannerMsg.type === 'ok'
                    ? 'bg-[#EAF3EE] border-[#2D4A3E]/30 text-[#1E332B]'
                    : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                }`}
              >
                {bannerMsg.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2D4A3E] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
                )}
                <span>{bannerMsg.text}</span>
              </div>
            )}

            {/* Messages Timeline */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMsgs ? (
                <p className="text-center text-xs text-[#78716C] py-6">Đang tải lịch sử...</p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 border space-y-1.5 ${
                      m.direction === 'out'
                        ? 'bg-[#EAF3EE]/70 border-[#2D4A3E]/25 ml-6'
                        : 'bg-[#FAF7F2] border-[#E5E2DC] mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#57534E]">
                      <span className="font-bold text-[#2C2A26] truncate">{m.sender_name}</span>
                      <span className="tabular-nums shrink-0">{formatRel(m.created_at)}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#2C2A26] leading-relaxed whitespace-pre-line">
                      {m.body}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-black/5 text-[11px]">
                      {m.direction === 'out' ? (
                        <span
                          className={
                            m.delivery_status === 'sent'
                              ? 'text-[#2D4A3E] font-medium'
                              : 'text-[#991B1B] font-medium'
                          }
                        >
                          {m.delivery_status === 'sent'
                            ? `Đã gửi về ${CHANNEL_NAMES[selectedThread.channel]}`
                            : `Lỗi gửi — ${m.error_message || 'thử lại'}`}
                        </span>
                      ) : (
                        <span className="text-[#78716C]">Khách hỏi</span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleTogglePublicApprove(m)}
                        className="inline-flex items-center gap-1 font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
                      >
                        {m.is_public_approved === 1 ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Hiện công khai trên web</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-[#78716C]" />
                            <span className="text-[#78716C]">Ẩn công khai</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Quick Replies + 2-Way Reply Form */}
            <form
              onSubmit={handleSendReply}
              className="p-3.5 border-t border-[#E5E2DC] bg-[#FAF7F2] space-y-2.5 shrink-0"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {OMNI_QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr.id}
                    type="button"
                    onClick={() => setReplyText(qr.text)}
                    className="px-2.5 py-1 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] text-[11px] font-medium text-[#2C2A26] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qr.label}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Trả lời khách qua ${CHANNEL_NAMES[selectedThread.channel]}...`}
                  className="flex-1 p-2.5 text-sm bg-white border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E] resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="h-11 px-4 bg-[#2D4A3E] hover:bg-[#1E332B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? '...' : 'Gửi'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
};
