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

export function buildDriveThumbnailUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w800`;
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

interface DriveListResponse {
  files?: DriveFileItem[];
  nextPageToken?: string;
  error?: { code?: number; message?: string };
}

async function listDriveFiles(params: {
  query: string;
  fields: string;
  accessToken?: string;
  apiKey?: string;
  fetchImpl: typeof fetch;
}): Promise<DriveFileItem[]> {
  const allFiles: DriveFileItem[] = [];
  let pageToken: string | undefined;
  let guard = 0;

  while (guard < 10) {
    guard += 1;
    const url = new URL(DRIVE_API_FILES_URL);
    url.searchParams.set('q', params.query);
    url.searchParams.set('fields', `nextPageToken,files(${params.fields})`);
    url.searchParams.set('pageSize', '200');
    url.searchParams.set('supportsAllDrives', 'true');
    url.searchParams.set('includeItemsFromAllDrives', 'true');
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken);
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (params.accessToken) {
      headers.Authorization = `Bearer ${params.accessToken}`;
    } else if (params.apiKey) {
      url.searchParams.set('key', params.apiKey);
    } else {
      throw new Error('Thiếu thông tin xác thực Google Drive để đồng bộ thư viện.');
    }

    const res = await params.fetchImpl(url.toString(), { method: 'GET', headers });
    const data = (await res.json().catch(() => ({}))) as DriveListResponse;

    if (!res.ok) {
      const apiMsg = data?.error?.message || `HTTP ${res.status}`;
      if (res.status === 401 || res.status === 403) {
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
  if (!isValidDriveId(params.fileId)) return null;
  try {
    const url = new URL(`${DRIVE_API_FILES_URL}/${encodeURIComponent(params.fileId)}`);
    url.searchParams.set('alt', 'media');
    url.searchParams.set('supportsAllDrives', 'true');
    const headers: Record<string, string> = {};
    if (params.accessToken) {
      headers.Authorization = `Bearer ${params.accessToken}`;
    } else if (params.apiKey) {
      url.searchParams.set('key', params.apiKey);
    } else {
      return null;
    }

    const res = await params.fetchImpl(url.toString(), { method: 'GET', headers });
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

export async function scanGoogleDriveBookLibrary(options: {
  rootFolderId?: string;
  accessToken?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<ScannedDriveLibrary> {
  const rootFolderId = (options.rootFolderId || DEFAULT_DRIVE_ROOT_FOLDER_ID).trim();
  if (!isValidDriveId(rootFolderId)) {
    throw new Error('ID thư mục Google Drive không hợp lệ.');
  }

  const fetchImpl: typeof fetch = options.fetchImpl
    ? (input, init) => options.fetchImpl!(input, init)
    : (input, init) => globalThis.fetch(input, init);

  const folders = await listDriveFiles({
    query: `'${rootFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: 'id,name,modifiedTime,description',
    accessToken: options.accessToken,
    apiKey: options.apiKey,
    fetchImpl,
  });

  const parsedFolders = folders
    .filter((f) => isValidDriveId(f.id))
    .map((folder) => ({
      folder,
      parsed: parseBookFolderName(folder.name),
    }))
    .sort((a, b) => {
      if (a.parsed.bookNumber !== b.parsed.bookNumber) {
        return a.parsed.bookNumber - b.parsed.bookNumber;
      }
      return a.folder.name.localeCompare(b.folder.name, 'vi');
    });

  const scannedBooks = await runWithConcurrency(parsedFolders, 5, async ({ folder, parsed }) => {
    const children = await listDriveFiles({
      query: `'${folder.id}' in parents and trashed = false`,
      fields: 'id,name,mimeType,size,modifiedTime,md5Checksum,version,webViewLink,webContentLink,description',
      accessToken: options.accessToken,
      apiKey: options.apiKey,
      fetchImpl,
    });

    const coverFile = pickCoverImage(children);
    const metaFile = children.find((f) => {
      const lower = String(f.name || '').toLowerCase();
      const size = Number(f.size || 0);
      return (lower === 'book.json' || lower === 'metadata.json' || lower === 'meta.json') && size <= 32 * 1024;
    });

    const optionalMeta = metaFile
      ? await fetchOptionalMetadataJson({
          fileId: metaFile.id,
          accessToken: options.accessToken,
          apiKey: options.apiKey,
          fetchImpl,
        })
      : null;

    const rawVersions: ScannedDriveVersion[] = [];
    for (const child of children) {
      if (!isValidDriveId(child.id)) continue;
      const versionInfo = parseBookVersionFromFile(child);
      if (!versionInfo.isPdf) continue;

      rawVersions.push({
        driveFileId: child.id,
        fileName: sanitizePdfFilename(child.name),
        versionLabel: versionInfo.versionLabel,
        versionRank: versionInfo.versionRank,
        releaseNotes: String(child.description || '').trim().slice(0, 600),
        fileSizeBytes: Math.max(0, Number.parseInt(String(child.size || '0'), 10) || 0),
        mimeType: 'application/pdf',
        md5Checksum: String(child.md5Checksum || ''),
        driveModifiedTime: String(child.modifiedTime || ''),
        driveVersion: String(child.version || '1'),
        webViewLink: String(child.webViewLink || buildDrivePreviewUrl(child.id)),
        webContentLink: String(child.webContentLink || buildDriveDirectDownloadUrl(child.id)),
        isLatest: false,
      });
    }

    rawVersions.sort((a, b) => {
      if (b.versionRank !== a.versionRank) return b.versionRank - a.versionRank;
      const timeB = Date.parse(b.driveModifiedTime || '') || 0;
      const timeA = Date.parse(a.driveModifiedTime || '') || 0;
      if (timeB !== timeA) return timeB - timeA;
      return b.fileName.localeCompare(a.fileName, 'vi');
    });

    const versions = deduplicateVersionLabels(rawVersions).map((v, index) => ({
      ...v,
      isLatest: index === 0,
    }));

    return {
      bookNumber: parsed.bookNumber,
      folderCode: parsed.folderCode,
      driveFolderId: folder.id,
      driveFolderName: folder.name,
      slug: parsed.slug,
      title: optionalMeta?.title || parsed.title,
      author: optionalMeta?.author || 'Thực Dưỡng Phúc Thọ',
      category: optionalMeta?.category || 'Thực Dưỡng Căn Bản',
      description: optionalMeta?.description || String(folder.description || '').trim().slice(0, 1500),
      coverDriveFileId: coverFile ? coverFile.id : '',
      coverUrl: coverFile ? buildDriveThumbnailUrl(coverFile.id) : '',
      versions,
    } satisfies ScannedDriveBook;
  });

  // Deduplicate slugs safely if two folders somehow resolve to the same slug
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
    rootFolderId,
    scannedAt: new Date().toISOString(),
    foldersScanned: folders.length,
    books: normalizedBooks,
  };
}
