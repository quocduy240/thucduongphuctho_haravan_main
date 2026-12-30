/**
 * Pure Web Standard Google Drive Book Library scanner & version parser.
 * Zero Node.js imports — runs identically in Cloudflare Workers, Express, Browser, and Vitest.
 */

export const DEFAULT_DRIVE_ROOT_FOLDER_ID = '1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1';
export const DEFAULT_DRIVE_ROOT_FOLDER_URL =
  'https://drive.google.com/drive/folders/1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1?usp=drive_link';

const DRIVE_API_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/;

export interface ParsedBookFolder {
  bookNumber: number;
  folderCode: string;
  title: string;
  slug: string;
  isNumbered: boolean;
}

const DRIVE_FOLDER_MIME = 'application/vnd.google-apps.folder';
const DRIVE_SHORTCUT_MIME = 'application/vnd.google-apps.shortcut';
const MAX_SCAN_DEPTH = 4;
const MAX_FOLDERS_SCANNED = 120;
const DEFAULT_BOOK_CATEGORY = 'Thực Dưỡng Căn Bản';

export interface DriveShortcutDetails {
  targetId?: string;
  targetMimeType?: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType?: string;
  size?: string | number;
  modifiedTime?: string;
  md5Checksum?: string;
  version?: string | number;
  webViewLink?: string;
  webContentLink?: string;
  description?: string;
  shortcutDetails?: DriveShortcutDetails;
}

export interface ParsedBookVersion {
  isPdf: boolean;
  versionLabel: string;
  versionRank: number;
  releaseDate: string;
}

export interface ScannedDriveVersion {
  driveFileId: string;
  fileName: string;
  versionLabel: string;
  versionRank: number;
  releaseNotes: string;
  fileSizeBytes: number;
  mimeType: string;
  md5Checksum: string;
  driveModifiedTime: string;
  driveVersion: string;
  webViewLink: string;
  webContentLink: string;
  isLatest: boolean;
}

export interface ScannedDriveBook {
  bookNumber: number;
  folderCode: string;
  driveFolderId: string;
  driveFolderName: string;
  slug: string;
  title: string;
  author: string;
  category: string;
  description: string;
  coverDriveFileId: string;
  coverUrl: string;
  versions: ScannedDriveVersion[];
}

export interface ScannedDriveLibrary {
  rootFolderId: string;
  scannedAt: string;
  foldersScanned: number;
  books: ScannedDriveBook[];
}

export function isValidDriveId(value: string): boolean {
  return typeof value === 'string' && DRIVE_ID_REGEX.test(value.trim());
}

export function extractDriveFolderId(input: string): string | null {
  const trimmed = String(input || '').trim();
  if (!trimmed) return null;
  if (isValidDriveId(trimmed)) return trimmed;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'drive.google.com' && host !== 'docs.google.com') {
      return null;
    }

    const folderMatch = parsed.pathname.match(/\/folders\/([a-zA-Z0-9_-]{10,128})/);
    if (folderMatch && isValidDriveId(folderMatch[1])) {
      return folderMatch[1];
    }

    const queryId = parsed.searchParams.get('id');
    if (queryId && isValidDriveId(queryId)) {
      return queryId;
    }
  } catch {
    return null;
  }

  return null;
}

export function buildDriveFolderUrl(folderId: string): string {
  const safeId = isValidDriveId(folderId) ? folderId : DEFAULT_DRIVE_ROOT_FOLDER_ID;
  return `https://drive.google.com/drive/folders/${encodeURIComponent(safeId)}?usp=drive_link`;
}

export function buildDrivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

export function buildDriveDirectDownloadUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
}

