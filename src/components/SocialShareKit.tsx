import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Share2,
  Copy,
  Check,
  Image as ImageIcon,
  Download,
  Link2,
  X,
  RotateCcw,
  Smartphone,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  type SharePayload,
  buildCanonicalShareUrl,
  buildSocialShareUrls,
  copyImageOnlyToClipboard,
  copyRichShareBundle,
  copyTextToClipboard,
  downloadShareImage,
  formatPhucThoShareCaption,
  isNativeShareSupported,
  resolveBrowserImageUrl,
  triggerNativeShare,
} from '../utils/socialShare';

type FeedbackTone = 'success' | 'info';

interface ShareFeedback {
  message: string;
  tone: FeedbackTone;
}

const CONTENT_TYPE_LABEL: Record<SharePayload['type'], string> = {
  article: 'Bài viết Cẩm Nang Thực Dưỡng',
  product: 'Sản phẩm Thực Dưỡng Phúc Thọ',
  book: 'Sách PDF Miễn Phí · Thư Viện Phúc Thọ',
};

const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13c-.3-.04-1.3-.13-2.47-.13-2.45 0-4.12 1.49-4.12 4.24V9.6H7.44v3.2h2.76V21h3.3z" />
  </svg>
);

const ZaloIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor" />
    <path
      d="M7.2 8.2h4.9L7.4 15h4.9"
      stroke="#FFFFFF"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="15.8" cy="13.2" r="1.8" stroke="#FFFFFF" strokeWidth="1.6" />
  </svg>
);

const MessengerIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12 2.25c-5.38 0-9.75 4.05-9.75 9.05 0 2.85 1.42 5.39 3.64 7.05V21.75l3.27-1.8c.87.24 1.8.37 2.84.37 5.38 0 9.75-4.05 9.75-9.02S17.38 2.25 12 2.25zm.98 12.17-2.48-2.64-4.85 2.64 5.34-5.67 2.55 2.64 4.78-2.64-5.34 5.67z" />
  </svg>
);

const ThreadsIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" aria-hidden="true" className={className}>
    <path
      d="M16.6 10.6c-.2-2.7-1.8-4.2-4.4-4.2-2.2 0-3.8 1-4.5 2.6M15.8 12.3c-.9-.4-2.1-.6-3.3-.5-2 .1-3.3 1-3.3 2.4 0 1.3 1.1 2.2 2.7 2.2 2.1 0 3.7-1.2 3.9-4.1z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16.2 12.4c1.2.6 1.8 1.6 1.8 2.9 0 2.9-2.4 5.2-6 5.2-4.3 0-7.5-3.1-7.5-8.5S7.7 3.5 12 3.5c4.5 0 7.5 2.9 7.5 7.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const TelegramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M21.2 4.6 3.5 11.4c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 10.5-6.6c.5-.3.9-.1.6.2l-8.5 7.7-.3 4.6c.5 0 .7-.2 1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3-14.2c.3-1.3-.5-1.9-1.6-1.4z" />
  </svg>
);

const XIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload: SharePayload;
}

