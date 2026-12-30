import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Download,
  RefreshCw,
  Search,
  History,
  ExternalLink,
  FolderOpen,
  X,
  FileText,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from 'lucide-react';
import type {
  LibraryBook,
  LibraryBookVersion,
  LibraryConfigSummary,
} from '../types/bookLibrary';
import { PhucThoApi } from '../services/api';
import {
  getCachedGoogleAccessToken,
  getCachedGoogleUser,
  logoutGoogleAccount,
  signInWithGoogleDrive,
  subscribeGoogleAuthUser,
  GoogleUnauthorizedDomainError,
} from '../services/googleAuth';
import {
  DEFAULT_DRIVE_ROOT_FOLDER_URL,
  formatFileSizeVietnamese,
} from '../utils/bookLibraryDrive';

interface BookLibraryPageProps {
  onNavigate: (path: string) => void;
}

type SortMode = 'number' | 'updated' | 'downloads';

function formatDateVi(iso?: string | null): string {
  if (!iso) return 'Chưa cập nhật';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Chưa cập nhật';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(ts));
}

function formatDateTimeVi(iso?: string | null): string {
  if (!iso) return 'Chưa đồng bộ';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Chưa đồng bộ';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(ts));
}

const GoogleLogoMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
    />
    <path
      fill="#FBBC05"
      d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
    />
    <path
      fill="#EA4335"
      d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
    />
  </svg>
);

