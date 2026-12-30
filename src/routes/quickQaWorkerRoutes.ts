/**
 * Cloudflare Worker Routes for "Hỏi Nhanh Thực Dưỡng Phúc Thọ"
 *
 * Ultra-Low D1 & R2 Architecture (Free-Tier First):
 * - L0: Isolate RAM snapshot (5 min) -> 0 KV, 0 D1, 0 R2
 * - L1: Cloudflare Edge Cache API (caches.default, s-maxage=3600) + ETag 304 -> 0 KV, 0 D1
 * - L2: Cloudflare KV snapshot (24h TTL, invalidated instantly on admin edit/sync) -> 0 D1
 * - L3: D1 cold rebuild only when KV misses; batch writes (`db.batch`) on sync
 * - R2: Incremental media diff via D1 metadata (0 R2 HEAD/PUT for unchanged Drive images)
 * - Gap logging: Writes to D1 ONLY for genuine unanswered gaps with 10-min isolate dedupe
 *
 * 100% Pure Web Standard (Zero Node.js imports).
 */

import type {
  QuickQaAdminOverviewResponse,
  QuickQaConfigSummary,
  QuickQaItem,
  QuickQaPublicResponse,
  QuickQaSyncResponse,
} from '../types/quickQa';
import type { AdminUser } from '../types/commerce';
import { canAccessAdminModule } from '../data/adminUsers';
import { QUICK_QA_CORE_SEED } from '../data/quickQaCoreSeed';
import {
  DEFAULT_QA_MEDIA_FOLDER_ID,
  DEFAULT_QA_SHEETS_FOLDER_ID,
  buildQaFolderUrl,
  normalizeQaFolderId,
  scanGoogleDriveQuickQa,
} from '../utils/quickQaDriveSync';
import {
  computeCoveragePercent,
  correctVietnameseQuery,
  normalizeVietnameseText,
} from '../utils/quickQaEngine';
import type { D1Database, Env, KVNamespace, R2Bucket } from '../../worker';

type WorkerExecCtx = { waitUntil?(promise: Promise<unknown>): void } | undefined;

const KV_CACHE_KEY = 'quick_qa:knowledge:v2';
const KV_TTL_SECONDS = 86_400; // 24 hours free KV snapshot (invalidated explicitly on write/sync)
const L0_TTL_MS = 5 * 60_000; // 5 minutes isolate memory cache
const GAP_DEDUPE_TTL_MS = 10 * 60_000;
const EDGE_CACHE_KEY_URL = 'https://cache.thucduongphuctho.internal/api/quick-qa/knowledge-v2';

let l0Cache: { payload: QuickQaPublicResponse; etag: string; expiresAt: number } | null = null;
let tablesEnsured = false;
const recentlyLoggedGaps = new Map<string, number>();

interface DbSettingsRow {
  id: number;
  sheets_folder_id: string;
  media_folder_id: string;
  auto_sync_interval_minutes: number;
  is_auto_sync_enabled: number;
  last_synced_at: string | null;
  last_sync_error: string | null;
  total_sheets_scanned: number;
  updated_at: string | null;
}

interface DbQaItemRow {
  id: string;
  topic: string;
  question: string;
  aliases_json: string;
  short_answer: string;
  answer: string;
  caution: string;
  image_url: string;
  image_alt: string;
  product_handles_json: string;
  article_slugs_json: string;
  book_slugs_json: string;
  follow_ups_json: string;
  priority: number;
  source: string;
  source_sheet_name: string;
  hit_count: number;
  is_active: number;
  updated_at: string;
}

interface DbUnansweredRow {
  id: string;
  original_query: string;
  corrected_query: string;
  normalized_key: string;
  hit_count: number;
  matched_topic: string;
  best_score: number;
  status: string;
  first_asked_at: string;
  last_asked_at: string;
}

interface DbMediaRow {
  file_name: string;
  normalized_name: string;
  drive_file_id: string;
  url: string;
  r2_key: string;
  mime_type: string;
  modified_time: string;
}

interface DbLogRow {
  id: string;
  trigger_source: string;
  status: string;
  sheets_scanned: number;
  items_synced: number;
  media_indexed: number;
  r2_mirrored: number;
  error_message: string | null;
  started_at: string;
  finished_at: string;
}

function getKvStore(env: Env): KVNamespace | null {
  return env.CACHE_KV || env.KV || null;
}

function getR2Store(env: Env): R2Bucket | null {
  return env.R2 || env.R2_BUCKET || env.MEDIA_BUCKET || env.BUCKET || null;
}

function getDefaultEdgeCache(): Cache | null {
  try {
    const cfCaches = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
    return cfCaches?.default || null;
  } catch {
    return null;
  }
}

function computeWeakEtag(serialized: string): string {
  // Fast deterministic FNV-1a 32-bit hash for instant ETag / 304 checks
  let hash = 0x811c9dc5;
  for (let i = 0; i < serialized.length; i++) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `W/"qa-${(hash >>> 0).toString(36)}-${serialized.length}"`;
}