export const SocialShareModal: React.FC<SocialShareModalProps> = ({
  isOpen,
  onClose,
  payload,
}) => {
  const defaultCaption = useMemo(() => formatPhucThoShareCaption(payload), [payload]);
  const [caption, setCaption] = useState(defaultCaption);
  const [feedback, setFeedback] = useState<ShareFeedback | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [imagePreviewError, setImagePreviewError] = useState(false);

  const canonicalUrl = useMemo(
    () => buildCanonicalShareUrl(payload.canonicalPath),
    [payload.canonicalPath],
  );
  const shareUrls = useMemo(
    () => buildSocialShareUrls(payload, caption),
    [payload, caption],
  );
  const previewImageSrc = useMemo(
    () => resolveBrowserImageUrl(payload.imageUrl),
    [payload.imageUrl],
  );
  const nativeShareAvailable = useMemo(() => isNativeShareSupported(), []);

  useEffect(() => {
    setCaption(defaultCaption);
    setImagePreviewError(false);
    setFeedback(null);
  }, [defaultCaption, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const showFeedback = useCallback((message: string, tone: FeedbackTone = 'success') => {
    setFeedback({ message, tone });
  }, []);

  const handleCopyRichBundle = useCallback(async () => {
    setBusyAction('bundle');
    try {
      const result = await copyRichShareBundle(payload, caption);
      if (result.mode === 'image+text') {
        showFeedback(
          'Đã sao chép ảnh + tóm tắt chuẩn Thực Dưỡng Phúc Thọ! Bạn chỉ cần bấm Dán (Ctrl+V / giữ để dán) lên Facebook hoặc Zalo.',
          'success',
        );
      } else if (result.textCopied) {
        showFeedback(
          payload.imageUrl
            ? 'Đã sao chép trọn nội dung tóm tắt + đường link! Bạn có thể dán ngay lên trang cá nhân (bấm "Tải ảnh về máy" nếu muốn đính kèm thêm ảnh bìa).'
            : 'Đã sao chép nội dung tóm tắt + đường link chuẩn Thực Dưỡng Phúc Thọ!',
          'success',
        );
      } else {
        showFeedback(
          'Trình duyệt chưa cấp quyền sao chép tự động. Bạn vui lòng bôi đen nội dung trong khung và bấm Ctrl+C.',
          'info',
        );
      }
    } finally {
      setBusyAction(null);
    }
  }, [payload, caption, showFeedback]);

  const handleCopyImageOnly = useCallback(async () => {
    if (!payload.imageUrl) return;
    setBusyAction('image');
    try {
      const copied = await copyImageOnlyToClipboard(payload.imageUrl);
      if (copied) {
        showFeedback(
          'Đã sao chép ảnh bìa vào bộ nhớ tạm! Hãy dán (Ctrl+V) trực tiếp vào bài đăng Facebook, Zalo hoặc Messenger.',
          'success',
        );
      } else {
        const downloaded = await downloadShareImage(payload.imageUrl, payload.title);
        if (downloaded) {
          showFeedback(
            'Đã tải ảnh bìa về máy để bạn đính kèm nhanh vào bài chia sẻ.',
            'info',
          );
        } else {
          showFeedback(
            'Ảnh từ nguồn ngoài không cho phép sao chép trực tiếp trên trình duyệt này — hãy bấm chuột phải vào ảnh để lưu hoặc dùng nút Mở ảnh.',
            'info',
          );
        }
      }
    } finally {
      setBusyAction(null);
    }
  }, [payload.imageUrl, payload.title, showFeedback]);

  const handleDownloadImage = useCallback(async () => {
    if (!payload.imageUrl) return;
    setBusyAction('download-image');
    try {
      const downloaded = await downloadShareImage(payload.imageUrl, payload.title);
      if (downloaded) {
        showFeedback('Đã tải ảnh bìa về máy của bạn.', 'success');
      } else {
        showFeedback(
          'Ảnh từ nguồn ngoài được bảo vệ bởi trình duyệt — bạn có thể bấm nút "Mở ảnh gốc" bên dưới để lưu về máy.',
          'info',
        );
      }
    } finally {
      setBusyAction(null);
    }
  }, [payload.imageUrl, payload.title, showFeedback]);

  const handleCopyLinkOnly = useCallback(async () => {
    setBusyAction('link');
    try {
      const copied = await copyTextToClipboard(canonicalUrl);
      showFeedback(
        copied
          ? `Đã sao chép đường link: ${canonicalUrl}`
          : 'Không thể tự động sao chép đường link trên trình duyệt này.',
        copied ? 'success' : 'info',
      );
    } finally {
      setBusyAction(null);
    }
  }, [canonicalUrl, showFeedback]);

  const handlePlatformClick = useCallback(
    (platformName: string) => {
      void copyRichShareBundle(payload, caption).then((res) => {
        if (res.mode === 'image+text') {
          showFeedback(
            `Đã tự động sao chép ảnh + tóm tắt bài viết cho ${platformName}. Chỉ cần dán (Ctrl+V) lên dòng thời gian!`,
            'success',
          );
        } else if (res.textCopied) {
          showFeedback(
            `Đã tự động sao chép tóm tắt + link cho ${platformName}. Chỉ cần dán (Ctrl+V) vào ô đăng bài!`,
            'success',
          );
        }
      });
    },
    [payload, caption, showFeedback],
  );

  const handleNativeShare = useCallback(async () => {
    setBusyAction('native');
    try {
      const outcome = await triggerNativeShare(payload, caption);
      if (outcome === 'shared') {
        showFeedback('Đã mở bảng chia sẻ nhanh của thiết bị.', 'success');
      } else if (outcome === 'unsupported') {
        await handleCopyRichBundle();
      }
    } finally {
      setBusyAction(null);
    }
  }, [payload, caption, showFeedback, handleCopyRichBundle]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-black/65 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phuctho-share-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E7E2D9] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E7E2D9] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2D4A3E]">
              {CONTENT_TYPE_LABEL[payload.type]}
            </p>
            <h2
              id="phuctho-share-modal-title"
              className="mt-0.5 font-serif-display text-lg sm:text-xl font-semibold text-[#1C1917] leading-snug line-clamp-2"
            >
              Chia sẻ nhanh giá trị Thực Dưỡng Phúc Thọ
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chia sẻ"
            className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4DA]/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Status Feedback Toast */}
          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed border flex items-start gap-2 ${
                feedback.tone === 'success'
                  ? 'bg-[#F2F7F4] border-[#C8DCD0] text-[#1E3A2F]'
                  : 'bg-[#FBF8F1] border-[#E5D8BF] text-[#6B4F1D]'
              }`}
            >
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Visual Preview Card (Full Uncropped Cover / Product / Article Image + Link) */}
          <div className="bg-[#FAF8F4] border border-[#E7E2D9] p-3.5 flex flex-col sm:flex-row gap-4 items-start">
            {previewImageSrc && !imagePreviewError && (
              <div className="w-full sm:w-32 aspect-[4/3] sm:aspect-[3/4] shrink-0 bg-[#EFEAE1] border border-[#E3DDD2] p-1.5 flex items-center justify-center overflow-hidden">
                <img
                  src={previewImageSrc}
                  alt={payload.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImagePreviewError(true)}
                  className="max-h-full max-w-full w-auto h-auto object-contain block bg-white shadow-xs"
                />
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-2.5">
              <div>
                <h3 className="font-serif-display text-base font-semibold text-[#1C1917] leading-snug">
                  {payload.title}
                </h3>
                <p className="mt-1 text-xs text-[#2D4A3E] font-mono break-all">
                  {canonicalUrl}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyLinkOnly}
                  disabled={busyAction === 'link'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#292524] border border-[#D8D2C8] hover:border-[#2D4A3E] hover:text-[#2D4A3E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  Copy Link
                </button>

                {previewImageSrc && !imagePreviewError && (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyImageOnly}
                      disabled={busyAction === 'image'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#292524] border border-[#D8D2C8] hover:border-[#2D4A3E] hover:text-[#2D4A3E] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      {busyAction === 'image' ? 'Đang sao chép ảnh...' : 'Copy Ảnh Bìa'}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadImage}
                      disabled={busyAction === 'download-image'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#57534E] border border-[#D8D2C8] hover:border-[#2D4A3E] hover:text-[#2D4A3E] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      Tải ảnh
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Editable Timeline Caption Composer */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="phuctho-share-caption"
                className="text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[#2D4A3E]" />
                Nội dung tóm tắt chuẩn Thực Dưỡng Phúc Thọ (có thể chỉnh sửa nhanh)
              </label>

              {caption !== defaultCaption && (
                <button
                  type="button"
                  onClick={() => setCaption(defaultCaption)}
                  className="text-[11px] font-medium text-[#57534E] hover:text-[#2D4A3E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  Khôi phục mẫu chuẩn
                </button>
              )}
            </div>

            <textarea
              id="phuctho-share-caption"
              rows={7}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full p-3 text-xs sm:text-[13px] leading-relaxed text-[#1C1917] bg-[#FDFCFA] border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E] resize-y"
            />

            {/* Primary 1-Tap Copy Image + Caption CTA */}
            <div className="mt-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyRichBundle}
                disabled={busyAction === 'bundle'}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2D4A3E] text-white hover:bg-[#1E352B] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                {busyAction === 'bundle'
                  ? 'Đang sao chép ảnh & nội dung...'
                  : 'Copy Ảnh + Nội dung tóm tắt (1 chạm)'}
              </button>

              {nativeShareAvailable && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={busyAction === 'native'}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white text-[#2D4A3E] border border-[#2D4A3E] hover:bg-[#F3F6F4] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  Chia sẻ qua ứng dụng ĐT
                </button>
              )}
            </div>
          </div>

          {/* Vietnam Popular Social Media 1-Tap Launchers (Real <a> tags — never window.open) */}
          <div className="pt-2 border-t border-[#EFEAE2]">
            <p className="text-xs font-semibold text-[#1C1917] mb-1">
              Đăng nhanh lên mạng xã hội phổ biến tại Việt Nam
            </p>
            <p className="text-[11px] text-[#78716C] mb-3">
              Khi bấm chọn bất kỳ mạng xã hội nào, hệ thống sẽ tự động sao chép sẵn tóm tắt + đường link để bạn chỉ việc dán lên dòng thời gian.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <a
                href={shareUrls.facebook}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handlePlatformClick('Facebook')}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#1877F2] text-white hover:bg-[#1465D1] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <FacebookIcon className="w-4 h-4 shrink-0" />
                Facebook
              </a>

              <a
                href={shareUrls.zalo}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (nativeShareAvailable) {
                    e.preventDefault();
                    void handleNativeShare();
                  } else {
                    handlePlatformClick('Zalo');
                  }
                }}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#0068FF] text-white hover:bg-[#0055D4] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ZaloIcon className="w-4 h-4 shrink-0" />
                Zalo
              </a>

              <a
                href={shareUrls.messenger}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (nativeShareAvailable) {
                    e.preventDefault();
                    void handleNativeShare();
                  } else {
                    handlePlatformClick('Messenger');
                  }
                }}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#0084FF] text-white hover:bg-[#006FE0] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <MessengerIcon className="w-4 h-4 shrink-0" />
                Messenger
              </a>

              <a
                href={shareUrls.threads}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handlePlatformClick('Threads')}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#1C1917] text-white hover:bg-[#000000] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ThreadsIcon className="w-4 h-4 shrink-0" />
                Threads
              </a>

              <a
                href={shareUrls.telegram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handlePlatformClick('Telegram')}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#229ED9] text-white hover:bg-[#1B8BC0] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <TelegramIcon className="w-4 h-4 shrink-0" />
                Telegram
              </a>

              <a
                href={shareUrls.x}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handlePlatformClick('X')}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-[#292524] text-white hover:bg-[#1C1917] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <XIcon className="w-3.5 h-3.5 shrink-0" />
                X / Twitter
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

interface SocialShareTriggerProps {
  payload: SharePayload;
  variant?: 'icon' | 'button' | 'subtle';
  label?: string;
  className?: string;
}

/**
 * Compact 1-tap share trigger button that opens the rich Thực Dưỡng Phúc Thọ share modal.
 * Safe to place inside clickable product, article, or book cards (stops propagation cleanly).
 */
export const SocialShareTrigger: React.FC<SocialShareTriggerProps> = ({
  payload,
  variant = 'button',
  label = 'Chia sẻ',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(true);
  }, []);

  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={handleOpen}
          aria-label={`Chia sẻ ${payload.title}`}
          title="Chia sẻ 1 chạm (kèm ảnh & tóm tắt chuẩn Phúc Thọ)"
          className={`inline-flex items-center justify-center w-9 h-9 bg-white/95 text-[#2D4A3E] border border-[#DFD9CE] hover:bg-[#2D4A3E] hover:text-white hover:border-[#2D4A3E] transition-colors cursor-pointer shrink-0 ${className}`}
        >
          <Share2 className="w-4 h-4 shrink-0" />
        </button>
      ) : variant === 'subtle' ? (
        <button
          type="button"
          onClick={handleOpen}
          aria-label={`Chia sẻ ${payload.title}`}
          className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#2D4A3E] transition-colors cursor-pointer whitespace-nowrap ${className}`}
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          aria-label={`Chia sẻ ${payload.title}`}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white text-[#2D4A3E] border border-[#D8D2C8] hover:border-[#2D4A3E] hover:bg-[#F3F6F4] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      <SocialShareModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        payload={payload}
      />
    </>
  );
};

