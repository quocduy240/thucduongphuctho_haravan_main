import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Eye,
  EyeOff,
  Store,
  Inbox,
} from 'lucide-react';
import type {
  AdminUser,
  OmniMessage,
  OmniPublicCommentItem,
  OmniThread,
  OmniThreadChannel,
} from '../types/commerce';
import { PhucThoApi } from '../services/api';

interface OmniCommentsSectionProps {
  productId?: number | string | null;
  productSku?: string | null;
  productTitle?: string | null;
  adminToken: string | null;
  adminUser: AdminUser | null;
  onOpenAdminDrawer?: (initialChannel?: OmniThreadChannel | 'all') => void;
}

const CHANNEL_LABELS: Record<OmniThreadChannel, string> = {
  web: 'Website',
  zalo_oa: 'Zalo OA',
  facebook: 'Facebook',
  shopee: 'Shopee',
  lazada: 'Lazada',
  tiktok: 'TikTok Shop',
};

const formatRelativeTime = (iso: string) => {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
};

export const OmniCommentsSection: React.FC<OmniCommentsSectionProps> = ({
  productId = null,
  productSku = null,
  productTitle = null,
  adminToken,
  adminUser,
  onOpenAdminDrawer,
}) => {
  const isAdmin = Boolean(adminToken && adminUser);
  const [activeTab, setActiveTab] = useState<'web' | 'platforms'>('web');

  // Public Q&A state
  const [publicComments, setPublicComments] = useState<OmniPublicCommentItem[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [questionBody, setQuestionBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Admin inline web reply state
  const [inlineReplyThreadId, setInlineReplyThreadId] = useState<string | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState('');
  const [inlineReplySending, setInlineReplySending] = useState(false);

  // Admin multi-platform comments tab state
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [platformThreads, setPlatformThreads] = useState<OmniThread[]>([]);
  const [platformLoading, setPlatformLoading] = useState(false);
  const [expandedThreadId, setExpandedThreadId] = useState<string | null>(null);
  const [expandedMessages, setExpandedMessages] = useState<OmniMessage[]>([]);
  const [platformReplyText, setPlatformReplyText] = useState('');
  const [platformReplySending, setPlatformReplySending] = useState(false);
  const [platformFeedback, setPlatformFeedback] = useState<string | null>(null);

  const loadPublicComments = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const res = await PhucThoApi.getOmniPublicComments(productId);
      setPublicComments(res.comments || []);
    } finally {
      setLoadingPublic(false);
    }
  }, [productId]);

  const loadPlatformThreads = useCallback(async () => {
    if (!adminToken) return;
    setPlatformLoading(true);
    try {
      const res = await PhucThoApi.getAdminOmniThreads(adminToken, {
        channel: platformFilter === 'all' ? undefined : platformFilter,
        limit: 25,
      });
      const nonWeb = (res.threads || []).filter((t) =>
        platformFilter === 'all' ? t.channel !== 'web' : true
      );
      setPlatformThreads(nonWeb);
    } catch {
      setPlatformThreads([]);
    } finally {
      setPlatformLoading(false);
    }
  }, [adminToken, platformFilter]);

  useEffect(() => {
    loadPublicComments();
  }, [loadPublicComments]);

  useEffect(() => {
    if (isAdmin && activeTab === 'platforms') {
      loadPlatformThreads();
    }
  }, [isAdmin, activeTab, loadPlatformThreads]);

  const handlePublicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitNotice(null);
    setSubmitting(true);
    try {
      await PhucThoApi.submitOmniPublicComment({
        customer_name: customerName.trim(),
        phone: customerPhone.trim() || undefined,
        body: questionBody.trim(),
        product_id: productId ?? null,
        product_sku: productSku ?? null,
        product_title: productTitle ?? null,
      });
      setCustomerName('');
      setCustomerPhone('');
      setQuestionBody('');
      setSubmitNotice({
        type: 'ok',
        text: 'Đã gửi câu hỏi thành công! Thực Dưỡng Phúc Thọ sẽ phản hồi ngay tại đây.',
      });
      await loadPublicComments();
    } catch (err) {
      setSubmitNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể gửi câu hỏi lúc này.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlineWebReply = async (threadId: string) => {
    if (!adminToken || !inlineReplyText.trim()) return;
    setInlineReplySending(true);
    try {
      await PhucThoApi.replyAdminOmniThread(adminToken, threadId, inlineReplyText.trim());
      setInlineReplyText('');
      setInlineReplyThreadId(null);
      await loadPublicComments();
    } finally {
      setInlineReplySending(false);
    }
  };

  const handleExpandPlatformThread = async (threadId: string) => {
    if (!adminToken) return;
    if (expandedThreadId === threadId) {
      setExpandedThreadId(null);
      setExpandedMessages([]);
      return;
    }
    setExpandedThreadId(threadId);
    setPlatformFeedback(null);
    try {
      const res = await PhucThoApi.getAdminOmniThreadMessages(adminToken, threadId);
      setExpandedMessages(res.messages || []);
    } catch {
      setExpandedMessages([]);
    }
  };

  const handleSendPlatformReply = async (threadId: string) => {
    if (!adminToken || !platformReplyText.trim()) return;
    setPlatformReplySending(true);
    setPlatformFeedback(null);
    try {
      const res = await PhucThoApi.replyAdminOmniThread(
        adminToken,
        threadId,
        platformReplyText.trim()
      );
      setPlatformReplyText('');
      setExpandedMessages((prev) => [...prev, res.message]);
      setPlatformFeedback(
        res.message.delivery_status === 'sent'
          ? 'Đã lưu câu trả lời và đồng bộ ngược về sàn.'
          : `Đã lưu nội bộ nhưng chưa đẩy được về sàn: ${res.message.error_message || 'Kiểm tra token kết nối'}`
      );
      await loadPlatformThreads();
    } catch (err) {
      setPlatformFeedback(err instanceof Error ? err.message : 'Lỗi gửi câu trả lời.');
    } finally {
      setPlatformReplySending(false);
    }
  };

  const handleToggleApprove = async (msg: OmniMessage) => {
    if (!adminToken) return;
    const next = msg.is_public_approved !== 1;
    try {
      const res = await PhucThoApi.approveAdminOmniMessage(adminToken, msg.id, next);
      setExpandedMessages((prev) => prev.map((m) => (m.id === msg.id ? res.message : m)));
      await loadPublicComments();
    } catch {
      // ignore error silently
    }
  };

  return (
    <section
      aria-label="Hỏi đáp và bình luận tư vấn thực dưỡng"
      className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 pb-6"
    >
      <div className="bg-white border border-[var(--border-subtle)] p-5 sm:p-7 space-y-6">
        {/* Header + Conditional Admin Multi-Platform Tab */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--color-accent)]">
              Tư vấn trực tiếp cùng Thực Dưỡng Phúc Thọ
            </p>
            <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--color-primary)]">
              {productTitle ? `Hỏi Đáp Về ${productTitle}` : 'Bình Luận & Hỏi Đáp Thực Dưỡng'}
            </h2>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('web')}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'web'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  Bình luận trên Web ({publicComments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('platforms')}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    activeTab === 'platforms'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Bình luận từ các sàn (Shopee / Lazada / TikTok / FB / Zalo)</span>
                </button>
              </div>

              {onOpenAdminDrawer && (
                <button
                  type="button"
                  onClick={() => onOpenAdminDrawer('all')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Inbox className="w-3.5 h-3.5" />
                  <span>Mở Ngăn kéo Đa kênh</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ================================================================ */}
        {/* TAB 1: PUBLIC WEB COMMENTS & Q&A                                 */}
        {/* ================================================================ */}
        {activeTab === 'web' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 Cols: Customer Question Form */}
            <form
              onSubmit={handlePublicSubmit}
              className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3.5 text-sm"
            >
              <div className="space-y-1">
                <h3 className="font-semibold text-[var(--color-primary)] text-base">
                  Đặt câu hỏi cho chuyên viên Phúc Thọ
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Hỏi về cách nấu gạo lứt, phối món theo thể trạng hoặc hạn sử dụng. Số điện thoại
                  chỉ dùng để hỗ trợ khi cần và không hiển thị công khai.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="VD: Chị Lan Anh"
                  className="w-full h-10 px-3 bg-white border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                  Số điện thoại / Zalo (tùy chọn — bảo mật)
                </label>
                <input
                  type="tel"
                  maxLength={20}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Không bắt buộc, không hiển thị công khai"
                  className="w-full h-10 px-3 bg-white border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                  Nội dung câu hỏi / bình luận *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={4}
                  maxLength={1500}
                  value={questionBody}
                  onChange={(e) => setQuestionBody(e.target.value)}
                  placeholder="Nhập câu hỏi của bạn về sản phẩm, cách dùng hoặc thực đơn thực dưỡng..."
                  className="w-full p-3 bg-white border border-[var(--border-subtle)] text-sm focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              {submitNotice && (
                <div
                  className={`p-3 text-xs font-medium border flex items-start gap-2 ${
                    submitNotice.type === 'ok'
                      ? 'bg-[#EAF3EE] border-[#2D4A3E]/30 text-[#1E332B]'
                      : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                  }`}
                >
                  {submitNotice.type === 'ok' && (
                    <CheckCircle2 className="w-4 h-4 text-[#2D4A3E] shrink-0 mt-0.5" />
                  )}
                  <span>{submitNotice.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] disabled:opacity-50 text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Đang gửi câu hỏi...' : 'Gửi bình luận & câu hỏi'}</span>
              </button>
            </form>

            {/* Right 7 Cols: Public Q&A Thread List */}
            <div className="lg:col-span-7 space-y-4">
              {loadingPublic ? (
                <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                  Đang tải danh sách hỏi đáp...
                </div>
              ) : publicComments.length === 0 ? (
                <div className="py-10 px-4 text-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
                  <MessageSquare className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
                  <p className="text-sm font-semibold text-[var(--text-main)]">
                    Chưa có câu hỏi nào ở mục này
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Hãy là người đầu tiên đặt câu hỏi — Thực Dưỡng Phúc Thọ phản hồi nhanh trong giờ
                    làm việc.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)]">
                  {publicComments.map((item) => (
                    <article key={item.thread_id} className="p-4 sm:p-5 space-y-3 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--text-main)] text-sm">
                            {item.customer_name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(item.created_at)}</span>
                          {item.channel !== 'web' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[var(--color-primary)] font-medium">
                                Đánh giá từ {CHANNEL_LABELS[item.channel]}
                              </span>
                            </>
                          )}
                        </div>
                        {item.product_title && !productId && (
                          <span className="text-[11px] text-[var(--color-accent)] font-medium">
                            {item.product_title}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        {item.messages.map((msg) =>
                          msg.direction === 'in' ? (
                            <p
                              key={msg.id}
                              className="text-sm text-[var(--text-main)] leading-relaxed whitespace-pre-line"
                            >
                              {msg.body}
                            </p>
                          ) : (
                            <div
                              key={msg.id}
                              className="ml-3 sm:ml-6 p-3.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1"
                            >
                              <div className="flex items-center gap-2 text-xs">
                                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                                <span className="font-bold text-[var(--color-primary)]">
                                  Thực Dưỡng Phúc Thọ · Quản trị viên
                                </span>
                                <span aria-hidden="true" className="text-[var(--text-muted)]">
                                  ·
                                </span>
                                <span className="text-[var(--text-muted)]">
                                  {formatRelativeTime(msg.created_at)}
                                </span>
                              </div>
                              <p className="text-sm text-[var(--text-main)] leading-relaxed whitespace-pre-line">
                                {msg.body}
                              </p>
                            </div>
                          )
                        )}
                      </div>

                      {/* Admin inline reply action directly on storefront */}
                      {isAdmin && (
                        <div className="pt-1">
                          {inlineReplyThreadId === item.thread_id ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={inlineReplyText}
                                onChange={(e) => setInlineReplyText(e.target.value)}
                                placeholder="Nhập câu trả lời của Thực Dưỡng Phúc Thọ..."
                                className="flex-1 h-9 px-3 text-xs border border-[var(--border-subtle)] bg-white focus:outline-none focus:border-[var(--color-primary)]"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={inlineReplySending || !inlineReplyText.trim()}
                                  onClick={() => handleInlineWebReply(item.thread_id)}
                                  className="h-9 px-3 bg-[var(--color-primary)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  {inlineReplySending ? 'Đang gửi...' : 'Gửi trả lời'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInlineReplyThreadId(null);
                                    setInlineReplyText('');
                                  }}
                                  className="h-9 px-2.5 border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setInlineReplyThreadId(item.thread_id);
                                setInlineReplyText('');
                              }}
                              className="text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                            >
                              Trả lời với tư cách Quản trị viên
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2 (ADMIN ONLY): MULTI-PLATFORM COMMENTS (SHOPEE/LAZADA/...)  */}
        {/* ================================================================ */}
        {isAdmin && activeTab === 'platforms' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'all', label: 'Tất cả sàn' },
                    { key: 'shopee', label: 'Shopee' },
                    { key: 'lazada', label: 'Lazada' },
                    { key: 'tiktok', label: 'TikTok Shop' },
                    { key: 'facebook', label: 'Facebook' },
                    { key: 'zalo_oa', label: 'Zalo OA' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPlatformFilter(item.key)}
                    className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      platformFilter === item.key
                        ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                        : 'bg-white text-[var(--text-muted)] border-[var(--border-subtle)] hover:border-[var(--color-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadPlatformThreads}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới bình luận sàn</span>
              </button>
            </div>

            {platformLoading ? (
              <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                Đang tải bình luận từ Shopee, Lazada, TikTok, Facebook, Zalo OA...
              </div>
            ) : platformThreads.length === 0 ? (
              <div className="py-10 px-4 text-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
                <p className="text-sm font-semibold text-[var(--text-main)]">
                  Chưa có bình luận hay tin nhắn nào từ các sàn
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Vào mục <strong>Kết nối Đa kênh</strong> trong Backend và bấm{' '}
                  <strong>Test Webhook</strong> để xem thử luồng bình luận đổ về ngay tại đây.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)]">
                {platformThreads.map((t) => {
                  const isOpen = expandedThreadId === t.id;
                  return (
                    <div key={t.id} className="p-4 bg-white space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="font-bold text-[var(--color-primary)]">
                              {CHANNEL_LABELS[t.channel]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--text-main)]">
                              {t.customer_name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeTime(t.last_message_at)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--color-accent)]">
                              {t.status === 'open'
                                ? 'Chờ trả lời'
                                : t.status === 'replied'
                                  ? 'Đã trả lời'
                                  : 'Hoàn tất'}
                            </span>
                          </div>
                          {t.product_title && (
                            <p className="text-xs text-[var(--text-muted)]">
                              Sản phẩm: <strong className="text-[var(--text-main)]">{t.product_title}</strong>
                              {t.product_sku ? ` (${t.product_sku})` : ''}
                            </p>
                          )}
                          <p className="text-sm text-[var(--text-main)] line-clamp-2">
                            {t.last_message_preview}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleExpandPlatformThread(t.id)}
                          className="px-3.5 py-2 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isOpen ? 'Thu gọn' : 'Xem & Trả lời 2 chiều'}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {expandedMessages.map((m) => (
                              <div
                                key={m.id}
                                className={`p-3 text-xs border space-y-1.5 ${
                                  m.direction === 'out'
                                    ? 'bg-[#EAF3EE]/60 border-[#2D4A3E]/25 ml-6'
                                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                                  <span className="font-bold text-[var(--text-main)]">
                                    {m.sender_name} · {formatRelativeTime(m.created_at)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleApprove(m)}
                                    className="inline-flex items-center gap-1 font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                                  >
                                    {m.is_public_approved === 1 ? (
                                      <>
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Đang hiện công khai trên web</span>
                                      </>
                                    ) : (
                                      <>
                                        <EyeOff className="w-3.5 h-3.5" />
                                        <span>Duyệt hiện công khai</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <p className="text-sm text-[var(--text-main)] whitespace-pre-line">
                                  {m.body}
                                </p>
                                {m.direction === 'out' && (
                                  <p
                                    className={`text-[11px] font-medium ${
                                      m.delivery_status === 'sent'
                                        ? 'text-[#2D4A3E]'
                                        : 'text-[#991B1B]'
                                    }`}
                                  >
                                    {m.delivery_status === 'sent'
                                      ? `Đã gửi về ${CHANNEL_LABELS[t.channel]}`
                                      : `Lỗi gửi về sàn: ${m.error_message || 'Kiểm tra kết nối'}`}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>

                          {platformFeedback && (
                            <p className="text-xs font-medium text-[var(--color-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2">
                              {platformFeedback}
                            </p>
                          )}

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={platformReplyText}
                              onChange={(e) => setPlatformReplyText(e.target.value)}
                              placeholder={`Nhập câu trả lời đẩy ngược về ${CHANNEL_LABELS[t.channel]}...`}
                              className="flex-1 h-10 px-3 text-sm border border-[var(--border-subtle)] bg-white focus:outline-none focus:border-[var(--color-primary)]"
                            />
                            <button
                              type="button"
                              disabled={platformReplySending || !platformReplyText.trim()}
                              onClick={() => handleSendPlatformReply(t.id)}
                              className="h-10 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] disabled:opacity-50 text-white text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{platformReplySending ? 'Đang gửi...' : 'Gửi 2 chiều'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