const EditorialBookCover: React.FC<{
  book: LibraryBook;
}> = ({ book }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (book.cover_url && !imgFailed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F0EA] border-b border-[#E7E5E4]">
        <img
          src={book.cover_url}
          alt={`Bìa sách ${book.title}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {book.folder_code && (
          <span className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#2D4A3E] border border-[#E7E5E4] tabular-nums">
            TẬP {book.folder_code}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F1EA] border-b border-[#E7E5E4] p-5 flex flex-col justify-between select-none">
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
  );
};

export const BookLibraryPage: React.FC<BookLibraryPageProps> = ({ onNavigate }) => {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [config, setConfig] = useState<LibraryConfigSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('number');

  const [selectedBook, setSelectedBook] = useState<LibraryBook | null>(null);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(
    () => getCachedGoogleUser()?.email || null
  );
  const [hasDriveToken, setHasDriveToken] = useState<boolean>(() =>
    Boolean(getCachedGoogleAccessToken())
  );

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    detailUrl?: string;
  } | null>(null);

  const autoSyncTriggeredRef = useRef(false);

  const fetchLibrary = useCallback(async () => {
    try {
      const data = await PhucThoApi.getLibraryBooks();
      setBooks(data.books || []);
      setCategories(data.categories || []);
      setConfig(data.config || null);
      if (data.config?.last_sync_error) {
        setFeedback({
          type: 'error',
          message: data.config.last_sync_error,
        });
      }
      return data;
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể tải danh mục Thư Viện Sách. Vui lòng thử lại.',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const runGoogleDriveSync = useCallback(
    async (providedToken?: string, silent = false) => {
      const token = providedToken || getCachedGoogleAccessToken() || '';
      if (!token && !config?.server_api_key_configured) {
        return;
      }
      setIsSyncing(true);
      if (!silent) setFeedback(null);
      try {
        const res = await PhucThoApi.syncLibraryFromGoogleDrive(token || undefined);
        await fetchLibrary();
        if (!silent) {
          const { books_found, books_added, versions_found, versions_added } = res.summary;
          setFeedback({
            type: 'success',
            message: `Đồng bộ thành công từ Google Drive: ${books_found} đầu sách (${
              books_added > 0 ? `+${books_added} sách mới` : 'đã cập nhật'
            }), ${versions_found} tệp PDF (${
              versions_added > 0 ? `+${versions_added} phiên bản mới` : 'đầy đủ phiên bản'
            }).`,
          });
        }
      } catch (err) {
        if (!silent) {
          setFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Không thể đồng bộ thư mục Google Drive lúc này.',
          });
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [config?.server_api_key_configured, fetchLibrary]
  );

  useEffect(() => {
    const unsubscribe = subscribeGoogleAuthUser((user) => {
      setGoogleUserEmail(user?.email || null);
      setHasDriveToken(Boolean(getCachedGoogleAccessToken()));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    void fetchLibrary().then((data) => {
      // Auto-sync silently if the user already holds a Google Drive token in memory and data is stale
      if (
        !autoSyncTriggeredRef.current &&
        data?.stale &&
        getCachedGoogleAccessToken()
      ) {
        autoSyncTriggeredRef.current = true;
        void runGoogleDriveSync(getCachedGoogleAccessToken() || undefined, true);
      }
    });
  }, [fetchLibrary, runGoogleDriveSync]);

  const handleConnectAndSyncGoogleDrive = async () => {
    setFeedback(null);
    setIsSyncing(true);
    try {
      const result = await signInWithGoogleDrive();
      setGoogleUserEmail(result.user.email || null);
      setHasDriveToken(Boolean(result.accessToken));
      await runGoogleDriveSync(result.accessToken, false);
    } catch (err) {
      setIsSyncing(false);
      if (err instanceof GoogleUnauthorizedDomainError) {
        setFeedback({
          type: 'error',
          message: err.message,
          detailUrl: err.consoleUrl,
        });
      } else {
        setFeedback({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Không thể kết nối Google Drive. Vui lòng thử lại.',
        });
      }
    }
  };

  const handleDisconnectGoogle = async () => {
    await logoutGoogleAccount();
    setGoogleUserEmail(null);
    setHasDriveToken(false);
  };

  const handleDownloadVersion = async (book: LibraryBook, version: LibraryBookVersion) => {
    setFeedback(null);
    const token = getCachedGoogleAccessToken();

    // Update UI download counter optimistically
    setBooks((prev) =>
      prev.map((b) =>
        b.id === book.id
          ? {
              ...b,
              download_count: b.download_count + 1,
              versions: b.versions.map((v) =>
                v.id === version.id ? { ...v, download_count: v.download_count + 1 } : v
              ),
            }
          : b
      )
    );
    setSelectedBook((prev) =>
      prev && prev.id === book.id
        ? {
            ...prev,
            download_count: prev.download_count + 1,
            versions: prev.versions.map((v) =>
              v.id === version.id ? { ...v, download_count: v.download_count + 1 } : v
            ),
          }
        : prev
    );

    if (token) {
      setDownloadingFileId(version.drive_file_id);
      try {
        await PhucThoApi.downloadLibraryPdfAuthenticated(
          version.drive_file_id,
          version.file_name,
          token
        );
        return;
      } catch {
        // Fallback to direct public download endpoint below
      } finally {
        setDownloadingFileId(null);
      }
    }

    const link = document.createElement('a');
    link.href = version.download_url || `/api/library/download/${encodeURIComponent(version.drive_file_id)}`;
    link.download = version.file_name;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = books;
    if (selectedCategory !== 'all') {
      list = list.filter((b) => b.category === selectedCategory);
    }
    if (q) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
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

  const rootFolderUrl = config?.root_folder_url || DEFAULT_DRIVE_ROOT_FOLDER_URL;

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
                Tài Liệu Miễn Phí · Định Dạng PDF
              </p>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight leading-tight">
                Thư Viện Sách Thực Dưỡng Phúc Thọ
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
                Kho sách và tài liệu thực dưỡng hiện đại chia sẻ miễn phí cho cộng đồng. Mỗi đầu sách được lưu trữ khoa học theo số thứ tự, tự động cập nhật khi có đầu sách mới và lưu đầy đủ các phiên bản tái bản để bạn dễ dàng tra cứu, tải về định dạng PDF.
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
              {books.length > 0 && config && (
                <div className="text-xs sm:text-sm text-[#57534E] tabular-nums">
                  <span className="font-semibold text-[#1C1917]">{config.total_books}</span> đầu sách
                  <span className="mx-2 text-[#D6D3D1]">·</span>
                  <span className="font-semibold text-[#1C1917]">{config.total_versions}</span> phiên bản PDF
                  <span className="mx-2 text-[#D6D3D1]">·</span>
                  <span className="font-semibold text-[#1C1917]">
                    {config.total_downloads.toLocaleString('vi-VN')}
                  </span>{' '}
                  lượt tải
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                {hasDriveToken || config?.server_api_key_configured ? (
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void runGoogleDriveSync()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#2D4A3E] bg-[#F3F6F4] border border-[#C9D8D0] hover:bg-[#E7EFEA] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Đang quét sách mới...' : 'Cập nhật sách mới từ Drive'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void handleConnectAndSyncGoogleDrive()}
                    className="inline-flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#1F1F1F] bg-white border border-[#DADCE0] hover:bg-[#F8F9FA] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <GoogleLogoMark />
                    {isSyncing ? 'Đang kết nối Google Drive...' : 'Đồng bộ Google Drive'}
                  </button>
                )}

                <a
                  href={rootFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] border border-[#E7E5E4] bg-white hover:text-[#2D4A3E] hover:border-[#2D4A3E] transition-colors"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Thư mục gốc Drive
                  <ArrowUpRight className="w-3 h-3" />
                </a>

                {googleUserEmail && (
                  <button
                    type="button"
                    onClick={() => void handleDisconnectGoogle()}
                    title={`Đang kết nối: ${googleUserEmail}`}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#78716C] hover:text-[#1C1917] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline max-w-[140px] truncate">{googleUserEmail}</span>
                  </button>
                )}
              </div>

              {config?.last_synced_at && (
                <p className="text-[11px] text-[#78716C] tabular-nums">
                  Cập nhật gần nhất: {formatDateTimeVi(config.last_synced_at)}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Status Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`mb-6 p-4 border flex items-start justify-between gap-4 text-sm ${
              feedback.type === 'success'
                ? 'bg-[#F2F7F4] border-[#BBD4C6] text-[#1E3B2E]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              )}
              <div className="space-y-1">
                <p>{feedback.message}</p>
                {feedback.detailUrl && (
                  <a
                    href={feedback.detailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs underline font-medium"
                  >
                    Mở cấu hình Firebase Auth Domains
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Đóng thông báo"
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filter & Search Bar (Shown when library has books) */}
        {books.length > 0 && (
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E7E5E4]">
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

            <div className="flex flex-wrap items-center gap-2.5">
              {categories.length > 1 && (
                <select
                  aria-label="Lọc theo chuyên mục sách"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2.5 text-xs sm:text-sm bg-white border border-[#D6D3D1] text-[#292524] focus:outline-none focus:border-[#2D4A3E]"
                >
                  <option value="all">Tất cả chuyên mục ({books.length})</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Sắp xếp danh sách sách"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="px-3 py-2.5 text-xs sm:text-sm bg-white border border-[#D6D3D1] text-[#292524] focus:outline-none focus:border-[#2D4A3E]"
              >
                <option value="number">Sắp xếp: Thứ tự thư mục (01 → 99)</option>
                <option value="updated">Sắp xếp: Mới cập nhật nhất</option>
                <option value="downloads">Sắp xếp: Được tải nhiều nhất</option>
              </select>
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

        {/* Real Empty / Initial Google Drive Connect State (Strictly Zero Fake Data) */}
        {!isLoading && books.length === 0 && (
          <div className="max-w-2xl mx-auto bg-white border border-[#E7E5E4] p-8 sm:p-10 text-center">
            <div className="w-12 h-12 mx-auto mb-5 bg-[#F3F6F4] border border-[#DCE6E0] flex items-center justify-center text-[#2D4A3E]">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="font-serif-display text-2xl font-semibold text-[#1C1917]">
              Kết nối Google Drive để đồng bộ Thư Viện Sách
            </h2>
            <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
              Thư viện đọc trực tiếp từ thư mục Google Drive gốc của Thực Dưỡng Phúc Thọ. Mọi thư mục con đánh số theo chuẩn{' '}
              <code className="px-1.5 py-0.5 bg-[#F5F5F4] text-[#292524] text-xs">
                01_ten_sach
              </code>
              ,{' '}
              <code className="px-1.5 py-0.5 bg-[#F5F5F4] text-[#292524] text-xs">
                02_ten_sach
              </code>{' '}
              và các tệp <code className="px-1.5 py-0.5 bg-[#F5F5F4] text-[#292524] text-xs">.pdf</code> bên trong sẽ tự động hiển thị kèm đầy đủ lịch sử phiên bản.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              {config?.server_api_key_configured ? (
                <>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void runGoogleDriveSync()}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2D4A3E] hover:bg-[#1F352C] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Đang quét thư mục Google Drive...' : 'Quét & Đồng bộ từ Google Drive'}
                  </button>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void handleConnectAndSyncGoogleDrive()}
                    className="inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-medium text-[#1F1F1F] bg-white border border-[#DADCE0] hover:bg-[#F8F9FA] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <GoogleLogoMark />
                    Đăng nhập Google (thư mục riêng tư)
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void handleConnectAndSyncGoogleDrive()}
                  className="inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-medium text-[#1F1F1F] bg-white border border-[#DADCE0] hover:bg-[#F8F9FA] shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  <GoogleLogoMark />
                  {isSyncing
                    ? 'Đang quét thư mục Google Drive...'
                    : 'Đăng nhập Google & Đồng bộ thư viện'}
                </button>
              )}

              <a
                href={rootFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#2D4A3E] hover:underline"
              >
                Mở thư mục gốc trên Drive
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E7E5E4] text-left grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#57534E]">
              <div>
                <p className="font-semibold text-[#1C1917] mb-1">1. Quy ước thư mục sách</p>
                <p>
                  Tạo thư mục con <span className="font-mono text-[#292524]">01_ten_sach</span>,{' '}
                  <span className="font-mono text-[#292524]">02_ten_sach</span> trong thư mục gốc. Có thể đặt thêm ảnh bìa{' '}
                  <span className="font-mono text-[#292524]">cover.jpg</span>.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#1C1917] mb-1">2. Quản lý nhiều phiên bản PDF</p>
                <p>
                  Đặt nhiều tệp PDF trong cùng thư mục sách (ví dụ{' '}
                  <span className="font-mono text-[#292524]">v1.pdf</span>,{' '}
                  <span className="font-mono text-[#292524]">v2.pdf</span> hoặc{' '}
                  <span className="font-mono text-[#292524]">2026-03.pdf</span>) — hệ thống tự nhận bản mới nhất và lưu bản cũ.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* No Search Match */}
        {!isLoading && books.length > 0 && filteredBooks.length === 0 && (
          <div className="bg-white border border-[#E7E5E4] p-10 text-center">
            <p className="text-sm text-[#57534E]">
              Không tìm thấy đầu sách phù hợp với từ khóa "{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-3 text-xs font-semibold text-[#2D4A3E] underline cursor-pointer"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          </div>
        )}

        {/* Book Grid */}
        {!isLoading && filteredBooks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBooks.map((book) => {
              const latestVersion =
                book.versions.find((v) => v.is_latest) || book.versions[0];
              const isDownloadingThis =
                latestVersion && downloadingFileId === latestVersion.drive_file_id;

              return (
                <article
                  key={book.id}
                  className="group bg-white border border-[#E7E5E4] hover:border-[#C7C2B8] transition-colors flex flex-col"
                >
                  <EditorialBookCover book={book} />

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs text-[#78716C] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="font-semibold text-[#2D4A3E]">
                        {book.folder_code ? `Sách ${book.folder_code}` : 'Sách PDF'}
                      </span>
                      <span>·</span>
                      <span>{book.latest_version_label || 'Bản chuẩn'}</span>
                      <span>·</span>
                      <span>{formatFileSizeVietnamese(book.latest_file_size_bytes)}</span>
                    </div>

                    <h2 className="mt-2 font-serif-display text-lg font-semibold text-[#1C1917] leading-snug">
                      {book.title}
                    </h2>

                    <p className="mt-1 text-xs text-[#57534E]">
                      {book.author}
                      {book.category ? ` · ${book.category}` : ''}
                    </p>

                    {book.description && (
                      <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                        {book.description}
                      </p>
                    )}

                    <div className="mt-4 pt-3 border-t border-[#F0EDE8] text-xs text-[#78716C] tabular-nums flex items-center justify-between gap-2">
                      <span>Cập nhật {formatDateVi(book.latest_modified_time || book.updated_at)}</span>
                      <span>{book.download_count.toLocaleString('vi-VN')} lượt tải</span>
                    </div>

                    <div className="mt-4 pt-1 flex items-center gap-2.5">
                      {latestVersion && (
                        <button
                          type="button"
                          disabled={Boolean(isDownloadingThis)}
                          onClick={() => void handleDownloadVersion(book, latestVersion)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2D4A3E] text-white text-xs sm:text-sm font-semibold hover:bg-[#1F352C] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Download className="w-4 h-4 shrink-0" />
                          {isDownloadingThis ? 'Đang tải PDF...' : 'Tải PDF miễn phí'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedBook(book)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white text-[#292524] border border-[#D6D3D1] hover:border-[#2D4A3E] hover:text-[#2D4A3E] text-xs font-semibold transition-colors cursor-pointer shrink-0 tabular-nums"
                      >
                        <History className="w-3.5 h-3.5" />
                        {book.version_count > 1
                          ? `${book.version_count} phiên bản`
                          : 'Chi tiết'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Version History & Free PDF Download Modal */}
      {selectedBook && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-versions-modal-title"
          onClick={() => setSelectedBook(null)}
        >
          <div
            className="bg-white border border-[#E7E5E4] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#E7E5E4] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2D4A3E] tabular-nums">
                  {selectedBook.folder_code
                    ? `Sách số ${selectedBook.folder_code}`
                    : 'Thư Viện Phúc Thọ'}{' '}
                  · {selectedBook.version_count} phiên bản PDF
                </p>
                <h3
                  id="book-versions-modal-title"
                  className="mt-1 font-serif-display text-2xl font-semibold text-[#1C1917] leading-snug"
                >
                  {selectedBook.title}
                </h3>
                <p className="mt-1 text-xs text-[#57534E]">
                  {selectedBook.author}
                  {selectedBook.category ? ` · ${selectedBook.category}` : ''} ·{' '}
                  <span className="tabular-nums">
                    {selectedBook.download_count.toLocaleString('vi-VN')} lượt tải tổng
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                aria-label="Đóng danh sách phiên bản"
                className="p-1.5 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto space-y-5">
              {selectedBook.description && (
                <p className="text-sm text-[#44403C] leading-relaxed">
                  {selectedBook.description}
                </p>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-3">
                  Danh sách các phiên bản (.PDF)
                </h4>
                <div className="divide-y divide-[#E7E5E4] border border-[#E7E5E4]">
                  {selectedBook.versions.map((ver) => {
                    const isDownloading = downloadingFileId === ver.drive_file_id;
                    return (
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
                                · Bản mới nhất (khuyên dùng)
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
                          <a
                            href={ver.preview_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#44403C] bg-white border border-[#D6D3D1] hover:border-[#2D4A3E] hover:text-[#2D4A3E] transition-colors"
                          >
                            Xem trước
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            disabled={isDownloading}
                            onClick={() => void handleDownloadVersion(selectedBook, ver)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                              ver.is_latest
                                ? 'bg-[#2D4A3E] text-white hover:bg-[#1F352C]'
                                : 'bg-[#F5F5F4] text-[#1C1917] border border-[#D6D3D1] hover:bg-[#E7E5E4]'
                            }`}
                          >
                            <Download className="w-3.5 h-3.5" />
                            {isDownloading ? 'Đang tải...' : 'Tải PDF'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