export function buildDriveThumbnailUrl(fileId: string, width = 1000): string {
  const safeWidth = Math.max(320, Math.min(1600, Math.round(width)));
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${safeWidth}`;
}

export function sanitizePdfFilename(fileName: string): string {
  const base = String(fileName || 'sach-thuc-duong.pdf')
    .replace(/[/\\]/g, '_')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F"]/g, '')
    .replace(/[;<>:|?*]/g, '_')
    .trim();

  const cleaned = base.length > 0 ? base : 'sach-thuc-duong.pdf';
  const withExt = cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
  return withExt.slice(0, 160);
}

export function slugifyVietnamese(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function formatReadableBookTitle(rawName: string): string {
  const normalized = rawName
    .replace(/[._]+/g, ' ')
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return 'Sách Thực Dưỡng';

  const hasUpper = /[A-ZÀ-Ỹ]/.test(normalized);
  if (hasUpper) {
    // Preserve intentional Vietnamese / author capitalization
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  // All-lowercase slug-like folder name (e.g., "thuc_duong_can_ban") -> Title Case
  return normalized
    .split(' ')
    .map((word) => (word.length > 0 ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function parseBookFolderName(folderName: string): ParsedBookFolder {
  const trimmed = String(folderName || '').trim();
  const match = trimmed.match(/^(\d{1,4})\s*[_\-.–—\s]+\s*(.+)$/);

  if (match) {
    const num = Math.max(0, Number.parseInt(match[1], 10));
    const folderCode = String(num).padStart(2, '0');
    const rawBody = match[2].trim();
    const title = formatReadableBookTitle(rawBody);
    const bodySlug = slugifyVietnamese(rawBody) || `sach-${folderCode}`;
    return {
      bookNumber: num,
      folderCode,
      title,
      slug: `${folderCode}-${bodySlug}`,
      isNumbered: true,
    };
  }

  const title = formatReadableBookTitle(trimmed);
  const slug = slugifyVietnamese(trimmed) || 'sach-thuc-duong';
  return {
    bookNumber: 9999,
    folderCode: '',
    title,
    slug,
    isNumbered: false,
  };
}

function formatShortDate(isoDate?: string): string {
  if (!isoDate) return '';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const d = new Date(ts);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export function parseBookVersionFromFile(file: Pick<DriveFileItem, 'name' | 'mimeType' | 'modifiedTime' | 'version'>): ParsedBookVersion {
  const name = String(file.name || '').trim();
  const mime = String(file.mimeType || '').toLowerCase();
  const isPdf = mime === 'application/pdf' || name.toLowerCase().endsWith('.pdf');

  if (!isPdf) {
    return { isPdf: false, versionLabel: '', versionRank: 0, releaseDate: '' };
  }

  const stem = name.replace(/\.pdf$/i, '');
  const releaseDate = formatShortDate(file.modifiedTime);

  // 1. Semantic version: v2, v2.1, v2.1.3, ver_3, version-1.2
  const semverMatch = stem.match(/(?:^|[\s_\-.(])v(?:er(?:sion)?)?[\s_\-.]?(\d+(?:\.\d+){0,2})(?:$|[\s_\-.)])/i);
  if (semverMatch) {
    const parts = semverMatch[1].split('.').map((p) => Number.parseInt(p, 10) || 0);
    const major = parts[0] || 0;
    const minor = parts[1] || 0;
    const patch = parts[2] || 0;
    const rank = 3_000_000_000 + major * 1_000_000 + minor * 1_000 + patch;
    return {
      isPdf: true,
      versionLabel: `v${semverMatch[1]}`,
      versionRank: rank,
      releaseDate,
    };
  }

  // 2. Vietnamese edition / reprint: tai_ban_2, tai ban lan 3, lan_in_2, phien_ban_4
  const editionMatch = stem.match(
    /(?:tai[\s_\-]?ban|tái[\s_\-]?bản|lan[\s_\-]?in|lần[\s_\-]?in|ban[\s_\-]?in|bản[\s_\-]?in|phien[\s_\-]?ban|phiên[\s_\-]?bản|edition|ed)[\s_\-.]*(?:lan[\s_\-.]*|lần[\s_\-.]*)?(\d+(?:\.\d+)?)/i
  );
  if (editionMatch) {
    const num = Number.parseFloat(editionMatch[1]) || 1;
    const label = editionMatch[0].toLowerCase().includes('tai') || editionMatch[0].toLowerCase().includes('tái')
      ? `Tái bản lần ${editionMatch[1]}`
      : `Phiên bản ${editionMatch[1]}`;
    return {
      isPdf: true,
      versionLabel: label,
      versionRank: 2_000_000_000 + Math.round(num * 1000),
      releaseDate,
    };
  }

  // 3. Revision tag: r1, rev2, rev_3
  const revMatch = stem.match(/(?:^|[\s_\-.(])r(?:ev)?[\s_\-.]?(\d+)(?:$|[\s_\-.)])/i);
  if (revMatch) {
    const num = Number.parseInt(revMatch[1], 10) || 1;
    return {
      isPdf: true,
      versionLabel: `Bản R${num}`,
      versionRank: 2_000_000_000 + num * 1000,
      releaseDate,
    };
  }

  // 4. Date pattern in filename: 2026-03-15, 2026_03, 20260315
  const dateMatch = stem.match(/(?:^|[\s_\-.(])(20\d{2})[-_.]?(0[1-9]|1[0-2])(?:[-_.]?(0[1-9]|[12]\d|3[01]))?(?:$|[\s_\-.)])/);
  if (dateMatch) {
    const year = Number.parseInt(dateMatch[1], 10);
    const month = Number.parseInt(dateMatch[2], 10);
    const day = dateMatch[3] ? Number.parseInt(dateMatch[3], 10) : 0;
    const dateScore = year * 10000 + month * 100 + day;
    const label = day > 0
      ? `Bản ${dateMatch[1]}.${dateMatch[2]}.${dateMatch[3]}`
      : `Bản ${dateMatch[1]}.${dateMatch[2]}`;
    return {
      isPdf: true,
      versionLabel: label,
      versionRank: 1_000_000_000 + dateScore,
      releaseDate,
    };
  }

  // 5. Year only in filename: 2026
  const yearMatch = stem.match(/(?:^|[\s_\-.(])(20\d{2})(?:$|[\s_\-.)])/);
  if (yearMatch) {
    const year = Number.parseInt(yearMatch[1], 10);
    return {
      isPdf: true,
      versionLabel: `Bản ${year}`,
      versionRank: 500_000_000 + year * 10000,
      releaseDate,
    };
  }

  // 6. Fallback to modifiedTime timestamp
  const modifiedTs = file.modifiedTime ? Date.parse(file.modifiedTime) : 0;
  const fallbackRank = Number.isFinite(modifiedTs) && modifiedTs > 0
    ? Math.floor(modifiedTs / 10_000)
    : 1;
  const fallbackLabel = releaseDate ? `Bản ${releaseDate}` : 'Bản chuẩn';

  return {
    isPdf: true,
    versionLabel: fallbackLabel,
    versionRank: fallbackRank,
    releaseDate,
  };
}

export function formatFileSizeVietnamese(bytes: number): string {
  const safe = Number(bytes) || 0;
  if (safe <= 0) return 'PDF';
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(0)} KB`;
  return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
}