interface SocialShareBarProps {
  payload: SharePayload;
  heading?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Inline 1-tap share strip for article detail pages, product detail pages, and library highlights.
 * Gives 1-tap "Copy ảnh & bài", Facebook, Zalo, Messenger, Threads, Telegram, Copy Link, and "Xem mẫu đăng".
 */
export const SocialShareBar: React.FC<SocialShareBarProps> = ({
  payload,
  heading = 'Chia sẻ nhanh 1 chạm',
  compact = false,
  className = '',
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [quickStatus, setQuickStatus] = useState<string | null>(null);
  const [copyingBundle, setCopyingBundle] = useState(false);

  const caption = useMemo(() => formatPhucThoShareCaption(payload), [payload]);
  const shareUrls = useMemo(
    () => buildSocialShareUrls(payload, caption),
    [payload, caption],
  );
  const nativeShareAvailable = useMemo(() => isNativeShareSupported(), []);

  useEffect(() => {
    if (!quickStatus) return;
    const timer = window.setTimeout(() => setQuickStatus(null), 5000);
    return () => window.clearTimeout(timer);
  }, [quickStatus]);

  const handleOneTapBundleCopy = useCallback(async () => {
    setCopyingBundle(true);
    try {
      const result = await copyRichShareBundle(payload, caption);
      if (result.mode === 'image+text') {
        setQuickStatus('Đã sao chép ảnh + tóm tắt chuẩn Phúc Thọ — Dán ngay (Ctrl+V) lên Facebook/Zalo!');
      } else if (result.textCopied) {
        setQuickStatus('Đã sao chép tóm tắt + link chuẩn Phúc Thọ — Dán ngay lên dòng thời gian!');
      } else {
        setModalOpen(true);
      }
    } finally {
      setCopyingBundle(false);
    }
  }, [payload, caption]);

  const handleQuickLinkCopy = useCallback(async () => {
    const copied = await copyTextToClipboard(shareUrls.canonicalUrl);
    setQuickStatus(
      copied
        ? 'Đã sao chép đường link trang này.'
        : 'Vui lòng mở bảng Mẫu đăng để sao chép link.',
    );
  }, [shareUrls.canonicalUrl]);

  const handleQuickSocialClick = useCallback(
    (platform: string) => {
      void copyRichShareBundle(payload, caption).then((res) => {
        setQuickStatus(
          res.mode === 'image+text'
            ? `Đã sao chép sẵn ảnh + bài viết cho ${platform} — chỉ cần dán (Ctrl+V)!`
            : `Đã sao chép sẵn tóm tắt + link cho ${platform} — chỉ cần dán (Ctrl+V)!`,
        );
      });
    },
    [payload, caption],
  );

  const handleZaloOrMessenger = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, platform: string) => {
      if (nativeShareAvailable) {
        e.preventDefault();
        void triggerNativeShare(payload, caption).then((res) => {
          if (res === 'unsupported') {
            handleQuickSocialClick(platform);
          }
        });
      } else {
        handleQuickSocialClick(platform);
      }
    },
    [nativeShareAvailable, payload, caption, handleQuickSocialClick],
  );

