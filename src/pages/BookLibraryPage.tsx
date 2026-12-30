import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Download,
  Search,
  History,
  Eye,
  X,
  FileText,
  AlertCircle,
  LayoutGrid,
  List,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  LibraryBook,
  LibraryBookVersion,
  LibraryConfigSummary,
} from '../types/bookLibrary';
import { PhucThoApi } from '../services/api';
import {
  buildDrivePreviewUrl,
  buildDriveThumbnailUrl,
  formatFileSizeVietnamese,
  isValidDriveId,
} from '../utils/bookLibraryDrive';
import { SocialShareBar, SocialShareTrigger } from '../components/SocialShareKit';
import type { SharePayload } from '../utils/socialShare';

interface BookLibraryPageProps {
  onNavigate: (path: string) => void;
}

type SortMode = 'number' | 'updated' | 'downloads';
type ViewMode = 'grid' | 'list';

function formatDateVi(iso?: string | null): string {
  if (!iso) return 'Đang cập nhật';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Đang cập nhật';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(ts));
}

function getSafePreviewUrl(version: LibraryBookVersion): string | null {
  if (!isValidDriveId(version.drive_file_id)) return null;
  return buildDrivePreviewUrl(version.drive_file_id);
}

function getSafeDownloadHref(version: LibraryBookVersion): string {
  if (version.download_url && version.download_url.startsWith('/api/library/download/')) {
    return version.download_url;
  }
  return `/api/library/download/${encodeURIComponent(version.drive_file_id)}`;
}

function upgradeDriveThumbnailResolution(url: string, width = 1000): string {
  if (!url) return '';
  if (url.includes('drive.google.com/thumbnail')) {
    return url.replace(/sz=w\d+/i, `sz=w${width}`);
  }
  return url;
}

/**
 * Builds an ordered list of real cover URLs for a book:
 * 1) Dedicated cover image in the book's folder (if present)
 * 2) Automatic Google Drive Page-1 PDF cover thumbnail of the latest PDF edition
 */
function buildBookCoverCandidates(
  book: LibraryBook,
  latestVersion?: LibraryBookVersion
): string[] {
  const urls: string[] = [];

  if (book.cover_drive_file_id && isValidDriveId(book.cover_drive_file_id)) {
    urls.push(buildDriveThumbnailUrl(book.cover_drive_file_id, 1000));
  } else if (book.cover_url) {
    urls.push(upgradeDriveThumbnailResolution(book.cover_url, 1000));
  }

  const pdfId = latestVersion?.drive_file_id || book.versions[0]?.drive_file_id || '';
  if (pdfId && isValidDriveId(pdfId)) {
    const pdfThumb = buildDriveThumbnailUrl(pdfId, 1000);
    if (!urls.includes(pdfThumb)) {
      urls.push(pdfThumb);
    }
  }

  return urls;
}

function buildBookSharePayload(
  book: LibraryBook,
  version?: LibraryBookVersion,
): SharePayload {
  const targetVersion =
    version || book.versions.find((v) => v.is_latest) || book.versions[0];
  const coverCandidates = buildBookCoverCandidates(book, targetVersion);
  const slugParam = book.slug || book.id;

  return {
    type: 'book',
    title: book.title,
    canonicalPath: `/thu-vien-sach-thuc-duong?book=${encodeURIComponent(slugParam)}`,
    summary:
      book.description ||
      'Tài liệu thực dưỡng bản PDF chia sẻ hoàn toàn miễn phí cho bạn đọc từ Thư Viện Sách Thực Dưỡng Phúc Thọ.',
    highlights: [
      'Đọc thử trực tiếp và tải file .PDF miễn phí 100%',
      book.version_count > 1
        ? `Lưu giữ đủ ${book.version_count} phiên bản cập nhật`
        : 'Bản PDF rõ nét, tiện lưu đọc trên điện thoại & máy tính',
    ],
    imageUrl: coverCandidates[0],
    category: book.category || 'Thực Dưỡng Căn Bản',
    author: book.author || 'Thực Dưỡng Phúc Thọ',
    versionLabel: targetVersion?.version_label || book.latest_version_label || 'PDF',
    fileSizeText: formatFileSizeVietnamese(
      targetVersion?.file_size_bytes || book.latest_file_size_bytes,
    ),
  };
}

interface BookCoverShowcaseProps {
  book: LibraryBook;
  latestVersion?: LibraryBookVersion;
  onPreview: () => void;
  variant?: 'gallery' | 'compact' | 'modal';
}

/**
 * Full-cover portrait presentation:
 * - Always renders the ENTIRE book cover uncropped (`object-contain`) inside a warm gallery frame
 * - Subtle tactile physical-book depth, hairline spine crease, and zero overlapping badges blocking cover art
 * - Automatically falls back to PDF Page-1 thumbnail, then to a portrait archival hardcover typographic design
 */