interface DriveErrorBody {
  error?: { code?: number; message?: string };
}

interface DriveListResponse extends DriveErrorBody {
  files?: DriveFileItem[];
  nextPageToken?: string;
}

interface DriveMetaResponse extends DriveFileItem, DriveErrorBody {}

async function fetchDriveFileMeta(params: {
  fileId: string;
  fields: string;
  accessToken?: string;
  apiKey?: string;
  fetchImpl: typeof fetch;
}): Promise<{ ok: boolean; status: number; data: DriveMetaResponse }> {
  const { fileId, fields, accessToken, apiKey, fetchImpl } = params;
  const url = new URL(`${DRIVE_API_FILES_URL}/${encodeURIComponent(fileId)}`);
  url.searchParams.set('fields', fields);
  url.searchParams.set('supportsAllDrives', 'true');

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else if (apiKey) {
    url.searchParams.set('key', apiKey);
  } else {
    throw new Error('Thiếu thông tin xác thực Google Drive để đồng bộ thư viện.');
  }

  const res = await fetchImpl(url.toString(), { method: 'GET', headers });
  const data = (await res.json().catch(() => ({}))) as DriveMetaResponse;
  return { ok: res.ok, status: res.status, data };
}

async function listDriveFiles(params: {
  query: string;
  fields: string;
  accessToken?: string;
  apiKey?: string;
  fetchImpl: typeof fetch;
}): Promise<DriveFileItem[]> {
  const { query, fields, accessToken, apiKey, fetchImpl } = params;
  const allFiles: DriveFileItem[] = [];
  let pageToken: string | undefined;
  let guard = 0;

  while (guard < 10) {
    guard += 1;
    const url = new URL(DRIVE_API_FILES_URL);
    url.searchParams.set('q', query);
    url.searchParams.set('fields', `nextPageToken,files(${fields})`);
    url.searchParams.set('pageSize', '200');
    url.searchParams.set('supportsAllDrives', 'true');
    url.searchParams.set('includeItemsFromAllDrives', 'true');
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken);
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    } else if (apiKey) {
      url.searchParams.set('key', apiKey);
    } else {
      throw new Error('Thiếu thông tin xác thực Google Drive để đồng bộ thư viện.');
    }

    const res = await fetchImpl(url.toString(), { method: 'GET', headers });
    const data = (await res.json().catch(() => ({}))) as DriveListResponse;

    if (!res.ok) {
      const apiMsg = data?.error?.message || `HTTP ${res.status}`;
      if (res.status === 401 || res.status === 403) {
        if (!accessToken && apiKey) {
          throw new Error(
            `Không đủ quyền đọc thư mục Google Drive bằng API Key (${res.status}): ${apiMsg}. Vui lòng chia sẻ thư mục gốc ở chế độ "Bất kỳ ai có đường liên kết → Người xem" hoặc bấm "Đồng bộ bằng tài khoản Google".`
          );
        }
        throw new Error(
          `Không đủ quyền đọc thư mục Google Drive (${res.status}): ${apiMsg}. Vui lòng đăng nhập tài khoản Google có quyền xem thư mục gốc.`
        );
      }
      if (res.status === 404) {
        throw new Error(`Không tìm thấy thư mục Google Drive (${apiMsg}).`);
      }
      throw new Error(`Lỗi kết nối Google Drive: ${apiMsg}`);
    }

    if (Array.isArray(data.files)) {
      allFiles.push(...data.files);
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return allFiles;
}

