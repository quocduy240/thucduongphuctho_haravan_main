/**
 * Express Routes for Thư Viện Sách Thực Dưỡng Phúc Thọ (Dev / Node Preview Server)
 * Mirrors bookLibraryWorkerRoutes.ts 1:1 with persistent local JSON file backing (.data/book-library-store.json)
 * and real Google Drive API v3 syncing (zero fake/mocked books).
 */

import type { Express, Request, Response, RequestHandler } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminLibraryOverviewResponse,
  LibraryBook,
  LibraryBookVersion,
  LibraryBooksResponse,
  LibraryConfigSummary,
  LibrarySyncLog,
  LibrarySyncResponse,
  LibrarySyncSummary,
} from '../types/bookLibrary';
import type { AdminUser } from '../types/commerce';
import type { AdminModuleKey } from '../data/adminUsers';
import {
  DEFAULT_DRIVE_ROOT_FOLDER_ID,
  buildDriveDirectDownloadUrl,
  buildDriveFolderUrl,
  buildDrivePreviewUrl,
  extractDriveFolderId,
  isValidDriveId,
  sanitizePdfFilename,
  scanGoogleDriveBookLibrary,
  type ScannedDriveBook,
} from '../utils/bookLibraryDrive';

interface AdminAuthedRequest extends Request {
  adminUser?: AdminUser;
}

interface StoredSettings {
  root_folder_id: string;
  auto_sync_interval_minutes: number;
  is_auto_sync_enabled: boolean;
  last_synced_at: string | null;
  updated_at: string;
}

interface PersistedLibraryState {
  settings: StoredSettings;
  books: LibraryBook[];
  logs: LibrarySyncLog[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'book-library-store.json');

function createEmptyState(): PersistedLibraryState {
  return {
    settings: {
      root_folder_id: DEFAULT_DRIVE_ROOT_FOLDER_ID,
      auto_sync_interval_minutes: 15,
      is_auto_sync_enabled: true,
      last_synced_at: null,
      updated_at: new Date().toISOString(),
    },
    books: [],
    logs: [],
  };
}

function loadStateFromDisk(): PersistedLibraryState {
  try {
    if (!fs.existsSync(STORE_FILE)) return createEmptyState();
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedLibraryState>;
    const empty = createEmptyState();
    return {
      settings: {
        ...empty.settings,
        ...(parsed.settings || {}),
        root_folder_id:
          extractDriveFolderId(parsed.settings?.root_folder_id || '') ||
          DEFAULT_DRIVE_ROOT_FOLDER_ID,
      },
      books: Array.isArray(parsed.books) ? parsed.books : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 50) : [],
    };
  } catch {
    return createEmptyState();
  }
}

function saveStateToDisk(state: PersistedLibraryState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('[BookLibrary] Could not persist state file:', err);
  }
}

function recomputeBookState(book: LibraryBook): LibraryBook {
  const sortedVersions = [...book.versions].sort((a, b) => {
    if (b.version_rank !== a.version_rank) return b.version_rank - a.version_rank;
    return (Date.parse(b.drive_modified_time) || 0) - (Date.parse(a.drive_modified_time) || 0);
  });

  const activeVersions = sortedVersions.filter((v) => v.is_active);
  const pinnedTarget =
    book.pinned_version_id && activeVersions.find((v) => v.id === book.pinned_version_id)
      ? book.pinned_version_id
      : '';
  const chosenLatest =
    (pinnedTarget ? activeVersions.find((v) => v.id === pinnedTarget) : null) ||
    activeVersions[0] ||
    null;

  const updatedVersions = sortedVersions
    .map((v) => ({
      ...v,
      preview_url: buildDrivePreviewUrl(v.drive_file_id),
      download_url: `/api/library/download/${encodeURIComponent(v.drive_file_id)}`,
      is_latest: Boolean(chosenLatest && v.id === chosenLatest.id),
    }))
    .sort((a, b) => {
      if (a.is_latest !== b.is_latest) return a.is_latest ? -1 : 1;
      if (b.version_rank !== a.version_rank) return b.version_rank - a.version_rank;
      return (Date.parse(b.drive_modified_time) || 0) - (Date.parse(a.drive_modified_time) || 0);
    });

  return {
    ...book,
    pinned_version_id: pinnedTarget,
    latest_version_id: chosenLatest?.id || '',
    latest_version_label: chosenLatest?.version_label || '',
    latest_file_size_bytes: chosenLatest?.file_size_bytes || 0,
    latest_modified_time: chosenLatest?.drive_modified_time || '',
    version_count: activeVersions.length,
    versions: updatedVersions,
  };
}

