export type ShareContentType = 'article' | 'product' | 'book';

export interface SharePayload {
  type: ShareContentType;
  title: string;
  canonicalPath: string;
  summary?: string;
  highlights?: string[];
  imageUrl?: string;
  category?: string;
  author?: string;
  priceText?: string;
  readingMinutes?: number;
  versionLabel?: string;
  fileSizeText?: string;
  hashtags?: string[];
}

export interface SocialShareUrls {
  canonicalUrl: string;
  facebook: string;
  zalo: string;
  messenger: string;
  threads: string;
  x: string;
  telegram: string;
}

export interface RichCopyResult {
  textCopied: boolean;
  imageCopied: boolean;
  mode: 'image+text' | 'html+text' | 'text-only' | 'failed';
}

export const CANONICAL_SITE_ORIGIN = 'https://thucduongphuctho.net';

const DEFAULT_BRAND_SIGN_OFF =
  '— Thực Dưỡng Hiện Đại Phúc Thọ | Ăn Lành · Hưởng Phúc · Sống Thọ';

function collapseWhitespace(input?: string): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateClean(text: string, maxLength: number): string {
  const clean = collapseWhitespace(text);
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > maxLength * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:\-–—]+$/, '')}…`;
}

function toHashtagToken(input: string): string {
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();

  if (!normalized) return '';
  const camel = normalized
    .split(/\s+/)
    .slice(0, 4)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');

  return camel ? `#${camel}` : '';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Always produces a clean public canonical URL on https://thucduongphuctho.net
 * and guarantees Google Drive URLs are never exposed as the shared target.
 */
export function buildCanonicalShareUrl(pathOrUrl: string): string {
  const raw = (pathOrUrl || '').trim();
  if (!raw) return CANONICAL_SITE_ORIGIN;

  if (/drive\.google\.com/i.test(raw)) {
    return `${CANONICAL_SITE_ORIGIN}/thu-vien-sach-thuc-duong`;
  }

  if (raw.startsWith('/')) {
    return `${CANONICAL_SITE_ORIGIN}${raw}`;
  }

  try {
    const parsed = new URL(raw);
    const normalizedPath = `${parsed.pathname || '/'}${parsed.search || ''}${parsed.hash || ''}`;
    return `${CANONICAL_SITE_ORIGIN}${normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`}`;
  } catch {
    return `${CANONICAL_SITE_ORIGIN}/${raw.replace(/^\/+/, '')}`;
  }
}

export function resolvePublicImageUrl(imageUrl?: string): string | undefined {
  const raw = (imageUrl || '').trim();
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return `${CANONICAL_SITE_ORIGIN}${raw}`;
  return `${CANONICAL_SITE_ORIGIN}/${raw}`;
}

export function resolveBrowserImageUrl(imageUrl?: string): string | undefined {
  const raw = (imageUrl || '').trim();
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return raw;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${raw.startsWith('/') ? raw : `/${raw}`}`;
  }
  return resolvePublicImageUrl(raw);
}

/**
 * Generates a brand-authentic Thực Dưỡng Hiện Đại Phúc Thọ timeline summary
 * ready to paste onto Facebook, Zalo, Messenger, Threads, or Telegram.
 */
