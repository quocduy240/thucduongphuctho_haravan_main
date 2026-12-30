/**
 * Pure Web-Standard Google Drive + Google Sheets + MEDIA Folder Sync Engine
 * for "Hỏi Nhanh Thực Dưỡng Phúc Thọ" (Zero Node.js imports — Cloudflare Workers & Node safe).
 *
 * Uses free Google Drive API v3 (GOOGLE_DRIVE_API_KEY) + public CSV export (gviz/export)
 * to sync Q&A spreadsheets and index/mirror MEDIA images into Cloudflare R2.
 */

import type { QuickQaItem, QuickQaMediaAsset } from '../types/quickQa';
import {
  extractDriveFolderId,
  isValidDriveId,
  buildDriveFolderUrl,
  buildDriveThumbnailUrl,
} from './bookLibraryDrive';
import { normalizeVietnameseText, parseQuickQaCsvToItems } from './quickQaEngine';

export const DEFAULT_QA_SHEETS_FOLDER_ID = '1JAIEBklcXuzhJ91ZQkm2LgROGaIzn0zj';
export const DEFAULT_QA_MEDIA_FOLDER_ID = '1BZG-uwPsJG-JpL6m1r2MF0NhM8d0jG3t';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const SHEET_MIME = 'application/vnd.google-apps.spreadsheet';
const SHORTCUT_MIME = 'application/vnd.google-apps.shortcut';

interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  shortcutDetails?: {
    targetId?: string;
    targetMimeType?: string;
  };
}

export interface MirrorImageFn {
  (params: {
    fileId: string;
    fileName: string;
    mimeType: string;
    downloadUrl: string;
  }): Promise<{ publicUrl: string; r2Key: string } | null>;
}

export interface ScanQuickQaOptions {
  sheetsFolderId?: string;
  mediaFolderId?: string;
  apiKey?: string;
  mirrorImageToR2?: MirrorImageFn;
  maxDepth?: number;
}

export interface ScanQuickQaResult {
  sheetsScanned: number;
  sheetNames: string[];
  items: QuickQaItem[];
  mediaAssets: QuickQaMediaAsset[];
  r2MirroredCount: number;
  warnings: string[];
}

export function buildQaFolderUrl(folderId: string): string {
  return buildDriveFolderUrl(folderId);
}

export function normalizeQaFolderId(raw: string | undefined | null, fallbackId: string): string {
  const extracted = extractDriveFolderId(raw || '');
  return extracted || fallbackId;
}

async function driveGetJson<T>(url: string): Promise<T> {
  const res = await globalThis.fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        detail = `${res.status}: ${errBody.error.message}`;
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(`Google Drive API lỗi (${detail})`);
  }
  return (await res.json()) as T;
}

function decodeBasicHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Pure Web-Standard keyless fallback for public Google Drive folders ("Anyone with link").
 * Parses Google Drive's official public `embeddedfolderview` list HTML so sync works even
 * when GOOGLE_DRIVE_API_KEY is not configured or rate-limited.
 */
async function listFolderChildrenPublicFallback(folderId: string): Promise<DriveFileEntry[]> {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
  const res = await globalThis.fetch(url, {
    headers: { Accept: 'text/html' },
  });
  if (!res.ok) {
    throw new Error(`Không thể đọc thư mục Drive công khai (${folderId}, HTTP ${res.status})`);
  }
  const html = await res.text();
  const entries: DriveFileEntry[] = [];
  const entryRegex =
    /id="entry-([^"]+)"[\s\S]*?href="([^"]+)"[\s\S]*?class="flip-entry-title">([^<]+)</g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const id = match[1].trim();
    const href = match[2].trim();
    const name = decodeBasicHtmlEntities(match[3].trim());
    let mimeType = 'application/octet-stream';
    if (href.includes('/folders/')) {
      mimeType = FOLDER_MIME;
    } else if (href.includes('/spreadsheets/')) {
      mimeType = SHEET_MIME;
    } else if (/\.csv$/i.test(name)) {
      mimeType = 'text/csv';
    } else if (/\.(webp)$/i.test(name)) {
      mimeType = 'image/webp';
    } else if (/\.(png)$/i.test(name)) {
      mimeType = 'image/png';
    } else if (/\.(jpe?g)$/i.test(name)) {
      mimeType = 'image/jpeg';
    }
    entries.push({ id, name, mimeType });
  }
  return entries;
}