  return (
    <div
      className={`bg-[#FAF8F4] border border-[#E7E2D9] ${
        compact ? 'px-3.5 py-3' : 'px-4 sm:px-5 py-4'
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Share2 className="w-4 h-4 text-[#2D4A3E] shrink-0" />
          <span className="text-xs sm:text-[13px] font-semibold text-[#1C1917] whitespace-nowrap">
            {heading}
          </span>
          {!compact && (
            <span className="hidden md:inline text-xs text-[#78716C] truncate">
              · Tự động sao chép ảnh & tóm tắt chuẩn Thực Dưỡng Phúc Thọ
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="text-xs font-semibold text-[#2D4A3E] hover:underline cursor-pointer whitespace-nowrap"
        >
          Xem mẫu đăng & ảnh bìa
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {/* 1-Tap Copy Image + Summary */}
        <button
          type="button"
          onClick={handleOneTapBundleCopy}
          disabled={copyingBundle}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#2D4A3E] text-white hover:bg-[#1E352B] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>{copyingBundle ? 'Đang sao chép...' : 'Copy ảnh & tóm tắt'}</span>
        </button>

        {/* Facebook */}
        <a
          href={shareUrls.facebook}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleQuickSocialClick('Facebook')}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#1877F2] border border-[#D8E2F3] hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <FacebookIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Facebook</span>
        </a>

        {/* Zalo */}
        <a
          href={shareUrls.zalo}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => handleZaloOrMessenger(e, 'Zalo')}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#0068FF] border border-[#CFE0FA] hover:bg-[#0068FF] hover:text-white hover:border-[#0068FF] text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <ZaloIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Zalo</span>
        </a>

        {/* Messenger */}
        <a
          href={shareUrls.messenger}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => handleZaloOrMessenger(e, 'Messenger')}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#0084FF] border border-[#D4E6FA] hover:bg-[#0084FF] hover:text-white hover:border-[#0084FF] text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <MessengerIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Messenger</span>
        </a>

        {/* Threads */}
        <a
          href={shareUrls.threads}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleQuickSocialClick('Threads')}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#1C1917] border border-[#DDD7CD] hover:bg-[#1C1917] hover:text-white hover:border-[#1C1917] text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <ThreadsIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Threads</span>
        </a>

        {/* Telegram */}
        <a
          href={shareUrls.telegram}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleQuickSocialClick('Telegram')}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#229ED9] border border-[#D2EAF6] hover:bg-[#229ED9] hover:text-white hover:border-[#229ED9] text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <TelegramIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Telegram</span>
        </a>

        {/* Copy Link */}
        <button
          type="button"
          onClick={handleQuickLinkCopy}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#57534E] border border-[#DDD7CD] hover:border-[#2D4A3E] hover:text-[#2D4A3E] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Link2 className="w-3.5 h-3.5 shrink-0" />
          <span>Copy Link</span>
        </button>
      </div>

      {quickStatus && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 text-xs text-[#1E3A2F] bg-[#EEF5F1] border border-[#CBE0D3] px-3 py-2 flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{quickStatus}</span>
        </p>
      )}

      <SocialShareModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        payload={payload}
      />
    </div>
  );
};