export function formatPhucThoShareCaption(payload: SharePayload): string {
  const canonicalUrl = buildCanonicalShareUrl(payload.canonicalPath);
  const title = collapseWhitespace(payload.title);
  const summary = truncateClean(payload.summary || '', 240);
  const highlights = (payload.highlights || [])
    .map((item) => truncateClean(item, 130))
    .filter(Boolean)
    .slice(0, 3);

  const lines: string[] = [];

  if (payload.type === 'article') {
    lines.push(`🌿 ${title}`);
    const metaBits = [
      payload.category ? `Chuyên mục: ${collapseWhitespace(payload.category)}` : '',
      payload.readingMinutes ? `Đọc ${payload.readingMinutes} phút` : '',
    ].filter(Boolean);
    if (metaBits.length > 0) {
      lines.push(metaBits.join(' · '));
    }
    if (summary) {
      lines.push('');
      lines.push(summary);
    }
    if (highlights.length > 0) {
      lines.push('');
      lines.push('Điểm cốt lõi bài viết:');
      highlights.forEach((point) => lines.push(`• ${point}`));
    }
    lines.push('');
    lines.push(`👉 Đọc trọn bài viết tại: ${canonicalUrl}`);
  } else if (payload.type === 'product') {
    lines.push(`🌾 ${title}`);
    const metaBits = [
      payload.priceText ? `Giá tham khảo: ${collapseWhitespace(payload.priceText)}` : '',
      payload.category ? collapseWhitespace(payload.category) : '',
    ].filter(Boolean);
    if (metaBits.length > 0) {
      lines.push(metaBits.join(' · '));
    }
    if (summary) {
      lines.push('');
      lines.push(summary);
    }
    if (highlights.length > 0) {
      lines.push('');
      highlights.forEach((point) => lines.push(`• ${point}`));
    }
    lines.push('');
    lines.push(`👉 Xem chi tiết & đặt mua chính hãng: ${canonicalUrl}`);
  } else {
    lines.push(`📖 Tặng sách PDF miễn phí: ${title}`);
    const metaBits = [
      payload.author ? `Tác giả: ${collapseWhitespace(payload.author)}` : '',
      payload.category ? collapseWhitespace(payload.category) : '',
      payload.versionLabel ? `Ấn bản ${collapseWhitespace(payload.versionLabel)}` : '',
      payload.fileSizeText ? collapseWhitespace(payload.fileSizeText) : '',
    ].filter(Boolean);
    if (metaBits.length > 0) {
      lines.push(metaBits.join(' · '));
    }
    if (summary) {
      lines.push('');
      lines.push(summary);
    }
    if (highlights.length > 0) {
      lines.push('');
      highlights.forEach((point) => lines.push(`• ${point}`));
    }
    lines.push('');
    lines.push(`👉 Đọc thử & tải PDF miễn phí tại: ${canonicalUrl}`);
  }

  const baseHashtags =
    payload.type === 'book'
      ? ['#ThucDuongPhucTho', '#ThuVienSachThucDuong', '#SachThucDuongMienPhi']
      : payload.type === 'product'
        ? ['#ThucDuongPhucTho', '#ThucPhamThucDuong', '#AnLanhSongTho']
        : ['#ThucDuongPhucTho', '#CamNangSucKhoe', '#AnLanhSongTho'];

  const customHashtags = [
    ...(payload.hashtags || []).map((tag) =>
      tag.startsWith('#') ? tag : toHashtagToken(tag),
    ),
    payload.category ? toHashtagToken(payload.category) : '',
  ].filter(Boolean);

  const uniqueHashtags = Array.from(new Set([...baseHashtags, ...customHashtags])).slice(0, 5);

  lines.push('');
  lines.push(DEFAULT_BRAND_SIGN_OFF);
  lines.push(uniqueHashtags.join(' '));

  return lines.join('\n');
}

export function buildSocialShareUrls(
  payload: SharePayload,
  captionOverride?: string,
): SocialShareUrls {
  const canonicalUrl = buildCanonicalShareUrl(payload.canonicalPath);
  const fullCaption = captionOverride?.trim() || formatPhucThoShareCaption(payload);
  const compactThreads = truncateClean(fullCaption, 460);
  const compactX = truncateClean(
    `${payload.type === 'book' ? '📖' : payload.type === 'product' ? '🌾' : '🌿'} ${payload.title} — ${payload.summary || 'Thực Dưỡng Hiện Đại Phúc Thọ'}`,
    210,
  );
  const telegramText = truncateClean(
    fullCaption.replace(canonicalUrl, '').trim(),
    400,
  );

  return {
    canonicalUrl,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}&quote=${encodeURIComponent(fullCaption)}`,
    zalo: 'https://chat.zalo.me/',
    messenger: 'https://www.messenger.com/t/',
    threads: `https://www.threads.net/intent/post?text=${encodeURIComponent(compactThreads)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(compactX)}&url=${encodeURIComponent(canonicalUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(canonicalUrl)}&text=${encodeURIComponent(telegramText)}`,
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to legacy textarea copy below
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

function drawImageSourceToPngBlob(source: CanvasImageSource, width: number, height: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      const maxDimension = 1200;
      const scale = Math.min(1, maxDimension / Math.max(width || 1, height || 1));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(source, 0, 0, targetW, targetH);
      canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
    } catch {
      resolve(null);
    }
  });
}