async function listFolderChildren(folderId: string, apiKey: string): Promise<DriveFileEntry[]> {
  if (!apiKey) {
    return listFolderChildrenPublicFallback(folderId);
  }

  try {
    const all: DriveFileEntry[] = [];
    let pageToken = '';
    let safety = 0;

    while (safety < 15) {
      safety += 1;
      const params = new URLSearchParams({
        q: `'${folderId}' in parents and trashed = false`,
        fields:
          'nextPageToken,files(id,name,mimeType,modifiedTime,size,shortcutDetails(targetId,targetMimeType))',
        pageSize: '200',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
        key: apiKey,
      });
      if (pageToken) params.set('pageToken', pageToken);

      const data = await driveGetJson<{
        files?: DriveFileEntry[];
        nextPageToken?: string;
      }>(`${DRIVE_API_BASE}/files?${params.toString()}`);

      if (Array.isArray(data.files)) {
        all.push(...data.files);
      }
      if (!data.nextPageToken) break;
      pageToken = data.nextPageToken;
    }

    return all;
  } catch (apiErr) {
    // Graceful fallback to keyless public folder listing if API key fails
    try {
      return await listFolderChildrenPublicFallback(folderId);
    } catch {
      throw apiErr;
    }
  }
}

function isImageMimeOrName(mimeType: string, name: string): boolean {
  if ((mimeType || '').startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|avif)$/i.test(name || '');
}

function isCsvMimeOrName(mimeType: string, name: string): boolean {
  if (mimeType === 'text/csv' || mimeType === 'application/csv') return true;
  return /\.csv$/i.test(name || '');
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '');
}