interface OptionalBookMetadata {
  title?: string;
  author?: string;
  category?: string;
  description?: string;
}

async function fetchOptionalMetadataJson(params: {
  fileId: string;
  accessToken?: string;
  apiKey?: string;
  fetchImpl: typeof fetch;
}): Promise<OptionalBookMetadata | null> {
  const { fileId, accessToken, apiKey, fetchImpl } = params;
  if (!isValidDriveId(fileId)) return null;
  try {
    const url = new URL(`${DRIVE_API_FILES_URL}/${encodeURIComponent(fileId)}`);
    url.searchParams.set('alt', 'media');
    url.searchParams.set('supportsAllDrives', 'true');
    const headers: Record<string, string> = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    } else if (apiKey) {
      url.searchParams.set('key', apiKey);
    } else {
      return null;
    }

    const res = await fetchImpl(url.toString(), { method: 'GET', headers });
    if (!res.ok) return null;
    const parsed = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const clean = (v: unknown, max: number): string | undefined =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;

    return {
      title: clean(parsed.title, 200),
      author: clean(parsed.author, 120),
      category: clean(parsed.category, 80),
      description: clean(parsed.description, 1500),
    };
  } catch {
    return null;
  }
}

function pickCoverImage(files: DriveFileItem[]): DriveFileItem | null {
  const images = files.filter((f) => {
    const mime = String(f.mimeType || '').toLowerCase();
    const lower = String(f.name || '').toLowerCase();
    return (
      mime.startsWith('image/') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png') ||
      lower.endsWith('.webp')
    );
  });

  if (images.length === 0) return null;

  const preferred = images.find((f) => {
    const lower = String(f.name || '').toLowerCase();
    return lower.includes('cover') || lower.includes('bia') || lower.includes('bìa') || lower.includes('thumb');
  });

  return preferred || images[0];
}

function deduplicateVersionLabels(versions: ScannedDriveVersion[]): ScannedDriveVersion[] {
  const counts = new Map<string, number>();
  for (const v of versions) {
    counts.set(v.versionLabel, (counts.get(v.versionLabel) || 0) + 1);
  }

  const seen = new Map<string, number>();
  return versions.map((v) => {
    const total = counts.get(v.versionLabel) || 1;
    if (total <= 1) return v;
    const idx = (seen.get(v.versionLabel) || 0) + 1;
    seen.set(v.versionLabel, idx);
    const shortDate = formatShortDate(v.driveModifiedTime);
    const suffix = shortDate && !v.versionLabel.includes(shortDate) ? ` (${shortDate})` : ` (#${idx})`;
    return {
      ...v,
      versionLabel: `${v.versionLabel}${suffix}`,
    };
  });
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, Math.max(1, items.length)) }, () => next());
  await Promise.all(workers);
  return results;
}

interface ResolvedFolderEntry {
  id: string;
  name: string;
  description?: string;
}

const CHILD_FIELDS =
  'id,name,mimeType,size,modifiedTime,md5Checksum,version,webViewLink,webContentLink,description,shortcutDetails(targetId,targetMimeType)';

function isFolderItem(item: DriveFileItem): boolean {
  if (item.mimeType === DRIVE_FOLDER_MIME) return true;
  if (
    item.mimeType === DRIVE_SHORTCUT_MIME &&
    item.shortcutDetails?.targetMimeType === DRIVE_FOLDER_MIME &&
    isValidDriveId(item.shortcutDetails?.targetId || '')
  ) {
    return true;
  }
  return false;
}

function toResolvedFolder(item: DriveFileItem): ResolvedFolderEntry | null {
  if (item.mimeType === DRIVE_FOLDER_MIME && isValidDriveId(item.id)) {
    return { id: item.id, name: item.name, description: item.description };
  }
  if (
    item.mimeType === DRIVE_SHORTCUT_MIME &&
    item.shortcutDetails?.targetMimeType === DRIVE_FOLDER_MIME &&
    isValidDriveId(item.shortcutDetails?.targetId || '')
  ) {
    return {
      id: item.shortcutDetails!.targetId!,
      name: item.name,
      description: item.description,
    };
  }
  return null;
}