function buildConfigSummary(
  state: PersistedLibraryState,
  books: LibraryBook[],
  serverApiKeyConfigured: boolean,
  lastSyncError?: string | null
): LibraryConfigSummary {
  const rootId = state.settings.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID;
  return {
    root_folder_id: rootId,
    root_folder_url: buildDriveFolderUrl(rootId),
    last_synced_at: state.settings.last_synced_at || null,
    auto_sync_interval_minutes: state.settings.auto_sync_interval_minutes || 15,
    is_auto_sync_enabled: Boolean(state.settings.is_auto_sync_enabled),
    server_api_key_configured: serverApiKeyConfigured,
    last_sync_error: lastSyncError || null,
    total_books: books.length,
    total_versions: books.reduce((sum, b) => sum + b.version_count, 0),
    total_downloads: books.reduce((sum, b) => sum + b.download_count, 0),
  };
}

function isLibraryStale(settings: StoredSettings): boolean {
  if (!settings.last_synced_at) return true;
  const ts = Date.parse(settings.last_synced_at);
  if (Number.isNaN(ts)) return true;
  const intervalMs = Math.max(5, settings.auto_sync_interval_minutes || 15) * 60 * 1000;
  return Date.now() - ts > intervalMs;
}

function extractBearerToken(req: Request): string {
  const auth = String(req.headers.authorization || '');
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export function registerBookLibraryExpressRoutes(
  app: Express,
  deps: {
    requireAdminAuth: RequestHandler;
    requireModuleAccess: (moduleKey: AdminModuleKey) => RequestHandler;
    recordAudit: (
      actor: AdminUser | undefined,
      action: string,
      entity: string,
      entityId: string | number,
      summary: string
    ) => void;
  }
): void {
  const state = loadStateFromDisk();
  let backgroundSyncInFlight = false;

  function getPublishedBooks(): LibraryBook[] {
    return state.books
      .filter((b) => b.is_active && b.is_published && b.version_count > 0)
      .map((b) => ({
        ...b,
        versions: b.versions.filter((v) => v.is_active),
      }))
      .sort((a, b) => a.book_number - b.book_number);
  }

  function mergeScannedBooks(params: {
    rootFolderId: string;
    scannedBooks: ScannedDriveBook[];
    foldersScanned: number;
    triggerSource: string;
    syncedBy: string;
    startedAtMs: number;
  }): { summary: LibrarySyncSummary; lastSyncedAt: string } {
    const { rootFolderId, scannedBooks, foldersScanned, triggerSource, syncedBy, startedAtMs } = params;
    const nowIso = new Date().toISOString();

    const byFolderId = new Map<string, LibraryBook>();
    const usedSlugs = new Set<string>();
    for (const existing of state.books) {
      byFolderId.set(existing.drive_folder_id, existing);
      usedSlugs.add(existing.slug);
    }

    let booksAdded = 0;
    let booksUpdated = 0;
    let versionsFound = 0;
    let versionsAdded = 0;
    let versionsUpdated = 0;
    const activeFolders = new Set<string>();

    for (const scanned of scannedBooks) {
      activeFolders.add(scanned.driveFolderId);
      let existing = byFolderId.get(scanned.driveFolderId);

      if (!existing) {
        let uniqueSlug = scanned.slug;
        if (usedSlugs.has(uniqueSlug)) {
          uniqueSlug = `${uniqueSlug}-${scanned.driveFolderId.slice(0, 6).toLowerCase()}`;
        }
        usedSlugs.add(uniqueSlug);

        existing = {
          id: `bk_${crypto.randomBytes(8).toString('hex')}`,
          book_number: scanned.bookNumber,
          folder_code: scanned.folderCode,
          drive_folder_id: scanned.driveFolderId,
          drive_folder_name: scanned.driveFolderName,
          slug: uniqueSlug,
          title: scanned.title,
          author: scanned.author,
          category: scanned.category,
          description: scanned.description,
          cover_drive_file_id: scanned.coverDriveFileId,
          cover_url: scanned.coverUrl,
          pinned_version_id: '',
          latest_version_id: '',
          latest_version_label: '',
          latest_file_size_bytes: 0,
          latest_modified_time: '',
          version_count: 0,
          download_count: 0,
          is_published: true,
          is_active: true,
          versions: [],
          created_at: nowIso,
          updated_at: nowIso,
        };
        state.books.push(existing);
        byFolderId.set(existing.drive_folder_id, existing);
        booksAdded += 1;
      } else {
        const shouldUpdateCategory =
          (!existing.category || existing.category === 'Thực Dưỡng Căn Bản') &&
          Boolean(scanned.category) &&
          scanned.category !== existing.category;
        const changed =
          existing.drive_folder_name !== scanned.driveFolderName ||
          existing.book_number !== scanned.bookNumber ||
          existing.cover_drive_file_id !== scanned.coverDriveFileId ||
          shouldUpdateCategory ||
          !existing.is_active;

        existing.book_number = scanned.bookNumber;
        existing.folder_code = scanned.folderCode;
        existing.drive_folder_name = scanned.driveFolderName;
        if (shouldUpdateCategory) {
          existing.category = scanned.category;
        }
        if (scanned.coverDriveFileId) {
          existing.cover_drive_file_id = scanned.coverDriveFileId;
          existing.cover_url = scanned.coverUrl;
        }
        if (!existing.description && scanned.description) {
          existing.description = scanned.description;
        }
        existing.is_active = true;
        existing.updated_at = nowIso;
        if (changed) booksUpdated += 1;
      }

      const prevVerByFileId = new Map<string, LibraryBookVersion>();
      for (const v of existing.versions) {
        prevVerByFileId.set(v.drive_file_id, v);
      }

      const activeFileIds = new Set<string>();
      for (const sv of scanned.versions) {
        versionsFound += 1;
        activeFileIds.add(sv.driveFileId);
        const prev = prevVerByFileId.get(sv.driveFileId);

        if (!prev) {
          const newVer: LibraryBookVersion = {
            id: `bv_${crypto.randomBytes(8).toString('hex')}`,
            book_id: existing.id,
            drive_file_id: sv.driveFileId,
            file_name: sv.fileName,
            version_label: sv.versionLabel,
            version_rank: sv.versionRank,
            release_notes: sv.releaseNotes,
            file_size_bytes: sv.fileSizeBytes,
            mime_type: sv.mimeType,
            md5_checksum: sv.md5Checksum,
            drive_modified_time: sv.driveModifiedTime,
            drive_version: sv.driveVersion,
            web_view_link: sv.webViewLink,
            web_content_link: sv.webContentLink,
            preview_url: buildDrivePreviewUrl(sv.driveFileId),
            download_url: `/api/library/download/${encodeURIComponent(sv.driveFileId)}`,
            is_latest: false,
            is_active: true,
            download_count: 0,
            created_at: nowIso,
            updated_at: nowIso,
          };
          existing.versions.push(newVer);
          versionsAdded += 1;
        } else {
          const changed =
            prev.file_name !== sv.fileName ||
            prev.md5_checksum !== sv.md5Checksum ||
            prev.drive_modified_time !== sv.driveModifiedTime ||
            prev.drive_version !== sv.driveVersion ||
            prev.file_size_bytes !== sv.fileSizeBytes ||
            !prev.is_active;

          prev.file_name = sv.fileName;
          prev.version_rank = sv.versionRank;
          prev.file_size_bytes = sv.fileSizeBytes;
          prev.md5_checksum = sv.md5Checksum;
          prev.drive_modified_time = sv.driveModifiedTime;
          prev.drive_version = sv.driveVersion;
          prev.web_view_link = sv.webViewLink;
          prev.web_content_link = sv.webContentLink;
          if (!prev.release_notes && sv.releaseNotes) {
            prev.release_notes = sv.releaseNotes;
          }
          prev.is_active = true;
          prev.updated_at = nowIso;
          if (changed) versionsUpdated += 1;
        }
      }

      for (const prev of existing.versions) {
        if (prev.is_active && !activeFileIds.has(prev.drive_file_id)) {
          prev.is_active = false;
          prev.is_latest = false;
          prev.updated_at = nowIso;
        }
      }

      const recomputed = recomputeBookState(existing);
      const idx = state.books.findIndex((b) => b.id === existing!.id);
      if (idx >= 0) state.books[idx] = recomputed;
    }

    if (scannedBooks.length > 0) {
      for (const prevBook of state.books) {
        if (prevBook.is_active && !activeFolders.has(prevBook.drive_folder_id)) {
          prevBook.is_active = false;
          prevBook.updated_at = nowIso;
        }
      }
    }

    state.books.sort((a, b) => a.book_number - b.book_number);
    state.settings.last_synced_at = nowIso;
    state.settings.updated_at = nowIso;

    const durationMs = Math.max(1, Date.now() - startedAtMs);
    const summary: LibrarySyncSummary = {
      folders_scanned: foldersScanned,
      books_found: scannedBooks.length,
      books_added: booksAdded,
      books_updated: booksUpdated,
      versions_found: versionsFound,
      versions_added: versionsAdded,
      versions_updated: versionsUpdated,
      duration_ms: durationMs,
    };

    const log: LibrarySyncLog = {
      id: `sync_${crypto.randomBytes(7).toString('hex')}`,
      trigger_source: triggerSource,
      status: 'success',
      root_folder_id: rootFolderId,
      books_found: summary.books_found,
      books_added: summary.books_added,
      books_updated: summary.books_updated,
      versions_found: summary.versions_found,
      versions_added: summary.versions_added,
      versions_updated: summary.versions_updated,
      error_message: '',
      synced_by: syncedBy,
      duration_ms: durationMs,
      created_at: nowIso,
    };
    state.logs.unshift(log);
    if (state.logs.length > 50) state.logs.length = 50;

    saveStateToDisk(state);
    return { summary, lastSyncedAt: nowIso };
  }

  async function runSync(params: {
    accessToken?: string;
    apiKey?: string;
    overrideFolderId?: string;
    triggerSource: string;
    syncedBy: string;
  }): Promise<LibrarySyncResponse> {
    const startedAtMs = Date.now();
    const rootFolderId =
      params.overrideFolderId || state.settings.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID;
    try {
      const scanned = await scanGoogleDriveBookLibrary({
        rootFolderId,
        accessToken: params.accessToken,
        apiKey: params.apiKey,
      });
      const { summary, lastSyncedAt } = mergeScannedBooks({
        rootFolderId: scanned.rootFolderId,
        scannedBooks: scanned.books,
        foldersScanned: scanned.foldersScanned,
        triggerSource: params.triggerSource,
        syncedBy: params.syncedBy,
        startedAtMs,
      });
      return {
        success: true,
        root_folder_id: rootFolderId,
        last_synced_at: lastSyncedAt,
        summary,
        books: getPublishedBooks(),
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi đồng bộ Google Drive.';
      state.logs.unshift({
        id: `sync_${crypto.randomBytes(7).toString('hex')}`,
        trigger_source: params.triggerSource,
        status: 'error',
        root_folder_id: rootFolderId,
        books_found: 0,
        books_added: 0,
        books_updated: 0,
        versions_found: 0,
        versions_added: 0,
        versions_updated: 0,
        error_message: message.slice(0, 500),
        synced_by: params.syncedBy,
        duration_ms: Math.max(1, Date.now() - startedAtMs),
        created_at: new Date().toISOString(),
      });
      if (state.logs.length > 50) state.logs.length = 50;
      saveStateToDisk(state);
      throw err;
    }
  }

  // GET /api/library/books
  app.get('/api/library/books', async (req: Request, res: Response) => {
    const apiKey = String(process.env.GOOGLE_DRIVE_API_KEY || '').trim();
    let stale = isLibraryStale(state.settings);
    let lastSyncError: string | null = null;

    if (
      getPublishedBooks().length === 0 &&
      stale &&
      state.settings.is_auto_sync_enabled &&
      apiKey &&
      !backgroundSyncInFlight
    ) {
      backgroundSyncInFlight = true;
      try {
        await runSync({
          apiKey,
          triggerSource: 'auto_api_key',
          syncedBy: 'server-api-key',
        });
        stale = isLibraryStale(state.settings);
      } catch (err) {
        lastSyncError =
          err instanceof Error ? err.message : 'Không thể tự động đọc thư mục Google Drive.';
      } finally {
        backgroundSyncInFlight = false;
      }
    } else if (stale && state.settings.is_auto_sync_enabled && apiKey && !backgroundSyncInFlight) {
      backgroundSyncInFlight = true;
      void runSync({
        apiKey,
        triggerSource: 'auto_api_key',
        syncedBy: 'auto-sync',
      })
        .catch(() => undefined)
        .finally(() => {
          backgroundSyncInFlight = false;
        });
    }

    const allBooks = getPublishedBooks();
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const sort = String(req.query.sort || 'number').trim();

    const categories = Array.from(
      new Set(allBooks.map((b) => b.category).filter((c) => Boolean(c)))
    ).sort((a, b) => a.localeCompare(b, 'vi'));

    let filtered = allBooks;
    if (category && category !== 'all') {
      filtered = filtered.filter((b) => b.category === category);
    }
    if (q) {
      filtered = filtered.filter(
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

    if (sort === 'updated') {
      filtered = [...filtered].sort(
        (a, b) =>
          (Date.parse(b.latest_modified_time || b.updated_at) || 0) -
          (Date.parse(a.latest_modified_time || a.updated_at) || 0)
      );
    } else if (sort === 'downloads') {
      filtered = [...filtered].sort((a, b) => b.download_count - a.download_count);
    } else {
      filtered = [...filtered].sort((a, b) => a.book_number - b.book_number);
    }

    const publicConfig = {
      ...buildConfigSummary(state, allBooks, Boolean(apiKey), lastSyncError),
      root_folder_id: '',
      root_folder_url: '',
    };

    const publicBooks = filtered.map((b) => ({
      ...b,
      drive_folder_id: '',
      drive_folder_name: '',
    }));

    const payload: LibraryBooksResponse = {
      books: publicBooks,
      categories,
      config: publicConfig,
      stale,
    };

    res.setHeader('Cache-Control', 'no-store');
    res.json(payload);
  });

  // GET /api/library/books/:slug
  app.get('/api/library/books/:slug', (req: Request, res: Response) => {
    const slug = decodeURIComponent(String(req.params.slug || '')).trim();
    const book = getPublishedBooks().find((b) => b.slug === slug);
    if (!book) {
      res.status(404).json({ error: 'Không tìm thấy đầu sách trong thư viện.' });
      return;
    }
    res.json({
      book: {
        ...book,
        drive_folder_id: '',
        drive_folder_name: '',
      },
    });
  });

  // GET /api/library/download/:fileId
  app.get('/api/library/download/:fileId', async (req: Request, res: Response) => {
    const fileId = decodeURIComponent(String(req.params.fileId || '')).trim();
    if (!isValidDriveId(fileId)) {
      res.status(400).json({ error: 'Mã tệp sách không hợp lệ.' });
      return;
    }

    let targetBook: LibraryBook | undefined;
    let targetVersion: LibraryBookVersion | undefined;
    for (const book of state.books) {
      const found = book.versions.find((v) => v.drive_file_id === fileId && v.is_active);
      if (found) {
        targetBook = book;
        targetVersion = found;
        break;
      }
    }

    if (!targetBook || !targetVersion) {
      res.status(404).json({ error: 'Không tìm thấy phiên bản sách PDF này trong thư viện.' });
      return;
    }

    targetVersion.download_count += 1;
    targetBook.download_count += 1;
    saveStateToDisk(state);

    const bearer = extractBearerToken(req);
    const apiKey = String(process.env.GOOGLE_DRIVE_API_KEY || '').trim();
    const safeFilename = sanitizePdfFilename(targetVersion.file_name);

    if (bearer || apiKey) {
      const mediaUrl = new URL(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`
      );
      mediaUrl.searchParams.set('alt', 'media');
      mediaUrl.searchParams.set('supportsAllDrives', 'true');
      const headers: Record<string, string> = {};
      if (bearer) {
        headers.Authorization = `Bearer ${bearer}`;
      } else if (apiKey) {
        mediaUrl.searchParams.set('key', apiKey);
      }

      try {
        const upstream = await fetch(mediaUrl.toString(), { method: 'GET', headers });
        if (upstream.ok) {
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.status(200).send(buf);
          return;
        }
      } catch {
        // Fallback to direct Drive download URL
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, buildDriveDirectDownloadUrl(fileId));
  });

  // POST /api/library/sync
  app.post('/api/library/sync', async (req: Request, res: Response) => {
    const bearer = extractBearerToken(req);
    const apiKey = String(process.env.GOOGLE_DRIVE_API_KEY || '').trim();
    if (!bearer && !apiKey) {
      res.status(401).json({
        error:
          'Vui lòng đăng nhập Google (cấp quyền xem Google Drive) để đồng bộ sách từ thư mục gốc.',
      });
      return;
    }

    try {
      const result = await runSync({
        accessToken: bearer || undefined,
        apiKey: bearer ? undefined : apiKey,
        triggerSource: bearer ? 'manual_oauth' : 'auto_api_key',
        syncedBy: bearer ? 'google-oauth-user' : 'server-api-key',
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Không thể đồng bộ Google Drive.',
      });
    }
  });

  // =========================================================================
  // ADMIN BOOK LIBRARY MANAGEMENT ROUTES (RBAC PROTECTED)
  // =========================================================================
  app.get(
    '/api/admin/library/overview',
    deps.requireAdminAuth,
    deps.requireModuleAccess('library'),
    (_req: Request, res: Response) => {
      const apiKey = String(process.env.GOOGLE_DRIVE_API_KEY || '').trim();
      const payload: AdminLibraryOverviewResponse = {
        books: [...state.books].sort((a, b) => a.book_number - b.book_number),
        logs: state.logs.slice(0, 30),
        config: buildConfigSummary(state, state.books, Boolean(apiKey)),
      };
      res.json(payload);
    }
  );

  app.post(
    '/api/admin/library/sync',
    deps.requireAdminAuth,
    deps.requireModuleAccess('library'),
    async (req: AdminAuthedRequest, res: Response) => {
      const googleToken =
        String(req.headers['x-google-access-token'] || '').trim() ||
        String(req.body?.google_access_token || '').trim();
      const apiKey = String(process.env.GOOGLE_DRIVE_API_KEY || '').trim();

      if (!googleToken && !apiKey) {
        res.status(400).json({
          error:
            'Vui lòng bấm "Kết nối Google Drive" để lấy phiên xác thực đọc thư mục gốc trước khi đồng bộ.',
        });
        return;
      }

      let overrideFolderId: string | undefined;
      if (req.body?.root_folder_id) {
        const parsed = extractDriveFolderId(String(req.body.root_folder_id));
        if (!parsed) {
          res.status(400).json({ error: 'Đường dẫn hoặc ID thư mục Google Drive không hợp lệ.' });
          return;
        }
        overrideFolderId = parsed;
      }

      try {
        const result = await runSync({
          accessToken: googleToken || undefined,
          apiKey: googleToken ? undefined : apiKey,
          overrideFolderId,
          triggerSource: 'admin_oauth',
          syncedBy: req.adminUser?.email || 'admin',
        });
        deps.recordAudit(
          req.adminUser,
          'LIBRARY_SYNC',
          'library',
          result.root_folder_id,
          `Đồng bộ thư viện sách: ${result.summary.books_found} sách (+${result.summary.books_added}), ${result.summary.versions_found} bản PDF (+${result.summary.versions_added})`
        );
        res.json(result);
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Lỗi đồng bộ thư viện sách.',
        });
      }
    }
  );

  app.patch(
    '/api/admin/library/settings',
    deps.requireAdminAuth,
    deps.requireModuleAccess('library'),
    (req: AdminAuthedRequest, res: Response) => {
      const body = req.body || {};
      if (body.root_folder_id !== undefined) {
        const parsed = extractDriveFolderId(String(body.root_folder_id));
        if (!parsed) {
          res.status(400).json({ error: 'Đường dẫn hoặc ID thư mục Google Drive không hợp lệ.' });
          return;
        }
        state.settings.root_folder_id = parsed;
      }
      if (body.auto_sync_interval_minutes !== undefined) {
        state.settings.auto_sync_interval_minutes = Math.max(
          5,
          Math.min(1440, Math.round(Number(body.auto_sync_interval_minutes) || 15))
        );
      }
      if (body.is_auto_sync_enabled !== undefined) {
        state.settings.is_auto_sync_enabled = Boolean(body.is_auto_sync_enabled);
      }
      state.settings.updated_at = new Date().toISOString();
      saveStateToDisk(state);

      deps.recordAudit(
        req.adminUser,
        'LIBRARY_SETTINGS_UPDATE',
        'library',
        state.settings.root_folder_id,
        `Cập nhật cấu hình thư viện sách (${state.settings.root_folder_id}, ${state.settings.auto_sync_interval_minutes} phút)`
      );

      res.json({
        config: buildConfigSummary(
          state,
          state.books,
          Boolean(String(process.env.GOOGLE_DRIVE_API_KEY || '').trim())
        ),
      });
    }
  );

  app.patch(
    '/api/admin/library/books/:id',
    deps.requireAdminAuth,
    deps.requireModuleAccess('library'),
    (req: AdminAuthedRequest, res: Response) => {
      const bookId = decodeURIComponent(String(req.params.id || ''));
      const idx = state.books.findIndex((b) => b.id === bookId);
      if (idx < 0) {
        res.status(404).json({ error: 'Không tìm thấy đầu sách.' });
        return;
      }

      const b = req.body || {};
      const current = state.books[idx];
      if (typeof b.title === 'string' && b.title.trim()) {
        current.title = b.title.trim().slice(0, 200);
      }
      if (typeof b.author === 'string' && b.author.trim()) {
        current.author = b.author.trim().slice(0, 120);
      }
      if (typeof b.category === 'string' && b.category.trim()) {
        current.category = b.category.trim().slice(0, 80);
      }
      if (typeof b.description === 'string') {
        current.description = b.description.trim().slice(0, 1500);
      }
      if (b.is_published !== undefined) {
        current.is_published = Boolean(b.is_published);
      }
      if (typeof b.pinned_version_id === 'string') {
        current.pinned_version_id = b.pinned_version_id.trim();
      }
      current.updated_at = new Date().toISOString();
      state.books[idx] = recomputeBookState(current);
      saveStateToDisk(state);

      deps.recordAudit(
        req.adminUser,
        'LIBRARY_BOOK_UPDATE',
        'library',
        bookId,
        `Cập nhật thông tin sách "${state.books[idx].title}"`
      );
      res.json({ book: state.books[idx] });
    }
  );

  app.patch(
    '/api/admin/library/versions/:id',
    deps.requireAdminAuth,
    deps.requireModuleAccess('library'),
    (req: AdminAuthedRequest, res: Response) => {
      const verId = decodeURIComponent(String(req.params.id || ''));
      let bookIdx = -1;
      let verRef: LibraryBookVersion | undefined;
      for (let i = 0; i < state.books.length; i++) {
        const found = state.books[i].versions.find((v) => v.id === verId);
        if (found) {
          bookIdx = i;
          verRef = found;
          break;
        }
      }

      if (bookIdx < 0 || !verRef) {
        res.status(404).json({ error: 'Không tìm thấy phiên bản sách.' });
        return;
      }

      const b = req.body || {};
      if (typeof b.version_label === 'string' && b.version_label.trim()) {
        verRef.version_label = b.version_label.trim().slice(0, 80);
      }
      if (typeof b.release_notes === 'string') {
        verRef.release_notes = b.release_notes.trim().slice(0, 600);
      }
      if (b.is_active !== undefined) {
        verRef.is_active = Boolean(b.is_active);
      }
      if (b.promote_to_latest) {
        state.books[bookIdx].pinned_version_id = verRef.id;
      }
      verRef.updated_at = new Date().toISOString();
      state.books[bookIdx] = recomputeBookState(state.books[bookIdx]);
      saveStateToDisk(state);

      deps.recordAudit(
        req.adminUser,
        'LIBRARY_VERSION_UPDATE',
        'library',
        verId,
        `Cập nhật phiên bản "${verRef.version_label}"${b.promote_to_latest ? ' (đặt làm bản mặc định)' : ''}`
      );
      res.json({ book: state.books[bookIdx] });
    }
  );
}
