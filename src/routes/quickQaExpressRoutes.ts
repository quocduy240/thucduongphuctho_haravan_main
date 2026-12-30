/**
 * Express Routes for "Hỏi Nhanh Thực Dưỡng Phúc Thọ" (Dev / Node Preview Server)
 * Mirrors quickQaWorkerRoutes.ts 1:1 with persistent JSON backing (.data/quick-qa-store.json)
 * and real Google Drive Sheets & MEDIA folder syncing.
 */

import type { Express, Request, Response, RequestHandler } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type {
  QuickQaAdminOverviewResponse,
  QuickQaConfigSummary,
  QuickQaItem,
  QuickQaMediaAsset,
  QuickQaPublicResponse,
  QuickQaSyncLog,
  QuickQaSyncResponse,
  QuickQaUnansweredItem,
} from '../types/quickQa';
import type { AdminUser } from '../types/commerce';
import type { AdminModuleKey } from '../data/adminUsers';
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

interface AdminAuthedRequest extends Request {
  adminUser?: AdminUser;
}

interface PersistedQuickQaState {
  settings: {
    sheets_folder_id: string;
    media_folder_id: string;
    auto_sync_interval_minutes: number;
    is_auto_sync_enabled: boolean;
    last_synced_at: string | null;
    last_sync_error: string | null;
    total_sheets_scanned: number;
    updated_at: string;
  };
  items: QuickQaItem[];
  unanswered: QuickQaUnansweredItem[];
  media: QuickQaMediaAsset[];
  logs: QuickQaSyncLog[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'quick-qa-store.json');
const MEDIA_DIR = path.join(DATA_DIR, 'quickqa-media');

function createDefaultState(): PersistedQuickQaState {
  return {
    settings: {
      sheets_folder_id: DEFAULT_QA_SHEETS_FOLDER_ID,
      media_folder_id: DEFAULT_QA_MEDIA_FOLDER_ID,
      auto_sync_interval_minutes: 15,
      is_auto_sync_enabled: true,
      last_synced_at: null,
      last_sync_error: null,
      total_sheets_scanned: 0,
      updated_at: new Date().toISOString(),
    },
    items: [],
    unanswered: [],
    media: [],
    logs: [],
  };
}

function loadState(): PersistedQuickQaState {
  try {
    if (!fs.existsSync(STORE_FILE)) return createDefaultState();
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<PersistedQuickQaState>;
    const empty = createDefaultState();
    return {
      settings: {
        ...empty.settings,
        ...(parsed.settings || {}),
        sheets_folder_id: normalizeQaFolderId(
          parsed.settings?.sheets_folder_id,
          DEFAULT_QA_SHEETS_FOLDER_ID,
        ),
        media_folder_id: normalizeQaFolderId(
          parsed.settings?.media_folder_id,
          DEFAULT_QA_MEDIA_FOLDER_ID,
        ),
      },
      items: Array.isArray(parsed.items) ? parsed.items : [],
      unanswered: Array.isArray(parsed.unanswered) ? parsed.unanswered : [],
      media: Array.isArray(parsed.media) ? parsed.media : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 30) : [],
    };
  } catch {
    return createDefaultState();
  }
}

function saveState(state: PersistedQuickQaState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('[QuickQA] Could not persist store:', err);
  }
}

function mergeWithCore(persistedItems: QuickQaItem[]): QuickQaItem[] {
  const byId = new Map<string, QuickQaItem>();
  for (const core of QUICK_QA_CORE_SEED) {
    byId.set(core.id, { ...core });
  }
  for (const item of persistedItems) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort(
    (a, b) => b.priority - a.priority || b.hit_count - a.hit_count,
  );
}

