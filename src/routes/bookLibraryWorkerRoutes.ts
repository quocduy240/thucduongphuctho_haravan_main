/**
 * Cloudflare Worker D1 + Multi-Layer Edge Cache Routes for Thư Viện Sách Thực Dưỡng Phúc Thọ
 * 100% Pure Web Standard (Zero Node.js imports)
 */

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
import { canAccessAdminModule } from '../data/adminUsers';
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
import { withMultiLayerEdgeCache } from '../utils/workerEdgeCache';
import type { D1Database, Env } from '../../worker';

type WorkerExecCtx = { waitUntil?(promise: Promise<unknown>): void } | undefined;

interface DbSettingsRow {
  id: number;
  root_folder_id: string;
  auto_sync_interval_minutes: number;
  is_auto_sync_enabled: number;
  last_synced_at: string | null;
  updated_at: string | null;
}

interface DbBookRow {
  id: string;
  book_number: number;
  folder_code: string;
  drive_folder_id: string;
  drive_folder_name: string;
  slug: string;
  title: string;
  author: string;
  category: string;
  description: string;
  cover_drive_file_id: string;
  cover_url: string;
  pinned_version_id: string;
  latest_version_id: string;
  latest_version_label: string;
  latest_file_size_bytes: number;
  latest_modified_time: string;
  version_count: number;
  download_count: number;
  is_published: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface DbVersionRow {
  id: string;
  book_id: string;
  drive_file_id: string;
  file_name: string;
  version_label: string;
  version_rank: number;
  release_notes: string;
  file_size_bytes: number;
  mime_type: string;
  md5_checksum: string;
  drive_modified_time: string;
  drive_version: string;
  web_view_link: string;
  web_content_link: string;
  is_latest: number;
  is_active: number;
  download_count: number;
  created_at: string;
  updated_at: string;
}

let tablesEnsured = false;

async function ensureBookLibraryTables(db: D1Database): Promise<void> {
  if (tablesEnsured) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS library_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        root_folder_id TEXT NOT NULL DEFAULT '1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1',
        auto_sync_interval_minutes INTEGER NOT NULL DEFAULT 15,
        is_auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
        last_synced_at TEXT,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  await db
    .prepare(
      `INSERT OR IGNORE INTO library_settings (id, root_folder_id, auto_sync_interval_minutes, is_auto_sync_enabled)
       VALUES (1, ?, 15, 1)`
    )
    .bind(DEFAULT_DRIVE_ROOT_FOLDER_ID)
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS library_books (
        id TEXT PRIMARY KEY,
        book_number INTEGER NOT NULL DEFAULT 9999,
        folder_code TEXT DEFAULT '',
        drive_folder_id TEXT UNIQUE NOT NULL,
        drive_folder_name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        author TEXT DEFAULT 'Thực Dưỡng Phúc Thọ',
        category TEXT DEFAULT 'Thực Dưỡng Căn Bản',
        description TEXT DEFAULT '',
        cover_drive_file_id TEXT DEFAULT '',
        cover_url TEXT DEFAULT '',
        pinned_version_id TEXT DEFAULT '',
        latest_version_id TEXT DEFAULT '',
        latest_version_label TEXT DEFAULT '',
        latest_file_size_bytes INTEGER DEFAULT 0,
        latest_modified_time TEXT DEFAULT '',
        version_count INTEGER DEFAULT 0,
        download_count INTEGER DEFAULT 0,
        is_published INTEGER DEFAULT 1,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS library_book_versions (
        id TEXT PRIMARY KEY,
        book_id TEXT NOT NULL,
        drive_file_id TEXT UNIQUE NOT NULL,
        file_name TEXT NOT NULL,
        version_label TEXT NOT NULL,
        version_rank INTEGER NOT NULL DEFAULT 0,
        release_notes TEXT DEFAULT '',
        file_size_bytes INTEGER DEFAULT 0,
        mime_type TEXT DEFAULT 'application/pdf',
        md5_checksum TEXT DEFAULT '',
        drive_modified_time TEXT DEFAULT '',
        drive_version TEXT DEFAULT '1',
        web_view_link TEXT DEFAULT '',
        web_content_link TEXT DEFAULT '',
        is_latest INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        download_count INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS library_sync_logs (
        id TEXT PRIMARY KEY,
        trigger_source TEXT NOT NULL DEFAULT 'manual_oauth',
        status TEXT NOT NULL DEFAULT 'success',
        root_folder_id TEXT NOT NULL,
        books_found INTEGER DEFAULT 0,
        books_added INTEGER DEFAULT 0,
        books_updated INTEGER DEFAULT 0,
        versions_found INTEGER DEFAULT 0,
        versions_added INTEGER DEFAULT 0,
        versions_updated INTEGER DEFAULT 0,
        error_message TEXT DEFAULT '',
        synced_by TEXT DEFAULT '',
        duration_ms INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  tablesEnsured = true;
}

function hydrateVersion(row: DbVersionRow): LibraryBookVersion {
  return {
    id: row.id,
    book_id: row.book_id,
    drive_file_id: row.drive_file_id,
    file_name: row.file_name,
    version_label: row.version_label,
    version_rank: Number(row.version_rank) || 0,
    release_notes: row.release_notes || '',
    file_size_bytes: Number(row.file_size_bytes) || 0,
    mime_type: row.mime_type || 'application/pdf',
    md5_checksum: row.md5_checksum || '',
    drive_modified_time: row.drive_modified_time || '',
    drive_version: row.drive_version || '1',
    web_view_link: row.web_view_link || buildDrivePreviewUrl(row.drive_file_id),
    web_content_link: row.web_content_link || buildDriveDirectDownloadUrl(row.drive_file_id),
    preview_url: buildDrivePreviewUrl(row.drive_file_id),
    download_url: `/api/library/download/${encodeURIComponent(row.drive_file_id)}`,
    is_latest: Number(row.is_latest) === 1,
    is_active: Number(row.is_active) === 1,
    download_count: Number(row.download_count) || 0,
    created_at: row.created_at || '',
    updated_at: row.updated_at || '',
  };
}

function hydrateBook(row: DbBookRow, versions: LibraryBookVersion[]): LibraryBook {
  const sortedVersions = [...versions].sort((a, b) => {
    if (a.is_latest !== b.is_latest) return a.is_latest ? -1 : 1;
    if (b.version_rank !== a.version_rank) return b.version_rank - a.version_rank;
    return (Date.parse(b.drive_modified_time) || 0) - (Date.parse(a.drive_modified_time) || 0);
  });

  const activeLatest =
    sortedVersions.find((v) => v.is_latest && v.is_active) ||
    sortedVersions.find((v) => v.is_active) ||
    sortedVersions[0];

  return {
    id: row.id,
    book_number: Number(row.book_number) || 9999,
    folder_code: row.folder_code || '',
    drive_folder_id: row.drive_folder_id,
    drive_folder_name: row.drive_folder_name,
    slug: row.slug,
    title: row.title,
    author: row.author || 'Thực Dưỡng Phúc Thọ',
    category: row.category || 'Thực Dưỡng Căn Bản',
    description: row.description || '',
    cover_drive_file_id: row.cover_drive_file_id || '',
    cover_url: row.cover_url || '',
    pinned_version_id: row.pinned_version_id || '',
    latest_version_id: activeLatest?.id || row.latest_version_id || '',
    latest_version_label: activeLatest?.version_label || row.latest_version_label || '',
    latest_file_size_bytes: activeLatest?.file_size_bytes || Number(row.latest_file_size_bytes) || 0,
    latest_modified_time: activeLatest?.drive_modified_time || row.latest_modified_time || '',
    version_count: sortedVersions.filter((v) => v.is_active).length,
    download_count: Number(row.download_count) || 0,
    is_published: Number(row.is_published) === 1,
    is_active: Number(row.is_active) === 1,
    versions: sortedVersions,
    created_at: row.created_at || '',
    updated_at: row.updated_at || '',
  };
}

async function loadSettingsD1(db: D1Database): Promise<DbSettingsRow> {
  await ensureBookLibraryTables(db);
  const row = await db.prepare('SELECT * FROM library_settings WHERE id = 1').first<DbSettingsRow>();
  return (
    row || {
      id: 1,
      root_folder_id: DEFAULT_DRIVE_ROOT_FOLDER_ID,
      auto_sync_interval_minutes: 15,
      is_auto_sync_enabled: 1,
      last_synced_at: null,
      updated_at: null,
    }
  );
}

async function loadLibraryBooksD1(db: D1Database, includeUnpublished: boolean): Promise<LibraryBook[]> {
  await ensureBookLibraryTables(db);
  const bookQuery = includeUnpublished
    ? 'SELECT * FROM library_books ORDER BY book_number ASC, title ASC'
    : 'SELECT * FROM library_books WHERE is_active = 1 AND is_published = 1 ORDER BY book_number ASC, title ASC';
  const versionQuery = includeUnpublished
    ? 'SELECT * FROM library_book_versions ORDER BY is_latest DESC, version_rank DESC, drive_modified_time DESC'
    : 'SELECT * FROM library_book_versions WHERE is_active = 1 ORDER BY is_latest DESC, version_rank DESC, drive_modified_time DESC';

  const [booksRes, versionsRes] = await Promise.all([
    db.prepare(bookQuery).all<DbBookRow>(),
    db.prepare(versionQuery).all<DbVersionRow>(),
  ]);

  const versionsByBook = new Map<string, LibraryBookVersion[]>();
  for (const vRow of versionsRes.results || []) {
    const list = versionsByBook.get(vRow.book_id) || [];
    list.push(hydrateVersion(vRow));
    versionsByBook.set(vRow.book_id, list);
  }

  return (booksRes.results || [])
    .map((bRow) => hydrateBook(bRow, versionsByBook.get(bRow.id) || []))
    .filter((b) => (includeUnpublished ? true : b.version_count > 0));
}

function buildConfigSummary(
  settings: DbSettingsRow,
  books: LibraryBook[],
  serverApiKeyConfigured: boolean,
  lastSyncError?: string | null
): LibraryConfigSummary {
  return {
    root_folder_id: settings.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID,
    root_folder_url: buildDriveFolderUrl(settings.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID),
    last_synced_at: settings.last_synced_at || null,
    auto_sync_interval_minutes: Number(settings.auto_sync_interval_minutes) || 15,
    is_auto_sync_enabled: Number(settings.is_auto_sync_enabled) === 1,
    server_api_key_configured: serverApiKeyConfigured,
    last_sync_error: lastSyncError || null,
    total_books: books.length,
    total_versions: books.reduce((sum, b) => sum + b.version_count, 0),
    total_downloads: books.reduce((sum, b) => sum + b.download_count, 0),
  };
}

function isLibraryStale(settings: DbSettingsRow): boolean {
  if (!settings.last_synced_at) return true;
  const lastTs = Date.parse(settings.last_synced_at);
  if (Number.isNaN(lastTs)) return true;
  const intervalMs = Math.max(5, Number(settings.auto_sync_interval_minutes) || 15) * 60 * 1000;
  return Date.now() - lastTs > intervalMs;
}

async function recomputeBookLatestD1(db: D1Database, bookId: string, pinnedVersionId?: string): Promise<void> {
  const activeVersionsRes = await db
    .prepare(
      `SELECT * FROM library_book_versions
       WHERE book_id = ? AND is_active = 1
       ORDER BY version_rank DESC, drive_modified_time DESC`
    )
    .bind(bookId)
    .all<DbVersionRow>();

  const activeVersions = activeVersionsRes.results || [];
  let chosen = activeVersions.find((v) => pinnedVersionId && v.id === pinnedVersionId) || activeVersions[0] || null;
  const effectivePinned = pinnedVersionId && activeVersions.some((v) => v.id === pinnedVersionId) ? pinnedVersionId : '';

  await db.prepare('UPDATE library_book_versions SET is_latest = 0 WHERE book_id = ?').bind(bookId).run();
  if (chosen) {
    await db
      .prepare('UPDATE library_book_versions SET is_latest = 1, updated_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), chosen.id)
      .run();
  }

  await db
    .prepare(
      `UPDATE library_books
       SET pinned_version_id = ?,
           latest_version_id = ?,
           latest_version_label = ?,
           latest_file_size_bytes = ?,
           latest_modified_time = ?,
           version_count = ?,
           updated_at = ?
       WHERE id = ?`
    )
    .bind(
      effectivePinned,
      chosen?.id || '',
      chosen?.version_label || '',
      Number(chosen?.file_size_bytes) || 0,
      chosen?.drive_modified_time || '',
      activeVersions.length,
      new Date().toISOString(),
      bookId
    )
    .run();
}

async function upsertScannedBooksD1(params: {
  db: D1Database;
  rootFolderId: string;
  scannedBooks: ScannedDriveBook[];
  foldersScanned: number;
  triggerSource: string;
  syncedBy: string;
  startedAtMs: number;
}): Promise<{ summary: LibrarySyncSummary; lastSyncedAt: string }> {
  const { db, rootFolderId, scannedBooks, foldersScanned, triggerSource, syncedBy, startedAtMs } = params;
  const nowIso = new Date().toISOString();

  const existingBooksRes = await db.prepare('SELECT * FROM library_books').all<DbBookRow>();
  const existingBooksByFolder = new Map<string, DbBookRow>();
  const existingSlugs = new Set<string>();
  for (const row of existingBooksRes.results || []) {
    existingBooksByFolder.set(row.drive_folder_id, row);
    existingSlugs.add(row.slug);
  }

  const existingVersionsRes = await db.prepare('SELECT * FROM library_book_versions').all<DbVersionRow>();
  const existingVersionsByFile = new Map<string, DbVersionRow>();
  for (const row of existingVersionsRes.results || []) {
    existingVersionsByFile.set(row.drive_file_id, row);
  }

  let booksAdded = 0;
  let booksUpdated = 0;
  let versionsFound = 0;
  let versionsAdded = 0;
  let versionsUpdated = 0;

  const activeFolderIds = new Set<string>();

  for (const book of scannedBooks) {
    activeFolderIds.add(book.driveFolderId);
    const existingBook = existingBooksByFolder.get(book.driveFolderId);
    let bookId: string;
    let pinnedVersionId = '';

    if (!existingBook) {
      bookId = `bk_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      let uniqueSlug = book.slug;
      if (existingSlugs.has(uniqueSlug)) {
        uniqueSlug = `${uniqueSlug}-${book.driveFolderId.slice(0, 6).toLowerCase()}`;
      }
      existingSlugs.add(uniqueSlug);

      await db
        .prepare(
          `INSERT INTO library_books (
            id, book_number, folder_code, drive_folder_id, drive_folder_name,
            slug, title, author, category, description,
            cover_drive_file_id, cover_url, is_published, is_active, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)`
        )
        .bind(
          bookId,
          book.bookNumber,
          book.folderCode,
          book.driveFolderId,
          book.driveFolderName,
          uniqueSlug,
          book.title,
          book.author,
          book.category,
          book.description,
          book.coverDriveFileId,
          book.coverUrl,
          nowIso,
          nowIso
        )
        .run();
      booksAdded += 1;
    } else {
      bookId = existingBook.id;
      pinnedVersionId = existingBook.pinned_version_id || '';
      const shouldUpdateCategory =
        (!existingBook.category || existingBook.category === 'Thực Dưỡng Căn Bản') &&
        Boolean(book.category) &&
        book.category !== existingBook.category;
      const folderChanged =
        existingBook.drive_folder_name !== book.driveFolderName ||
        existingBook.book_number !== book.bookNumber ||
        existingBook.cover_drive_file_id !== book.coverDriveFileId ||
        shouldUpdateCategory ||
        Number(existingBook.is_active) !== 1;

      await db
        .prepare(
          `UPDATE library_books
           SET book_number = ?,
               folder_code = ?,
               drive_folder_name = ?,
               category = ?,
               cover_drive_file_id = ?,
               cover_url = ?,
               description = CASE WHEN COALESCE(description, '') = '' THEN ? ELSE description END,
               is_active = 1,
               updated_at = ?
           WHERE id = ?`
        )
        .bind(
          book.bookNumber,
          book.folderCode,
          book.driveFolderName,
          shouldUpdateCategory ? book.category : existingBook.category || book.category,
          book.coverDriveFileId || existingBook.cover_drive_file_id || '',
          book.coverUrl || existingBook.cover_url || '',
          book.description,
          nowIso,
          bookId
        )
        .run();

      if (folderChanged) booksUpdated += 1;
    }

    const activeFileIdsForBook = new Set<string>();
    for (const ver of book.versions) {
      versionsFound += 1;
      activeFileIdsForBook.add(ver.driveFileId);
      const existingVer = existingVersionsByFile.get(ver.driveFileId);

      if (!existingVer) {
        const verId = `bv_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        await db
          .prepare(
            `INSERT INTO library_book_versions (
              id, book_id, drive_file_id, file_name, version_label, version_rank,
              release_notes, file_size_bytes, mime_type, md5_checksum,
              drive_modified_time, drive_version, web_view_link, web_content_link,
              is_latest, is_active, download_count, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 0, ?, ?)`
          )
          .bind(
            verId,
            bookId,
            ver.driveFileId,
            ver.fileName,
            ver.versionLabel,
            ver.versionRank,
            ver.releaseNotes,
            ver.fileSizeBytes,
            ver.mimeType,
            ver.md5Checksum,
            ver.driveModifiedTime,
            ver.driveVersion,
            ver.webViewLink,
            ver.webContentLink,
            nowIso,
            nowIso
          )
          .run();
        versionsAdded += 1;
      } else {
        const changed =
          existingVer.file_name !== ver.fileName ||
          existingVer.md5_checksum !== ver.md5Checksum ||
          existingVer.drive_modified_time !== ver.driveModifiedTime ||
          existingVer.drive_version !== ver.driveVersion ||
          Number(existingVer.file_size_bytes) !== ver.fileSizeBytes ||
          Number(existingVer.is_active) !== 1;

        await db
          .prepare(
            `UPDATE library_book_versions
             SET book_id = ?,
                 file_name = ?,
                 version_rank = ?,
                 file_size_bytes = ?,
                 md5_checksum = ?,
                 drive_modified_time = ?,
                 drive_version = ?,
                 web_view_link = ?,
                 web_content_link = ?,
                 release_notes = CASE WHEN COALESCE(release_notes, '') = '' THEN ? ELSE release_notes END,
                 is_active = 1,
                 updated_at = ?
             WHERE id = ?`
          )
          .bind(
            bookId,
            ver.fileName,
            ver.versionRank,
            ver.fileSizeBytes,
            ver.md5Checksum,
            ver.driveModifiedTime,
            ver.driveVersion,
            ver.webViewLink,
            ver.webContentLink,
            ver.releaseNotes,
            nowIso,
            existingVer.id
          )
          .run();

        if (changed) versionsUpdated += 1;
      }
    }

    // Soft-deactivate PDF files removed from this Drive folder
    for (const prevVer of existingVersionsRes.results || []) {
      if (prevVer.book_id === bookId && Number(prevVer.is_active) === 1 && !activeFileIdsForBook.has(prevVer.drive_file_id)) {
        await db
          .prepare('UPDATE library_book_versions SET is_active = 0, is_latest = 0, updated_at = ? WHERE id = ?')
          .bind(nowIso, prevVer.id)
          .run();
      }
    }

    await recomputeBookLatestD1(db, bookId, pinnedVersionId);
  }

  // Soft-deactivate books whose Drive folder was removed (only when scan actually found books to prevent accidental wipe)
  if (scannedBooks.length > 0) {
    for (const prevBook of existingBooksRes.results || []) {
      if (Number(prevBook.is_active) === 1 && !activeFolderIds.has(prevBook.drive_folder_id)) {
        await db
          .prepare('UPDATE library_books SET is_active = 0, updated_at = ? WHERE id = ?')
          .bind(nowIso, prevBook.id)
          .run();
      }
    }
  }

  await db
    .prepare('UPDATE library_settings SET last_synced_at = ?, updated_at = ? WHERE id = 1')
    .bind(nowIso, nowIso)
    .run();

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

  await db
    .prepare(
      `INSERT INTO library_sync_logs (
        id, trigger_source, status, root_folder_id,
        books_found, books_added, books_updated,
        versions_found, versions_added, versions_updated,
        error_message, synced_by, duration_ms, created_at
      ) VALUES (?, ?, 'success', ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)`
    )
    .bind(
      `sync_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
      triggerSource,
      rootFolderId,
      summary.books_found,
      summary.books_added,
      summary.books_updated,
      summary.versions_found,
      summary.versions_added,
      summary.versions_updated,
      syncedBy,
      durationMs,
      nowIso
    )
    .run();

  return { summary, lastSyncedAt: nowIso };
}

async function runDriveSyncD1(params: {
  env: Env;
  accessToken?: string;
  apiKey?: string;
  overrideFolderId?: string;
  triggerSource: string;
  syncedBy: string;
  invalidateCache: () => Promise<void>;
}): Promise<LibrarySyncResponse> {
  const { env, accessToken, apiKey, overrideFolderId, triggerSource, syncedBy, invalidateCache } = params;
  const startedAtMs = Date.now();
  const settings = await loadSettingsD1(env.DB);
  const rootFolderId = overrideFolderId || settings.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID;

  try {
    const scanned = await scanGoogleDriveBookLibrary({
      rootFolderId,
      accessToken,
      apiKey,
    });

    const { summary, lastSyncedAt } = await upsertScannedBooksD1({
      db: env.DB,
      rootFolderId: scanned.rootFolderId,
      scannedBooks: scanned.books,
      foldersScanned: scanned.foldersScanned,
      triggerSource,
      syncedBy,
      startedAtMs,
    });

    await invalidateCache();
    const books = await loadLibraryBooksD1(env.DB, false);

    return {
      success: true,
      root_folder_id: rootFolderId,
      last_synced_at: lastSyncedAt,
      summary,
      books,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi đồng bộ Google Drive.';
    const durationMs = Math.max(1, Date.now() - startedAtMs);
    try {
      await env.DB.prepare(
        `INSERT INTO library_sync_logs (
          id, trigger_source, status, root_folder_id,
          error_message, synced_by, duration_ms, created_at
        ) VALUES (?, ?, 'error', ?, ?, ?, ?, ?)`
      )
        .bind(
          `sync_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
          triggerSource,
          rootFolderId,
          msg.slice(0, 500),
          syncedBy,
          durationMs,
          new Date().toISOString()
        )
        .run();
    } catch {
      // ignore logging error
    }
    throw err;
  }
}

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function extractBearerToken(request: Request): string {
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export async function handleBookLibraryPublicWorker(params: {
  request: Request;
  url: URL;
  pathname: string;
  method: string;
  env: Env;
  ctx: WorkerExecCtx;
  publicOrigin: string;
  invalidateCache: () => Promise<void>;
}): Promise<Response | null> {
  const { request, url, pathname, method, env, ctx, publicOrigin, invalidateCache } = params;
  if (!pathname.startsWith('/api/library')) return null;
  if (!env?.DB) {
    return jsonRes({ error: 'Cơ sở dữ liệu D1 chưa sẵn sàng.' }, 503);
  }

  // GET /api/library/books
  if (pathname === '/api/library/books' && (method === 'GET' || method === 'HEAD')) {
    return withMultiLayerEdgeCache(
      request,
      env,
      ctx,
      {
        namespace: 'library-books',
        publicOrigin,
        browserMaxAgeSec: 30,
        edgeMaxAgeSec: 60,
        staleWhileRevalidateSec: 180,
        kvTtlSec: 120,
        allowedQueryParams: ['q', 'category', 'sort'],
      },
      async () => {
        let settings = await loadSettingsD1(env.DB);
        let allBooks = await loadLibraryBooksD1(env.DB, false);
        let stale = isLibraryStale(settings);
        const apiKey = (env.GOOGLE_DRIVE_API_KEY || '').trim();
        let lastSyncError: string | null = null;

        // Cold-start first sync: await inline when API key is configured and no books are synced yet
        if (allBooks.length === 0 && stale && Number(settings.is_auto_sync_enabled) === 1 && apiKey) {
          try {
            await runDriveSyncD1({
              env,
              apiKey,
              triggerSource: 'auto_api_key',
              syncedBy: 'server-api-key',
              invalidateCache,
            });
            settings = await loadSettingsD1(env.DB);
            allBooks = await loadLibraryBooksD1(env.DB, false);
            stale = isLibraryStale(settings);
          } catch (err) {
            lastSyncError =
              err instanceof Error ? err.message : 'Không thể tự động đọc thư mục Google Drive.';
          }
        } else if (stale && Number(settings.is_auto_sync_enabled) === 1 && apiKey && ctx?.waitUntil) {
          // Non-blocking background refresh when books are already cached and interval elapsed
          ctx.waitUntil(
            runDriveSyncD1({
              env,
              apiKey,
              triggerSource: 'auto_api_key',
              syncedBy: 'auto-sync',
              invalidateCache,
            }).catch(() => undefined)
          );
        }

        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const category = (url.searchParams.get('category') || '').trim();
        const sort = (url.searchParams.get('sort') || 'number').trim();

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
          ...buildConfigSummary(settings, allBooks, Boolean(apiKey), lastSyncError),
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

        return {
          body: JSON.stringify(payload),
          cacheable: allBooks.length > 0 && !lastSyncError,
        };
      }
    );
  }

  // GET /api/library/books/:slug
  const detailMatch = pathname.match(/^\/api\/library\/books\/([^/]+)$/);
  if (detailMatch && (method === 'GET' || method === 'HEAD')) {
    const slug = decodeURIComponent(detailMatch[1]);
    const allBooks = await loadLibraryBooksD1(env.DB, false);
    const book = allBooks.find((b) => b.slug === slug);
    if (!book) {
      return jsonRes({ error: 'Không tìm thấy đầu sách trong thư viện.' }, 404);
    }
    return jsonRes({
      book: {
        ...book,
        drive_folder_id: '',
        drive_folder_name: '',
      },
    });
  }

  // GET /api/library/download/:fileId — Track download + stream or redirect to free PDF
  const dlMatch = pathname.match(/^\/api\/library\/download\/([^/]+)$/);
  if (dlMatch && method === 'GET') {
    const fileId = decodeURIComponent(dlMatch[1]).trim();
    if (!isValidDriveId(fileId)) {
      return jsonRes({ error: 'Mã tệp sách không hợp lệ.' }, 400);
    }

    await ensureBookLibraryTables(env.DB);
    const version = await env.DB.prepare(
      'SELECT * FROM library_book_versions WHERE drive_file_id = ? AND is_active = 1'
    )
      .bind(fileId)
      .first<DbVersionRow>();

    if (!version) {
      return jsonRes({ error: 'Không tìm thấy phiên bản sách PDF này trong thư viện.' }, 404);
    }

    // Increment counters atomically
    await Promise.all([
      env.DB.prepare(
        'UPDATE library_book_versions SET download_count = download_count + 1 WHERE id = ?'
      )
        .bind(version.id)
        .run(),
      env.DB.prepare('UPDATE library_books SET download_count = download_count + 1 WHERE id = ?')
        .bind(version.book_id)
        .run(),
    ]);

    const bearer = extractBearerToken(request);
    const apiKey = (env.GOOGLE_DRIVE_API_KEY || '').trim();
    const safeFilename = sanitizePdfFilename(version.file_name);

    // If caller supplied Google OAuth Bearer token or server has API key, stream the PDF cleanly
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
        if (upstream.ok && upstream.body) {
          return new Response(upstream.body, {
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': `attachment; filename="${safeFilename}"`,
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
            },
          });
        }
      } catch {
        // Fallback to direct Drive download URL below
      }
    }

    return new Response(null, {
      status: 302,
      headers: {
        Location: buildDriveDirectDownloadUrl(fileId),
        'Cache-Control': 'no-store',
      },
    });
  }

