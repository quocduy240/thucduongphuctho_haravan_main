import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  RefreshCw,
  FolderOpen,
  ExternalLink,
  Save,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Pin,
  Eye,
  EyeOff,
  FileText,
  Clock,
} from 'lucide-react';
import type {
  LibraryBook,
  LibraryBookVersion,
  LibraryConfigSummary,
  LibrarySyncLog,
} from '../../types/bookLibrary';
import { PhucThoApi } from '../../services/api';
import {
  getCachedGoogleAccessToken,
  getCachedGoogleUser,
  signInWithGoogleDrive,
  GoogleUnauthorizedDomainError,
} from '../../services/googleAuth';
import {
  DEFAULT_DRIVE_ROOT_FOLDER_ID,
  formatFileSizeVietnamese,
} from '../../utils/bookLibraryDrive';

interface AdminBookLibraryTabProps {
  adminToken: string;
}

function formatDateTimeVi(iso?: string | null): string {
  if (!iso) return '—';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(ts));
}

const GoogleMarkSmall: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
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

export const AdminBookLibraryTab: React.FC<AdminBookLibraryTabProps> = ({ adminToken }) => {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [logs, setLogs] = useState<LibrarySyncLog[]>([]);
  const [config, setConfig] = useState<LibraryConfigSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [savingBookId, setSavingBookId] = useState<string | null>(null);
  const [savingVersionId, setSavingVersionId] = useState<string | null>(null);

  const [folderInput, setFolderInput] = useState(DEFAULT_DRIVE_ROOT_FOLDER_ID);
  const [intervalInput, setIntervalInput] = useState(15);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);

  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [bookDrafts, setBookDrafts] = useState<
    Record<string, { title: string; author: string; category: string; description: string }>
  >({});
  const [versionDrafts, setVersionDrafts] = useState<
    Record<string, { version_label: string; release_notes: string }>
  >({});

  const [notice, setNotice] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await PhucThoApi.getAdminLibraryOverview(adminToken);
      setBooks(data.books || []);
      setLogs(data.logs || []);
      setConfig(data.config || null);
      if (data.config) {
        setFolderInput(data.config.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID);
        setIntervalInput(data.config.auto_sync_interval_minutes || 15);
        setAutoSyncEnabled(Boolean(data.config.is_auto_sync_enabled));
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải dữ liệu Thư viện sách.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setIsSavingSettings(true);
    try {
      const res = await PhucThoApi.updateAdminLibrarySettings(adminToken, {
        root_folder_id: folderInput.trim(),
        auto_sync_interval_minutes: intervalInput,
        is_auto_sync_enabled: autoSyncEnabled,
      });
      setConfig(res.config);
      setFolderInput(res.config.root_folder_id);
      setNotice({
        type: 'success',
        text: `Đã lưu cấu hình thư mục gốc (${res.config.root_folder_id}) và chu kỳ tự động kiểm tra ${res.config.auto_sync_interval_minutes} phút.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu cấu hình thư viện.',
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSyncDrive = async (forceGoogleSignIn = false) => {
    setNotice(null);
    setIsSyncing(true);
    try {
      let token = getCachedGoogleAccessToken() || '';
      if (forceGoogleSignIn || (!token && !config?.server_api_key_configured)) {
        const authRes = await signInWithGoogleDrive();
        token = authRes.accessToken;
      }

      const res = await PhucThoApi.syncAdminLibraryFromGoogleDrive(adminToken, {
        googleAccessToken: token || undefined,
        rootFolderId: folderInput.trim() || undefined,
      });

      await loadOverview();
      const scannedFoldersLabel =
        typeof res.summary.folders_scanned === 'number'
          ? ` (đã quét ${res.summary.folders_scanned} thư mục con)`
          : '';
      if (res.summary.books_found === 0 || res.summary.versions_found === 0) {
        setNotice({
          type: 'warning',
          text: `Đã quét thư mục gốc${scannedFoldersLabel} trong ${res.summary.duration_ms}ms nhưng chỉ thấy ${res.summary.books_found} đầu sách và ${res.summary.versions_found} tệp PDF. Kiểm tra lại quyền chia sẻ các thư mục con trên Google Drive (đặt "Bất kỳ ai có đường liên kết → Người xem") hoặc bấm "Đồng bộ bằng tài khoản Google" nếu thư mục đang để riêng tư.`,
        });
      } else {
        setNotice({
          type: 'success',
          text: `Đồng bộ hoàn tất${scannedFoldersLabel} (${res.summary.duration_ms}ms): tìm thấy ${res.summary.books_found} đầu sách (+${res.summary.books_added} mới, ${res.summary.books_updated} cập nhật) và ${res.summary.versions_found} phiên bản PDF (+${res.summary.versions_added} mới).`,
        });
      }
    } catch (err) {
      if (err instanceof GoogleUnauthorizedDomainError) {
        setNotice({ type: 'error', text: err.message });
      } else {
        setNotice({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không thể đồng bộ Google Drive.',
        });
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const openBookEditor = (book: LibraryBook) => {
    if (expandedBookId === book.id) {
      setExpandedBookId(null);
      return;
    }
    setExpandedBookId(book.id);
    setBookDrafts((prev) => ({
      ...prev,
      [book.id]: {
        title: book.title,
        author: book.author,
        category: book.category,
        description: book.description,
      },
    }));
    const vMap: Record<string, { version_label: string; release_notes: string }> = {};
    for (const v of book.versions) {
      vMap[v.id] = {
        version_label: v.version_label,
        release_notes: v.release_notes,
      };
    }
    setVersionDrafts((prev) => ({ ...prev, ...vMap }));
  };

  const handleSaveBook = async (bookId: string) => {
    const draft = bookDrafts[bookId];
    if (!draft) return;
    setSavingBookId(bookId);
    setNotice(null);
    try {
      const res = await PhucThoApi.updateAdminLibraryBook(adminToken, bookId, draft);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? res.book : b)));
      setNotice({ type: 'success', text: `Đã cập nhật thông tin sách "${res.book.title}".` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu thông tin sách.',
      });
    } finally {
      setSavingBookId(null);
    }
  };

  const handleToggleBookPublished = async (book: LibraryBook) => {
    setSavingBookId(book.id);
    setNotice(null);
    try {
      const res = await PhucThoApi.updateAdminLibraryBook(adminToken, book.id, {
        is_published: !book.is_published,
      });
      setBooks((prev) => prev.map((b) => (b.id === book.id ? res.book : b)));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đổi trạng thái hiển thị.',
      });
    } finally {
      setSavingBookId(null);
    }
  };

  const handleUpdateVersion = async (
    version: LibraryBookVersion,
    extra?: { promote_to_latest?: boolean; is_active?: boolean }
  ) => {
    const draft = versionDrafts[version.id];
    setSavingVersionId(version.id);
    setNotice(null);
    try {
      const res = await PhucThoApi.updateAdminLibraryVersion(adminToken, version.id, {
        version_label: draft?.version_label || version.version_label,
        release_notes: draft?.release_notes ?? version.release_notes,
        promote_to_latest: extra?.promote_to_latest,
        is_active: extra?.is_active,
      });
      setBooks((prev) => prev.map((b) => (b.id === res.book.id ? res.book : b)));
      setNotice({
        type: 'success',
        text: extra?.promote_to_latest
          ? `Đã đặt "${draft?.version_label || version.version_label}" làm bản tải mặc định.`
          : `Đã lưu cập nhật phiên bản "${draft?.version_label || version.version_label}".`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể cập nhật phiên bản sách.',
      });
    } finally {
      setSavingVersionId(null);
    }
  };

  const connectedEmail = getCachedGoogleUser()?.email;
  const hasGoogleToken = Boolean(getCachedGoogleAccessToken());

  return (
    <div className="space-y-6">
      {/* Header & Sync Action Row */}
      <div className="bg-white border border-[#E7E5E4] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E7E5E4]">
          <div>
            <h2 className="text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#2D4A3E]" />
              Thư Viện Sách Thực Dưỡng Phúc Thọ (Google Drive PDF)
            </h2>
            <p className="text-xs text-[#57534E] mt-1">
              Tự động đọc các thư mục sách đánh số (01_ten_sach, 02_ten_sach...) và quản lý nhiều phiên bản .pdf từ Google Drive.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasGoogleToken || config?.server_api_key_configured ? (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleSyncDrive(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2D4A3E] text-white text-xs font-semibold hover:bg-[#1E352B] cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Đang đồng bộ Drive...' : 'Đồng bộ ngay từ Google Drive'}
              </button>
            ) : (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleSyncDrive(true)}
                className="inline-flex items-center gap-2.5 px-4 py-2.5 bg-white text-[#1F1F1F] border border-[#DADCE0] hover:bg-[#F8F9FA] text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                <GoogleMarkSmall />
                {isSyncing ? 'Đang kết nối & đồng bộ...' : 'Kết nối Google Drive & Đồng bộ'}
              </button>
            )}

            {config?.server_api_key_configured && !hasGoogleToken && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleSyncDrive(true)}
                className="inline-flex items-center gap-2 px-3 py-2.5 bg-white text-[#44403C] border border-[#DADCE0] hover:bg-[#F8F9FA] text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                <GoogleMarkSmall />
                Đồng bộ bằng tài khoản Google
              </button>
            )}

            {config?.root_folder_url && (
              <a
                href={config.root_folder_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-[#D6D3D1] text-xs font-medium text-[#44403C] hover:border-[#2D4A3E] hover:text-[#2D4A3E]"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Mở thư mục Drive
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-b border-[#E7E5E4] text-sm">
          <div>
            <p className="text-xs text-[#78716C]">Đầu sách đã đồng bộ</p>
            <p className="text-xl font-bold text-[#1C1917] tabular-nums mt-0.5">
              {config?.total_books ?? books.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C]">Tổng phiên bản PDF</p>
            <p className="text-xl font-bold text-[#1C1917] tabular-nums mt-0.5">
              {config?.total_versions ?? 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C]">Tổng lượt tải miễn phí</p>
            <p className="text-xl font-bold text-[#2D4A3E] tabular-nums mt-0.5">
              {(config?.total_downloads ?? 0).toLocaleString('vi-VN')}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C]">Đồng bộ gần nhất</p>
            <p className="text-sm font-semibold text-[#1C1917] tabular-nums mt-1">
              {formatDateTimeVi(config?.last_synced_at)}
            </p>
          </div>
        </div>

        {/* Settings Form */}
        <form onSubmit={handleSaveSettings} className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6">
            <label className="block text-xs font-semibold text-[#44403C] mb-1">
              Link hoặc ID thư mục Google Drive gốc
            </label>
            <input
              type="text"
              value={folderInput}
              onChange={(e) => setFolderInput(e.target.value)}
              placeholder="1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1"
              className="w-full px-3 py-2 text-xs font-mono border border-[#D6D3D1] focus:outline-none focus:border-[#2D4A3E]"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-[#44403C] mb-1">
              Chu kỳ tự cập nhật (phút)
            </label>
            <input
              type="number"
              min={5}
              max={1440}
              value={intervalInput}
              onChange={(e) => setIntervalInput(Math.max(5, Number(e.target.value) || 15))}
              className="w-full px-3 py-2 text-xs tabular-nums border border-[#D6D3D1] focus:outline-none focus:border-[#2D4A3E]"
            />
          </div>

          <div className="lg:col-span-2 flex items-center gap-2 pb-2">
            <input
              id="lib-auto-sync-toggle"
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => setAutoSyncEnabled(e.target.checked)}
              className="accent-[#2D4A3E]"
            />
            <label htmlFor="lib-auto-sync-toggle" className="text-xs text-[#44403C]">
              Tự động kiểm tra mới
            </label>
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#F5F5F4] border border-[#D6D3D1] hover:border-[#2D4A3E] text-xs font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {isSavingSettings ? 'Đang lưu...' : 'Lưu cấu hình'}
            </button>
          </div>
        </form>

        <p className="mt-3 text-xs text-[#57534E]">
          Lưu ý chia sẻ: Để khách truy cập trang Thư viện tải tệp <span className="font-mono">.pdf</span> miễn phí mà không cần đăng nhập Google, hãy đặt quyền chia sẻ thư mục gốc trên Google Drive thành <strong>Bất kỳ ai có đường liên kết → Người xem</strong>.
          {connectedEmail ? ` (Đang xác thực Drive bằng: ${connectedEmail})` : ''}
        </p>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`p-3.5 border text-xs flex items-start gap-2.5 ${
            notice.type === 'success'
              ? 'bg-[#F2F7F4] border-[#BBD4C6] text-[#1E3B2E]'
              : notice.type === 'warning'
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Books & Version Manager */}
      <div className="bg-white border border-[#E7E5E4]">
        <div className="px-5 py-4 border-b border-[#E7E5E4] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#1C1917]">
            Danh sách đầu sách & quản lý phiên bản ({books.length})
          </h3>
          <a
            href="/thu-vien-sach-thuc-duong"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#2D4A3E] inline-flex items-center gap-1 hover:underline"
          >
            Xem trang Thư viện công khai
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-[#78716C]">Đang tải danh sách sách...</div>
        ) : books.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[#1C1917]">
              Chưa có đầu sách nào được đồng bộ từ Google Drive
            </p>
            <p className="text-xs text-[#57534E]">
              Nhấn nút &ldquo;Kết nối Google Drive &amp; Đồng bộ&rdquo; ở trên để quét các thư mục <span className="font-mono">01_ten_sach</span>, <span className="font-mono">02_ten_sach</span>...
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E7E5E4]">
            {books.map((book) => {
              const isExpanded = expandedBookId === book.id;
              const draft = bookDrafts[book.id] || {
                title: book.title,
                author: book.author,
                category: book.category,
                description: book.description,
              };

              return (
                <div key={book.id} className="p-4 sm:px-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] tabular-nums">
                        <span className="font-bold text-[#2D4A3E]">
                          {book.folder_code || '—'}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[#57534E]">{book.drive_folder_name}</span>
                        <span>·</span>
                        <span>{book.version_count} bản PDF</span>
                        <span>·</span>
                        <span>Bản mặc định: {book.latest_version_label || 'Chưa có PDF'}</span>
                        <span>·</span>
                        <span>{book.download_count.toLocaleString('vi-VN')} lượt tải</span>
                      </div>
                      <p className="text-sm font-bold text-[#1C1917] mt-1">{book.title}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={savingBookId === book.id}
                        onClick={() => void handleToggleBookPublished(book)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border cursor-pointer ${
                          book.is_published
                            ? 'bg-[#F3F6F4] border-[#C9D8D0] text-[#2D4A3E]'
                            : 'bg-[#F5F5F4] border-[#D6D3D1] text-[#78716C]'
                        }`}
                      >
                        {book.is_published ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Đang hiện
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Đang ẩn
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openBookEditor(book)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#D6D3D1] text-[#1C1917] hover:border-[#2D4A3E] cursor-pointer"
                      >
                        Quản lý &amp; Phiên bản
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-[#E7E5E4] space-y-5 bg-[#FAF8F5] p-4">
                      {/* Book Metadata Editor */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#44403C] mb-1">
                            Tên sách hiển thị
                          </label>
                          <input
                            type="text"
                            value={draft.title}
                            onChange={(e) =>
                              setBookDrafts((prev) => ({
                                ...prev,
                                [book.id]: { ...draft, title: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs bg-white border border-[#D6D3D1]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#44403C] mb-1">
                            Tác giả / Biên soạn
                          </label>
                          <input
                            type="text"
                            value={draft.author}
                            onChange={(e) =>
                              setBookDrafts((prev) => ({
                                ...prev,
                                [book.id]: { ...draft, author: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs bg-white border border-[#D6D3D1]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#44403C] mb-1">
                            Chuyên mục
                          </label>
                          <input
                            type="text"
                            value={draft.category}
                            onChange={(e) =>
                              setBookDrafts((prev) => ({
                                ...prev,
                                [book.id]: { ...draft, category: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs bg-white border border-[#D6D3D1]"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-xs font-semibold text-[#44403C] mb-1">
                            Mô tả ngắn về cuốn sách
                          </label>
                          <textarea
                            rows={2}
                            value={draft.description}
                            onChange={(e) =>
                              setBookDrafts((prev) => ({
                                ...prev,
                                [book.id]: { ...draft, description: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs bg-white border border-[#D6D3D1]"
                          />
                        </div>
                        <div className="md:col-span-3 flex justify-end">
                          <button
                            type="button"
                            disabled={savingBookId === book.id}
                            onClick={() => void handleSaveBook(book.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D4A3E] text-white text-xs font-semibold hover:bg-[#1E352B] cursor-pointer disabled:opacity-60"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {savingBookId === book.id ? 'Đang lưu...' : 'Lưu thông tin sách'}
                          </button>
                        </div>
                      </div>

                      {/* Versions List */}
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#57534E] mb-2.5">
                          Các phiên bản PDF trong thư mục ({book.versions.length})
                        </h4>
                        {book.versions.length === 0 ? (
                          <p className="text-xs text-[#78716C] italic">
                            Thư mục này chưa có tệp .pdf nào. Hãy tải file PDF lên Drive rồi bấm Đồng bộ.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {book.versions.map((ver) => {
                              const vDraft = versionDrafts[ver.id] || {
                                version_label: ver.version_label,
                                release_notes: ver.release_notes,
                              };
                              return (
                                <div
                                  key={ver.id}
                                  className={`p-3.5 bg-white border ${
                                    ver.is_latest ? 'border-[#2D4A3E]' : 'border-[#E7E5E4]'
                                  } space-y-2.5`}
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <FileText className="w-4 h-4 text-[#2D4A3E] shrink-0" />
                                      <span className="font-mono text-[#1C1917] truncate">
                                        {ver.file_name}
                                      </span>
                                      {ver.is_latest && (
                                        <span className="font-semibold text-[#2D4A3E] shrink-0">
                                          · Bản mặc định
                                        </span>
                                      )}
                                      {!ver.is_active && (
                                        <span className="text-[#991B1B] shrink-0">· Đang ẩn</span>
                                      )}
                                    </div>
                                    <div className="text-[#78716C] tabular-nums shrink-0">
                                      {formatFileSizeVietnamese(ver.file_size_bytes)} ·{' '}
                                      {formatDateTimeVi(ver.drive_modified_time)} ·{' '}
                                      {ver.download_count} lượt tải
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                                    <input
                                      type="text"
                                      value={vDraft.version_label}
                                      onChange={(e) =>
                                        setVersionDrafts((prev) => ({
                                          ...prev,
                                          [ver.id]: { ...vDraft, version_label: e.target.value },
                                        }))
                                      }
                                      placeholder="Nhãn phiên bản (vd: v2.1)"
                                      className="md:col-span-3 px-2.5 py-1.5 text-xs border border-[#D6D3D1]"
                                    />
                                    <input
                                      type="text"
                                      value={vDraft.release_notes}
                                      onChange={(e) =>
                                        setVersionDrafts((prev) => ({
                                          ...prev,
                                          [ver.id]: { ...vDraft, release_notes: e.target.value },
                                        }))
                                      }
                                      placeholder="Ghi chú thay đổi của phiên bản này..."
                                      className="md:col-span-5 px-2.5 py-1.5 text-xs border border-[#D6D3D1]"
                                    />
                                    <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        disabled={savingVersionId === ver.id}
                                        onClick={() => void handleUpdateVersion(ver)}
                                        className="px-2.5 py-1.5 text-xs font-semibold border border-[#D6D3D1] hover:border-[#2D4A3E] cursor-pointer"
                                      >
                                        Lưu
                                      </button>
                                      {!ver.is_latest && ver.is_active && (
                                        <button
                                          type="button"
                                          disabled={savingVersionId === ver.id}
                                          onClick={() =>
                                            void handleUpdateVersion(ver, {
                                              promote_to_latest: true,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#F3F6F4] border border-[#C9D8D0] text-[#2D4A3E] cursor-pointer"
                                        >
                                          <Pin className="w-3 h-3" />
                                          Đặt mặc định
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={savingVersionId === ver.id}
                                        onClick={() =>
                                          void handleUpdateVersion(ver, {
                                            is_active: !ver.is_active,
                                          })
                                        }
                                        className="px-2.5 py-1.5 text-xs text-[#57534E] border border-[#E7E5E4] hover:text-[#1C1917] cursor-pointer"
                                      >
                                        {ver.is_active ? 'Ẩn' : 'Hiện'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Sync Logs */}
      <div className="bg-white border border-[#E7E5E4]">
        <div className="px-5 py-3.5 border-b border-[#E7E5E4] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#78716C]" />
          <h3 className="text-sm font-bold text-[#1C1917]">Lịch sử đồng bộ gần đây</h3>
        </div>
        {logs.length === 0 ? (
          <div className="p-5 text-xs text-[#78716C]">Chưa có lần đồng bộ nào được ghi nhận.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] text-[#57534E] border-b border-[#E7E5E4]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Thời gian</th>
                  <th className="py-2.5 px-4 font-semibold">Nguồn</th>
                  <th className="py-2.5 px-4 font-semibold">Kết quả</th>
                  <th className="py-2.5 px-4 font-semibold">Người thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4] tabular-nums">
                {logs.slice(0, 10).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-4 text-[#44403C]">
                      {formatDateTimeVi(log.created_at)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#57534E]">{log.trigger_source}</td>
                    <td className="py-2.5 px-4">
                      {log.status === 'success' ? (
                        <span className="text-[#1E3B2E]">
                          {log.books_found} sách (+{log.books_added}), {log.versions_found} PDF (+
                          {log.versions_added}) · {log.duration_ms}ms
                        </span>
                      ) : (
                        <span className="text-[#991B1B]">{log.error_message || 'Lỗi đồng bộ'}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#57534E]">{log.synced_by || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