function loadImgElementForCanvas(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Fetches and converts an image URL into a clipboard-ready PNG Blob.
 * Returns null cleanly when CORS prevents pixel extraction.
 */
export async function fetchImageAsPngBlob(imageUrl?: string): Promise<Blob | null> {
  const resolved = resolveBrowserImageUrl(imageUrl);
  if (!resolved || typeof document === 'undefined') return null;

  try {
    const response = await fetch(resolved, {
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (response.ok) {
      const rawBlob = await response.blob();
      if (rawBlob.type === 'image/png') {
        return rawBlob;
      }
      if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(rawBlob);
        const pngBlob = await drawImageSourceToPngBlob(bitmap, bitmap.width, bitmap.height);
        bitmap.close();
        if (pngBlob) return pngBlob;
      }
    }
  } catch {
    // Try Image element with crossOrigin='anonymous' below
  }

  const img = await loadImgElementForCanvas(resolved);
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;
  return drawImageSourceToPngBlob(img, img.naturalWidth, img.naturalHeight);
}

function buildShareHtmlSnippet(payload: SharePayload, caption: string): string {
  const canonicalUrl = buildCanonicalShareUrl(payload.canonicalPath);
  const publicImg = resolvePublicImageUrl(payload.imageUrl);
  const escapedParagraphs = caption
    .split('\n')
    .map((line) => (line.trim() ? `<p style="margin:0 0 6px 0;">${escapeHtml(line)}</p>` : '<br/>'))
    .join('');

  const imgHtml = publicImg
    ? `<p style="margin:0 0 10px 0;"><img src="${escapeHtml(publicImg)}" alt="${escapeHtml(payload.title)}" style="max-width:480px;height:auto;border-radius:8px;" /></p>`
    : '';

  return `<div>${imgHtml}${escapedParagraphs}<p style="margin-top:8px;"><a href="${escapeHtml(canonicalUrl)}">${escapeHtml(canonicalUrl)}</a></p></div>`;
}

/**
 * Copies the formatted Thực Dưỡng Phúc Thọ caption + link AND (when browser & CORS allow)
 * attaches the image PNG blob / rich HTML snippet in the same clipboard write.
 */
export async function copyRichShareBundle(
  payload: SharePayload,
  captionOverride?: string,
): Promise<RichCopyResult> {
  const caption = captionOverride?.trim() || formatPhucThoShareCaption(payload);
  const htmlSnippet = buildShareHtmlSnippet(payload, caption);

  const canWriteRich =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof ClipboardItem !== 'undefined';

  if (canWriteRich) {
    const pngBlob = payload.imageUrl ? await fetchImageAsPngBlob(payload.imageUrl) : null;

    if (pngBlob) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'image/png': pngBlob,
            'text/plain': new Blob([caption], { type: 'text/plain' }),
            'text/html': new Blob([htmlSnippet], { type: 'text/html' }),
          }),
        ]);
        return { textCopied: true, imageCopied: true, mode: 'image+text' };
      } catch {
        // Some browsers disallow mixing image/png with text/html in one ClipboardItem;
        // try image/png + text/plain next.
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              'image/png': pngBlob,
              'text/plain': new Blob([caption], { type: 'text/plain' }),
            }),
          ]);
          return { textCopied: true, imageCopied: true, mode: 'image+text' };
        } catch {
          // Fall through to HTML + plain text
        }
      }
    }

    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([caption], { type: 'text/plain' }),
          'text/html': new Blob([htmlSnippet], { type: 'text/html' }),
        }),
      ]);
      return { textCopied: true, imageCopied: false, mode: 'html+text' };
    } catch {
      // Fall through to plain text clipboard
    }
  }

  const copied = await copyTextToClipboard(caption);
  return {
    textCopied: copied,
    imageCopied: false,
    mode: copied ? 'text-only' : 'failed',
  };
}

export async function copyImageOnlyToClipboard(imageUrl?: string): Promise<boolean> {
  if (
    !imageUrl ||
    typeof navigator === 'undefined' ||
    typeof navigator.clipboard?.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }

  const pngBlob = await fetchImageAsPngBlob(imageUrl);
  if (!pngBlob) return false;

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': pngBlob,
      }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function downloadShareImage(imageUrl?: string, filenameBase = 'thuc-duong-phuc-tho'): Promise<boolean> {
  const resolved = resolveBrowserImageUrl(imageUrl);
  if (!resolved || typeof document === 'undefined') return false;

  const safeName =
    filenameBase
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'thuc-duong-phuc-tho';

  const pngBlob = await fetchImageAsPngBlob(resolved);
  if (pngBlob) {
    const objectUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${safeName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return true;
  }

  return false;
}

export function isNativeShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function triggerNativeShare(
  payload: SharePayload,
  captionOverride?: string,
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (!isNativeShareSupported()) return 'unsupported';

  const canonicalUrl = buildCanonicalShareUrl(payload.canonicalPath);
  const caption = captionOverride?.trim() || formatPhucThoShareCaption(payload);

  try {
    if (payload.imageUrl && typeof navigator.canShare === 'function' && typeof File !== 'undefined') {
      const pngBlob = await fetchImageAsPngBlob(payload.imageUrl);
      if (pngBlob) {
        const file = new File([pngBlob], 'thuc-duong-phuc-tho.png', { type: 'image/png' });
        const shareDataWithFile: ShareData = {
          title: payload.title,
          text: caption,
          url: canonicalUrl,
          files: [file],
        };
        if (navigator.canShare(shareDataWithFile)) {
          await navigator.share(shareDataWithFile);
          return 'shared';
        }
      }
    }

    await navigator.share({
      title: payload.title,
      text: caption,
      url: canonicalUrl,
    });
    return 'shared';
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}