  // POST /api/library/sync — Sync real folders & PDF versions from Google Drive
  if (pathname === '/api/library/sync' && method === 'POST') {
    const bearer = extractBearerToken(request);
    const apiKey = (env.GOOGLE_DRIVE_API_KEY || '').trim();
    if (!bearer && !apiKey) {
      return jsonRes(
        {
          error:
            'Vui lòng đăng nhập Google (cấp quyền xem Google Drive) để đồng bộ sách từ thư mục gốc.',
        },
        401
      );
    }

    try {
      const result = await runDriveSyncD1({
        env,
        accessToken: bearer || undefined,
        apiKey: bearer ? undefined : apiKey,
        triggerSource: bearer ? 'manual_oauth' : 'auto_api_key',
        syncedBy: bearer ? 'google-oauth-user' : 'server-api-key',
        invalidateCache,
      });
      return jsonRes(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không thể đồng bộ Google Drive.';
      return jsonRes({ error: message }, 502);
    }
  }

  return null;
}

export async function handleBookLibraryAdminWorker(params: {
  request: Request;
  pathname: string;
  method: string;
  env: Env;
  currentAdmin: AdminUser;
  invalidateCache: () => Promise<void>;
  recordAudit: (action: string, targetId: string, summary: string) => Promise<void>;
}): Promise<Response | null> {
  const { request, pathname, method, env, currentAdmin, invalidateCache, recordAudit } = params;
  if (!pathname.startsWith('/api/admin/library')) return null;

  if (!canAccessAdminModule(currentAdmin.role, 'library')) {
    return jsonRes({ error: 'Bạn không có quyền quản lý Thư viện sách.' }, 403);
  }
  if (!env?.DB) {
    return jsonRes({ error: 'Cơ sở dữ liệu D1 chưa sẵn sàng.' }, 503);
  }

  await ensureBookLibraryTables(env.DB);

  // GET /api/admin/library/overview
  if (pathname === '/api/admin/library/overview' && method === 'GET') {
    const [settings, books, logsRes] = await Promise.all([
      loadSettingsD1(env.DB),
      loadLibraryBooksD1(env.DB, true),
      env.DB.prepare('SELECT * FROM library_sync_logs ORDER BY created_at DESC LIMIT 30').all<LibrarySyncLog>(),
    ]);
    const payload: AdminLibraryOverviewResponse = {
      books,
      logs: logsRes.results || [],
      config: buildConfigSummary(settings, books, Boolean((env.GOOGLE_DRIVE_API_KEY || '').trim())),
    };
    return jsonRes(payload);
  }

  // POST /api/admin/library/sync
  if (pathname === '/api/admin/library/sync' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      google_access_token?: string;
      root_folder_id?: string;
    };
    const googleToken =
      request.headers.get('X-Google-Access-Token')?.trim() ||
      String(body?.google_access_token || '').trim();
    const apiKey = (env.GOOGLE_DRIVE_API_KEY || '').trim();

    if (!googleToken && !apiKey) {
      return jsonRes(
        {
          error:
            'Vui lòng bấm "Kết nối Google Drive" để lấy phiên xác thực đọc thư mục gốc trước khi đồng bộ.',
        },
        400
      );
    }

    let overrideFolderId: string | undefined;
    if (body?.root_folder_id) {
      const parsed = extractDriveFolderId(body.root_folder_id);
      if (!parsed) {
        return jsonRes({ error: 'Đường dẫn hoặc ID thư mục Google Drive không hợp lệ.' }, 400);
      }
      overrideFolderId = parsed;
    }

    try {
      const result = await runDriveSyncD1({
        env,
        accessToken: googleToken || undefined,
        apiKey: googleToken ? undefined : apiKey,
        overrideFolderId,
        triggerSource: 'admin_oauth',
        syncedBy: currentAdmin.email,
        invalidateCache,
      });
      await recordAudit(
        'LIBRARY_SYNC',
        result.root_folder_id,
        `Đồng bộ thư viện sách: ${result.summary.books_found} sách (+${result.summary.books_added}), ${result.summary.versions_found} bản PDF (+${result.summary.versions_added})`
      );
      return jsonRes(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi đồng bộ thư viện sách.';
      return jsonRes({ error: message }, 502);
    }
  }

  // PATCH /api/admin/library/settings
  if (pathname === '/api/admin/library/settings' && method === 'PATCH') {
    const body = (await request.json().catch(() => ({}))) as {
      root_folder_id?: string;
      auto_sync_interval_minutes?: number;
      is_auto_sync_enabled?: boolean;
    };
    const current = await loadSettingsD1(env.DB);
    let nextFolderId = current.root_folder_id || DEFAULT_DRIVE_ROOT_FOLDER_ID;
    if (body.root_folder_id !== undefined) {
      const parsed = extractDriveFolderId(body.root_folder_id);
      if (!parsed) {
        return jsonRes({ error: 'Đường dẫn hoặc ID thư mục Google Drive không hợp lệ.' }, 400);
      }
      nextFolderId = parsed;
    }

    const nextInterval =
      body.auto_sync_interval_minutes !== undefined
        ? Math.max(5, Math.min(1440, Math.round(Number(body.auto_sync_interval_minutes) || 15)))
        : Number(current.auto_sync_interval_minutes) || 15;
    const nextAutoEnabled =
      body.is_auto_sync_enabled !== undefined
        ? body.is_auto_sync_enabled
          ? 1
          : 0
        : Number(current.is_auto_sync_enabled);

    await env.DB.prepare(
      `UPDATE library_settings
       SET root_folder_id = ?, auto_sync_interval_minutes = ?, is_auto_sync_enabled = ?, updated_at = ?
       WHERE id = 1`
    )
      .bind(nextFolderId, nextInterval, nextAutoEnabled, new Date().toISOString())
      .run();

    await invalidateCache();
    await recordAudit(
      'LIBRARY_SETTINGS_UPDATE',
      nextFolderId,
      `Cập nhật cấu hình thư viện sách (folder ${nextFolderId}, chu kỳ ${nextInterval} phút)`
    );

    const [updatedSettings, books] = await Promise.all([
      loadSettingsD1(env.DB),
      loadLibraryBooksD1(env.DB, true),
    ]);
    return jsonRes({
      config: buildConfigSummary(
        updatedSettings,
        books,
        Boolean((env.GOOGLE_DRIVE_API_KEY || '').trim())
      ),
    });
  }

  // PATCH /api/admin/library/books/:id
  const bookPatchMatch = pathname.match(/^\/api\/admin\/library\/books\/([^/]+)$/);
  if (bookPatchMatch && method === 'PATCH') {
    const bookId = decodeURIComponent(bookPatchMatch[1]);
    const existing = await env.DB.prepare('SELECT * FROM library_books WHERE id = ?')
      .bind(bookId)
      .first<DbBookRow>();
    if (!existing) {
      return jsonRes({ error: 'Không tìm thấy đầu sách.' }, 404);
    }

    const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const nextTitle =
      typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 200) : existing.title;
    const nextAuthor =
      typeof b.author === 'string' && b.author.trim()
        ? b.author.trim().slice(0, 120)
        : existing.author;
    const nextCategory =
      typeof b.category === 'string' && b.category.trim()
        ? b.category.trim().slice(0, 80)
        : existing.category;
    const nextDescription =
      typeof b.description === 'string' ? b.description.trim().slice(0, 1500) : existing.description;
    const nextPublished =
      b.is_published !== undefined ? (b.is_published ? 1 : 0) : Number(existing.is_published);
    const nextPinned =
      typeof b.pinned_version_id === 'string'
        ? b.pinned_version_id.trim()
        : existing.pinned_version_id || '';

    await env.DB.prepare(
      `UPDATE library_books
       SET title = ?, author = ?, category = ?, description = ?, is_published = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(
        nextTitle,
        nextAuthor,
        nextCategory,
        nextDescription,
        nextPublished,
        new Date().toISOString(),
        bookId
      )
      .run();

    await recomputeBookLatestD1(env.DB, bookId, nextPinned);
    await invalidateCache();
    await recordAudit('LIBRARY_BOOK_UPDATE', bookId, `Cập nhật thông tin sách "${nextTitle}"`);

    const allBooks = await loadLibraryBooksD1(env.DB, true);
    const updated = allBooks.find((item) => item.id === bookId);
    return jsonRes({ book: updated });
  }

  // PATCH /api/admin/library/versions/:id
  const verPatchMatch = pathname.match(/^\/api\/admin\/library\/versions\/([^/]+)$/);
  if (verPatchMatch && method === 'PATCH') {
    const verId = decodeURIComponent(verPatchMatch[1]);
    const existing = await env.DB.prepare('SELECT * FROM library_book_versions WHERE id = ?')
      .bind(verId)
      .first<DbVersionRow>();
    if (!existing) {
      return jsonRes({ error: 'Không tìm thấy phiên bản sách.' }, 404);
    }

    const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const nextLabel =
      typeof b.version_label === 'string' && b.version_label.trim()
        ? b.version_label.trim().slice(0, 80)
        : existing.version_label;
    const nextNotes =
      typeof b.release_notes === 'string'
        ? b.release_notes.trim().slice(0, 600)
        : existing.release_notes;
    const nextActive =
      b.is_active !== undefined ? (b.is_active ? 1 : 0) : Number(existing.is_active);
    const promoteToLatest = Boolean(b.promote_to_latest);

    await env.DB.prepare(
      `UPDATE library_book_versions
       SET version_label = ?, release_notes = ?, is_active = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(nextLabel, nextNotes, nextActive, new Date().toISOString(), verId)
      .run();

    const bookRow = await env.DB.prepare('SELECT pinned_version_id FROM library_books WHERE id = ?')
      .bind(existing.book_id)
      .first<{ pinned_version_id: string }>();

    const targetPinned = promoteToLatest ? verId : bookRow?.pinned_version_id || '';
    await recomputeBookLatestD1(env.DB, existing.book_id, targetPinned);
    await invalidateCache();
    await recordAudit(
      'LIBRARY_VERSION_UPDATE',
      verId,
      `Cập nhật phiên bản "${nextLabel}"${promoteToLatest ? ' (đặt làm bản mặc định)' : ''}`
    );

    const allBooks = await loadLibraryBooksD1(env.DB, true);
    const updatedBook = allBooks.find((item) => item.id === existing.book_id);
    return jsonRes({ book: updatedBook });
  }

  return null;
}

export async function autoSyncBookLibraryOnCronD1(
  env: Env,
  invalidateCache: () => Promise<void>
): Promise<void> {
  if (!env?.DB) return;
  const apiKey = (env.GOOGLE_DRIVE_API_KEY || '').trim();
  if (!apiKey) return;

  const settings = await loadSettingsD1(env.DB);
  if (Number(settings.is_auto_sync_enabled) !== 1) return;

  await runDriveSyncD1({
    env,
    apiKey,
    triggerSource: 'cron_worker',
    syncedBy: 'cloudflare-cron',
    invalidateCache,
  });
}
