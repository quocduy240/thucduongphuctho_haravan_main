import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen,
  Download,
  Search,
  History,
  Eye,
  X,
  FileText,
  Layers,
  AlertCircle,
} from 'lucide-react';
import type {
  LibraryBook,
  LibraryBookVersion,
  LibraryConfigSummary,
} from '../types/bookLibrary';
import { PhucThoApi } from '../services/api';
import {
  buildDrivePreviewUrl,
  formatFileSizeVietnamese,
  isValidDriveId,
} from '../utils/bookLibraryDrive';

interface BookLibraryPageProps {
  onNavigate: (path: string) => void;
}

type SortMode = 'number' | 'updated' | 'downloads';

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

const EditorialBookCover: React.FC<{
  book: LibraryBook;
  onPreview: () => void;
}> = ({ book, onPreview }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onPreview}
      aria-label={`Xem trước sách ${book.title}`}
      className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F1EA] border-b border-[#E7E5E4] text-left cursor-pointer group/cover block"
    >
      {book.cover_url && !imgFailed ? (
        <>
          <img
            src={book.cover_url}
            alt={`Bìa sách ${book.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover/cover:scale-[1.03]"
          />
          {book.folder_code && (
            <span className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#2D4A3E] border border-[#E7E5E4] tabular-nums">
              TẬP {book.folder_code}
            </span>
          )}
        </>
      ) : (
        <div className="relative h-full w-full p-5 flex flex-col justify-between select-none">
          <div className="absolute inset-3 border border-[#D8D1C5]/80 pointer-events-none" />
          <div className="relative z-10 flex items-center justify-between text-[11px] tracking-[0.14em] uppercase text-[#6B705C]">
            <span>Tủ Sách Phúc Thọ</span>
            <span className="tabular-nums font-semibold text-[#2D4A3E]">
              {book.folder_code ? `SỐ ${book.folder_code}` : 'PDF'}
            </span>
          </div>
          <div className="relative z-10 my-auto py-2">
            <div className="font-serif-display text-xl sm:text-[21px] font-semibold text-[#1F2E27] leading-snug line-clamp-3">
              {book.title}
            </div>
          </div>
          <div className="relative z-10 flex items-center justify-between text-[11px] text-[#78716C] border-t border-[#DFD8CB] pt-2.5">
            <span className="truncate pr-2">{book.author || 'Thực Dưỡng Phúc Thọ'}</span>
            <span className="shrink-0 font-medium text-[#2D4A3E]">
              {book.latest_version_label || 'PDF'}
            </span>
          </div>
        </div>
      )}

      {/* Subtle hover preview affordance */}
      <span className="absolute bottom-3 right-3 bg-[#1C1917]/85 text-white text-[11px] font-medium px-2.5 py-1.5 inline-flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover/cover:opacity-100 transition-opacity">
        <Eye className="w-3.5 h-3.5" />
        Đọc thử PDF
      </span>
    </button>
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

  // Preview Reader state (book + active version inside embedded PDF viewer)
  const [previewState, setPreviewState] = useState<{
    book: LibraryBook;
    version: LibraryBookVersion;
  } | null>(null);
  const [previewIframeLoaded, setPreviewIframeLoaded] = useState(false);

  // Version history modal state
  const [versionsModalBook, setVersionsModalBook] = useState<LibraryBook | null>(null);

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

  // Build ordered categories with live book counts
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

  const openPreview = (book: LibraryBook, version?: LibraryBookVersion) => {
    const targetVersion =
      version || book.versions.find((v) => v.is_latest) || book.versions[0];
    if (!targetVersion) return;
    setPreviewIframeLoaded(false);
    setVersionsModalBook(null);
    setPreviewState({ book, version: targetVersion });
  };

  const trackOptimisticDownload = (bookId: string, versionId: string) => {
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
  };

  return (
    <div className="bg-[#FAF8F5] min-h-[75vh] pb-20">
      {/* Editorial Masthead */}
      <section className="bg-white border-b border-[#E7E5E4]">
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
            <span>/</span>
            <span className="text-[#292524] font-medium">Thư Viện Sách Thực Dưỡng</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2D4A3E] mb-2">
                Tài Liệu Thực Dưỡng Miễn Phí · Định Dạng PDF
              </p>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight leading-tight">
                Thư Viện Sách Thực Dưỡng Phúc Thọ
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
                Tuyển tập sách và tài liệu thực dưỡng hiện đại chia sẻ hoàn toàn miễn phí cho bạn đọc. Chọn danh mục sách bên dưới để xem trước nội dung trực tiếp hoặc tải tệp <span className="font-medium text-[#292524]">.pdf</span> mới nhất về máy.
              </p>
            </div>

            {books.length > 0 && config && (
              <div className="text-xs sm:text-sm text-[#57534E] tabular-nums lg:text-right shrink-0 space-y-1">
                <div>
                  <span className="font-semibold text-[#1C1917]">{config.total_books}</span> đầu sách
                  <span className="mx-2 text-[#D6D3D1]">·</span>
                  <span className="font-semibold text-[#1C1917]">{categoryStats.length}</span> danh mục
                  <span className="mx-2 text-[#D6D3D1]">·</span>
                  <span className="font-semibold text-[#1C1917]">{config.total_versions}</span> bản PDF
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

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7">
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

        {/* Book Categories Strip + Search & Sort Controls */}
        {books.length > 0 && (
          <div className="mb-8 space-y-4">
            {/* Editorial Category Tabs */}
            <div className="bg-white border border-[#E7E5E4] px-4 py-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78716C] mb-2.5">
                <Layers className="w-3.5 h-3.5 text-[#2D4A3E]" />
                <span>Danh mục sách</span>
              </div>
              <div
                role="tablist"
                aria-label="Danh mục sách thực dưỡng"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer tabular-nums ${
                    selectedCategory === 'all'
                      ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                      : 'bg-[#FAF8F5] text-[#44403C] border-[#E7E5E4] hover:border-[#2D4A3E] hover:text-[#2D4A3E]'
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
                      className={`px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                          : 'bg-[#FAF8F5] text-[#44403C] border-[#E7E5E4] hover:border-[#2D4A3E] hover:text-[#2D4A3E]'
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search & Sort Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên sách, số tập (01, 02...), tác giả, phiên bản..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D6D3D1] text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-[#78716C] tabular-nums hidden sm:inline">
                  Hiển thị {filteredBooks.length} / {books.length} đầu sách
                </span>
                <select
                  aria-label="Sắp xếp danh sách sách"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="px-3 py-2.5 text-xs sm:text-sm bg-white border border-[#D6D3D1] text-[#292524] focus:outline-none focus:border-[#2D4A3E]"
                >
                  <option value="number">Sắp xếp: Thứ tự bộ sách (01 → 99)</option>
                  <option value="updated">Sắp xếp: Mới cập nhật nhất</option>
                  <option value="downloads">Sắp xếp: Được tải nhiều nhất</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E7E5E4] animate-pulse overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#EDEAE4]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#EDEAE4]" />
                  <div className="h-5 w-4/5 bg-[#EDEAE4]" />
                  <div className="h-3 w-3/5 bg-[#EDEAE4]" />
                  <div className="h-10 w-full bg-[#EDEAE4] mt-4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Clean Reader Empty State (No root folder links exposed) */}
        {!isLoading && books.length === 0 && (
          <div className="max-w-xl mx-auto bg-white border border-[#E7E5E4] p-8 sm:p-10 text-center">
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
                className="px-5 py-2.5 bg-[#2D4A3E] text-white text-xs sm:text-sm font-semibold hover:bg-[#1F352C] transition-colors cursor-pointer"
              >
                Đọc Cẩm Nang Sức Khỏe
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/lien-he')}
                className="px-5 py-2.5 bg-white text-[#292524] border border-[#D6D3D1] hover:border-[#2D4A3E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Liên hệ nhận tài liệu
              </button>
            </div>
          </div>
        )}

        {/* No Search / Category Match */}
        {!isLoading && books.length > 0 && filteredBooks.length === 0 && (
          <div className="bg-white border border-[#E7E5E4] p-10 text-center">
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

        {/* Editorial Book Grid */}
        {!isLoading && filteredBooks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBooks.map((book) => {
              const latestVersion =
                book.versions.find((v) => v.is_latest) || book.versions[0];
              const downloadHref = latestVersion ? getSafeDownloadHref(latestVersion) : '';

              return (
                <article
                  key={book.id}
                  className="bg-white border border-[#E7E5E4] hover:border-[#C7C2B8] transition-colors flex flex-col"
                >
                  <EditorialBookCover
                    book={book}
                    onPreview={() => openPreview(book, latestVersion)}
                  />

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs text-[#78716C] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="font-semibold text-[#2D4A3E]">
                        {book.folder_code ? `Sách ${book.folder_code}` : 'Sách PDF'}
                      </span>
                      <span>·</span>
                      <span>{book.category || 'Thực Dưỡng Căn Bản'}</span>
                      <span>·</span>
                      <span>{book.latest_version_label || 'PDF'}</span>
                      <span>·</span>
                      <span>{formatFileSizeVietnamese(book.latest_file_size_bytes)}</span>
                    </div>

                    <h2 className="mt-2 font-serif-display text-lg font-semibold text-[#1C1917] leading-snug">
                      {book.title}
                    </h2>

                    <p className="mt-1 text-xs text-[#57534E]">{book.author}</p>

                    {book.description && (
                      <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                        {book.description}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="pt-3 border-t border-[#F0EDE8] text-xs text-[#78716C] tabular-nums flex items-center justify-between gap-2">
                        <span>
                          Cập nhật {formatDateVi(book.latest_modified_time || book.updated_at)}
                        </span>
                        <span>{book.download_count.toLocaleString('vi-VN')} lượt tải</span>
                      </div>

                      {/* Primary Action Row: Direct PDF Download + Built-in Preview */}
                      {latestVersion && (
                        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => openPreview(book, latestVersion)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white text-[#2D4A3E] border border-[#2D4A3E] hover:bg-[#F3F6F4] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4 shrink-0" />
                            Xem trước
                          </button>

                          <a
                            href={downloadHref}
                            download={latestVersion.file_name}
                            onClick={() => trackOptimisticDownload(book.id, latestVersion.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#2D4A3E] text-white hover:bg-[#1F352C] text-xs sm:text-sm font-semibold transition-colors"
                          >
                            <Download className="w-4 h-4 shrink-0" />
                            Tải PDF
                          </a>
                        </div>
                      )}

                      {/* Multi-version Switcher Link (Shown when > 1 PDF version exists) */}
                      {book.version_count > 1 && (
                        <button
                          type="button"
                          onClick={() => setVersionsModalBook(book)}
                          className="mt-2.5 w-full py-1.5 text-xs font-medium text-[#57534E] hover:text-[#2D4A3E] inline-flex items-center justify-center gap-1.5 border-t border-[#F5F2EC] cursor-pointer tabular-nums"
                        >
                          <History className="w-3.5 h-3.5" />
                          Xem tất cả {book.version_count} phiên bản PDF của sách này
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Built-in In-Page Book PDF Preview Reader Modal (Never opens root Drive folder) */}
      {previewState && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-preview-modal-title"
          onClick={() => setPreviewState(null)}
        >
          <div
            className="bg-white border border-[#E7E5E4] w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Preview Top Bar */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#E7E5E4] bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2D4A3E] tabular-nums">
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
                    className="px-2.5 py-2 text-xs bg-white border border-[#D6D3D1] text-[#1C1917] focus:outline-none focus:border-[#2D4A3E]"
                  >
                    {previewState.book.versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.version_label}
                        {v.is_latest ? ' (Mới nhất)' : ''}
                      </option>
                    ))}
                  </select>
                )}

                <a
                  href={getSafeDownloadHref(previewState.version)}
                  download={previewState.version.file_name}
                  onClick={() =>
                    trackOptimisticDownload(previewState.book.id, previewState.version.id)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D4A3E] text-white hover:bg-[#1F352C] text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải PDF ({previewState.version.version_label})
                </a>

                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  aria-label="Đóng cửa sổ xem trước sách"
                  className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#E7E5E4]/60 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Embedded PDF Reader Frame */}
            <div className="relative flex-1 bg-[#EAE6DF]">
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

            {/* Footer Note with Release Notes if present */}
            <div className="px-4 sm:px-6 py-2.5 border-t border-[#E7E5E4] bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
              <span className="truncate font-mono text-[11px]">
                {previewState.version.file_name}
                {previewState.version.release_notes
                  ? ` — ${previewState.version.release_notes}`
                  : ''}
              </span>
              <span className="tabular-nums shrink-0">
                Cập nhật {formatDateVi(previewState.version.drive_modified_time || previewState.version.updated_at)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Version History Modal (All PDF Editions of a Book) */}
      {versionsModalBook && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-versions-modal-title"
          onClick={() => setVersionsModalBook(null)}
        >
          <div
            className="bg-white border border-[#E7E5E4] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#E7E5E4] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2D4A3E] tabular-nums">
                  {versionsModalBook.folder_code
                    ? `Sách số ${versionsModalBook.folder_code}`
                    : 'Thư Viện Phúc Thọ'}{' '}
                  · {versionsModalBook.category || 'Thực Dưỡng Căn Bản'} ·{' '}
                  {versionsModalBook.version_count} phiên bản PDF
                </p>
                <h3
                  id="book-versions-modal-title"
                  className="mt-1 font-serif-display text-2xl font-semibold text-[#1C1917] leading-snug"
                >
                  {versionsModalBook.title}
                </h3>
                <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                  {versionsModalBook.author} ·{' '}
                  {versionsModalBook.download_count.toLocaleString('vi-VN')} lượt tải tổng
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVersionsModalBook(null)}
                aria-label="Đóng danh sách phiên bản"
                className="p-1.5 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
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

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-3">
                  Chọn phiên bản để xem trước hoặc tải (.PDF)
                </h4>
                <div className="divide-y divide-[#E7E5E4] border border-[#E7E5E4]">
                  {versionsModalBook.versions.map((ver) => (
                    <div
                      key={ver.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        ver.is_latest ? 'bg-[#F8FAF8]' : 'bg-white'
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
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2D4A3E] bg-white border border-[#2D4A3E] hover:bg-[#F3F6F4] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem trước
                        </button>
                        <a
                          href={getSafeDownloadHref(ver)}
                          download={ver.file_name}
                          onClick={() => trackOptimisticDownload(versionsModalBook.id, ver.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-colors ${
                            ver.is_latest
                              ? 'bg-[#2D4A3E] text-white hover:bg-[#1F352C]'
                              : 'bg-[#F5F5F4] text-[#1C1917] border border-[#D6D3D1] hover:bg-[#E7E5E4]'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5" />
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