function isPdfOrPdfShortcut(item: DriveFileItem): boolean {
  if (item.mimeType === DRIVE_SHORTCUT_MIME) {
    const targetId = item.shortcutDetails?.targetId || '';
    const targetMime = String(item.shortcutDetails?.targetMimeType || '').toLowerCase();
    const nameLower = String(item.name || '').toLowerCase();
    return isValidDriveId(targetId) && (targetMime === 'application/pdf' || nameLower.endsWith('.pdf'));
  }
  return isValidDriveId(item.id) && parseBookVersionFromFile(item).isPdf;
}

async function resolvePdfFileItem(
  item: DriveFileItem,
  auth: { accessToken?: string; apiKey?: string; fetchImpl: typeof fetch }
): Promise<DriveFileItem | null> {
  if (item.mimeType !== DRIVE_SHORTCUT_MIME) {
    return isValidDriveId(item.id) ? item : null;
  }
  const targetId = item.shortcutDetails?.targetId || '';
  if (!isValidDriveId(targetId)) return null;

  try {
    const metaRes = await fetchDriveFileMeta({
      fileId: targetId,
      fields: 'id,name,mimeType,size,modifiedTime,md5Checksum,version,webViewLink,webContentLink,description',
      accessToken: auth.accessToken,
      apiKey: auth.apiKey,
      fetchImpl: auth.fetchImpl,
    });
    if (metaRes.ok && metaRes.data?.id) {
      return {
        ...metaRes.data,
        id: targetId,
        name: metaRes.data.name || item.name,
        mimeType: 'application/pdf',
      };
    }
  } catch {
    // Fallback to shortcut metadata below
  }

  return {
    id: targetId,
    name: item.name,
    mimeType: 'application/pdf',
    modifiedTime: item.modifiedTime,
    description: item.description,
  };
}

function buildScannedVersion(file: DriveFileItem, subfolderHint?: string): ScannedDriveVersion | null {
  if (!isValidDriveId(file.id)) return null;
  const versionInfo = parseBookVersionFromFile(file);
  if (!versionInfo.isPdf) return null;

  let versionLabel = versionInfo.versionLabel;
  if (subfolderHint) {
    const hintParsed = parseBookVersionFromFile({
      name: `${subfolderHint}.pdf`,
      mimeType: 'application/pdf',
      modifiedTime: file.modifiedTime,
    });
    // If filename itself had no explicit version tag (fell back to date/default) and subfolder carries one (e.g. v1, tai_ban_2)
    if (versionInfo.versionRank < 500_000_000 && hintParsed.versionRank >= 500_000_000) {
      versionLabel = hintParsed.versionLabel;
    }
  }

  return {
    driveFileId: file.id,
    fileName: sanitizePdfFilename(file.name),
    versionLabel,
    versionRank: versionInfo.versionRank,
    releaseNotes: String(file.description || '').trim().slice(0, 600),
    fileSizeBytes: Math.max(0, Number.parseInt(String(file.size || '0'), 10) || 0),
    mimeType: 'application/pdf',
    md5Checksum: String(file.md5Checksum || ''),
    driveModifiedTime: String(file.modifiedTime || ''),
    driveVersion: String(file.version || '1'),
    webViewLink: String(file.webViewLink || buildDrivePreviewUrl(file.id)),
    webContentLink: String(file.webContentLink || buildDriveDirectDownloadUrl(file.id)),
    isLatest: false,
  };
}

function finalizeVersions(rawVersions: ScannedDriveVersion[]): ScannedDriveVersion[] {
  // Deduplicate by driveFileId first in case a shortcut points to an already-listed PDF
  const byFileId = new Map<string, ScannedDriveVersion>();
  for (const v of rawVersions) {
    if (!byFileId.has(v.driveFileId)) {
      byFileId.set(v.driveFileId, v);
    }
  }

  const unique = Array.from(byFileId.values());
  unique.sort((a, b) => {
    if (b.versionRank !== a.versionRank) return b.versionRank - a.versionRank;
    const timeB = Date.parse(b.driveModifiedTime || '') || 0;
    const timeA = Date.parse(a.driveModifiedTime || '') || 0;
    if (timeB !== timeA) return timeB - timeA;
    return b.fileName.localeCompare(a.fileName, 'vi');
  });

  return deduplicateVersionLabels(unique).map((v, index) => ({
    ...v,
    isLatest: index === 0,
  }));
}