function inferTopicFromName(fileName: string, folderTopic?: string): string {
  if (folderTopic && folderTopic.trim()) return folderTopic.trim();
  const base = stripExtension(fileName)
    .replace(/^\d{1,3}[\s_\-.]+/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (!base || /^qa|faq|hoi\s*nhanh|cau\s*hoi/i.test(normalizeVietnameseText(base))) {
    return 'Thực Dưỡng Hiện Đại';
  }
  return base;
}

async function fetchSheetCsvText(file: DriveFileEntry, apiKey: string): Promise<string> {
  // Strategy 1: Official Google Drive CSV export (when API key is configured)
  if (file.mimeType === SHEET_MIME) {
    if (apiKey) {
      const exportUrl = `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}/export?mimeType=text%2Fcsv&key=${encodeURIComponent(apiKey)}`;
      try {
        const res = await globalThis.fetch(exportUrl);
        if (res.ok) {
          const txt = await res.text();
          if (txt && txt.trim().length > 0 && !txt.trim().startsWith('<!DOCTYPE')) {
            return txt;
          }
        }
      } catch {
        // Fallback to keyless public export below
      }
    }

    // Strategy 2: Public direct CSV export (works without API key for "Anyone with link")
    try {
      const publicExportUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(file.id)}/export?format=csv`;
      const pubRes = await globalThis.fetch(publicExportUrl);
      if (pubRes.ok) {
        const pubTxt = await pubRes.text();
        if (pubTxt && pubTxt.trim().length > 0 && !pubTxt.trim().startsWith('<!DOCTYPE')) {
          return pubTxt;
        }
      }
    } catch {
      // Fallback to gviz below
    }

    // Strategy 3: Public Google Visualization CSV export
    const gvizUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(file.id)}/gviz/tq?tqx=out:csv`;
    const gvizRes = await globalThis.fetch(gvizUrl);
    if (!gvizRes.ok) {
      throw new Error(`Không thể xuất CSV từ Google Sheet "${file.name}" (HTTP ${gvizRes.status})`);
    }
    const gvizText = await gvizRes.text();
    if (gvizText.trim().startsWith('<!DOCTYPE')) {
      throw new Error(
        `Google Sheet "${file.name}" chưa được chia sẻ công khai "Bất kỳ ai có liên kết đều có thể xem".`,
      );
    }
    return gvizText;
  }

  // Raw .csv file in Drive
  const mediaUrl = apiKey
    ? `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(apiKey)}`
    : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(file.id)}`;
  const res = await globalThis.fetch(mediaUrl);
  if (!res.ok) {
    throw new Error(`Không thể tải tệp CSV "${file.name}" (HTTP ${res.status})`);
  }
  return await res.text();
}

async function scanMediaFolderRecursive(
  folderId: string,
  apiKey: string,
  depth = 0,
  visited = new Set<string>(),
): Promise<DriveFileEntry[]> {
  if (!isValidDriveId(folderId) || depth > 2 || visited.has(folderId)) return [];
  visited.add(folderId);

  const children = await listFolderChildren(folderId, apiKey);
  const images: DriveFileEntry[] = [];

  for (const child of children) {
    const resolvedId =
      child.mimeType === SHORTCUT_MIME && child.shortcutDetails?.targetId
        ? child.shortcutDetails.targetId
        : child.id;
    const resolvedMime =
      child.mimeType === SHORTCUT_MIME && child.shortcutDetails?.targetMimeType
        ? child.shortcutDetails.targetMimeType
        : child.mimeType;

    if (resolvedMime === FOLDER_MIME) {
      const subImages = await scanMediaFolderRecursive(resolvedId, apiKey, depth + 1, visited);
      images.push(...subImages);
    } else if (isImageMimeOrName(resolvedMime, child.name)) {
      images.push({
        ...child,
        id: resolvedId,
        mimeType: resolvedMime,
      });
    }
  }

  return images;
}

export async function scanGoogleDriveQuickQa(
  options: ScanQuickQaOptions,
): Promise<ScanQuickQaResult> {
  const apiKey = (options.apiKey || '').trim();
  const sheetsFolderId = normalizeQaFolderId(
    options.sheetsFolderId,
    DEFAULT_QA_SHEETS_FOLDER_ID,
  );
  const mediaFolderId = normalizeQaFolderId(
    options.mediaFolderId,
    DEFAULT_QA_MEDIA_FOLDER_ID,
  );
  const maxDepth = options.maxDepth ?? 3;
  const warnings: string[] = [];

  if (!apiKey) {
    warnings.push(
      'Đang đồng bộ ở chế độ thư mục công khai không cần API Key (nên cấu hình GOOGLE_DRIVE_API_KEY để tăng tốc độ quét thư mục lớn & theo dõi modifiedTime chính xác).',
    );
  }

  // 1. Index MEDIA folder images (optional R2 mirroring when Worker R2 bucket is available)
  const mediaAssets: QuickQaMediaAsset[] = [];
  const mediaLookup = new Map<string, string>();
  let r2MirroredCount = 0;

  if (isValidDriveId(mediaFolderId)) {
    try {
      const driveImages = await scanMediaFolderRecursive(mediaFolderId, apiKey);
      for (const img of driveImages) {
        const fallbackUrl = buildDriveThumbnailUrl(img.id, 1200);
        let finalUrl = fallbackUrl;
        let r2Key: string | undefined;

        if (options.mirrorImageToR2) {
          try {
            const downloadUrl = apiKey
              ? `${DRIVE_API_BASE}/files/${encodeURIComponent(img.id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(apiKey)}`
              : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(img.id)}`;
            const mirrored = await options.mirrorImageToR2({
              fileId: img.id,
              fileName: img.name,
              mimeType: img.mimeType || 'image/jpeg',
              downloadUrl,
            });
            if (mirrored) {
              finalUrl = mirrored.publicUrl;
              r2Key = mirrored.r2Key;
              r2MirroredCount += 1;
            }
          } catch {
            // Keep Drive thumbnail fallback if R2 mirror fails for a single file
          }
        }

        const normalizedFull = normalizeVietnameseText(img.name);
        const normalizedStem = normalizeVietnameseText(stripExtension(img.name));
        const exactLower = img.name.trim().toLowerCase();

        mediaAssets.push({
          file_name: img.name,
          normalized_name: normalizedFull,
          drive_file_id: img.id,
          url: finalUrl,
          r2_key: r2Key,
          mime_type: img.mimeType,
          modified_time: img.modifiedTime,
        });

        mediaLookup.set(exactLower, finalUrl);
        mediaLookup.set(normalizedFull, finalUrl);
        mediaLookup.set(normalizedStem, finalUrl);
        mediaLookup.set(img.id, finalUrl);
      }
    } catch (err) {
      warnings.push(
        `Không thể quét thư mục MEDIA (${mediaFolderId}): ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  const resolveImageReference = (rawField: string): string | undefined => {
    const clean = (rawField || '').trim();
    if (!clean) return undefined;

    // Already an R2 / local / public HTTPS image URL
    if (clean.startsWith('/media/') || clean.startsWith('/assets/') || clean.startsWith('/blog-assets/')) {
      return clean;
    }

    // Extract Drive file ID from Drive share link if pasted in Google Sheet
    const driveFileMatch = clean.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})|[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (driveFileMatch) {
      const id = driveFileMatch[1] || driveFileMatch[2];
      return mediaLookup.get(id) || buildDriveThumbnailUrl(id, 1200);
    }

    if (/^https?:\/\//i.test(clean)) {
      return clean;
    }

    // Match by filename inside MEDIA folder (exact or accent-insensitive stem)
    const lower = clean.toLowerCase();
    const normFull = normalizeVietnameseText(clean);
    const normStem = normalizeVietnameseText(stripExtension(clean));

    return (
      mediaLookup.get(lower) ||
      mediaLookup.get(normFull) ||
      mediaLookup.get(normStem) ||
      (isValidDriveId(clean) ? buildDriveThumbnailUrl(clean, 1200) : undefined)
    );
  };

  // 2. Recursively collect Google Sheets & CSV files in sheetsFolderId
  const sheetFiles: Array<{ file: DriveFileEntry; folderTopic?: string }> = [];
  const visitedFolders = new Set<string>();

  async function walkSheetsFolder(folderId: string, depth: number, folderTopic?: string) {
    if (!isValidDriveId(folderId) || depth > maxDepth || visitedFolders.has(folderId)) return;
    visitedFolders.add(folderId);

    const children = await listFolderChildren(folderId, apiKey);
    for (const child of children) {
      const resolvedId =
        child.mimeType === SHORTCUT_MIME && child.shortcutDetails?.targetId
          ? child.shortcutDetails.targetId
          : child.id;
      const resolvedMime =
        child.mimeType === SHORTCUT_MIME && child.shortcutDetails?.targetMimeType
          ? child.shortcutDetails.targetMimeType
          : child.mimeType;

      if (resolvedMime === FOLDER_MIME) {
        await walkSheetsFolder(resolvedId, depth + 1, child.name);
      } else if (resolvedMime === SHEET_MIME || isCsvMimeOrName(resolvedMime, child.name)) {
        sheetFiles.push({
          file: { ...child, id: resolvedId, mimeType: resolvedMime },
          folderTopic,
        });
      }
    }
  }

  await walkSheetsFolder(sheetsFolderId, 0);

  // 3. Export & parse each Google Sheet / CSV into standardized QuickQaItem records
  const mergedById = new Map<string, QuickQaItem>();
  const sheetNames: string[] = [];

  for (const entry of sheetFiles) {
    try {
      const csvText = await fetchSheetCsvText(entry.file, apiKey);
      const defaultTopic = inferTopicFromName(entry.file.name, entry.folderTopic);
      const parsed = parseQuickQaCsvToItems(csvText, {
        sheetName: entry.file.name,
        defaultTopic,
        resolveImage: resolveImageReference,
      });
      sheetNames.push(entry.file.name);
      for (const item of parsed) {
        mergedById.set(item.id, item);
      }
    } catch (err) {
      warnings.push(
        `Bỏ qua tệp "${entry.file.name}": ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  return {
    sheetsScanned: sheetFiles.length,
    sheetNames,
    items: Array.from(mergedById.values()),
    mediaAssets,
    r2MirroredCount,
    warnings,
  };
}