function jsonRes(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function safeJsonArray(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => String(v)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

async function ensureQuickQaTables(db: D1Database): Promise<void> {
  if (tablesEnsured) return;

  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS quick_qa_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        sheets_folder_id TEXT NOT NULL DEFAULT '${DEFAULT_QA_SHEETS_FOLDER_ID}',
        media_folder_id TEXT NOT NULL DEFAULT '${DEFAULT_QA_MEDIA_FOLDER_ID}',
        auto_sync_interval_minutes INTEGER NOT NULL DEFAULT 30,
        is_auto_sync_enabled INTEGER NOT NULL DEFAULT 1,
        last_synced_at TEXT,
        last_sync_error TEXT,
        total_sheets_scanned INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    ),
    db
      .prepare(
        `INSERT OR IGNORE INTO quick_qa_settings (id, sheets_folder_id, media_folder_id, auto_sync_interval_minutes, is_auto_sync_enabled)
         VALUES (1, ?, ?, 30, 1)`,
      )
      .bind(DEFAULT_QA_SHEETS_FOLDER_ID, DEFAULT_QA_MEDIA_FOLDER_ID),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS quick_qa_items (
        id TEXT PRIMARY KEY,
        topic TEXT NOT NULL DEFAULT 'Thực Dưỡng Hiện Đại',
        question TEXT NOT NULL,
        aliases_json TEXT DEFAULT '[]',
        short_answer TEXT DEFAULT '',
        answer TEXT NOT NULL,
        caution TEXT DEFAULT '',
        image_url TEXT DEFAULT '',
        image_alt TEXT DEFAULT '',
        product_handles_json TEXT DEFAULT '[]',
        article_slugs_json TEXT DEFAULT '[]',
        book_slugs_json TEXT DEFAULT '[]',
        follow_ups_json TEXT DEFAULT '[]',
        priority INTEGER NOT NULL DEFAULT 80,
        source TEXT NOT NULL DEFAULT 'google_sheet',
        source_sheet_name TEXT DEFAULT '',
        hit_count INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS quick_qa_unanswered (
        id TEXT PRIMARY KEY,
        original_query TEXT NOT NULL,
        corrected_query TEXT NOT NULL,
        normalized_key TEXT UNIQUE NOT NULL,
        hit_count INTEGER NOT NULL DEFAULT 1,
        matched_topic TEXT DEFAULT 'Thực Dưỡng Hiện Đại',
        best_score INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        first_asked_at TEXT DEFAULT CURRENT_TIMESTAMP,
        last_asked_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS quick_qa_media (
        file_name TEXT PRIMARY KEY,
        normalized_name TEXT NOT NULL,
        drive_file_id TEXT DEFAULT '',
        url TEXT NOT NULL,
        r2_key TEXT DEFAULT '',
        mime_type TEXT DEFAULT '',
        modified_time TEXT DEFAULT ''
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS quick_qa_sync_logs (
        id TEXT PRIMARY KEY,
        trigger_source TEXT NOT NULL DEFAULT 'manual',
        status TEXT NOT NULL DEFAULT 'success',
        sheets_scanned INTEGER NOT NULL DEFAULT 0,
        items_synced INTEGER NOT NULL DEFAULT 0,
        media_indexed INTEGER NOT NULL DEFAULT 0,
        r2_mirrored INTEGER NOT NULL DEFAULT 0,
        error_message TEXT,
        started_at TEXT NOT NULL,
        finished_at TEXT NOT NULL
      )`,
    ),
  ]);

  tablesEnsured = true;
}

function mapDbRowToItem(row: DbQaItemRow): QuickQaItem {
  return {
    id: row.id,
    topic: row.topic || 'Thực Dưỡng Hiện Đại',
    question: row.question,
    aliases: safeJsonArray(row.aliases_json),
    short_answer: row.short_answer || '',
    answer: row.answer,
    caution: row.caution || undefined,
    image_url: row.image_url || undefined,
    image_alt: row.image_alt || row.question,
    product_handles: safeJsonArray(row.product_handles_json),
    article_slugs: safeJsonArray(row.article_slugs_json),
    book_slugs: safeJsonArray(row.book_slugs_json),
    follow_ups: safeJsonArray(row.follow_ups_json),
    priority: Number(row.priority || 80),
    source: row.source === 'admin' || row.source === 'core' ? row.source : 'google_sheet',
    source_sheet_name: row.source_sheet_name || undefined,
    hit_count: Number(row.hit_count || 0),
    updated_at: row.updated_at || new Date().toISOString(),
    is_active: row.is_active !== 0,
  };
}

function mergeWithCoreSeed(dbItems: QuickQaItem[]): QuickQaItem[] {
  const byId = new Map<string, QuickQaItem>();
  for (const core of QUICK_QA_CORE_SEED) {
    byId.set(core.id, { ...core });
  }
  for (const item of dbItems) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort(
    (a, b) => b.priority - a.priority || b.hit_count - a.hit_count,
  );
}

function buildTopicStats(items: QuickQaItem[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!item.is_active) continue;
    const topic = (item.topic || 'Thực Dưỡng Hiện Đại').trim();
    counts.set(topic, (counts.get(topic) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
}

async function loadPublicKnowledgeFromD1(env: Env): Promise<QuickQaPublicResponse> {
  const apiKeyConfigured = Boolean((env.GOOGLE_DRIVE_API_KEY || '').trim());
  const r2Configured = Boolean(getR2Store(env));
  const kvStore = getKvStore(env);

  if (!env.DB) {
    const items = QUICK_QA_CORE_SEED;
    return {
      items,
      topics: buildTopicStats(items),
      config: {
        sheets_folder_id: DEFAULT_QA_SHEETS_FOLDER_ID,
        sheets_folder_url: buildQaFolderUrl(DEFAULT_QA_SHEETS_FOLDER_ID),
        media_folder_id: DEFAULT_QA_MEDIA_FOLDER_ID,
        media_folder_url: buildQaFolderUrl(DEFAULT_QA_MEDIA_FOLDER_ID),
        auto_sync_interval_minutes: 30,
        is_auto_sync_enabled: true,
        last_synced_at: null,
        last_sync_error: null,
        server_api_key_configured: apiKeyConfigured,
        r2_configured: r2Configured,
        kv_cached: Boolean(kvStore),
        total_items: items.length,
        sheet_items: 0,
        core_items: items.length,
        admin_items: 0,
        total_sheets_scanned: 0,
        total_media_indexed: 0,
        total_unanswered: 0,
        coverage_percent: 100,
      },
    };
  }

  await ensureQuickQaTables(env.DB);
  // Single batched D1 round-trip instead of 4 sequential queries
  const [settingsRes, itemsRes, mediaCountRes, unansweredCountRes] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM quick_qa_settings WHERE id = 1'),
    env.DB.prepare('SELECT * FROM quick_qa_items WHERE is_active = 1 ORDER BY priority DESC, hit_count DESC'),
    env.DB.prepare('SELECT COUNT(*) as cnt FROM quick_qa_media'),
    env.DB.prepare(`SELECT COUNT(*) as cnt FROM quick_qa_unanswered WHERE status = 'pending'`),
  ]);

  const settings = (settingsRes.results?.[0] as DbSettingsRow | undefined) || null;
  const dbItems = ((itemsRes.results || []) as DbQaItemRow[]).map(mapDbRowToItem);
  const mediaCount = Number((mediaCountRes.results?.[0] as { cnt?: number } | undefined)?.cnt || 0);
  const pendingUnanswered = Number(
    (unansweredCountRes.results?.[0] as { cnt?: number } | undefined)?.cnt || 0,
  );

  const merged = mergeWithCoreSeed(dbItems);
  const activeItems = merged.filter((i) => i.is_active);
  const sheetsFolderId = settings?.sheets_folder_id || DEFAULT_QA_SHEETS_FOLDER_ID;
  const mediaFolderId = settings?.media_folder_id || DEFAULT_QA_MEDIA_FOLDER_ID;

  const config: QuickQaConfigSummary = {
    sheets_folder_id: sheetsFolderId,
    sheets_folder_url: buildQaFolderUrl(sheetsFolderId),
    media_folder_id: mediaFolderId,
    media_folder_url: buildQaFolderUrl(mediaFolderId),
    auto_sync_interval_minutes: Number(settings?.auto_sync_interval_minutes || 30),
    is_auto_sync_enabled: settings ? settings.is_auto_sync_enabled !== 0 : true,
    last_synced_at: settings?.last_synced_at || null,
    last_sync_error: settings?.last_sync_error || null,
    server_api_key_configured: apiKeyConfigured,
    r2_configured: r2Configured,
    kv_cached: Boolean(kvStore),
    total_items: activeItems.length,
    sheet_items: activeItems.filter((i) => i.source === 'google_sheet').length,
    core_items: activeItems.filter((i) => i.source === 'core').length,
    admin_items: activeItems.filter((i) => i.source === 'admin').length,
    total_sheets_scanned: Number(settings?.total_sheets_scanned || 0),
    total_media_indexed: mediaCount,
    total_unanswered: pendingUnanswered,
    coverage_percent: computeCoveragePercent(activeItems.length, pendingUnanswered),
  };

  return {
    items: activeItems,
    topics: buildTopicStats(activeItems),
    config,
  };
}

async function invalidateAllQuickQaCaches(env: Env): Promise<void> {
  l0Cache = null;

  const edgeCache = getDefaultEdgeCache();
  if (edgeCache) {
    try {
      await edgeCache.delete(new Request(EDGE_CACHE_KEY_URL));
    } catch {
      // ignore
    }
  }

  const kv = getKvStore(env);
  if (kv) {
    try {
      await kv.delete(KV_CACHE_KEY);
    } catch {
      // ignore
    }
  }
}

async function writeAllQuickQaCaches(
  env: Env,
  payload: QuickQaPublicResponse,
): Promise<{ serialized: string; etag: string }> {
  const serialized = JSON.stringify(payload);
  const etag = computeWeakEtag(serialized);
  l0Cache = { payload, etag, expiresAt: Date.now() + L0_TTL_MS };

  const edgeCache = getDefaultEdgeCache();
  if (edgeCache) {
    try {
      await edgeCache.put(
        new Request(EDGE_CACHE_KEY_URL),
        new Response(serialized, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
            ETag: etag,
          },
        }),
      );
    } catch {
      // ignore
    }
  }

  const kv = getKvStore(env);
  if (kv) {
    try {
      await kv.put(KV_CACHE_KEY, serialized, {
        expirationTtl: KV_TTL_SECONDS,
      });
    } catch {
      // ignore
    }
  }

  return { serialized, etag };
}

function buildConditionalResponse(
  request: Request,
  serialized: string,
  etag: string,
  cacheTier: string,
): Response {
  const ifNoneMatch = request.headers.get('If-None-Match');
  const commonHeaders: Record<string, string> = {
    'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    ETag: etag,
    'X-QuickQA-Cache': cacheTier,
  };

  if (ifNoneMatch && ifNoneMatch.trim() === etag) {
    return new Response(null, { status: 304, headers: commonHeaders });
  }

  return new Response(serialized, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...commonHeaders,
    },
  });
}

async function syncQuickQaFromGoogleDriveD1(
  env: Env,
  triggerSource: 'manual' | 'auto' | 'cron',
  mirrorToR2 = true,
): Promise<QuickQaSyncResponse> {
  if (!env.DB) {
    throw new Error('Cơ sở dữ liệu D1 chưa sẵn sàng.');
  }
  await ensureQuickQaTables(env.DB);

  // Single batched read of settings + existing hits + existing media metadata (eliminates R2 HEAD calls!)
  const [settingsRes, hitsRes, existingMediaRes] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM quick_qa_settings WHERE id = 1'),
    env.DB.prepare('SELECT id, hit_count FROM quick_qa_items'),
    env.DB.prepare('SELECT drive_file_id, url, r2_key, modified_time FROM quick_qa_media'),
  ]);

  const settings = (settingsRes.results?.[0] as DbSettingsRow | undefined) || null;
  const sheetsFolderId = settings?.sheets_folder_id || DEFAULT_QA_SHEETS_FOLDER_ID;
  const mediaFolderId = settings?.media_folder_id || DEFAULT_QA_MEDIA_FOLDER_ID;
  const apiKey = (env.GOOGLE_DRIVE_API_KEY || '').trim();
  const r2 = mirrorToR2 ? getR2Store(env) : null;

  const hitMap = new Map<string, number>();
  for (const row of (hitsRes.results || []) as Array<{ id: string; hit_count: number }>) {
    hitMap.set(row.id, Number(row.hit_count || 0));
  }

  // Track already-mirrored R2 images by drive_file_id to avoid unnecessary R2 HEAD/PUT operations
  const existingMirroredByDriveId = new Map<string, { url: string; r2Key: string }>();
  for (const row of (existingMediaRes.results || []) as Array<{
    drive_file_id: string;
    url: string;
    r2_key: string;
  }>) {
    if (row.drive_file_id && row.r2_key && row.url) {
      existingMirroredByDriveId.set(row.drive_file_id, {
        url: row.url,
        r2Key: row.r2_key,
      });
    }
  }

  const startedAt = new Date().toISOString();
  const logId = `qasync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    const scanResult = await scanGoogleDriveQuickQa({
      sheetsFolderId,
      mediaFolderId,
      apiKey,
      mirrorImageToR2: r2
        ? async ({ fileId, fileName, mimeType, downloadUrl }) => {
            // Fast path: already mirrored to R2 in previous sync -> 0 R2 HEAD, 0 R2 PUT!
            const cachedMirror = existingMirroredByDriveId.get(fileId);
            if (cachedMirror) {
              return {
                publicUrl: cachedMirror.url,
                r2Key: cachedMirror.r2Key,
              };
            }

            const extMatch = fileName.match(/\.(jpe?g|png|webp|gif|avif)$/i);
            const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
            const r2Key = `quickqa/drive-${fileId}.${ext}`;
            const imgRes = await globalThis.fetch(downloadUrl);
            if (!imgRes.ok) return null;
            const buf = await imgRes.arrayBuffer();
            if (buf.byteLength === 0 || buf.byteLength > 8 * 1024 * 1024) return null;

            await r2.put(r2Key, buf, {
              httpMetadata: {
                contentType: mimeType || 'image/jpeg',
                cacheControl: 'public, max-age=31536000, immutable',
              },
            });

            return {
              publicUrl: `/media/${r2Key}`,
              r2Key,
            };
          }
        : undefined,
    });

    const finishedAt = new Date().toISOString();

    // Chunked D1 batch writes (scales cleanly to 500–5000+ rows with minimal D1 round-trips)
    const writeStatements = [
      env.DB.prepare(`DELETE FROM quick_qa_items WHERE source = 'google_sheet'`),
      ...scanResult.items.map((item) =>
        env.DB.prepare(
          `INSERT OR REPLACE INTO quick_qa_items (
            id, topic, question, aliases_json, short_answer, answer, caution,
            image_url, image_alt, product_handles_json, article_slugs_json,
            book_slugs_json, follow_ups_json, priority, source, source_sheet_name,
            hit_count, is_active, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'google_sheet', ?, ?, ?, ?)`,
        ).bind(
          item.id,
          item.topic,
          item.question,
          JSON.stringify(item.aliases || []),
          item.short_answer || '',
          item.answer,
          item.caution || '',
          item.image_url || '',
          item.image_alt || item.question,
          JSON.stringify(item.product_handles || []),
          JSON.stringify(item.article_slugs || []),
          JSON.stringify(item.book_slugs || []),
          JSON.stringify(item.follow_ups || []),
          item.priority,
          item.source_sheet_name || '',
          hitMap.get(item.id) || 0,
          item.is_active ? 1 : 0,
          finishedAt,
        ),
      ),
      env.DB.prepare('DELETE FROM quick_qa_media'),
      ...scanResult.mediaAssets.map((m) =>
        env.DB.prepare(
          `INSERT OR REPLACE INTO quick_qa_media (file_name, normalized_name, drive_file_id, url, r2_key, mime_type, modified_time)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          m.file_name,
          m.normalized_name,
          m.drive_file_id || '',
          m.url,
          m.r2_key || '',
          m.mime_type || '',
          m.modified_time || '',
        ),
      ),
      env.DB.prepare(
        `UPDATE quick_qa_settings
         SET last_synced_at = ?, last_sync_error = NULL, total_sheets_scanned = ?, updated_at = ?
         WHERE id = 1`,
      ).bind(finishedAt, scanResult.sheetsScanned, finishedAt),
      env.DB.prepare(
        `INSERT INTO quick_qa_sync_logs (id, trigger_source, status, sheets_scanned, items_synced, media_indexed, r2_mirrored, error_message, started_at, finished_at)
         VALUES (?, ?, 'success', ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        logId,
        triggerSource,
        scanResult.sheetsScanned,
        scanResult.items.length,
        scanResult.mediaAssets.length,
        scanResult.r2MirroredCount,
        scanResult.warnings.length > 0 ? scanResult.warnings.join(' | ').slice(0, 500) : null,
        startedAt,
        finishedAt,
      ),
    ];

    const BATCH_CHUNK = 50;
    for (let i = 0; i < writeStatements.length; i += BATCH_CHUNK) {
      await env.DB.batch(writeStatements.slice(i, i + BATCH_CHUNK));
    }

    const refreshed = await loadPublicKnowledgeFromD1(env);
    await writeAllQuickQaCaches(env, refreshed);

    return {
      ok: true,
      summary: {
        sheets_scanned: scanResult.sheetsScanned,
        items_synced: scanResult.items.length,
        media_indexed: scanResult.mediaAssets.length,
        r2_mirrored: scanResult.r2MirroredCount,
        synced_at: finishedAt,
      },
      config: refreshed.config,
    };
  } catch (err) {
    const finishedAt = new Date().toISOString();
    const msg = err instanceof Error ? err.message : String(err);
    await env.DB.batch([
      env.DB.prepare(`UPDATE quick_qa_settings SET last_sync_error = ?, updated_at = ? WHERE id = 1`).bind(
        msg.slice(0, 500),
        finishedAt,
      ),
      env.DB.prepare(
        `INSERT INTO quick_qa_sync_logs (id, trigger_source, status, sheets_scanned, items_synced, media_indexed, r2_mirrored, error_message, started_at, finished_at)
         VALUES (?, ?, 'error', 0, 0, 0, 0, ?, ?, ?)`,
      ).bind(logId, triggerSource, msg.slice(0, 500), startedAt, finishedAt),
    ]);

    throw err;
  }
}

function scheduleBackgroundAutoSyncIfStale(
  env: Env,
  ctx: WorkerExecCtx,
  config: QuickQaConfigSummary,
): void {
  if (!config.is_auto_sync_enabled || !config.server_api_key_configured || !env.DB) return;
  const lastMs = config.last_synced_at ? Date.parse(config.last_synced_at) : 0;
  const intervalMs = Math.max(10, config.auto_sync_interval_minutes || 30) * 60_000;
  if (!lastMs || Date.now() - lastMs > intervalMs) {
    ctx?.waitUntil?.(syncQuickQaFromGoogleDriveD1(env, 'auto', true).catch(() => null));
  }
}

export async function handleQuickQaPublicWorker(params: {
  request: Request;
  pathname: string;
  method: string;
  env: Env;
  ctx?: WorkerExecCtx;
}): Promise<Response | null> {
  const { request, pathname, method, env, ctx } = params;

  // GET /api/quick-qa/knowledge (L0 Isolate RAM -> L1 Edge Cache -> L2 KV 24h -> L3 D1)
  if (pathname === '/api/quick-qa/knowledge' && method === 'GET') {
    // L0: Isolate RAM Hit (0 KV, 0 D1, 0 R2)
    if (l0Cache && l0Cache.expiresAt > Date.now()) {
      const serialized = JSON.stringify(l0Cache.payload);
      return buildConditionalResponse(request, serialized, l0Cache.etag, 'L0-RAM');
    }

    // L1: Cloudflare Edge Cache API Hit (0 KV, 0 D1, 0 R2)
    const edgeCache = getDefaultEdgeCache();
    if (edgeCache) {
      try {
        const edgeRes = await edgeCache.match(new Request(EDGE_CACHE_KEY_URL));
        if (edgeRes) {
          const serialized = await edgeRes.text();
          const etag = edgeRes.headers.get('ETag') || computeWeakEtag(serialized);
          const parsed = JSON.parse(serialized) as QuickQaPublicResponse;
          l0Cache = { payload: parsed, etag, expiresAt: Date.now() + L0_TTL_MS };
          scheduleBackgroundAutoSyncIfStale(env, ctx, parsed.config);
          return buildConditionalResponse(request, serialized, etag, 'L1-EDGE');
        }
      } catch {
        // Fall through to KV
      }
    }

    // L2: Cloudflare KV 24h Snapshot Hit (0 D1, 0 R2)
    const kv = getKvStore(env);
    if (kv) {
      try {
        const cachedRaw = await kv.get(KV_CACHE_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as QuickQaPublicResponse;
          const etag = computeWeakEtag(cachedRaw);
          l0Cache = { payload: parsed, etag, expiresAt: Date.now() + L0_TTL_MS };
          if (edgeCache) {
            ctx?.waitUntil?.(
              edgeCache.put(
                new Request(EDGE_CACHE_KEY_URL),
                new Response(cachedRaw, {
                  status: 200,
                  headers: {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
                    ETag: etag,
                  },
                }),
              ),
            );
          }
          scheduleBackgroundAutoSyncIfStale(env, ctx, parsed.config);
          return buildConditionalResponse(request, cachedRaw, etag, 'L2-KV');
        }
      } catch {
        // Fall through to D1 cold rebuild
      }
    }

    // L3: D1 Cold Rebuild (batched 1 round-trip, then warms L0 + L1 + L2)
    const fresh = await loadPublicKnowledgeFromD1(env);
    const { serialized, etag } = await writeAllQuickQaCaches(env, fresh);
    scheduleBackgroundAutoSyncIfStale(env, ctx, fresh.config);
    return buildConditionalResponse(request, serialized, etag, 'L3-D1');
  }

  // POST /api/quick-qa/log-question
  // Ultra-low D1 writes: ONLY writes to D1 when a genuine unanswered gap occurs (deduped 10 min in isolate!)
  if (pathname === '/api/quick-qa/log-question' && method === 'POST') {
    try {
      const body = (await request.json()) as {
        original_query?: string;
        corrected_query?: string;
        matched_topic?: string;
        best_score?: number;
        is_gap?: boolean;
      };

      if (!body.is_gap) {
        // Zero D1 writes for already-answered high-confidence questions!
        return jsonRes({ ok: true, skipped_d1: true });
      }

      const originalQuery = (body.original_query || '').trim().slice(0, 260);
      if (!originalQuery || originalQuery.length < 3 || !env.DB) {
        return jsonRes({ ok: true, skipped: true });
      }

      const corrected = (
        body.corrected_query || correctVietnameseQuery(originalQuery).corrected
      )
        .trim()
        .slice(0, 260);
      const normalizedKey = normalizeVietnameseText(corrected || originalQuery).slice(0, 180);
      if (normalizedKey.length < 3) {
        return jsonRes({ ok: true, skipped: true });
      }

      // Isolate-level 10-minute dedupe prevents burst D1 writes on identical gap queries
      const nowMs = Date.now();
      const lastLoggedMs = recentlyLoggedGaps.get(normalizedKey) || 0;
      if (nowMs - lastLoggedMs < GAP_DEDUPE_TTL_MS) {
        return jsonRes({ ok: true, deduped: true });
      }
      recentlyLoggedGaps.set(normalizedKey, nowMs);
      if (recentlyLoggedGaps.size > 400) {
        const oldestKey = recentlyLoggedGaps.keys().next().value;
        if (oldestKey) recentlyLoggedGaps.delete(oldestKey);
      }

      await ensureQuickQaTables(env.DB);
      const nowIso = new Date().toISOString();
      const id = `gap_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;

      await env.DB.prepare(
        `INSERT INTO quick_qa_unanswered (id, original_query, corrected_query, normalized_key, hit_count, matched_topic, best_score, status, first_asked_at, last_asked_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, 'pending', ?, ?)
         ON CONFLICT(normalized_key) DO UPDATE SET
           hit_count = hit_count + 1,
           last_asked_at = excluded.last_asked_at,
           status = CASE WHEN status = 'dismissed' THEN 'pending' ELSE status END`,
      )
        .bind(
          id,
          originalQuery,
          corrected,
          normalizedKey,
          (body.matched_topic || 'Thực Dưỡng Hiện Đại').slice(0, 100),
          Math.max(0, Math.min(100, Number(body.best_score || 0))),
          nowIso,
          nowIso,
        )
        .run();

      return jsonRes({ ok: true, logged_gap: true });
    } catch {
      return jsonRes({ ok: false }, 400);
    }
  }

  return null;
}

export async function handleQuickQaAdminWorker(params: {
  request: Request;
  pathname: string;
  method: string;
  env: Env;
  currentAdmin: AdminUser;
  recordAudit?: (action: string, targetId: string, summary: string) => Promise<void>;
}): Promise<Response | null> {
  const { request, pathname, method, env, currentAdmin, recordAudit } = params;
  if (!pathname.startsWith('/api/admin/quick-qa')) return null;

  if (
    !canAccessAdminModule(currentAdmin.role, 'quick-qa') &&
    !canAccessAdminModule(currentAdmin.role, 'cms')
  ) {
    return jsonRes({ error: 'Bạn không có quyền truy cập phân hệ Hỏi nhanh.' }, 403);
  }

  if (!env.DB) {
    return jsonRes({ error: 'Cơ sở dữ liệu D1 chưa được kích hoạt.' }, 500);
  }
  await ensureQuickQaTables(env.DB);

  // GET /api/admin/quick-qa/overview (Single batched D1 query!)
  if (pathname === '/api/admin/quick-qa/overview' && method === 'GET') {
    const [pub, batchRes] = await Promise.all([
      loadPublicKnowledgeFromD1(env),
      env.DB.batch([
        env.DB.prepare('SELECT * FROM quick_qa_items ORDER BY priority DESC, updated_at DESC'),
        env.DB.prepare(
          `SELECT * FROM quick_qa_unanswered ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, hit_count DESC, last_asked_at DESC LIMIT 120`,
        ),
        env.DB.prepare('SELECT * FROM quick_qa_sync_logs ORDER BY started_at DESC LIMIT 20'),
        env.DB.prepare('SELECT * FROM quick_qa_media ORDER BY file_name ASC LIMIT 200'),
      ]),
    ]);

    const allItems = mergeWithCoreSeed(
      ((batchRes[0].results || []) as DbQaItemRow[]).map(mapDbRowToItem),
    );
    const unansweredRows = (batchRes[1].results || []) as DbUnansweredRow[];
    const logRows = (batchRes[2].results || []) as DbLogRow[];
    const mediaRows = (batchRes[3].results || []) as DbMediaRow[];

    const overview: QuickQaAdminOverviewResponse = {
      items: allItems,
      unanswered: unansweredRows.map((u) => ({
        id: u.id,
        original_query: u.original_query,
        corrected_query: u.corrected_query,
        normalized_key: u.normalized_key,
        hit_count: Number(u.hit_count || 1),
        matched_topic: u.matched_topic || 'Thực Dưỡng Hiện Đại',
        best_score: Number(u.best_score || 0),
        status: u.status === 'answered' || u.status === 'dismissed' ? u.status : 'pending',
        first_asked_at: u.first_asked_at,
        last_asked_at: u.last_asked_at,
      })),
      logs: logRows.map((l) => ({
        id: l.id,
        trigger_source:
          l.trigger_source === 'auto' || l.trigger_source === 'cron' ? l.trigger_source : 'manual',
        status: l.status === 'error' ? 'error' : 'success',
        sheets_scanned: Number(l.sheets_scanned || 0),
        items_synced: Number(l.items_synced || 0),
        media_indexed: Number(l.media_indexed || 0),
        r2_mirrored: Number(l.r2_mirrored || 0),
        error_message: l.error_message,
        started_at: l.started_at,
        finished_at: l.finished_at,
      })),
      media: mediaRows.map((m) => ({
        file_name: m.file_name,
        normalized_name: m.normalized_name,
        drive_file_id: m.drive_file_id || undefined,
        url: m.url,
        r2_key: m.r2_key || undefined,
        mime_type: m.mime_type || undefined,
        modified_time: m.modified_time || undefined,
      })),
      config: pub.config,
    };

    return jsonRes(overview);
  }

  // POST /api/admin/quick-qa/sync
  if (pathname === '/api/admin/quick-qa/sync' && method === 'POST') {
    try {
      const body = (await request.json().catch(() => ({}))) as { mirror_r2?: boolean };
      const result = await syncQuickQaFromGoogleDriveD1(env, 'manual', body.mirror_r2 !== false);
      await recordAudit?.(
        'quick_qa_sync',
        result.config.sheets_folder_id,
        `Đồng bộ Hỏi nhanh: ${result.summary.sheets_scanned} Google Sheets, ${result.summary.items_synced} câu hỏi, ${result.summary.media_indexed} ảnh MEDIA`,
      );
      return jsonRes(result);
    } catch (err) {
      return jsonRes(
        { error: err instanceof Error ? err.message : 'Đồng bộ Google Sheets thất bại.' },
        400,
      );
    }
  }

  // PATCH /api/admin/quick-qa/config
  if (pathname === '/api/admin/quick-qa/config' && method === 'PATCH') {
    const body = (await request.json()) as {
      sheets_folder_url?: string;
      media_folder_url?: string;
      auto_sync_interval_minutes?: number;
      is_auto_sync_enabled?: boolean;
    };

    const current = await env.DB.prepare('SELECT * FROM quick_qa_settings WHERE id = 1').first<DbSettingsRow>();
    const sheetsFolderId = body.sheets_folder_url
      ? normalizeQaFolderId(
          body.sheets_folder_url,
          current?.sheets_folder_id || DEFAULT_QA_SHEETS_FOLDER_ID,
        )
      : current?.sheets_folder_id || DEFAULT_QA_SHEETS_FOLDER_ID;
    const mediaFolderId = body.media_folder_url
      ? normalizeQaFolderId(
          body.media_folder_url,
          current?.media_folder_id || DEFAULT_QA_MEDIA_FOLDER_ID,
        )
      : current?.media_folder_id || DEFAULT_QA_MEDIA_FOLDER_ID;
    const interval = Math.max(
      10,
      Math.min(1440, Number(body.auto_sync_interval_minutes ?? current?.auto_sync_interval_minutes ?? 30)),
    );
    const enabled =
      body.is_auto_sync_enabled !== undefined
        ? body.is_auto_sync_enabled
          ? 1
          : 0
        : current?.is_auto_sync_enabled ?? 1;

    await env.DB.prepare(
      `UPDATE quick_qa_settings
       SET sheets_folder_id = ?, media_folder_id = ?, auto_sync_interval_minutes = ?, is_auto_sync_enabled = ?, updated_at = ?
       WHERE id = 1`,
    )
      .bind(sheetsFolderId, mediaFolderId, interval, enabled, new Date().toISOString())
      .run();

    await invalidateAllQuickQaCaches(env);
    const pub = await loadPublicKnowledgeFromD1(env);
    await writeAllQuickQaCaches(env, pub);
    return jsonRes({ ok: true, config: pub.config });
  }

  // POST /api/admin/quick-qa/items
  if (pathname === '/api/admin/quick-qa/items' && method === 'POST') {
    const body = (await request.json()) as Partial<QuickQaItem> & {
      from_unanswered_id?: string;
    };
    const question = (body.question || '').trim();
    const answer = (body.answer || '').trim();
    if (!question || !answer) {
      return jsonRes({ error: 'Vui lòng nhập đầy đủ Câu hỏi và Câu trả lời.' }, 400);
    }

    const id =
      (body.id || '').trim() ||
      `admin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const shortAnswer = (body.short_answer || '').trim() || answer.split('\n')[0].slice(0, 220);

    const stmts = [
      env.DB.prepare(
        `INSERT OR REPLACE INTO quick_qa_items (
          id, topic, question, aliases_json, short_answer, answer, caution,
          image_url, image_alt, product_handles_json, article_slugs_json,
          book_slugs_json, follow_ups_json, priority, source, source_sheet_name,
          hit_count, is_active, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', '', COALESCE((SELECT hit_count FROM quick_qa_items WHERE id = ?), 0), 1, ?)`,
      ).bind(
        id,
        (body.topic || 'Thực Dưỡng Hiện Đại').trim(),
        question,
        JSON.stringify(Array.isArray(body.aliases) ? body.aliases : []),
        shortAnswer,
        answer,
        (body.caution || '').trim(),
        (body.image_url || '').trim(),
        (body.image_alt || question).trim(),
        JSON.stringify(Array.isArray(body.product_handles) ? body.product_handles : []),
        JSON.stringify(Array.isArray(body.article_slugs) ? body.article_slugs : []),
        JSON.stringify(Array.isArray(body.book_slugs) ? body.book_slugs : []),
        JSON.stringify(Array.isArray(body.follow_ups) ? body.follow_ups : []),
        Number(body.priority || 90),
        id,
        nowIso,
      ),
    ];

    if (body.from_unanswered_id) {
      stmts.push(
        env.DB.prepare(`UPDATE quick_qa_unanswered SET status = 'answered' WHERE id = ?`).bind(
          body.from_unanswered_id,
        ),
      );
    }

    await env.DB.batch(stmts);
    await invalidateAllQuickQaCaches(env);
    const pub = await loadPublicKnowledgeFromD1(env);
    await writeAllQuickQaCaches(env, pub);
    await recordAudit?.('quick_qa_upsert', id, `Lưu câu hỏi Hỏi nhanh: ${question.slice(0, 80)}`);
    return jsonRes({ ok: true, id });
  }

  // DELETE /api/admin/quick-qa/items/:id
  const delItemMatch = pathname.match(/^\/api\/admin\/quick-qa\/items\/([^/]+)$/);
  if (delItemMatch && method === 'DELETE') {
    const id = decodeURIComponent(delItemMatch[1]);
    await env.DB.prepare('DELETE FROM quick_qa_items WHERE id = ?').bind(id).run();
    await invalidateAllQuickQaCaches(env);
    return jsonRes({ ok: true });
  }

  // DELETE /api/admin/quick-qa/unanswered/:id
  const delGapMatch = pathname.match(/^\/api\/admin\/quick-qa\/unanswered\/([^/]+)$/);
  if (delGapMatch && method === 'DELETE') {
    const id = decodeURIComponent(delGapMatch[1]);
    await env.DB.prepare(`UPDATE quick_qa_unanswered SET status = 'dismissed' WHERE id = ?`)
      .bind(id)
      .run();
    await invalidateAllQuickQaCaches(env);
    return jsonRes({ ok: true });
  }

  // POST /api/admin/quick-qa/upload-media (Direct optimized Cloudflare R2 upload with 1-year immutable CDN header)
  if (pathname === '/api/admin/quick-qa/upload-media' && method === 'POST') {
    const r2 = getR2Store(env);
    if (!r2) {
      return jsonRes(
        {
          error:
            'Cloudflare R2 chưa được gắn vào Worker này. Bạn có thể tải ảnh lên thư mục Google Drive MEDIA rồi bấm Đồng bộ.',
        },
        400,
      );
    }
    const body = (await request.json()) as {
      file_name?: string;
      content_type?: string;
      base64_data?: string;
    };
    const b64 = (body.base64_data || '').replace(/^data:[^;]+;base64,/, '');
    if (!b64) {
      return jsonRes({ error: 'Thiếu dữ liệu ảnh tải lên.' }, 400);
    }

    const binaryStr = atob(b64);
    if (binaryStr.length > 5 * 1024 * 1024) {
      return jsonRes({ error: 'Ảnh vượt quá giới hạn tối ưu 5MB.' }, 400);
    }
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const contentType = body.content_type || 'image/webp';
    const rawName = (body.file_name || 'quickqa.webp').toLowerCase();
    const extMatch = rawName.match(/\.(webp|png|jpe?g|gif|avif)$/);
    const ext = extMatch ? extMatch[1] : contentType.includes('png') ? 'png' : 'webp';
    const slugBase =
      normalizeVietnameseText(rawName.replace(/\.[^.]+$/, '')).replace(/\s+/g, '-').slice(0, 48) ||
      'anh-hoi-nhanh';
    const r2Key = `quickqa/${slugBase}-${Date.now().toString(36)}.${ext}`;

    await r2.put(r2Key, bytes, {
      httpMetadata: {
        contentType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    const publicUrl = `/media/${r2Key}`;
    await env.DB.prepare(
      `INSERT OR REPLACE INTO quick_qa_media (file_name, normalized_name, drive_file_id, url, r2_key, mime_type, modified_time)
       VALUES (?, ?, '', ?, ?, ?, ?)`,
    )
      .bind(
        body.file_name || `${slugBase}.${ext}`,
        normalizeVietnameseText(body.file_name || slugBase),
        publicUrl,
        r2Key,
        contentType,
        new Date().toISOString(),
      )
      .run();

    return jsonRes({ ok: true, url: publicUrl, r2_key: r2Key });
  }

  return null;
}