function buildStandaloneBookFromPdf(
  pdfFile: DriveFileItem,
  inheritedCategory: string
): ScannedDriveBook | null {
  const ver = buildScannedVersion(pdfFile);
  if (!ver) return null;

  const stem = String(pdfFile.name || '').replace(/\.pdf$/i, '').trim();
  const parsed = parseBookFolderName(stem);

  return {
    bookNumber: parsed.bookNumber,
    folderCode: parsed.folderCode,
    driveFolderId: pdfFile.id,
    driveFolderName: pdfFile.name,
    slug: parsed.slug,
    title: parsed.title,
    author: 'Thực Dưỡng Phúc Thọ',
    category: inheritedCategory || DEFAULT_BOOK_CATEGORY,
    description: String(pdfFile.description || '').trim().slice(0, 1500),
    coverDriveFileId: '',
    coverUrl: '',
    versions: [{ ...ver, isLatest: true }],
  };
}

function sortFoldersForScan(folders: ResolvedFolderEntry[]): ResolvedFolderEntry[] {
  return [...folders].sort((a, b) => {
    const pa = parseBookFolderName(a.name);
    const pb = parseBookFolderName(b.name);
    if (pa.bookNumber !== pb.bookNumber) return pa.bookNumber - pb.bookNumber;
    return a.name.localeCompare(b.name, 'vi');
  });
}