const BookCoverShowcase: React.FC<BookCoverShowcaseProps> = ({
  book,
  latestVersion,
  onPreview,
  variant = 'gallery',
}) => {
  const candidates = useMemo(
    () => buildBookCoverCandidates(book, latestVersion),
    [book, latestVersion]
  );
  const [sourceIndex, setSourceIndex] = useState(0);

  const candidatesKey = candidates.join('|');
  useEffect(() => {
    setSourceIndex(0);
  }, [candidatesKey]);

  const activeSrc = sourceIndex < candidates.length ? candidates[sourceIndex] : '';

  const handleImageError = () => {
    setSourceIndex((prev) => prev + 1);
  };

  if (variant === 'modal') {
    return (
      <div className="w-24 sm:w-28 aspect-[2/3] shrink-0 bg-[#F3EFE8] border border-[#E5DFD5] p-1.5 flex items-center justify-center overflow-hidden">
        {activeSrc ? (
          <div className="relative h-full w-full flex items-center justify-center min-h-0 min-w-0">
            <img
              src={activeSrc}
              alt={`Bìa sách ${book.title}`}
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="max-h-full max-w-full w-auto h-auto object-contain block bg-white shadow-[0_6px_16px_-6px_rgba(28,25,23,0.3)] ring-1 ring-black/8"
            />
          </div>
        ) : (
          <div className="w-full h-full bg-[#243D32] text-[#FAF7F2] p-2.5 flex flex-col justify-between select-none">
            <span className="text-[9px] tracking-[0.12em] uppercase text-[#C9D6CE] tabular-nums">
              {book.folder_code ? `Tập ${book.folder_code}` : 'PDF'}
            </span>
            <span className="font-serif-display text-[11px] font-medium leading-tight line-clamp-4">
              {book.title}
            </span>
            <span className="text-[9px] text-[#C9D6CE] truncate">Phúc Thọ</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onPreview}
        aria-label={`Xem trước sách ${book.title}`}
        className="relative w-full sm:w-36 md:w-40 aspect-[3/4] shrink-0 bg-[#F3EFE8] border-b sm:border-b-0 sm:border-r border-[#E7E2D9] p-4 flex items-center justify-center cursor-pointer group/cover overflow-hidden"
      >
        {activeSrc ? (
          <div className="relative h-full w-full flex items-center justify-center min-h-0 min-w-0">
            <img
              src={activeSrc}
              alt={`Bìa sách ${book.title}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="max-h-full max-w-full w-auto h-auto object-contain block bg-white transition-transform duration-200 ease-out group-hover/cover:-translate-y-1 shadow-[0_10px_24px_-8px_rgba(28,25,23,0.32),0_2px_6px_rgba(28,25,23,0.12)] ring-1 ring-black/8"
            />
          </div>
        ) : (
          <div className="h-full aspect-[2/3] max-w-full bg-gradient-to-br from-[#284438] to-[#1C3128] text-[#FAF7F2] p-3 flex flex-col justify-between text-left shadow-[0_10px_24px_-8px_rgba(28,25,23,0.35)] relative overflow-hidden">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/25 via-white/10 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 border border-[#D8C5A0]/35"
            />
            <span className="relative z-10 text-[9px] tracking-[0.14em] uppercase text-[#D8C5A0] tabular-nums">
              {book.folder_code ? `Tập ${book.folder_code}` : 'Phúc Thọ'}
            </span>
            <span className="relative z-10 font-serif-display text-xs font-medium leading-snug line-clamp-4">
              {book.title}
            </span>
            <span className="relative z-10 text-[9px] text-[#C6D4CC] truncate border-t border-white/15 pt-1.5">
              {book.author || 'Thực Dưỡng Phúc Thọ'}
            </span>
          </div>
        )}
      </button>
    );
  }

  // Default Gallery Card Stage — Full uncropped portrait cover on archival paper mat
  return (
    <button
      type="button"
      onClick={onPreview}
      aria-label={`Xem trước toàn bộ bìa và nội dung sách ${book.title}`}
      className="relative aspect-[3/4] w-full bg-[#F3EFE8] border-b border-[#EAE4DA] p-5 sm:p-6 flex items-center justify-center text-left cursor-pointer group/cover overflow-hidden"
    >
      {/* Subtle archival shelf ground shadow beneath the standing book */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 bottom-3 h-3 rounded-full bg-[#1C1917]/[0.07] blur-md transition-opacity duration-200 group-hover/cover:opacity-60"
      />

      {activeSrc ? (
        <div className="relative h-full w-full flex items-center justify-center min-h-0 min-w-0">
          <img
            src={activeSrc}
            alt={`Bìa sách ${book.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className="max-h-full max-w-full w-auto h-auto object-contain block bg-white transition-transform duration-200 ease-out group-hover/cover:-translate-y-1.5 shadow-[0_14px_30px_-10px_rgba(28,25,23,0.34),0_3px_8px_rgba(28,25,23,0.14)] ring-1 ring-black/8"
          />
        </div>
      ) : (
        /* Museum-grade Portrait Archival Hardcover Fallback (2:3 proportion) */
        <div className="relative h-full aspect-[2/3] max-w-full bg-gradient-to-br from-[#274437] via-[#213A2F] to-[#182B23] text-[#FAF7F2] p-5 flex flex-col justify-between transition-transform duration-200 ease-out group-hover/cover:-translate-y-1.5 shadow-[0_14px_30px_-10px_rgba(28,25,23,0.4),0_3px_8px_rgba(28,25,23,0.18)] select-none overflow-hidden">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/28 via-white/10 to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#D8C5A0]/40"
          />

          <div className="relative z-10 flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#D8C5A0] pl-1">
            <span>Tủ Sách Phúc Thọ</span>
            <span className="tabular-nums font-medium">
              {book.folder_code ? `Số ${book.folder_code}` : 'PDF'}
            </span>
          </div>

          <div className="relative z-10 my-auto py-3 pl-1">
            <div className="font-serif-display text-lg sm:text-[19px] font-medium text-[#FAF7F2] leading-snug line-clamp-5">
              {book.title}
            </div>
            <div className="mt-3 w-8 h-px bg-[#D8C5A0]/60" />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] text-[#C8D6CE] border-t border-white/15 pt-2.5 pl-1">
            <span className="truncate">{book.author || 'Thực Dưỡng Phúc Thọ'}</span>
            <span className="shrink-0 text-[#D8C5A0] font-medium tabular-nums">
              {book.latest_version_label || 'PDF'}
            </span>
          </div>
        </div>
      )}

      {/* Subtle hover preview prompt pinned at bottom mat edge (never sits over cover center) */}
      <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-[#1C1917]/90 text-white text-xs font-medium px-3 py-1.5 inline-flex items-center gap-1.5 whitespace-nowrap opacity-0 translate-y-1 group-hover/cover:opacity-100 group-hover/cover:translate-y-0 transition-all duration-200">
        <Eye className="w-3.5 h-3.5 shrink-0" />
        Đọc thử PDF
      </span>
    </button>
  );
};

interface BookCardProps {
  book: LibraryBook;
  viewMode: ViewMode;
  onPreview: (book: LibraryBook, version?: LibraryBookVersion) => void;
  onOpenVersions: (book: LibraryBook) => void;
  onTrackDownload: (bookId: string, versionId: string) => void;
}

const BookItemCard: React.FC<BookCardProps> = ({
  book,
  viewMode,
  onPreview,
  onOpenVersions,
  onTrackDownload,
}) => {
  const latestVersion = book.versions.find((v) => v.is_latest) || book.versions[0];
  const downloadHref = latestVersion ? getSafeDownloadHref(latestVersion) : '';
  const sharePayload = useMemo(
    () => buildBookSharePayload(book, latestVersion),
    [book, latestVersion],
  );

  if (viewMode === 'list') {
    return (
      <article className="bg-white border border-[#E7E2D9] hover:border-[#C9C1B4] transition-colors flex flex-col sm:flex-row">
        <BookCoverShowcase
          book={book}
          latestVersion={latestVersion}
          onPreview={() => onPreview(book, latestVersion)}
          variant="compact"
        />

        <div className="p-4 sm:p-5 flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-[#6B645C] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              {book.folder_code && (
                <>
                  <span className="font-semibold text-[#2D4A3E]">Sách {book.folder_code}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{book.category || 'Thực Dưỡng Căn Bản'}</span>
              <span aria-hidden="true">·</span>
              <span>{book.latest_version_label || 'PDF'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatFileSizeVietnamese(book.latest_file_size_bytes)}</span>
            </div>

            <button
              type="button"
              onClick={() => onPreview(book, latestVersion)}
              className="mt-1.5 text-left block cursor-pointer group/title"
            >
              <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-[#1C1917] group-hover/title:text-[#2D4A3E] transition-colors leading-snug">
                {book.title}
              </h3>
            </button>

            <p className="mt-1 text-xs text-[#57534E]">
              {book.author || 'Thực Dưỡng Phúc Thọ'}
            </p>

            {book.description && (
              <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed line-clamp-2 max-w-3xl">
                {book.description}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#F0ECE4] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#78716C] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Cập nhật {formatDateVi(book.latest_modified_time || book.updated_at)}</span>
              <span aria-hidden="true">·</span>
              <span>{book.download_count.toLocaleString('vi-VN')} lượt tải</span>
              {book.version_count > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenVersions(book)}
                    className="font-medium text-[#2D4A3E] hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <History className="w-3.5 h-3.5" />
                    {book.version_count} phiên bản
                  </button>
                </>
              )}
            </div>

            {latestVersion && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPreview(book, latestVersion)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white text-[#2D4A3E] border border-[#2D4A3E] hover:bg-[#F3F6F4] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  Xem trước
                </button>
                <a
                  href={downloadHref}
                  download={latestVersion.file_name}
                  onClick={() => onTrackDownload(book.id, latestVersion.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2D4A3E] text-white hover:bg-[#1E352B] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  Tải PDF
                </a>
                <SocialShareTrigger
                  payload={sharePayload}
                  variant="icon"
                  className="w-8 h-8"
                />
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white border border-[#E7E2D9] hover:border-[#C9C1B4] transition-colors flex flex-col">
      <BookCoverShowcase
        book={book}
        latestVersion={latestVersion}
        onPreview={() => onPreview(book, latestVersion)}
        variant="gallery"
      />

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata row */}
        <div className="text-xs text-[#6B645C] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="font-semibold text-[#2D4A3E]">
            {book.folder_code ? `Sách ${book.folder_code}` : 'Sách PDF'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{book.latest_version_label || 'PDF'}</span>
          <span aria-hidden="true">·</span>
          <span>{formatFileSizeVietnamese(book.latest_file_size_bytes)}</span>
        </div>

        <button
          type="button"
          onClick={() => onPreview(book, latestVersion)}
          className="mt-2 text-left block cursor-pointer group/title"
        >
          <h3 className="font-serif-display text-[17px] font-semibold text-[#1C1917] group-hover/title:text-[#2D4A3E] transition-colors leading-snug line-clamp-2">
            {book.title}
          </h3>
        </button>

        <p className="mt-1 text-xs text-[#6B645C] truncate">
          {book.author || 'Thực Dưỡng Phúc Thọ'}
          {book.category ? ` · ${book.category}` : ''}
        </p>

        {book.description && (
          <p className="mt-2 text-xs text-[#57534E] leading-relaxed line-clamp-2">
            {book.description}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="pt-2.5 border-t border-[#F0ECE4] text-xs text-[#78716C] tabular-nums flex items-center justify-between gap-2">
            <span>{formatDateVi(book.latest_modified_time || book.updated_at)}</span>
            <span>{book.download_count.toLocaleString('vi-VN')} lượt tải</span>
          </div>

          {latestVersion && (
            <div className="mt-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPreview(book, latestVersion)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 bg-white text-[#2D4A3E] border border-[#2D4A3E] hover:bg-[#F3F6F4] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                Xem trước
              </button>

              <a
                href={downloadHref}
                download={latestVersion.file_name}
                onClick={() => onTrackDownload(book.id, latestVersion.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 bg-[#2D4A3E] text-white hover:bg-[#1E352B] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                Tải PDF
              </a>

              <SocialShareTrigger
                payload={sharePayload}
                variant="icon"
                className="w-[38px] h-[38px]"
              />
            </div>
          )}

          {book.version_count > 1 && (
            <button
              type="button"
              onClick={() => onOpenVersions(book)}
              className="mt-2.5 pt-2 w-full text-xs font-medium text-[#57534E] hover:text-[#2D4A3E] inline-flex items-center justify-center gap-1.5 border-t border-[#F5F2EC] cursor-pointer tabular-nums transition-colors"
            >
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>Xem đủ {book.version_count} phiên bản PDF</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export const BookLibraryPage: React.FC<BookLibraryPageProps> = ({ onNavigate }) => {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [config, setConfig] = useState<LibraryConfigSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('number');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Preview Reader state (book + active version inside embedded PDF viewer)
  const [previewState, setPreviewState] = useState<{
    book: LibraryBook;
    version: LibraryBookVersion;
  } | null>(null);
  const [previewIframeLoaded, setPreviewIframeLoaded] = useState(false);

  // Version history modal state
  const [versionsModalBook, setVersionsModalBook] = useState<LibraryBook | null>(null);
  const handledBookQueryRef = useRef(false);

  const fetchLibrary = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await PhucThoApi.getLibraryBooks();
      setBooks(data.books || []);
      setConfig(data.config || null);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh mục Thư Viện Sách lúc này. Quý khách vui lòng thử lại sau.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLibrary();
  }, [fetchLibrary]);

  // Deep-link support: opening /thu-vien-sach-thuc-duong?book=<slug> directly previews the shared book
  useEffect(() => {
    if (handledBookQueryRef.current || books.length === 0 || typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const sharedBookSlug = params.get('book')?.trim();
    if (!sharedBookSlug) return;

    const matched = books.find(
      (item) => item.slug === sharedBookSlug || item.id === sharedBookSlug,
    );
    handledBookQueryRef.current = true;
    if (matched) {
      const latest = matched.versions.find((v) => v.is_latest) || matched.versions[0];
      if (latest) {
        setPreviewIframeLoaded(false);
        setPreviewState({ book: matched, version: latest });
      }
    }
  }, [books]);

  // Close active modal on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewState) setPreviewState(null);
        else if (versionsModalBook) setVersionsModalBook(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewState, versionsModalBook]);

  // Ordered categories with live counts
  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of books) {
      const cat = (b.category || 'Thực Dưỡng Căn Bản').trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = books;
    if (selectedCategory !== 'all') {
      list = list.filter(
        (b) => (b.category || 'Thực Dưỡng Căn Bản').trim() === selectedCategory
      );
    }
    if (q) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.folder_code.toLowerCase().includes(q) ||
          b.versions.some(
            (v) =>
              v.version_label.toLowerCase().includes(q) ||
              v.file_name.toLowerCase().includes(q)
          )
      );
    }

    if (sortMode === 'updated') {
      return [...list].sort(
        (a, b) =>
          (Date.parse(b.latest_modified_time || b.updated_at) || 0) -
          (Date.parse(a.latest_modified_time || a.updated_at) || 0)
      );
    }
    if (sortMode === 'downloads') {
      return [...list].sort((a, b) => b.download_count - a.download_count);
    }
    return [...list].sort((a, b) => a.book_number - b.book_number);
  }, [books, searchQuery, selectedCategory, sortMode]);

  // Organize into intuitive Category Shelves when browsing All books in default sequence order
  const shouldGroupByCategory =
    selectedCategory === 'all' &&
    searchQuery.trim() === '' &&
    sortMode === 'number' &&
    categoryStats.length > 1;

  const groupedCategoryShelves = useMemo(() => {
    if (!shouldGroupByCategory) return [];
    const byCategory = new Map<string, LibraryBook[]>();
    for (const book of filteredBooks) {
      const cat = (book.category || 'Thực Dưỡng Căn Bản').trim();
      const arr = byCategory.get(cat) || [];
      arr.push(book);
      byCategory.set(cat, arr);
    }
    return categoryStats
      .map((c) => ({
        name: c.name,
        books: byCategory.get(c.name) || [],
      }))
      .filter((shelf) => shelf.books.length > 0);
  }, [shouldGroupByCategory, filteredBooks, categoryStats]);

  const openPreview = useCallback((book: LibraryBook, version?: LibraryBookVersion) => {
    const targetVersion =
      version || book.versions.find((v) => v.is_latest) || book.versions[0];
    if (!targetVersion) return;
    setPreviewIframeLoaded(false);
    setVersionsModalBook(null);
    setPreviewState({ book, version: targetVersion });
  }, []);

  const trackOptimisticDownload = useCallback((bookId: string, versionId: string) => {
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId
          ? {
              ...b,
              download_count: b.download_count + 1,
              versions: b.versions.map((v) =>
                v.id === versionId ? { ...v, download_count: v.download_count + 1 } : v
              ),
            }
          : b
      )
    );
    setVersionsModalBook((prev) =>
      prev && prev.id === bookId
        ? {
            ...prev,
            download_count: prev.download_count + 1,
            versions: prev.versions.map((v) =>
              v.id === versionId ? { ...v, download_count: v.download_count + 1 } : v
            ),
          }
        : prev
    );
    setPreviewState((prev) =>
      prev && prev.book.id === bookId
        ? {
            book: {
              ...prev.book,
              download_count: prev.book.download_count + 1,
              versions: prev.book.versions.map((v) =>
                v.id === versionId ? { ...v, download_count: v.download_count + 1 } : v
              ),
            },
            version:
              prev.version.id === versionId
                ? { ...prev.version, download_count: prev.version.download_count + 1 }
                : prev.version,
          }
        : prev
    );
  }, []);

  const gridClassName =
    viewMode === 'list'
      ? 'space-y-4'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-7';

  return (
    <div className="bg-[#FAF8F4] min-h-[78vh] pb-24">
      {/* Editorial Archival Masthead */}
      <section className="bg-white border-b border-[#E7E2D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-[#78716C] mb-5"
          >
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-[#2D4A3E] transition-colors cursor-pointer"
            >
              Trang chủ
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#292524] font-medium">Thư Viện Sách Thực Dưỡng</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#2D4A3E] mb-2">
                Tủ Sách Miễn Phí · Định Dạng PDF
              </p>
              <h1
                className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                Thư Viện Sách Thực Dưỡng Phúc Thọ
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
                Tuyển tập sách và tài liệu thực dưỡng chia sẻ miễn phí cho bạn đọc. Bấm trực tiếp vào bìa sách để đọc thử ngay trên trang hoặc tải bản <span className="font-medium text-[#1C1917]">.pdf</span> mới nhất về máy.
              </p>
            </div>

            {books.length > 0 && config && (
              <div className="pt-4 lg:pt-0 border-t lg:border-t-0 border-[#EFEAE2] text-xs sm:text-sm text-[#57534E] tabular-nums lg:text-right shrink-0 space-y-1">
                <div className="flex flex-wrap lg:justify-end items-center gap-x-2.5 gap-y-1">
                  <span>
                    <strong className="font-semibold text-[#1C1917]">{config.total_books}</strong> đầu sách
                  </span>
                  <span aria-hidden="true" className="text-[#D6D0C6]">·</span>
                  <span>
                    <strong className="font-semibold text-[#1C1917]">{categoryStats.length}</strong> chuyên mục
                  </span>
                  <span aria-hidden="true" className="text-[#D6D0C6]">·</span>
                  <span>
                    <strong className="font-semibold text-[#1C1917]">{config.total_versions}</strong> bản PDF
                  </span>
                </div>
                <div className="text-xs text-[#78716C]">
                  {config.total_downloads.toLocaleString('vi-VN')} lượt tải miễn phí
                  {config.last_synced_at
                    ? ` · Cập nhật ${formatDateVi(config.last_synced_at)}`
                    : ''}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Bookshelf Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-8">
        {/* Error Notice */}
        {loadError && (
          <div
            role="alert"
            className="mb-6 p-4 border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-sm flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Intuitive Category Rail + Search, Sort & Layout Switcher */}
        {books.length > 0 && (
          <div className="mb-8 space-y-5">
            {/* Clean Horizontal Category Tabs */}
            <div className="border-b border-[#E5DFD5]">
              <div
                role="tablist"
                aria-label="Chuyên mục sách thực dưỡng"
                className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px -mb-px"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    selectedCategory === 'all'
                      ? 'border-[#2D4A3E] text-[#2D4A3E]'
                      : 'border-transparent text-[#57534E] hover:text-[#1C1917] hover:border-[#D6D0C6]'
                  }`}
                >
                  Tất cả sách ({books.length})
                </button>
                {categoryStats.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        active
                          ? 'border-[#2D4A3E] text-[#2D4A3E]'
                          : 'border-transparent text-[#57534E] hover:text-[#1C1917] hover:border-[#D6D0C6]'
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search, Sort & View Mode Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên sách, số tập (01, 02...), tác giả, phiên bản..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D8D2C8] text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 justify-between md:justify-end">
                <span className="text-xs text-[#78716C] tabular-nums hidden sm:inline">
                  {filteredBooks.length} / {books.length} đầu sách
                </span>

                <div className="relative flex items-center">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#78716C] absolute left-3 pointer-events-none" />
                  <select
                    aria-label="Sắp xếp danh sách sách"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="pl-8 pr-3 py-2.5 text-xs sm:text-sm bg-white border border-[#D8D2C8] text-[#292524] focus:outline-none focus:border-[#2D4A3E]"
                  >
                    <option value="number">Thứ tự bộ sách (01 → 99)</option>
                    <option value="updated">Mới cập nhật nhất</option>
                    <option value="downloads">Được tải nhiều nhất</option>
                  </select>
                </div>

                {/* Grid / List View Switcher */}
                <div
                  role="group"
                  aria-label="Chế độ hiển thị thư viện"
                  className="inline-flex items-center bg-[#EFEAE1] p-0.5 border border-[#E2DBD0]"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    aria-label="Hiển thị dạng kệ lưới"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'grid'
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#6B645C] hover:text-[#1C1917]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Kệ sách</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    aria-label="Hiển thị dạng danh sách chi tiết"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'list'
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#6B645C] hover:text-[#1C1917]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Danh sách</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Portrait Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-7">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E7E2D9] animate-pulse overflow-hidden"
              >
                <div className="aspect-[3/4] bg-[#EFEBE3] p-6 flex items-center justify-center">
                  <div className="h-full aspect-[2/3] bg-[#E3DDD2]" />
                </div>
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#EDE8DF]" />
                  <div className="h-5 w-4/5 bg-[#EDE8DF]" />
                  <div className="h-3 w-3/5 bg-[#EDE8DF]" />
                  <div className="grid grid-cols-2 gap-2 pt-3">
                    <div className="h-9 bg-[#EDE8DF]" />
                    <div className="h-9 bg-[#EDE8DF]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Clean Reader Empty State (Never exposes root Drive folder links) */}
        {!isLoading && books.length === 0 && (
          <div className="max-w-xl mx-auto bg-white border border-[#E7E2D9] p-8 sm:p-10 text-center">
            <div className="w-12 h-12 mx-auto mb-4 bg-[#F3F6F4] border border-[#DCE6E0] flex items-center justify-center text-[#2D4A3E]">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="font-serif-display text-2xl font-semibold text-[#1C1917]">
              Thư viện sách đang được cập nhật
            </h2>
            <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
              Các đầu sách thực dưỡng định dạng PDF đang được Thực Dưỡng Phúc Thọ biên tập và đồng bộ lên thư viện. Quý bạn đọc vui lòng quay lại sau ít phút hoặc ghé đọc chuyên mục Cẩm Nang Sức Khỏe.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/cam-nang-suc-khoe')}
                className="px-5 py-2.5 bg-[#2D4A3E] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E352B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Đọc Cẩm Nang Sức Khỏe
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/lien-he')}
                className="px-5 py-2.5 bg-white text-[#292524] border border-[#D8D2C8] hover:border-[#2D4A3E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Liên hệ nhận tài liệu
              </button>
            </div>
          </div>
        )}

        {/* No Search / Category Match */}
        {!isLoading && books.length > 0 && filteredBooks.length === 0 && (
          <div className="bg-white border border-[#E7E2D9] p-10 text-center">
            <p className="text-sm text-[#57534E]">
              Không tìm thấy đầu sách phù hợp với bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-3 text-xs font-semibold text-[#2D4A3E] underline cursor-pointer"
            >
              Xem tất cả đầu sách
            </button>
          </div>
        )}

        {/* Organized Category Shelves View (when browsing All books across multiple categories) */}
        {!isLoading && filteredBooks.length > 0 && shouldGroupByCategory && (
          <div className="space-y-12">
            {groupedCategoryShelves.map((shelf, shelfIdx) => (
              <section key={shelf.name} aria-label={`Chuyên mục ${shelf.name}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 mb-6 border-b border-[#E5DFD5]">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-mono text-[#78716C] tabular-nums">
                      {String(shelfIdx + 1).padStart(2, '0')}.
                    </span>
                    <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#1C1917]">
                      {shelf.name}
                    </h2>
                    <span className="text-xs text-[#78716C] tabular-nums">
                      · {shelf.books.length} đầu sách
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCategory(shelf.name)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D4A3E] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <span>Lọc riêng chuyên mục này</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className={gridClassName}>
                  {shelf.books.map((book) => (
                    <BookItemCard
                      key={book.id}
                      book={book}
                      viewMode={viewMode}
                      onPreview={openPreview}
                      onOpenVersions={setVersionsModalBook}
                      onTrackDownload={trackOptimisticDownload}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Single-Category / Search / Custom-Sorted Gallery View */}
        {!isLoading && filteredBooks.length > 0 && !shouldGroupByCategory && (
          <div className={gridClassName}>
            {filteredBooks.map((book) => (
              <BookItemCard
                key={book.id}
                book={book}
                viewMode={viewMode}
                onPreview={openPreview}
                onOpenVersions={setVersionsModalBook}
                onTrackDownload={trackOptimisticDownload}
              />
            ))}
          </div>
        )}
      </div>

      {/* Built-in In-Page Book PDF Preview Reader Modal (Never opens root Drive folder) */}
      {previewState && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-preview-modal-title"
          onClick={() => setPreviewState(null)}
        >
          <div
            className="bg-white border border-[#E7E2D9] w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Preview Top Bar */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#E7E2D9] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#2D4A3E] tabular-nums">
                  {previewState.book.folder_code
                    ? `Sách ${previewState.book.folder_code}`
                    : 'Xem trước PDF'}{' '}
                  · {previewState.book.category || 'Thực Dưỡng Căn Bản'} ·{' '}
                  {formatFileSizeVietnamese(previewState.version.file_size_bytes)}
                </p>
                <h3
                  id="book-preview-modal-title"
                  className="font-serif-display text-base sm:text-lg font-semibold text-[#1C1917] truncate"
                >
                  {previewState.book.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {previewState.book.versions.length > 1 && (
                  <select
                    aria-label="Chọn phiên bản sách để xem trước"
                    value={previewState.version.id}
                    onChange={(e) => {
                      const next = previewState.book.versions.find(
                        (v) => v.id === e.target.value
                      );
                      if (next) {
                        setPreviewIframeLoaded(false);
                        setPreviewState({ book: previewState.book, version: next });
                      }
                    }}
                    className="px-2.5 py-2 text-xs bg-white border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#2D4A3E]"
                  >
                    {previewState.book.versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.version_label}
                        {v.is_latest ? ' (Mới nhất)' : ''}
                      </option>
                    ))}
                  </select>
                )}

                <SocialShareTrigger
                  payload={buildBookSharePayload(previewState.book, previewState.version)}
                  variant="button"
                  label="Chia sẻ sách"
                />

                <a
                  href={getSafeDownloadHref(previewState.version)}
                  download={previewState.version.file_name}
                  onClick={() =>
                    trackOptimisticDownload(previewState.book.id, previewState.version.id)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D4A3E] text-white hover:bg-[#1E352B] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  Tải PDF ({previewState.version.version_label})
                </a>

                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  aria-label="Đóng cửa sổ xem trước sách"
                  className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#E7E2D9]/60 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Embedded PDF Reader Frame */}
            <div className="relative flex-1 bg-[#EAE5DC]">
              {!previewIframeLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-[#57534E]">
                  <BookOpen className="w-6 h-6 text-[#2D4A3E] animate-pulse" />
                  <span>Đang tải bản xem trước sách PDF...</span>
                </div>
              )}

              {getSafePreviewUrl(previewState.version) ? (
                <iframe
                  key={previewState.version.drive_file_id}
                  src={getSafePreviewUrl(previewState.version)!}
                  title={`Xem trước ${previewState.book.title} - ${previewState.version.version_label}`}
                  onLoad={() => setPreviewIframeLoaded(true)}
                  className="w-full h-full border-0 relative z-10"
                  allow="autoplay"
                />
              ) : (
                <div className="h-full flex items-center justify-center p-6 text-sm text-[#57534E]">
                  Không thể hiển thị bản xem trước cho tệp này. Quý khách vui lòng bấm nút &ldquo;Tải PDF&rdquo; ở góc trên để đọc trực tiếp trên máy.
                </div>
              )}
            </div>

            {/* Footer Note */}
            <div className="px-4 sm:px-6 py-2.5 border-t border-[#E7E2D9] bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
              <span className="truncate font-mono text-[11px]">
                {previewState.version.file_name}
                {previewState.version.release_notes
                  ? ` — ${previewState.version.release_notes}`
                  : ''}
              </span>
              <span className="tabular-nums shrink-0">
                Cập nhật{' '}
                {formatDateVi(
                  previewState.version.drive_modified_time || previewState.version.updated_at
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Version History Modal (All PDF Editions + Uncropped Book Cover) */}
      {versionsModalBook && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-versions-modal-title"
          onClick={() => setVersionsModalBook(null)}
        >
          <div
            className="bg-white border border-[#E7E2D9] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#E7E2D9] bg-[#FAF8F4] flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <BookCoverShowcase
                  book={versionsModalBook}
                  latestVersion={
                    versionsModalBook.versions.find((v) => v.is_latest) ||
                    versionsModalBook.versions[0]
                  }
                  onPreview={() => openPreview(versionsModalBook)}
                  variant="modal"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#2D4A3E] tabular-nums">
                    {versionsModalBook.folder_code
                      ? `Sách số ${versionsModalBook.folder_code}`
                      : 'Thư Viện Phúc Thọ'}{' '}
                    · {versionsModalBook.category || 'Thực Dưỡng Căn Bản'} ·{' '}
                    {versionsModalBook.version_count} phiên bản PDF
                  </p>
                  <h3
                    id="book-versions-modal-title"
                    className="mt-1 font-serif-display text-xl sm:text-2xl font-semibold text-[#1C1917] leading-snug"
                  >
                    {versionsModalBook.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#57534E] tabular-nums">
                    {versionsModalBook.author || 'Thực Dưỡng Phúc Thọ'} ·{' '}
                    {versionsModalBook.download_count.toLocaleString('vi-VN')} lượt tải tổng
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVersionsModalBook(null)}
                aria-label="Đóng danh sách phiên bản"
                className="p-1.5 text-[#78716C] hover:text-[#1C1917] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto space-y-5">
              {versionsModalBook.description && (
                <p className="text-sm text-[#44403C] leading-relaxed">
                  {versionsModalBook.description}
                </p>
              )}

              <SocialShareBar
                payload={buildBookSharePayload(versionsModalBook)}
                heading="Chia sẻ sách PDF này"
                compact
              />

              <div>
                <h4 className="text-xs font-semibold tracking-wider uppercase text-[#78716C] mb-3">
                  Chọn phiên bản để xem trước hoặc tải (.PDF)
                </h4>
                <div className="divide-y divide-[#E7E2D9] border border-[#E7E2D9]">
                  {versionsModalBook.versions.map((ver) => (
                    <div
                      key={ver.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        ver.is_latest ? 'bg-[#F6FAF7]' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="w-4 h-4 text-[#2D4A3E] shrink-0" />
                          <span className="text-sm font-semibold text-[#1C1917]">
                            {ver.version_label}
                          </span>
                          {ver.is_latest && (
                            <span className="text-xs font-semibold text-[#2D4A3E]">
                              · Bản mới nhất
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#78716C] truncate font-mono">
                          {ver.file_name}
                        </p>
                        <p className="text-xs text-[#57534E] tabular-nums">
                          {formatFileSizeVietnamese(ver.file_size_bytes)} · Cập nhật{' '}
                          {formatDateVi(ver.drive_modified_time || ver.updated_at)} ·{' '}
                          {ver.download_count.toLocaleString('vi-VN')} lượt tải
                        </p>
                        {ver.release_notes && (
                          <p className="text-xs text-[#44403C] pt-1 leading-relaxed">
                            Ghi chú: {ver.release_notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openPreview(versionsModalBook, ver)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2D4A3E] bg-white border border-[#2D4A3E] hover:bg-[#F3F6F4] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          Xem trước
                        </button>
                        <a
                          href={getSafeDownloadHref(ver)}
                          download={ver.file_name}
                          onClick={() => trackOptimisticDownload(versionsModalBook.id, ver.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            ver.is_latest
                              ? 'bg-[#2D4A3E] text-white hover:bg-[#1E352B]'
                              : 'bg-[#F5F3EF] text-[#1C1917] border border-[#D8D2C8] hover:bg-[#EAE5DC]'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5 shrink-0" />
                          Tải PDF
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