function buildTopics(items: QuickQaItem[]): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    if (!item.is_active) continue;
    const t = (item.topic || 'Thực Dưỡng Hiện Đại').trim();
    map.set(t, (map.get(t) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
}

function buildConfigSummary(state: PersistedQuickQaState, merged: QuickQaItem[]): QuickQaConfigSummary {
  const active = merged.filter((i) => i.is_active);
  const pendingUnanswered = state.unanswered.filter((u) => u.status === 'pending').length;
  return {
    sheets_folder_id: state.settings.sheets_folder_id,
    sheets_folder_url: buildQaFolderUrl(state.settings.sheets_folder_id),
    media_folder_id: state.settings.media_folder_id,
    media_folder_url: buildQaFolderUrl(state.settings.media_folder_id),
    auto_sync_interval_minutes: state.settings.auto_sync_interval_minutes,
    is_auto_sync_enabled: state.settings.is_auto_sync_enabled,
    last_synced_at: state.settings.last_synced_at,
    last_sync_error: state.settings.last_sync_error,
    server_api_key_configured: Boolean((process.env.GOOGLE_DRIVE_API_KEY || '').trim()),
    r2_configured: true,
    kv_cached: true,
    total_items: active.length,
    sheet_items: active.filter((i) => i.source === 'google_sheet').length,
    core_items: active.filter((i) => i.source === 'core').length,
    admin_items: active.filter((i) => i.source === 'admin').length,
    total_sheets_scanned: state.settings.total_sheets_scanned,
    total_media_indexed: state.media.length,
    total_unanswered: pendingUnanswered,
    coverage_percent: computeCoveragePercent(active.length, pendingUnanswered),
  };
}

export function registerQuickQaExpressRoutes(
  app: Express,
  deps: {
    requireAdminAuth: RequestHandler;
    requireModuleAccess: (moduleKey: AdminModuleKey) => RequestHandler;
    recordAudit: (
      req: AdminAuthedRequest,
      action: string,
      entityType: string,
      entityId: string,
      summary: string,
    ) => void;
  },
): void {
  const { requireAdminAuth, requireModuleAccess, recordAudit } = deps;

  let state = loadState();
  let syncInFlight: Promise<QuickQaSyncResponse> | null = null;

  const runDriveSync = async (triggerSource: 'manual' | 'auto'): Promise<QuickQaSyncResponse> => {
    if (syncInFlight) return syncInFlight;
    syncInFlight = (async () => {
      const startedAt = new Date().toISOString();
      const logId = `qasync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        const result = await scanGoogleDriveQuickQa({
          sheetsFolderId: state.settings.sheets_folder_id,
          mediaFolderId: state.settings.media_folder_id,
          apiKey: (process.env.GOOGLE_DRIVE_API_KEY || '').trim(),
        });

        const finishedAt = new Date().toISOString();
        const prevHits = new Map<string, number>();
        for (const it of state.items) prevHits.set(it.id, it.hit_count || 0);

        const adminItems = state.items.filter((i) => i.source !== 'google_sheet');
        const syncedItems = result.items.map((it) => ({
          ...it,
          hit_count: prevHits.get(it.id) || 0,
        }));

        state.items = [...syncedItems, ...adminItems];
        state.media = result.mediaAssets;
        state.settings.last_synced_at = finishedAt;
        state.settings.last_sync_error = null;
        state.settings.total_sheets_scanned = result.sheetsScanned;
        state.settings.updated_at = finishedAt;

        state.logs.unshift({
          id: logId,
          trigger_source: triggerSource,
          status: 'success',
          sheets_scanned: result.sheetsScanned,
          items_synced: result.items.length,
          media_indexed: result.mediaAssets.length,
          r2_mirrored: result.r2MirroredCount,
          error_message: result.warnings.length > 0 ? result.warnings.join(' | ') : null,
          started_at: startedAt,
          finished_at: finishedAt,
        });
        state.logs = state.logs.slice(0, 30);
        saveState(state);

        const merged = mergeWithCore(state.items);
        return {
          ok: true,
          summary: {
            sheets_scanned: result.sheetsScanned,
            items_synced: result.items.length,
            media_indexed: result.mediaAssets.length,
            r2_mirrored: result.r2MirroredCount,
            synced_at: finishedAt,
          },
          config: buildConfigSummary(state, merged),
        };
      } catch (err) {
        const finishedAt = new Date().toISOString();
        const msg = err instanceof Error ? err.message : String(err);
        state.settings.last_sync_error = msg;
        state.settings.updated_at = finishedAt;
        state.logs.unshift({
          id: logId,
          trigger_source: triggerSource,
          status: 'error',
          sheets_scanned: 0,
          items_synced: 0,
          media_indexed: 0,
          r2_mirrored: 0,
          error_message: msg,
          started_at: startedAt,
          finished_at: finishedAt,
        });
        state.logs = state.logs.slice(0, 30);
        saveState(state);
        throw err;
      } finally {
        syncInFlight = null;
      }
    })();

    return syncInFlight;
  };

  // Serve locally uploaded Quick Q&A images in dev (mirrors Worker /media/quickqa/* R2 serving)
  app.get('/media/quickqa/:fileName', (req: Request, res: Response) => {
    const safeName = path.basename(req.params.fileName || '');
    const filePath = path.join(MEDIA_DIR, safeName);
    if (!fs.existsSync(filePath)) {
      res.status(404).send('Not found');
      return;
    }
    res.sendFile(filePath);
  });

  // Public: GET /api/quick-qa/knowledge
  app.get('/api/quick-qa/knowledge', (_req: Request, res: Response) => {
    const merged = mergeWithCore(state.items);
    const active = merged.filter((i) => i.is_active);
    const config = buildConfigSummary(state, merged);

    if (config.is_auto_sync_enabled && config.server_api_key_configured) {
      const lastMs = config.last_synced_at ? Date.parse(config.last_synced_at) : 0;
      const intervalMs = Math.max(5, config.auto_sync_interval_minutes) * 60_000;
      if (!lastMs || Date.now() - lastMs > intervalMs) {
        void runDriveSync('auto').catch(() => null);
      }
    }

    const payload: QuickQaPublicResponse = {
      items: active,
      topics: buildTopics(active),
      config,
    };
    res.json(payload);
  });

  // Public: POST /api/quick-qa/log-question
  app.post('/api/quick-qa/log-question', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      original_query?: string;
      corrected_query?: string;
      matched_item_id?: string | null;
      matched_topic?: string;
      best_score?: number;
      is_gap?: boolean;
    };
    const original = (body.original_query || '').trim().slice(0, 260);
    if (!original || original.length < 3) {
      res.json({ ok: true, skipped: true });
      return;
    }

    if (body.matched_item_id) {
      const hitItem = state.items.find((i) => i.id === body.matched_item_id);
      if (hitItem) {
        hitItem.hit_count = (hitItem.hit_count || 0) + 1;
      }
    }

    if (body.is_gap) {
      const corrected = (
        body.corrected_query || correctVietnameseQuery(original).corrected
      )
        .trim()
        .slice(0, 260);
      const normalizedKey = normalizeVietnameseText(corrected || original).slice(0, 180);
      if (normalizedKey.length >= 3) {
        const nowIso = new Date().toISOString();
        const existing = state.unanswered.find((u) => u.normalized_key === normalizedKey);
        if (existing) {
          existing.hit_count += 1;
          existing.last_asked_at = nowIso;
          if (existing.status === 'dismissed') existing.status = 'pending';
        } else {
          state.unanswered.unshift({
            id: `gap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            original_query: original,
            corrected_query: corrected,
            normalized_key: normalizedKey,
            hit_count: 1,
            matched_topic: (body.matched_topic || 'Thực Dưỡng Hiện Đại').slice(0, 100),
            best_score: Math.max(0, Math.min(100, Number(body.best_score || 0))),
            status: 'pending',
            first_asked_at: nowIso,
            last_asked_at: nowIso,
          });
        }
      }
    }

    saveState(state);
    res.json({ ok: true });
  });

  // Admin: GET /api/admin/quick-qa/overview
  app.get(
    '/api/admin/quick-qa/overview',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    (_req: Request, res: Response) => {
      const merged = mergeWithCore(state.items);
      const overview: QuickQaAdminOverviewResponse = {
        items: merged,
        unanswered: [...state.unanswered].sort((a, b) => {
          if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
          return b.hit_count - a.hit_count;
        }),
        logs: state.logs,
        media: state.media,
        config: buildConfigSummary(state, merged),
      };
      res.json(overview);
    },
  );

  // Admin: POST /api/admin/quick-qa/sync
  app.post(
    '/api/admin/quick-qa/sync',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    async (req: AdminAuthedRequest, res: Response) => {
      try {
        const result = await runDriveSync('manual');
        recordAudit(
          req,
          'quick_qa_sync',
          'quick_qa',
          result.config.sheets_folder_id,
          `Đồng bộ Hỏi nhanh: ${result.summary.sheets_scanned} Google Sheets, ${result.summary.items_synced} câu hỏi, ${result.summary.media_indexed} ảnh MEDIA`,
        );
        res.json(result);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Đồng bộ Google Sheets thất bại.',
        });
      }
    },
  );

  // Admin: PATCH /api/admin/quick-qa/config
  app.patch(
    '/api/admin/quick-qa/config',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as {
        sheets_folder_url?: string;
        media_folder_url?: string;
        auto_sync_interval_minutes?: number;
        is_auto_sync_enabled?: boolean;
      };
      if (body.sheets_folder_url) {
        state.settings.sheets_folder_id = normalizeQaFolderId(
          body.sheets_folder_url,
          state.settings.sheets_folder_id,
        );
      }
      if (body.media_folder_url) {
        state.settings.media_folder_id = normalizeQaFolderId(
          body.media_folder_url,
          state.settings.media_folder_id,
        );
      }
      if (body.auto_sync_interval_minutes !== undefined) {
        state.settings.auto_sync_interval_minutes = Math.max(
          5,
          Math.min(1440, Number(body.auto_sync_interval_minutes || 15)),
        );
      }
      if (body.is_auto_sync_enabled !== undefined) {
        state.settings.is_auto_sync_enabled = Boolean(body.is_auto_sync_enabled);
      }
      state.settings.updated_at = new Date().toISOString();
      saveState(state);

      const merged = mergeWithCore(state.items);
      res.json({ ok: true, config: buildConfigSummary(state, merged) });
    },
  );

  // Admin: POST /api/admin/quick-qa/items
  app.post(
    '/api/admin/quick-qa/items',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<QuickQaItem> & {
        from_unanswered_id?: string;
      };
      const question = (body.question || '').trim();
      const answer = (body.answer || '').trim();
      if (!question || !answer) {
        res.status(400).json({ error: 'Vui lòng nhập đầy đủ Câu hỏi và Câu trả lời.' });
        return;
      }

      const id =
        (body.id || '').trim() ||
        `admin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const nowIso = new Date().toISOString();

      const nextItem: QuickQaItem = {
        id,
        topic: (body.topic || 'Thực Dưỡng Hiện Đại').trim(),
        question,
        aliases: Array.isArray(body.aliases) ? body.aliases : [],
        short_answer: (body.short_answer || '').trim() || answer.split('\n')[0].slice(0, 220),
        answer,
        caution: (body.caution || '').trim() || undefined,
        image_url: (body.image_url || '').trim() || undefined,
        image_alt: (body.image_alt || question).trim(),
        product_handles: Array.isArray(body.product_handles) ? body.product_handles : [],
        article_slugs: Array.isArray(body.article_slugs) ? body.article_slugs : [],
        book_slugs: Array.isArray(body.book_slugs) ? body.book_slugs : [],
        follow_ups: Array.isArray(body.follow_ups) ? body.follow_ups : [],
        priority: Number(body.priority || 90),
        source: 'admin',
        hit_count: state.items.find((i) => i.id === id)?.hit_count || 0,
        updated_at: nowIso,
        is_active: true,
      };

      state.items = [nextItem, ...state.items.filter((i) => i.id !== id)];

      if (body.from_unanswered_id) {
        const gap = state.unanswered.find((u) => u.id === body.from_unanswered_id);
        if (gap) gap.status = 'answered';
      }

      saveState(state);
      recordAudit(req, 'quick_qa_upsert', 'quick_qa', id, `Lưu câu hỏi Hỏi nhanh: ${question.slice(0, 80)}`);
      res.json({ ok: true, id, item: nextItem });
    },
  );

  // Admin: DELETE /api/admin/quick-qa/items/:id
  app.delete(
    '/api/admin/quick-qa/items/:id',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    (req: Request, res: Response) => {
      const id = decodeURIComponent(req.params.id || '');
      state.items = state.items.filter((i) => i.id !== id);
      saveState(state);
      res.json({ ok: true });
    },
  );

  // Admin: DELETE /api/admin/quick-qa/unanswered/:id
  app.delete(
    '/api/admin/quick-qa/unanswered/:id',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    (req: Request, res: Response) => {
      const id = decodeURIComponent(req.params.id || '');
      const gap = state.unanswered.find((u) => u.id === id);
      if (gap) gap.status = 'dismissed';
      saveState(state);
      res.json({ ok: true });
    },
  );

  // Admin: POST /api/admin/quick-qa/upload-media
  app.post(
    '/api/admin/quick-qa/upload-media',
    requireAdminAuth,
    requireModuleAccess('quick-qa'),
    (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        file_name?: string;
        content_type?: string;
        base64_data?: string;
      };
      const b64 = (body.base64_data || '').replace(/^data:[^;]+;base64,/, '');
      if (!b64) {
        res.status(400).json({ error: 'Thiếu dữ liệu ảnh tải lên.' });
        return;
      }

      const buf = Buffer.from(b64, 'base64');
      if (buf.byteLength > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Ảnh vượt quá giới hạn 5MB.' });
        return;
      }

      if (!fs.existsSync(MEDIA_DIR)) fs.mkdirSync(MEDIA_DIR, { recursive: true });
      const rawName = (body.file_name || 'quickqa.webp').toLowerCase();
      const extMatch = rawName.match(/\.(webp|png|jpe?g|gif|avif)$/);
      const ext = extMatch ? extMatch[1] : 'webp';
      const slugBase =
        normalizeVietnameseText(rawName.replace(/\.[^.]+$/, '')).replace(/\s+/g, '-').slice(0, 48) ||
        'anh-hoi-nhanh';
      const fileName = `${slugBase}-${Date.now().toString(36)}.${ext}`;
      fs.writeFileSync(path.join(MEDIA_DIR, fileName), buf);

      const publicUrl = `/media/quickqa/${fileName}`;
      state.media.unshift({
        file_name: body.file_name || fileName,
        normalized_name: normalizeVietnameseText(body.file_name || fileName),
        url: publicUrl,
        r2_key: `quickqa/${fileName}`,
        mime_type: body.content_type || 'image/webp',
        modified_time: new Date().toISOString(),
      });
      saveState(state);

      res.json({ ok: true, url: publicUrl, r2_key: `quickqa/${fileName}` });
    },
  );
}