export async function scanGoogleDriveBookLibrary(options: {
  rootFolderId?: string;
  accessToken?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<ScannedDriveLibrary> {
  const requestedRootId = (options.rootFolderId || DEFAULT_DRIVE_ROOT_FOLDER_ID).trim();
  if (!isValidDriveId(requestedRootId)) {
    throw new Error('ID thư mục Google Drive không hợp lệ.');
  }

  const fetchImpl: typeof fetch = options.fetchImpl
    ? (input, init) => options.fetchImpl!(input, init)
    : (input, init) => globalThis.fetch(input, init);

  const auth = {
    accessToken: options.accessToken,
    apiKey: options.apiKey,
    fetchImpl,
  };

  // Step 1: Verify root folder exists and is readable (prevents Google Drive API Key silently returning 200 { files: [] } on Restricted folders)
  const rootMetaRes = await fetchDriveFileMeta({
    fileId: requestedRootId,
    fields: 'id,name,mimeType,shortcutDetails(targetId,targetMimeType)',
    ...auth,
  });

  if (!rootMetaRes.ok) {
    const apiMsg = rootMetaRes.data?.error?.message || `HTTP ${rootMetaRes.status}`;
    if (rootMetaRes.status === 401 || rootMetaRes.status === 403 || rootMetaRes.status === 404) {
      if (!options.accessToken && options.apiKey) {
        throw new Error(
          `Không thể đọc thư mục gốc Google Drive bằng API Key (${rootMetaRes.status}: ${apiMsg}). Thư mục đang ở chế độ "Bị hạn chế" (riêng tư). Hãy mở thư mục trên Google Drive → Chia sẻ → chọn "Bất kỳ ai có đường liên kết → Người xem", hoặc bấm "Đồng bộ bằng tài khoản Google".`
        );
      }
      throw new Error(
        `Không thể truy cập thư mục gốc Google Drive (${rootMetaRes.status}: ${apiMsg}). Vui lòng kiểm tra quyền truy cập của tài khoản Google đã đăng nhập.`
      );
    }
    throw new Error(`Lỗi kết nối Google Drive (${rootMetaRes.status}): ${apiMsg}`);
  }

  let effectiveRootId = requestedRootId;
  const rootMime = rootMetaRes.data?.mimeType;
  if (rootMime === DRIVE_SHORTCUT_MIME) {
    const targetId = rootMetaRes.data.shortcutDetails?.targetId || '';
    const targetMime = rootMetaRes.data.shortcutDetails?.targetMimeType || '';
    if (targetMime !== DRIVE_FOLDER_MIME || !isValidDriveId(targetId)) {
      throw new Error('Lối tắt (Shortcut) thư mục gốc không trỏ tới một thư mục Google Drive hợp lệ.');
    }
    effectiveRootId = targetId;
  } else if (rootMime && rootMime !== DRIVE_FOLDER_MIME) {
    throw new Error('Đường dẫn được cấu hình không phải là một thư mục Google Drive.');
  }

  const visitedFolders = new Set<string>([effectiveRootId]);
  let foldersScanned = 0;

  async function collectNestedPdfsAndCover(
    subfolders: ResolvedFolderEntry[],
    depth: number
  ): Promise<{ versions: ScannedDriveVersion[]; coverFile: DriveFileItem | null }> {
    const collectedVersions: ScannedDriveVersion[] = [];
    let foundCover: DriveFileItem | null = null;

    if (depth > MAX_SCAN_DEPTH || subfolders.length === 0) {
      return { versions: collectedVersions, coverFile: foundCover };
    }

    const nestedResults = await runWithConcurrency(subfolders, 4, async (sub) => {
      if (visitedFolders.has(sub.id) || foldersScanned >= MAX_FOLDERS_SCANNED) {
        return { versions: [] as ScannedDriveVersion[], coverFile: null as DriveFileItem | null };
      }
      visitedFolders.add(sub.id);
      foldersScanned += 1;

      const children = await listDriveFiles({
        query: `'${sub.id}' in parents and trashed = false`,
        fields: CHILD_FIELDS,
        ...auth,
      });

      const subCover = pickCoverImage(children);
      const pdfItems = children.filter(isPdfOrPdfShortcut);
      const resolvedPdfs = await runWithConcurrency(pdfItems, 4, (item) =>
        resolvePdfFileItem(item, auth)
      );
      const localVersions: ScannedDriveVersion[] = [];
      for (const pdf of resolvedPdfs) {
        if (!pdf) continue;
        const built = buildScannedVersion(pdf, sub.name);
        if (built) localVersions.push(built);
      }

      const deeperFolders = children
        .filter(isFolderItem)
        .map(toResolvedFolder)
        .filter((f): f is ResolvedFolderEntry => Boolean(f));

      const deeper = await collectNestedPdfsAndCover(deeperFolders, depth + 1);
      return {
        versions: [...localVersions, ...deeper.versions],
        coverFile: subCover || deeper.coverFile,
      };
    });

    for (const res of nestedResults) {
      collectedVersions.push(...res.versions);
      if (!foundCover && res.coverFile) foundCover = res.coverFile;
    }

    return { versions: collectedVersions, coverFile: foundCover };
  }

  async function scanSubfolderAsCategoryOrBook(
    folder: ResolvedFolderEntry,
    depth: number,
    inheritedCategory: string
  ): Promise<ScannedDriveBook[]> {
    if (visitedFolders.has(folder.id) || foldersScanned >= MAX_FOLDERS_SCANNED) {
      return [];
    }
    visitedFolders.add(folder.id);
    foldersScanned += 1;

    const parsed = parseBookFolderName(folder.name);
    const children = await listDriveFiles({
      query: `'${folder.id}' in parents and trashed = false`,
      fields: CHILD_FIELDS,
      ...auth,
    });

    const childFolders = sortFoldersForScan(
      children
        .filter(isFolderItem)
        .map(toResolvedFolder)
        .filter((f): f is ResolvedFolderEntry => Boolean(f))
    );
    const directPdfItems = children.filter(isPdfOrPdfShortcut);
    const coverFile = pickCoverImage(children);
    const metaFile = children.find((f) => {
      const lower = String(f.name || '').toLowerCase();
      const size = Number(f.size || 0);
      return (lower === 'book.json' || lower === 'metadata.json' || lower === 'meta.json') && size <= 32 * 1024;
    });

    const hasNumberedChildFolders = childFolders.some(
      (cf) => parseBookFolderName(cf.name).isNumbered
    );

    // Case 1: Container / Category folder (has child subfolders, and either has no direct PDFs
    // while not being a numbered book folder with non-numbered version folders, OR is an unnumbered
    // category folder containing numbered book subfolders alongside optional loose PDFs).
    const isCategoryWithBooks =
      depth < MAX_SCAN_DEPTH &&
      childFolders.length > 0 &&
      (
        (!parsed.isNumbered && hasNumberedChildFolders) ||
        (directPdfItems.length === 0 && (!parsed.isNumbered || hasNumberedChildFolders))
      );

    if (isCategoryWithBooks) {
      const categoryLabel = parsed.title || inheritedCategory || DEFAULT_BOOK_CATEGORY;
      const results: ScannedDriveBook[] = [];

      // Any loose PDF files directly inside a category folder become standalone books in this category
      if (directPdfItems.length > 0) {
        const resolvedLoose = await runWithConcurrency(directPdfItems, 4, (item) =>
          resolvePdfFileItem(item, auth)
        );
        for (const pdf of resolvedLoose) {
          if (!pdf) continue;
          const standalone = buildStandaloneBookFromPdf(pdf, categoryLabel);
          if (standalone) results.push(standalone);
        }
      }

      const nestedBookGroups = await runWithConcurrency(childFolders, 5, (childFolder) =>
        scanSubfolderAsCategoryOrBook(childFolder, depth + 1, categoryLabel)
      );
      for (const group of nestedBookGroups) {
        results.push(...group);
      }

      // Fallback: if child folders yielded nothing (e.g. empty version subfolders inside a numbered folder),
      // still register this folder as a book so Admin can see it.
      if (results.length > 0) {
        return results;
      }
    }

    // Case 2: Book folder — collect direct PDFs + any PDFs inside nested version subfolders (e.g. v1/, ban_cu/)
    const optionalMeta = metaFile
      ? await fetchOptionalMetadataJson({ fileId: metaFile.id, ...auth })
      : null;

    const resolvedDirectPdfs = await runWithConcurrency(directPdfItems, 4, (item) =>
      resolvePdfFileItem(item, auth)
    );
    const directVersions: ScannedDriveVersion[] = [];
    for (const pdf of resolvedDirectPdfs) {
      if (!pdf) continue;
      const built = buildScannedVersion(pdf);
      if (built) directVersions.push(built);
    }

    const nestedFromBook = await collectNestedPdfsAndCover(childFolders, depth + 1);
    const allVersions = finalizeVersions([...directVersions, ...nestedFromBook.versions]);
    const finalCover = coverFile || nestedFromBook.coverFile;

    return [
      {
        bookNumber: parsed.bookNumber,
        folderCode: parsed.folderCode,
        driveFolderId: folder.id,
        driveFolderName: folder.name,
        slug: parsed.slug,
        title: optionalMeta?.title || parsed.title,
        author: optionalMeta?.author || 'Thực Dưỡng Phúc Thọ',
        category: optionalMeta?.category || inheritedCategory || DEFAULT_BOOK_CATEGORY,
        description:
          optionalMeta?.description || String(folder.description || '').trim().slice(0, 1500),
        coverDriveFileId: finalCover ? finalCover.id : '',
        coverUrl: finalCover ? buildDriveThumbnailUrl(finalCover.id) : '',
        versions: allVersions,
      } satisfies ScannedDriveBook,
    ];
  }

  // Step 2: List ALL non-trashed children in root folder (subfolders, folder shortcuts, and direct PDFs)
  const rootChildren = await listDriveFiles({
    query: `'${effectiveRootId}' in parents and trashed = false`,
    fields: CHILD_FIELDS,
    ...auth,
  });

  const rootSubfolders = sortFoldersForScan(
    rootChildren
      .filter(isFolderItem)
      .map(toResolvedFolder)
      .filter((f): f is ResolvedFolderEntry => Boolean(f))
  );
  const rootDirectPdfItems = rootChildren.filter(isPdfOrPdfShortcut);

  const scannedBooks: ScannedDriveBook[] = [];

  // Process direct PDF files placed in root folder
  if (rootDirectPdfItems.length > 0) {
    const resolvedRootPdfs = await runWithConcurrency(rootDirectPdfItems, 4, (item) =>
      resolvePdfFileItem(item, auth)
    );
    for (const pdf of resolvedRootPdfs) {
      if (!pdf) continue;
      const standalone = buildStandaloneBookFromPdf(pdf, DEFAULT_BOOK_CATEGORY);
      if (standalone) scannedBooks.push(standalone);
    }
  }

  // Recursively scan every subfolder under root
  const subfolderGroups = await runWithConcurrency(rootSubfolders, 5, (folder) =>
    scanSubfolderAsCategoryOrBook(folder, 1, '')
  );
  for (const group of subfolderGroups) {
    scannedBooks.push(...group);
  }

  // Sort books deterministically by book number then title
  scannedBooks.sort((a, b) => {
    if (a.bookNumber !== b.bookNumber) return a.bookNumber - b.bookNumber;
    return a.title.localeCompare(b.title, 'vi');
  });

  // Deduplicate slugs safely if two folders/files resolve to the same slug
  const usedSlugs = new Set<string>();
  const normalizedBooks = scannedBooks.map((book) => {
    let candidate = book.slug || `sach-${book.driveFolderId.slice(0, 8).toLowerCase()}`;
    if (usedSlugs.has(candidate)) {
      candidate = `${candidate}-${book.driveFolderId.slice(0, 6).toLowerCase()}`;
    }
    usedSlugs.add(candidate);
    return { ...book, slug: candidate };
  });

  return {
    rootFolderId: effectiveRootId,
    scannedAt: new Date().toISOString(),
    foldersScanned,
    books: normalizedBooks,
  };
}
