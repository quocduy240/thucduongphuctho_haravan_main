/**
 * 100% Pure Web Standard Cloudflare Worker Route Module for:
 * - POS & Customer Debt
 * - WMS FEFO, Stock Documents & Two-Step CSV/JSON Import/Export
 * - Shipping & COD Reconciliation (+ Carrier Webhooks)
 * - 2-Way KiotViet Sync (+ Webhook Deduplication & Exponential Backoff Retry)
 *
 * Strictly zero Node.js APIs (no fs, path, Buffer, node:crypto) and zero LLM calls.
 */

import {
  canAccessAdminModule,
  isFullPrivilegedRole,
  normalizeVnPhone,
} from '../data/adminUsers';
import { buildVietQrInfo, normalizeBankConfig } from '../utils/vietqr';
import {
  KIOTVIET_MAX_RETRIES,
  allocateFefoBatches,
  buildCsvContent,
  buildKiotVietIdempotencyKey,
  calculateWeightedAverageCost,
  callKiotVietPublicApi,
  computeAvailableQty,
  computeDaysToExpiry,
  computeNextRetryIso,
  generateDocCode,
  generateTrackingCode,
  mapCarrierCodeToOrderCarrier,
  parseCsvText,
  seedInitialBatchesFromCatalog,
  sha256Hex,
  sortBatchesFefo,
  validateWmsImportRows,
  verifyHmacSha256Hex,
  type VariantLookupMeta,
} from '../utils/posWmsKiotViet';
import {
  buildHaravanDryRunRows,
  buildKiotVietOrdersCsv,
  buildPublicMediaPathFromR2Key,
  buildR2CodeKey,
  buildR2ProductImageKey,
  getCanonicalProductSku,
  isSafeExternalImageUrl,
  matchHaravanProductToD1,
  parseHaravanPayload,
  parseKiotVietImportRows,
  toMatchCandidates,
  toVietSlug,
  type SavedHaravanMapEntry,
} from '../utils/haravanKiotVietEngine';
import type {
  AdminUser,
  CodReconciliationItem,
  Collection,
  Customer,
  CustomerDebtEntry,
  HaravanImportMode,
  HaravanParsedProduct,
  InventoryBatch,
  KvEntityMapping,
  KvSyncConfig,
  KvSyncJob,
  KvWebhookEvent,
  Order,
  PaymentMethod,
  PosCartItemPayload,
  PosHeldCart,
  Product,
  Shipment,
  ShipmentCarrierCode,
  ShipmentStatus,
  StockDocument,
  StockDocumentItem,
  StockDocumentType,
  StoreSettings,
  SyncHaravanRunRecord,
  Warehouse,
} from '../types/commerce';

export interface WorkerD1PreparedStatement {
  bind(...values: unknown[]): WorkerD1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number; changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface WorkerD1Database {
  prepare(query: string): WorkerD1PreparedStatement;
}

export interface WorkerR2PutBucket {
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }
  ): Promise<unknown>;
}

export interface PosWmsWorkerEnv {
  DB?: WorkerD1Database;
  R2?: WorkerR2PutBucket;
  R2_BUCKET?: WorkerR2PutBucket;
  MEDIA_BUCKET?: WorkerR2PutBucket;
  BUCKET?: WorkerR2PutBucket;
  KIOTVIET_CLIENT_ID?: string;
  KIOTVIET_CLIENT_SECRET?: string;
  KIOTVIET_RETAILER?: string;
  KIOTVIET_WEBHOOK_SECRET?: string;
  SHIPPING_WEBHOOK_SECRET?: string;
}

export interface PosWmsWorkerDeps {
  env: PosWmsWorkerEnv;
  request: Request;
  url: URL;
  pathname: string;
  method: string;
  currentAdmin: AdminUser | null;
  jsonResponse: (data: unknown, status?: number) => Response;
  parseJsonBody: <T>(request: Request) => Promise<T | null>;
  loadProducts: () => Promise<Product[]>;
  loadCollections?: () => Promise<Collection[]>;
  loadOrders: () => Promise<Order[]>;
  loadStoreSettings: () => Promise<StoreSettings>;
  invalidateCache?: () => Promise<void>;
  recordAudit: (
    admin: AdminUser | null,
    action: string,
    entityType: string,
    entityId: string | number | null,
    summary: string
  ) => Promise<void>;
}

const VALID_CARRIERS: ShipmentCarrierCode[] = [
  'ghn',
  'ghtk',
  'viettel_post',
  'vnpost',
  'self_delivery',
];

const VALID_SHIPMENT_STATUSES: ShipmentStatus[] = [
  'created',
  'picked',
  'in_transit',
  'delivered',
  'returning',
  'returned',
  'cancelled',
];

const VALID_DOC_TYPES: StockDocumentType[] = [
  'purchase_in',
  'sale_out',
  'return_in',
  'damage_out',
  'transfer',
  'stocktake',
];

let posWmsSchemaEnsured = false;

async function ensurePosWmsD1Tables(env: PosWmsWorkerEnv): Promise<void> {
  if (!env.DB || posWmsSchemaEnsured) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS warehouses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      address TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      kiotviet_branch_id INTEGER,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `INSERT OR IGNORE INTO warehouses (id, code, name, address, is_default, is_active)
     VALUES (1, 'WH-MAIN', 'Kho Chính Thực Dưỡng Phúc Thọ', 'Số 123 Đường Cách Mạng Tháng 8, Quận 3, TP. Hồ Chí Minh', 1, 1)`,
    `CREATE TABLE IF NOT EXISTS inventory_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      warehouse_id INTEGER NOT NULL DEFAULT 1,
      variant_id INTEGER NOT NULL,
      batch_code TEXT NOT NULL,
      manufacture_date TEXT,
      expiry_date TEXT,
      unit_cost REAL NOT NULL DEFAULT 0,
      on_hand_qty INTEGER NOT NULL DEFAULT 0,
      reserved_qty INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (warehouse_id, variant_id, batch_code)
    )`,
    `CREATE TABLE IF NOT EXISTS stock_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_code TEXT NOT NULL UNIQUE,
      doc_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      source_warehouse_id INTEGER,
      target_warehouse_id INTEGER,
      supplier_name TEXT,
      reference_order_code TEXT,
      total_qty INTEGER NOT NULL DEFAULT 0,
      total_value REAL NOT NULL DEFAULT 0,
      note TEXT,
      created_by TEXT,
      approved_by TEXT,
      approved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS stock_document_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      variant_id INTEGER NOT NULL,
      batch_id INTEGER,
      batch_code TEXT,
      expiry_date TEXT,
      quantity INTEGER NOT NULL,
      unit_cost REAL NOT NULL DEFAULT 0,
      line_total REAL NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS pos_held_carts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_label TEXT NOT NULL,
      cashier_email TEXT NOT NULL,
      customer_id INTEGER,
      customer_name TEXT,
      customer_phone TEXT,
      items_json TEXT NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS customer_debt_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      entry_type TEXT NOT NULL,
      amount REAL NOT NULL,
      balance_before REAL NOT NULL DEFAULT 0,
      balance_after REAL NOT NULL DEFAULT 0,
      reference_code TEXT,
      payment_method TEXT,
      note TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      order_code TEXT NOT NULL,
      carrier TEXT NOT NULL,
      tracking_code TEXT NOT NULL UNIQUE,
      service_name TEXT,
      weight_grams INTEGER NOT NULL DEFAULT 500,
      cod_amount REAL NOT NULL DEFAULT 0,
      shipping_fee REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'created',
      carrier_payload_json TEXT,
      restocked_on_return INTEGER NOT NULL DEFAULT 0,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS cod_reconciliation_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_code TEXT NOT NULL,
      shipment_id INTEGER NOT NULL,
      order_code TEXT NOT NULL,
      tracking_code TEXT NOT NULL,
      carrier TEXT NOT NULL,
      expected_cod REAL NOT NULL DEFAULT 0,
      received_cod REAL NOT NULL DEFAULT 0,
      carrier_fee REAL NOT NULL DEFAULT 0,
      discrepancy_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      note TEXT,
      reconciled_by TEXT,
      reconciled_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS kv_sync_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      is_enabled INTEGER NOT NULL DEFAULT 0,
      retailer TEXT NOT NULL DEFAULT '',
      default_branch_id INTEGER,
      sync_products INTEGER NOT NULL DEFAULT 1,
      sync_inventory INTEGER NOT NULL DEFAULT 1,
      sync_orders INTEGER NOT NULL DEFAULT 1,
      sync_invoices INTEGER NOT NULL DEFAULT 1,
      sync_customers INTEGER NOT NULL DEFAULT 1,
      inventory_source TEXT NOT NULL DEFAULT 'system',
      polling_interval_minutes INTEGER NOT NULL DEFAULT 15,
      last_synced_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `INSERT OR IGNORE INTO kv_sync_config (id, is_enabled, retailer, sync_products, sync_inventory, sync_orders, sync_invoices, sync_customers, inventory_source, polling_interval_minutes)
     VALUES (1, 0, '', 1, 1, 1, 1, 1, 'system', 15)`,
    `CREATE TABLE IF NOT EXISTS kv_entity_mappings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      local_id TEXT NOT NULL,
      kiotviet_id TEXT NOT NULL,
      kiotviet_code TEXT,
      last_hash TEXT,
      last_synced_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (entity_type, local_id),
      UNIQUE (entity_type, kiotviet_id)
    )`,
    `CREATE TABLE IF NOT EXISTS kv_sync_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      idempotency_key TEXT NOT NULL UNIQUE,
      direction TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      retry_count INTEGER NOT NULL DEFAULT 0,
      max_retries INTEGER NOT NULL DEFAULT 5,
      next_retry_at TEXT,
      last_error TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS kv_webhook_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_key TEXT NOT NULL UNIQUE,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      signature_valid INTEGER NOT NULL DEFAULT 0,
      processed_status TEXT NOT NULL DEFAULT 'received',
      error_message TEXT,
      received_at TEXT NOT NULL DEFAULT (datetime('now')),
      processed_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      r2_key TEXT NOT NULL,
      source_url TEXT NOT NULL,
      code_key TEXT NOT NULL DEFAULT '',
      mime_type TEXT NOT NULL DEFAULT 'image/webp',
      byte_size INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sync_haravan_runs (
      id TEXT PRIMARY KEY,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL,
      hidden_product_ids_json TEXT,
      hidden_category_ids_json TEXT,
      matched_count INTEGER DEFAULT 0,
      created_count INTEGER DEFAULT 0,
      images_synced_count INTEGER DEFAULT 0,
      notes TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS haravan_kiotviet_map (
      haravan_product_id TEXT PRIMARY KEY,
      haravan_slug TEXT NOT NULL,
      d1_product_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      match_method TEXT NOT NULL,
      confidence REAL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`,
    `ALTER TABLE products ADD COLUMN sku TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE products ADD COLUMN haravan_product_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE products ADD COLUMN haravan_handle TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE products ADD COLUMN show_contact_price INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE products ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1`,
    `ALTER TABLE products ADD COLUMN unit_spec TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE product_variants ADD COLUMN haravan_variant_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE product_variants ADD COLUMN unit_spec TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE collections ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1`,
  ];

  for (const sql of statements) {
    try {
      await env.DB.prepare(sql).run();
    } catch {
      // Safe idempotent bootstrap
    }
  }

  // Safely add optional columns if migration 0011 has not yet been applied
  const alterStatements = [
    `ALTER TABLE orders ADD COLUMN channel TEXT NOT NULL DEFAULT 'web'`,
    `ALTER TABLE orders ADD COLUMN warehouse_id INTEGER DEFAULT 1`,
    `ALTER TABLE orders ADD COLUMN external_code TEXT`,
    `ALTER TABLE orders ADD COLUMN paid_amount REAL NOT NULL DEFAULT 0`,
    `ALTER TABLE orders ADD COLUMN debt_amount REAL NOT NULL DEFAULT 0`,
    `ALTER TABLE orders ADD COLUMN kiotviet_order_id TEXT`,
    `ALTER TABLE orders ADD COLUMN kiotviet_invoice_id TEXT`,
    `ALTER TABLE orders ADD COLUMN sync_source TEXT DEFAULT 'system'`,
    `ALTER TABLE customers ADD COLUMN debt_balance REAL NOT NULL DEFAULT 0`,
    `ALTER TABLE customers ADD COLUMN customer_group TEXT NOT NULL DEFAULT 'retail'`,
    `ALTER TABLE customers ADD COLUMN kiotviet_customer_id TEXT`,
  ];
  for (const sql of alterStatements) {
    try {
      await env.DB.prepare(sql).run();
    } catch {
      // Column already exists
    }
  }

  posWmsSchemaEnsured = true;
}

async function seedBatchesInD1IfEmpty(
  db: WorkerD1Database,
  products: Product[]
): Promise<InventoryBatch[]> {
  const existing = await db.prepare('SELECT * FROM inventory_batches ORDER BY id ASC').all<InventoryBatch>();
  if (existing.results.length > 0) return existing.results;

  const seeded = seedInitialBatchesFromCatalog(products, 1);
  for (const b of seeded) {
    try {
      await db
        .prepare(
          `INSERT OR IGNORE INTO inventory_batches
           (warehouse_id, variant_id, batch_code, manufacture_date, expiry_date, unit_cost, on_hand_qty, reserved_qty, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          b.warehouse_id,
          b.variant_id,
          b.batch_code,
          b.manufacture_date || null,
          b.expiry_date || null,
          b.unit_cost,
          b.on_hand_qty,
          b.reserved_qty,
          b.status
        )
        .run();
    } catch {
      // ignore duplicate
    }
  }
  const reloaded = await db.prepare('SELECT * FROM inventory_batches ORDER BY id ASC').all<InventoryBatch>();
  return reloaded.results;
}

async function syncVariantQtyD1(db: WorkerD1Database, variantId: number): Promise<number> {
  const sumRow = await db
    .prepare(
      `SELECT COALESCE(SUM(on_hand_qty), 0) AS total_qty
       FROM inventory_batches
       WHERE variant_id = ? AND status = 'active'`
    )
    .bind(variantId)
    .first<{ total_qty: number }>();
  const total = Math.max(0, Number(sumRow?.total_qty) || 0);
  try {
    await db
      .prepare('UPDATE product_variants SET inventory_quantity = ? WHERE id = ?')
      .bind(total, variantId)
      .run();
  } catch {
    // ignore if table missing
  }
  return total;
}

async function loadKvConfigD1(env: PosWmsWorkerEnv): Promise<KvSyncConfig> {
  if (!env.DB) {
    return {
      id: 1,
      is_enabled: 0,
      retailer: env.KIOTVIET_RETAILER || '',
      default_branch_id: null,
      sync_products: 1,
      sync_inventory: 1,
      sync_orders: 1,
      sync_invoices: 1,
      sync_customers: 1,
      inventory_source: 'system',
      polling_interval_minutes: 15,
      last_synced_at: null,
      credentials_configured: Boolean(env.KIOTVIET_CLIENT_ID && env.KIOTVIET_CLIENT_SECRET),
      webhook_secret_configured: Boolean(env.KIOTVIET_WEBHOOK_SECRET),
    };
  }
  const row = await env.DB.prepare('SELECT * FROM kv_sync_config WHERE id = 1').first<KvSyncConfig>();
  return {
    id: 1,
    is_enabled: row?.is_enabled ?? 0,
    retailer: row?.retailer || env.KIOTVIET_RETAILER || '',
    default_branch_id: row?.default_branch_id ?? null,
    sync_products: row?.sync_products ?? 1,
    sync_inventory: row?.sync_inventory ?? 1,
    sync_orders: row?.sync_orders ?? 1,
    sync_invoices: row?.sync_invoices ?? 1,
    sync_customers: row?.sync_customers ?? 1,
    inventory_source: row?.inventory_source === 'kiotviet' ? 'kiotviet' : 'system',
    polling_interval_minutes: row?.polling_interval_minutes ?? 15,
    last_synced_at: row?.last_synced_at ?? null,
    updated_at: row?.updated_at,
    credentials_configured: Boolean(env.KIOTVIET_CLIENT_ID && env.KIOTVIET_CLIENT_SECRET),
    webhook_secret_configured: Boolean(env.KIOTVIET_WEBHOOK_SECRET),
  };
}

async function executeKvJobD1(
  env: PosWmsWorkerEnv,
  job: KvSyncJob,
  retailer: string
): Promise<KvSyncJob> {
  if (!env.DB) return job;
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE kv_sync_jobs SET status = 'processing', updated_at = ? WHERE id = ?`)
    .bind(now, job.id)
    .run();

  const endpointMap: Record<string, string> = {
    product: '/products',
    inventory: '/products',
    order: '/orders',
    invoice: '/invoices',
    customer: '/customers',
  };
  const path = endpointMap[job.entity_type] || '/products';
  const method: 'GET' | 'POST' = job.direction === 'pull' ? 'GET' : 'POST';
  let payloadObj: unknown = {};
  try {
    payloadObj = JSON.parse(job.payload_json);
  } catch {
    payloadObj = {};
  }

  const res = await callKiotVietPublicApi({
    clientId: env.KIOTVIET_CLIENT_ID || '',
    clientSecret: env.KIOTVIET_CLIENT_SECRET || '',
    retailer: retailer || env.KIOTVIET_RETAILER || '',
    method,
    path,
    body: method === 'POST' ? payloadObj : undefined,
  });

  const finishedAt = new Date().toISOString();
  if (res.ok) {
    await env.DB.prepare(
      `UPDATE kv_sync_jobs SET status = 'success', last_error = NULL, next_retry_at = NULL, updated_at = ? WHERE id = ?`
    )
      .bind(finishedAt, job.id)
      .run();
    await env.DB.prepare(`UPDATE kv_sync_config SET last_synced_at = ? WHERE id = 1`)
      .bind(finishedAt)
      .run();
    return { ...job, status: 'success', last_error: null, next_retry_at: null, updated_at: finishedAt };
  }

  const nextRetryCount = (job.retry_count || 0) + 1;
  const isDead = nextRetryCount >= (job.max_retries || KIOTVIET_MAX_RETRIES);
  const nextStatus = isDead ? 'dead_letter' : 'failed';
  const nextRetryAt = isDead ? null : computeNextRetryIso(nextRetryCount - 1);

  await env.DB.prepare(
    `UPDATE kv_sync_jobs
     SET status = ?, retry_count = ?, next_retry_at = ?, last_error = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(nextStatus, nextRetryCount, nextRetryAt, res.error, finishedAt, job.id)
    .run();

  return {
    ...job,
    status: nextStatus,
    retry_count: nextRetryCount,
    next_retry_at: nextRetryAt,
    last_error: res.error,
    updated_at: finishedAt,
  };
}

/**
 * Handles public webhooks for KiotViet and Shipping Carriers.
 * Returns null if pathname does not match.
 */
export async function handlePosWmsPublicWebhookWorker(
  deps: PosWmsWorkerDeps
): Promise<Response | null> {
  const { env, request, pathname, method, jsonResponse } = deps;

  // POST /api/webhooks/shipping/:carrier
  const shipMatch = pathname.match(/^\/api\/webhooks\/shipping\/([a-z0-9_-]+)$/i);
  if (shipMatch && method === 'POST') {
    if (!env.DB) return jsonResponse({ error: 'Database unavailable.' }, 503);
    await ensurePosWmsD1Tables(env);
    const carrier = shipMatch[1].toLowerCase();
    const rawBody = await request.text();
    const secret = env.SHIPPING_WEBHOOK_SECRET || '';
    const sig =
      request.headers.get('X-Webhook-Signature') ||
      request.headers.get('X-Signature') ||
      '';
    if (secret) {
      const valid = await verifyHmacSha256Hex(secret, rawBody, sig);
      if (!valid) return jsonResponse({ error: 'Chữ ký webhook vận chuyển không hợp lệ.' }, 401);
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch {
      return jsonResponse({ error: 'Payload JSON không hợp lệ.' }, 400);
    }

    const trackingCode = String(payload.tracking_code || payload.order_code || '').trim();
    const nextStatus = String(payload.status || '').toLowerCase() as ShipmentStatus;
    if (!trackingCode || !VALID_SHIPMENT_STATUSES.includes(nextStatus)) {
      return jsonResponse({ error: 'Thiếu tracking_code hoặc trạng thái không hợp lệ.' }, 400);
    }

    const shipment = await env.DB.prepare(
      'SELECT * FROM shipments WHERE LOWER(tracking_code) = LOWER(?)'
    )
      .bind(trackingCode)
      .first<Shipment>();
    if (!shipment) {
      return jsonResponse({ error: 'Không tìm thấy vận đơn.' }, 404);
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE shipments SET status = ?, carrier_payload_json = ?, updated_at = ? WHERE id = ?`
    )
      .bind(nextStatus, rawBody, nowIso, shipment.id)
      .run();

    if (nextStatus === 'delivered') {
      await env.DB.prepare(
        `UPDATE orders SET fulfillment_status = 'delivered' WHERE id = ?`
      )
        .bind(shipment.order_id)
        .run();
    } else if (nextStatus === 'returned' && shipment.restocked_on_return === 0) {
      await env.DB.prepare(`UPDATE orders SET fulfillment_status = 'returned' WHERE id = ?`)
        .bind(shipment.order_id)
        .run();
      await env.DB.prepare(`UPDATE shipments SET restocked_on_return = 1 WHERE id = ?`)
        .bind(shipment.id)
        .run();
    }

    return jsonResponse({ ok: true, carrier, tracking_code: trackingCode, status: nextStatus });
  }

  // POST /api/webhooks/kiotviet
  if (pathname === '/api/webhooks/kiotviet' && method === 'POST') {
    if (!env.DB) return jsonResponse({ error: 'Database unavailable.' }, 503);
    await ensurePosWmsD1Tables(env);
    const rawBody = await request.text();
    const secret = env.KIOTVIET_WEBHOOK_SECRET || '';
    const sig =
      request.headers.get('X-Hub-Signature') ||
      request.headers.get('X-KiotViet-Signature') ||
      request.headers.get('X-Webhook-Signature') ||
      '';

    let sigValid = 1;
    if (secret) {
      sigValid = (await verifyHmacSha256Hex(secret, rawBody, sig)) ? 1 : 0;
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch {
      payload = {};
    }

    const notif = Array.isArray(payload.Notifications)
      ? (payload.Notifications[0] as Record<string, unknown> | undefined)
      : undefined;
    const eventType = String(notif?.Action || payload.event_type || payload.action || 'unknown');
    const explicitKey = String(payload.Id || payload.event_key || '').trim();
    const eventKey = explicitKey || (await sha256Hex(`${eventType}:${rawBody}`));

    const existing = await env.DB.prepare(
      'SELECT id FROM kv_webhook_events WHERE event_key = ?'
    )
      .bind(eventKey)
      .first<{ id: number }>();
    if (existing) {
      return jsonResponse({ ok: true, duplicate: true, event_key: eventKey });
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO kv_webhook_events
       (event_key, event_type, payload_json, signature_valid, processed_status, error_message, received_at, processed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        eventKey,
        eventType,
        rawBody,
        sigValid,
        sigValid ? 'received' : 'failed',
        sigValid ? null : 'Chữ ký HMAC-SHA256 không hợp lệ.',
        nowIso,
        sigValid ? null : nowIso
      )
      .run();

    if (!sigValid) {
      return jsonResponse({ error: 'Chữ ký KiotViet Webhook không hợp lệ.' }, 401);
    }

    const config = await loadKvConfigD1(env);
    let processedStatus: KvWebhookEvent['processed_status'] = 'processed';
    let errMsg: string | null = null;

    if (eventType.toLowerCase().includes('stock')) {
      if (config.inventory_source !== 'kiotviet') {
        processedStatus = 'ignored';
        errMsg = 'Bỏ qua vì nguồn tồn kho chuẩn đang đặt là Hệ thống (system).';
      } else {
        const items = Array.isArray(notif?.Data)
          ? (notif.Data as Array<Record<string, unknown>>)
          : Array.isArray(payload.data)
            ? (payload.data as Array<Record<string, unknown>>)
            : [];
        for (const row of items) {
          const sku = String(row.ProductCode || row.sku || '').trim().toUpperCase();
          const onHand = Number(row.OnHand ?? row.on_hand);
          if (!sku || !Number.isFinite(onHand)) continue;
          const variant = await env.DB.prepare(
            'SELECT id FROM product_variants WHERE UPPER(sku) = ?'
          )
            .bind(sku)
            .first<{ id: number }>();
          if (variant) {
            const qty = Math.max(0, Math.floor(onHand));
            await env.DB.prepare('UPDATE product_variants SET inventory_quantity = ? WHERE id = ?')
              .bind(qty, variant.id)
              .run();
            await env.DB.prepare(
              `UPDATE inventory_batches SET on_hand_qty = ?, updated_at = ?
               WHERE id = (SELECT id FROM inventory_batches WHERE variant_id = ? ORDER BY expiry_date ASC, id ASC LIMIT 1)`
            )
              .bind(qty, nowIso, variant.id)
              .run();
          }
        }
      }
    }

    await env.DB.prepare(
      `UPDATE kv_webhook_events SET processed_status = ?, error_message = ?, processed_at = ? WHERE event_key = ?`
    )
      .bind(processedStatus, errMsg, new Date().toISOString(), eventKey)
      .run();

    return jsonResponse({ ok: true, duplicate: false, event_key: eventKey, status: processedStatus });
  }

  return null;
}

/**
 * Handles authenticated /api/admin/* endpoints for POS, WMS FEFO, Shipments/COD, Debt, and KiotViet.
 * Returns null if pathname does not match.
 */
export async function handlePosWmsAdminWorker(
  deps: PosWmsWorkerDeps
): Promise<Response | null> {
  const { env, request, url, pathname, method, currentAdmin, jsonResponse, parseJsonBody } = deps;
  if (!currentAdmin) return null;

  const isPosWmsRoute =
    pathname.startsWith('/api/admin/pos/') ||
    pathname.startsWith('/api/admin/wms/') ||
    pathname.startsWith('/api/admin/shipments') ||
    pathname.startsWith('/api/admin/cod-reconciliations') ||
    pathname.startsWith('/api/admin/kiotviet/') ||
    /^\/api\/admin\/customers\/\d+\/debt-(payment|ledger)$/.test(pathname);

  if (!isPosWmsRoute) return null;
  if (!env.DB) return jsonResponse({ error: 'Cơ sở dữ liệu D1 chưa sẵn sàng.' }, 503);

  await ensurePosWmsD1Tables(env);
  const db = env.DB;

  const canApproveStockDocs =
    isFullPrivilegedRole(currentAdmin.role) || currentAdmin.role === 'manager';

  const loadEnrichedBatches = async () => {
    const products = await deps.loadProducts();
    const rawBatches = await seedBatchesInD1IfEmpty(db, products);
    const whRes = await db.prepare('SELECT * FROM warehouses ORDER BY id ASC').all<Warehouse>();
    const warehouses = whRes.results;
    const whMap = new Map(warehouses.map((w) => [w.id, w]));
    const variantMeta = new Map<
      number,
      { product: Product; variant: Product['variants'][number] }
    >();
    for (const p of products) {
      for (const v of p.variants) {
        variantMeta.set(v.id, { product: p, variant: v });
      }
    }
    const enriched = sortBatchesFefo(rawBatches).map((b) => {
      const meta = variantMeta.get(b.variant_id);
      return {
        ...b,
        warehouse_name: whMap.get(b.warehouse_id)?.name || 'Kho Chính',
        product_id: meta?.product.id,
        product_title: meta?.product.title,
        variant_title: meta?.variant.title,
        sku: meta?.variant.sku,
        barcode: meta?.variant.barcode || meta?.variant.sku,
        price: meta?.variant.price,
        available_qty: computeAvailableQty(b.on_hand_qty, b.reserved_qty),
        days_to_expiry: computeDaysToExpiry(b.expiry_date),
      };
    });
    return { products, warehouses, batches: enriched, variantMeta };
  };

  // --- POS Bootstrap ---
  if (pathname === '/api/admin/pos/bootstrap' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'pos')) {
      return jsonResponse({ error: 'Bạn không có quyền truy cập POS.' }, 403);
    }
    const [{ products, warehouses, batches }, custRes, heldRes, settings] = await Promise.all([
      loadEnrichedBatches(),
      db.prepare('SELECT * FROM customers ORDER BY id DESC').all<Customer>(),
      db.prepare('SELECT * FROM pos_held_carts ORDER BY updated_at DESC').all<PosHeldCart>(),
      deps.loadStoreSettings(),
    ]);

    return jsonResponse({
      warehouses: warehouses.filter((w) => w.is_active === 1),
      products: products.filter((p) => p.status === 'active'),
      batches: batches.filter((b) => b.status === 'active'),
      customers: custRes.results,
      held_carts: heldRes.results.map((hc) => ({
        ...hc,
        items: (() => {
          try {
            return JSON.parse(hc.items_json) as PosCartItemPayload[];
          } catch {
            return [];
          }
        })(),
      })),
      bank_config: normalizeBankConfig(settings.bank_config),
    });
  }

  // --- POS Held Carts ---
  if (pathname === '/api/admin/pos/held-carts' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'pos')) {
      return jsonResponse({ error: 'Không có quyền truy cập POS.' }, 403);
    }
    const res = await db.prepare('SELECT * FROM pos_held_carts ORDER BY updated_at DESC').all<PosHeldCart>();
    return jsonResponse({
      held_carts: res.results.map((hc) => ({
        ...hc,
        items: (() => {
          try {
            return JSON.parse(hc.items_json) as PosCartItemPayload[];
          } catch {
            return [];
          }
        })(),
      })),
    });
  }

  if (pathname === '/api/admin/pos/held-carts' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'pos')) {
      return jsonResponse({ error: 'Không có quyền truy cập POS.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const items = Array.isArray(body?.items) ? (body.items as PosCartItemPayload[]) : [];
    if (items.length === 0) {
      return jsonResponse({ error: 'Giỏ hàng lưu tạm phải có ít nhất 1 sản phẩm.' }, 400);
    }
    const now = new Date().toISOString();
    const label =
      String(body?.cart_label || '').trim() ||
      `Đơn tạm (${now.slice(11, 16)})`;
    const idParam = Number(body?.id || 0);

    if (idParam > 0) {
      await db
        .prepare(
          `UPDATE pos_held_carts
           SET cart_label = ?, customer_id = ?, customer_name = ?, customer_phone = ?,
               items_json = ?, discount_amount = ?, note = ?, updated_at = ?
           WHERE id = ?`
        )
        .bind(
          label,
          body?.customer_id ? Number(body.customer_id) : null,
          body?.customer_name ? String(body.customer_name).trim() : null,
          body?.customer_phone ? String(body.customer_phone).trim() : null,
          JSON.stringify(items),
          Math.max(0, Number(body?.discount_amount) || 0),
          body?.note ? String(body.note).trim() : null,
          now,
          idParam
        )
        .run();
      const updated = await db
        .prepare('SELECT * FROM pos_held_carts WHERE id = ?')
        .bind(idParam)
        .first<PosHeldCart>();
      return jsonResponse({ held_cart: updated ? { ...updated, items } : null });
    }

    const ins = await db
      .prepare(
        `INSERT INTO pos_held_carts
         (cart_label, cashier_email, customer_id, customer_name, customer_phone, items_json, discount_amount, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        label,
        currentAdmin.email,
        body?.customer_id ? Number(body.customer_id) : null,
        body?.customer_name ? String(body.customer_name).trim() : null,
        body?.customer_phone ? String(body.customer_phone).trim() : null,
        JSON.stringify(items),
        Math.max(0, Number(body?.discount_amount) || 0),
        body?.note ? String(body.note).trim() : null,
        now,
        now
      )
      .run();

    const created = await db
      .prepare('SELECT * FROM pos_held_carts WHERE id = ?')
      .bind(ins.meta.last_row_id)
      .first<PosHeldCart>();
    return jsonResponse({ held_cart: created ? { ...created, items } : null }, 201);
  }

  const heldDeleteMatch = pathname.match(/^\/api\/admin\/pos\/held-carts\/(\d+)$/);
  if (heldDeleteMatch && method === 'DELETE') {
    if (!canAccessAdminModule(currentAdmin.role, 'pos')) {
      return jsonResponse({ error: 'Không có quyền truy cập POS.' }, 403);
    }
    await db.prepare('DELETE FROM pos_held_carts WHERE id = ?').bind(Number(heldDeleteMatch[1])).run();
    return jsonResponse({ ok: true });
  }

  // --- POS Checkout (Atomic FEFO + Order + Debt + Optional Shipment) ---
  if (pathname === '/api/admin/pos/checkout' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'pos')) {
      return jsonResponse({ error: 'Bạn không có quyền thanh toán POS.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const warehouseId = Number(body?.warehouse_id || 1);
    const rawItems = Array.isArray(body?.items) ? (body.items as PosCartItemPayload[]) : [];
    if (rawItems.length === 0) {
      return jsonResponse({ error: 'Giỏ hàng POS trống.' }, 400);
    }

    const { batches, variantMeta } = await loadEnrichedBatches();
    const planned: Array<{
      item: PosCartItemPayload;
      product: Product;
      variant: Product['variants'][number];
      allocations: Array<{ batch_id: number; batch_code: string; expiry_date: string | null; quantity: number; unit_cost: number }>;
    }> = [];

    for (const raw of rawItems) {
      const qty = Math.floor(Number(raw.quantity) || 0);
      if (qty <= 0) return jsonResponse({ error: 'Số lượng sản phẩm phải > 0.' }, 400);
      const meta = variantMeta.get(Number(raw.variant_id));
      if (!meta) return jsonResponse({ error: `Không tìm thấy biến thể #${raw.variant_id}.` }, 404);
      const vBatches = batches.filter(
        (b) => b.warehouse_id === warehouseId && b.variant_id === meta.variant.id
      );
      const alloc = allocateFefoBatches(vBatches, qty, raw.batch_id);
      if (!alloc.ok) {
        return jsonResponse(
          { error: `Không thể xuất "${meta.product.title}" (${meta.variant.sku}): ${alloc.error}` },
          400
        );
      }
      planned.push({
        item: { ...raw, quantity: qty },
        product: meta.product,
        variant: meta.variant,
        allocations: alloc.allocations,
      });
    }

    const subtotal = planned.reduce((sum, entry) => {
      const price = Math.max(0, Number(entry.item.unit_price ?? entry.variant.price));
      const disc = Math.max(0, Number(entry.item.discount_amount) || 0);
      return sum + Math.max(0, price * entry.item.quantity - disc);
    }, 0);
    const orderDiscount = Math.max(0, Number(body?.discount_amount) || 0);
    const shippingFee = Math.max(0, Number(body?.shipping_fee) || 0);
    const totalPrice = Math.max(0, subtotal - orderDiscount + shippingFee);

    const paymentMethodRaw = String(body?.payment_method || 'CASH').toUpperCase();
    const allowedPayments: PaymentMethod[] = [
      'CASH',
      'BANK_TRANSFER_VIETQR',
      'DEBT',
      'SPLIT',
      'COD',
      'MOMO',
      'VNPAY',
    ];
    const paymentMethod: PaymentMethod = allowedPayments.includes(paymentMethodRaw as PaymentMethod)
      ? (paymentMethodRaw as PaymentMethod)
      : 'CASH';

    const paidInput = body?.paid_amount !== undefined ? Math.max(0, Number(body.paid_amount) || 0) : null;
    let paidAmount = totalPrice;
    if (paymentMethod === 'DEBT' || paymentMethod === 'COD') paidAmount = 0;
    else if (paidInput !== null) paidAmount = Math.min(totalPrice, paidInput);
    const debtAmount = paymentMethod === 'COD' ? 0 : Math.max(0, totalPrice - paidAmount);

    // Resolve or create customer
    let customer: Customer | null = null;
    if (body?.customer_id) {
      customer = await db
        .prepare('SELECT * FROM customers WHERE id = ?')
        .bind(Number(body.customer_id))
        .first<Customer>();
    }
    const phoneIn = String(body?.customer_phone || '').trim();
    const nameIn = String(body?.customer_name || '').trim();
    if (!customer && phoneIn) {
      const norm = normalizeVnPhone(phoneIn);
      const allC = await db.prepare('SELECT * FROM customers').all<Customer>();
      customer = allC.results.find((c) => normalizeVnPhone(c.phone) === norm) || null;
    }
    const nowIso = new Date().toISOString();
    if (!customer && (phoneIn || nameIn)) {
      const insC = await db
        .prepare(
          `INSERT INTO customers (email, phone, full_name, accepts_marketing, orders_count, total_spent, debt_balance, customer_group, created_at)
           VALUES (?, ?, ?, 0, 0, 0, 0, 'retail', ?)`
        )
        .bind(String(body?.customer_email || '').trim(), phoneIn, nameIn || 'Khách lẻ tại quầy', nowIso)
        .run();
      customer = await db
        .prepare('SELECT * FROM customers WHERE id = ?')
        .bind(insC.meta.last_row_id)
        .first<Customer>();
    }

    if (debtAmount > 0 && !customer) {
      return jsonResponse(
        { error: 'Vui lòng chọn hoặc nhập thông tin khách hàng khi ghi công nợ.' },
        400
      );
    }

    const orderCode = generateDocCode('POS');
    const createShipment = body?.create_shipment as
      | { carrier?: ShipmentCarrierCode; weight_grams?: number; cod_amount?: number; service_name?: string }
      | undefined;
    const financialStatus =
      paidAmount >= totalPrice ? 'paid' : paidAmount > 0 ? 'partial' : 'pending';
    const fulfillmentStatus = createShipment ? 'packing' : 'delivered';

    // Deduct FEFO batches
    const docCode = generateDocCode('PX-POS');
    const docIns = await db
      .prepare(
        `INSERT INTO stock_documents
         (doc_code, doc_type, status, source_warehouse_id, reference_order_code, total_qty, total_value, note, created_by, approved_by, approved_at, created_at)
         VALUES (?, 'sale_out', 'approved', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        docCode,
        warehouseId,
        orderCode,
        planned.reduce((s, p) => s + p.item.quantity, 0),
        0,
        `Xuất bán POS ${orderCode}`,
        currentAdmin.email,
        currentAdmin.email,
        nowIso,
        nowIso
      )
      .run();
    const docId = Number(docIns.meta.last_row_id || 0);
    let docTotalVal = 0;

    for (const plan of planned) {
      const qtyBefore = plan.variant.inventory_quantity;
      for (const chunk of plan.allocations) {
        await db
          .prepare(
            `UPDATE inventory_batches
             SET on_hand_qty = MAX(0, on_hand_qty - ?), updated_at = ?
             WHERE id = ?`
          )
          .bind(chunk.quantity, nowIso, chunk.batch_id)
          .run();
        const lineTotal = chunk.quantity * chunk.unit_cost;
        docTotalVal += lineTotal;
        await db
          .prepare(
            `INSERT INTO stock_document_items
             (document_id, variant_id, batch_id, batch_code, expiry_date, quantity, unit_cost, line_total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            docId,
            plan.variant.id,
            chunk.batch_id,
            chunk.batch_code,
            chunk.expiry_date,
            chunk.quantity,
            chunk.unit_cost,
            lineTotal
          )
          .run();
      }
      const qtyAfter = await syncVariantQtyD1(db, plan.variant.id);
      try {
        await db
          .prepare(
            `INSERT INTO inventory_logs
             (variant_id, delta_quantity, quantity_before, quantity_after, reason, reference_order_code, note, admin_email, created_at)
             VALUES (?, ?, ?, ?, 'ORDER_DEDUCT', ?, ?, ?, ?)`
          )
          .bind(
            plan.variant.id,
            -plan.item.quantity,
            qtyBefore,
            qtyAfter,
            orderCode,
            `POS ${orderCode}`,
            currentAdmin.email,
            nowIso
          )
          .run();
      } catch {
        // ignore
      }
    }
    await db
      .prepare('UPDATE stock_documents SET total_value = ? WHERE id = ?')
      .bind(docTotalVal, docId)
      .run();

    // Insert Order
    const shippingAddrJson = JSON.stringify({
      recipient_name: customer?.full_name || nameIn || 'Khách lẻ tại quầy',
      phone: customer?.phone || phoneIn || '',
      street_address: createShipment
        ? String(body?.shipping_address || 'Giao theo địa chỉ khách hàng')
        : 'Mua trực tiếp tại Cửa hàng Phúc Thọ',
    });

    const carrierOrder = createShipment?.carrier
      ? mapCarrierCodeToOrderCarrier(createShipment.carrier)
      : null;

    const orderIns = await db
      .prepare(
        `INSERT INTO orders
         (order_code, customer_id, customer_name, customer_phone, customer_email, shipping_address_json,
          subtotal_price, discount_amount, shipping_fee, total_price, payment_method, financial_status,
          fulfillment_status, shipping_carrier, customer_note, admin_note, channel, warehouse_id,
          paid_amount, debt_amount, sync_source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pos', ?, ?, ?, 'system', ?)`
      )
      .bind(
        orderCode,
        customer?.id ?? null,
        customer?.full_name || nameIn || 'Khách lẻ tại quầy',
        customer?.phone || phoneIn || '',
        customer?.email || '',
        shippingAddrJson,
        subtotal,
        orderDiscount,
        shippingFee,
        totalPrice,
        paymentMethod,
        financialStatus,
        fulfillmentStatus,
        carrierOrder,
        body?.note ? String(body.note).trim() : null,
        `POS • Thu ngân: ${currentAdmin.full_name || currentAdmin.email}`,
        warehouseId,
        paidAmount,
        debtAmount,
        nowIso
      )
      .run();
    const orderId = Number(orderIns.meta.last_row_id || 0);

    for (const plan of planned) {
      await db
        .prepare(
          `INSERT INTO order_items
           (order_id, product_id, variant_id, title_snapshot, variant_title_snapshot, sku_snapshot, unit_price, quantity, is_gift)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
        )
        .bind(
          orderId,
          plan.product.id,
          plan.variant.id,
          plan.product.title,
          plan.variant.title,
          plan.variant.sku,
          Math.max(0, Number(plan.item.unit_price ?? plan.variant.price)),
          plan.item.quantity
        )
        .run();
    }

    // Customer debt ledger
    if (customer) {
      const beforeDebt = Number(customer.debt_balance) || 0;
      const afterDebt = beforeDebt + debtAmount;
      await db
        .prepare(
          `UPDATE customers
           SET orders_count = COALESCE(orders_count, 0) + 1,
               total_spent = COALESCE(total_spent, 0) + ?,
               debt_balance = ?
           WHERE id = ?`
        )
        .bind(totalPrice, afterDebt, customer.id)
        .run();
      if (debtAmount > 0) {
        await db
          .prepare(
            `INSERT INTO customer_debt_ledger
             (customer_id, entry_type, amount, balance_before, balance_after, reference_code, payment_method, note, created_by, created_at)
             VALUES (?, 'order_debt', ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            customer.id,
            debtAmount,
            beforeDebt,
            afterDebt,
            orderCode,
            paymentMethod,
            `Công nợ đơn POS ${orderCode}`,
            currentAdmin.email,
            nowIso
          )
          .run();
      }
    }

    // Optional Shipment
    let shipment: Shipment | null = null;
    if (createShipment && VALID_CARRIERS.includes(createShipment.carrier || 'ghn')) {
      const carrier = createShipment.carrier || 'ghn';
      const trackingCode = generateTrackingCode(carrier);
      const sIns = await db
        .prepare(
          `INSERT INTO shipments
           (order_id, order_code, carrier, tracking_code, service_name, weight_grams, cod_amount, shipping_fee, status, restocked_on_return, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'created', 0, ?, ?, ?)`
        )
        .bind(
          orderId,
          orderCode,
          carrier,
          trackingCode,
          createShipment.service_name || 'Chuẩn',
          Math.max(100, Number(createShipment.weight_grams) || 500),
          createShipment.cod_amount !== undefined
            ? Math.max(0, Number(createShipment.cod_amount) || 0)
            : paymentMethod === 'COD'
              ? totalPrice
              : 0,
          shippingFee,
          currentAdmin.email,
          nowIso,
          nowIso
        )
        .run();
      await db
        .prepare('UPDATE orders SET tracking_code = ? WHERE id = ?')
        .bind(trackingCode, orderId)
        .run();
      shipment = await db
        .prepare('SELECT * FROM shipments WHERE id = ?')
        .bind(sIns.meta.last_row_id)
        .first<Shipment>();
    }

    if (body?.held_cart_id) {
      await db
        .prepare('DELETE FROM pos_held_carts WHERE id = ?')
        .bind(Number(body.held_cart_id))
        .run();
    }

    const kvCfg = await loadKvConfigD1(env);
    if (kvCfg.is_enabled === 1 && (kvCfg.sync_orders === 1 || kvCfg.sync_invoices === 1)) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO kv_sync_jobs
           (idempotency_key, direction, entity_type, entity_id, action, payload_json, status, retry_count, max_retries, created_at, updated_at)
           VALUES (?, 'push', ?, ?, 'create', ?, 'pending', 0, ?, ?, ?)`
        )
        .bind(
          buildKiotVietIdempotencyKey('push', kvCfg.sync_invoices ? 'invoice' : 'order', orderCode, 'create', nowIso),
          kvCfg.sync_invoices ? 'invoice' : 'order',
          orderCode,
          JSON.stringify({ order_code: orderCode, total_price: totalPrice, paid_amount: paidAmount, debt_amount: debtAmount }),
          KIOTVIET_MAX_RETRIES,
          nowIso,
          nowIso
        )
        .run();
    }

    const settings = await deps.loadStoreSettings();
    const vietqrInfo =
      paymentMethod === 'BANK_TRANSFER_VIETQR' || paymentMethod === 'SPLIT'
        ? buildVietQrInfo({
            orderCode,
            customerPhone: customer?.phone || phoneIn || '',
            amount: paidAmount > 0 ? paidAmount : totalPrice,
            bankConfig: settings.bank_config,
            qrSvgDataUri: '',
          })
        : undefined;

    await deps.recordAudit(
      currentAdmin,
      'POS_CHECKOUT',
      'order',
      orderCode,
      `POS ${orderCode} • ${totalPrice.toLocaleString('vi-VN')}đ`
    );

    return jsonResponse(
      {
        order: {
          id: orderId,
          order_code: orderCode,
          customer_id: customer?.id ?? null,
          customer_name: customer?.full_name || nameIn || 'Khách lẻ tại quầy',
          customer_phone: customer?.phone || phoneIn || '',
          customer_email: customer?.email || '',
          shipping_address_json: shippingAddrJson,
          subtotal_price: subtotal,
          discount_amount: orderDiscount,
          shipping_fee: shippingFee,
          total_price: totalPrice,
          payment_method: paymentMethod,
          financial_status: financialStatus,
          fulfillment_status: fulfillmentStatus,
          shipping_carrier: carrierOrder,
          tracking_code: shipment?.tracking_code || null,
          channel: 'pos',
          paid_amount: paidAmount,
          debt_amount: debtAmount,
          created_at: nowIso,
          vietqr_info: vietqrInfo,
          items: planned.map((p, idx) => ({
            id: idx + 1,
            order_id: orderId,
            product_id: p.product.id,
            variant_id: p.variant.id,
            title_snapshot: p.product.title,
            variant_title_snapshot: p.variant.title,
            sku_snapshot: p.variant.sku,
            unit_price: Math.max(0, Number(p.item.unit_price ?? p.variant.price)),
            quantity: p.item.quantity,
            is_gift: 0,
          })),
        },
        shipment,
        customer,
      },
      201
    );
  }

  // --- Customer Debt Ledger & Payment ---
  const debtLedgerMatch = pathname.match(/^\/api\/admin\/customers\/(\d+)\/debt-ledger$/);
  if (debtLedgerMatch && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'crm')) {
      return jsonResponse({ error: 'Không có quyền xem công nợ khách hàng.' }, 403);
    }
    const customerId = Number(debtLedgerMatch[1]);
    const customer = await db.prepare('SELECT * FROM customers WHERE id = ?').bind(customerId).first<Customer>();
    if (!customer) return jsonResponse({ error: 'Không tìm thấy khách hàng.' }, 404);
    const entries = await db
      .prepare('SELECT * FROM customer_debt_ledger WHERE customer_id = ? ORDER BY id DESC')
      .bind(customerId)
      .all<CustomerDebtEntry>();
    return jsonResponse({ customer, entries: entries.results });
  }

  const debtPayMatch = pathname.match(/^\/api\/admin\/customers\/(\d+)\/debt-payment$/);
  if (debtPayMatch && method === 'POST') {
    if (
      !canAccessAdminModule(currentAdmin.role, 'crm') &&
      !canAccessAdminModule(currentAdmin.role, 'pos')
    ) {
      return jsonResponse({ error: 'Không có quyền thu công nợ.' }, 403);
    }
    const customerId = Number(debtPayMatch[1]);
    const customer = await db.prepare('SELECT * FROM customers WHERE id = ?').bind(customerId).first<Customer>();
    if (!customer) return jsonResponse({ error: 'Không tìm thấy khách hàng.' }, 404);
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const amount = Math.round(Number(body?.amount) || 0);
    if (amount <= 0) return jsonResponse({ error: 'Số tiền thu công nợ phải > 0.' }, 400);

    const before = Number(customer.debt_balance) || 0;
    const after = Math.max(0, before - amount);
    const nowIso = new Date().toISOString();
    const refCode = generateDocCode('PT-CN');

    await db.prepare('UPDATE customers SET debt_balance = ? WHERE id = ?').bind(after, customerId).run();
    const ins = await db
      .prepare(
        `INSERT INTO customer_debt_ledger
         (customer_id, entry_type, amount, balance_before, balance_after, reference_code, payment_method, note, created_by, created_at)
         VALUES (?, 'payment_in', ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        customerId,
        amount,
        before,
        after,
        refCode,
        String(body?.payment_method || 'CASH').toUpperCase(),
        String(body?.note || 'Thu công nợ khách hàng').trim(),
        currentAdmin.email,
        nowIso
      )
      .run();

    const entry = await db
      .prepare('SELECT * FROM customer_debt_ledger WHERE id = ?')
      .bind(ins.meta.last_row_id)
      .first<CustomerDebtEntry>();
    const updatedCustomer = { ...customer, debt_balance: after };
    await deps.recordAudit(currentAdmin, 'DEBT_PAYMENT', 'customer', customerId, `Thu công nợ ${amount.toLocaleString('vi-VN')}đ`);
    return jsonResponse({ customer: updatedCustomer, entry }, 201);
  }

  // --- WMS FEFO Batches ---
  if (pathname === '/api/admin/wms/batches' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'inventory')) {
      return jsonResponse({ error: 'Không có quyền truy cập kho.' }, 403);
    }
    const { warehouses, batches } = await loadEnrichedBatches();
    const warehouseId = url.searchParams.get('warehouse_id') ? Number(url.searchParams.get('warehouse_id')) : null;
    const variantId = url.searchParams.get('variant_id') ? Number(url.searchParams.get('variant_id')) : null;
    const expiringDays = url.searchParams.get('expiring_days') ? Number(url.searchParams.get('expiring_days')) : null;
    const statusFilter = (url.searchParams.get('status') || '').trim();
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();

    let list = batches;
    if (warehouseId) list = list.filter((b) => b.warehouse_id === warehouseId);
    if (variantId) list = list.filter((b) => b.variant_id === variantId);
    if (statusFilter && statusFilter !== 'all') list = list.filter((b) => b.status === statusFilter);
    if (expiringDays !== null && Number.isFinite(expiringDays)) {
      list = list.filter((b) => b.days_to_expiry !== null && b.days_to_expiry !== undefined && b.days_to_expiry <= expiringDays);
    }
    if (q) {
      list = list.filter(
        (b) =>
          (b.sku || '').toLowerCase().includes(q) ||
          (b.product_title || '').toLowerCase().includes(q) ||
          b.batch_code.toLowerCase().includes(q)
      );
    }

    return jsonResponse({
      warehouses,
      batches: list,
      summary: {
        total_batches: list.length,
        total_on_hand: list.reduce((s, b) => s + b.on_hand_qty, 0),
        total_reserved: list.reduce((s, b) => s + b.reserved_qty, 0),
        total_available: list.reduce((s, b) => s + (b.available_qty || 0), 0),
        expiring_30d_count: list.filter((b) => b.days_to_expiry !== null && b.days_to_expiry !== undefined && b.days_to_expiry >= 0 && b.days_to_expiry <= 30 && b.on_hand_qty > 0).length,
        expired_count: list.filter((b) => b.days_to_expiry !== null && b.days_to_expiry !== undefined && b.days_to_expiry < 0 && b.on_hand_qty > 0).length,
      },
    });
  }

  const approveDocD1 = async (docId: number): Promise<Response> => {
    const doc = await db.prepare('SELECT * FROM stock_documents WHERE id = ?').bind(docId).first<StockDocument>();
    if (!doc) return jsonResponse({ error: 'Không tìm thấy phiếu kho.' }, 404);
    if (doc.status !== 'draft') {
      return jsonResponse({ error: 'Chỉ có thể duyệt phiếu ở trạng thái nháp.' }, 400);
    }
    const itemsRes = await db
      .prepare('SELECT * FROM stock_document_items WHERE document_id = ?')
      .bind(docId)
      .all<StockDocumentItem>();
    const items = itemsRes.results;
    const { batches, variantMeta } = await loadEnrichedBatches();
    const nowIso = new Date().toISOString();
    const targetWh = doc.target_warehouse_id || 1;
    const sourceWh = doc.source_warehouse_id || 1;

    for (const item of items) {
      const meta = variantMeta.get(item.variant_id);
      if (!meta) return jsonResponse({ error: `Không tìm thấy biến thể #${item.variant_id}.` }, 400);
      const qtyBefore = meta.variant.inventory_quantity;

      if (doc.doc_type === 'purchase_in' || doc.doc_type === 'return_in') {
        const qtyIn = Math.max(1, Math.floor(item.quantity));
        const unitCost = Math.max(0, Number(item.unit_cost) || 0);
        const batchCode = (item.batch_code || '').trim() || `LOT-${nowIso.slice(0, 10).replace(/-/g, '')}-${item.variant_id}`;
        const newWeighted = calculateWeightedAverageCost(
          qtyBefore,
          Number(meta.variant.cost_price) || unitCost,
          qtyIn,
          unitCost
        );
        try {
          await db
            .prepare('UPDATE product_variants SET cost_price = ? WHERE id = ?')
            .bind(newWeighted, item.variant_id)
            .run();
        } catch {
          // ignore if column missing
        }

        const existingBatch = await db
          .prepare(
            `SELECT * FROM inventory_batches WHERE warehouse_id = ? AND variant_id = ? AND LOWER(batch_code) = LOWER(?)`
          )
          .bind(targetWh, item.variant_id, batchCode)
          .first<InventoryBatch>();

        if (existingBatch) {
          const batchWeighted = calculateWeightedAverageCost(
            existingBatch.on_hand_qty,
            existingBatch.unit_cost,
            qtyIn,
            unitCost
          );
          await db
            .prepare(
              `UPDATE inventory_batches SET on_hand_qty = on_hand_qty + ?, unit_cost = ?, expiry_date = COALESCE(?, expiry_date), status = 'active', updated_at = ? WHERE id = ?`
            )
            .bind(qtyIn, batchWeighted, item.expiry_date || null, nowIso, existingBatch.id)
            .run();
        } else {
          await db
            .prepare(
              `INSERT INTO inventory_batches (warehouse_id, variant_id, batch_code, manufacture_date, expiry_date, unit_cost, on_hand_qty, reserved_qty, status, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?)`
            )
            .bind(targetWh, item.variant_id, batchCode, nowIso.slice(0, 10), item.expiry_date || null, unitCost, qtyIn, nowIso, nowIso)
            .run();
        }
        await syncVariantQtyD1(db, item.variant_id);
      } else if (doc.doc_type === 'damage_out' || doc.doc_type === 'sale_out') {
        const vBatches = batches.filter((b) => b.warehouse_id === sourceWh && b.variant_id === item.variant_id);
        const alloc = allocateFefoBatches(vBatches, item.quantity, item.batch_id);
        if (!alloc.ok) return jsonResponse({ error: `SKU ${meta.variant.sku}: ${alloc.error}` }, 400);
        for (const chunk of alloc.allocations) {
          await db
            .prepare('UPDATE inventory_batches SET on_hand_qty = MAX(0, on_hand_qty - ?), updated_at = ? WHERE id = ?')
            .bind(chunk.quantity, nowIso, chunk.batch_id)
            .run();
        }
        await syncVariantQtyD1(db, item.variant_id);
      } else if (doc.doc_type === 'stocktake') {
        const counted = Math.max(0, Math.floor(item.quantity));
        const targetBatch =
          (item.batch_id ? batches.find((b) => b.id === item.batch_id) : null) ||
          batches.find((b) => b.warehouse_id === targetWh && b.variant_id === item.variant_id);
        if (targetBatch) {
          await db
            .prepare('UPDATE inventory_batches SET on_hand_qty = ?, updated_at = ? WHERE id = ?')
            .bind(counted, nowIso, targetBatch.id)
            .run();
        }
        await syncVariantQtyD1(db, item.variant_id);
      }
    }

    await db
      .prepare(`UPDATE stock_documents SET status = 'approved', approved_by = ?, approved_at = ? WHERE id = ?`)
      .bind(currentAdmin.email, nowIso, docId)
      .run();

    await deps.recordAudit(currentAdmin, 'WMS_DOC_APPROVE', 'stock_document', doc.doc_code, `Duyệt phiếu kho ${doc.doc_code}`);
    return jsonResponse({ document: { ...doc, status: 'approved', approved_by: currentAdmin.email, approved_at: nowIso, items } });
  };

  // --- WMS Stock Documents ---
  if (pathname === '/api/admin/wms/documents' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'inventory')) {
      return jsonResponse({ error: 'Không có quyền truy cập kho.' }, 403);
    }
    const [docsRes, itemsRes, whRes] = await Promise.all([
      db.prepare('SELECT * FROM stock_documents ORDER BY id DESC LIMIT 100').all<StockDocument>(),
      db.prepare('SELECT * FROM stock_document_items ORDER BY id ASC').all<StockDocumentItem>(),
      db.prepare('SELECT * FROM warehouses ORDER BY id ASC').all<Warehouse>(),
    ]);
    const itemsByDoc = new Map<number, StockDocumentItem[]>();
    for (const it of itemsRes.results) {
      const list = itemsByDoc.get(it.document_id || 0) || [];
      list.push(it);
      itemsByDoc.set(it.document_id || 0, list);
    }
    return jsonResponse({
      warehouses: whRes.results,
      documents: docsRes.results.map((d) => ({ ...d, items: itemsByDoc.get(d.id) || [] })),
    });
  }

  if (pathname === '/api/admin/wms/documents' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'inventory')) {
      return jsonResponse({ error: 'Không có quyền tạo phiếu kho.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const docType = String(body?.doc_type || 'purchase_in') as StockDocumentType;
    if (!VALID_DOC_TYPES.includes(docType)) return jsonResponse({ error: 'Loại phiếu kho không hợp lệ.' }, 400);
    const rawItems = Array.isArray(body?.items) ? (body.items as StockDocumentItem[]) : [];
    if (rawItems.length === 0) return jsonResponse({ error: 'Phiếu kho cần ít nhất 1 sản phẩm.' }, 400);

    const nowIso = new Date().toISOString();
    const docCode = generateDocCode(docType === 'purchase_in' ? 'GRN' : 'WMS');
    const totalQty = rawItems.reduce((s, i) => s + Math.max(0, Math.floor(Number(i.quantity) || 0)), 0);
    const totalVal = rawItems.reduce(
      (s, i) => s + Math.max(0, Math.floor(Number(i.quantity) || 0)) * Math.max(0, Number(i.unit_cost) || 0),
      0
    );

    const ins = await db
      .prepare(
        `INSERT INTO stock_documents
         (doc_code, doc_type, status, source_warehouse_id, target_warehouse_id, supplier_name, reference_order_code, total_qty, total_value, note, created_by, created_at)
         VALUES (?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        docCode,
        docType,
        Number(body?.source_warehouse_id || 1),
        Number(body?.target_warehouse_id || 1),
        body?.supplier_name ? String(body.supplier_name).trim() : null,
        body?.reference_order_code ? String(body.reference_order_code).trim() : null,
        totalQty,
        totalVal,
        body?.note ? String(body.note).trim() : null,
        currentAdmin.email,
        nowIso
      )
      .run();
    const docId = Number(ins.meta.last_row_id || 0);

    for (const it of rawItems) {
      const qty = Math.max(0, Math.floor(Number(it.quantity) || 0));
      const cost = Math.max(0, Number(it.unit_cost) || 0);
      await db
        .prepare(
          `INSERT INTO stock_document_items (document_id, variant_id, batch_id, batch_code, expiry_date, quantity, unit_cost, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(docId, Number(it.variant_id), it.batch_id || null, it.batch_code || null, it.expiry_date || null, qty, cost, qty * cost)
        .run();
    }

    if (body?.auto_approve === true && canApproveStockDocs) {
      return approveDocD1(docId);
    }

    const created = await db.prepare('SELECT * FROM stock_documents WHERE id = ?').bind(docId).first<StockDocument>();
    return jsonResponse({ document: { ...created, items: rawItems } }, 201);
  }

  const docApproveMatch = pathname.match(/^\/api\/admin\/wms\/documents\/(\d+)\/approve$/);
  if (docApproveMatch && method === 'POST') {
    if (!canApproveStockDocs) {
      return jsonResponse({ error: 'Chỉ Quản lý hoặc Admin mới có quyền duyệt phiếu kho.' }, 403);
    }
    return approveDocD1(Number(docApproveMatch[1]));
  }

  // --- WMS Import Preview & Commit ---
  if (pathname === '/api/admin/wms/import/preview' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'inventory')) {
      return jsonResponse({ error: 'Không có quyền import kho.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    let rawRows: Array<Record<string, unknown>> = [];
    if (typeof body?.csv_text === 'string' && body.csv_text.trim()) {
      rawRows = parseCsvText(body.csv_text);
    } else if (Array.isArray(body?.rows)) {
      rawRows = body.rows as Array<Record<string, unknown>>;
    }
    if (rawRows.length === 0) return jsonResponse({ error: 'Không có dòng dữ liệu để kiểm tra.' }, 400);

    const { products, warehouses } = await loadEnrichedBatches();
    const variantBySku = new Map<string, VariantLookupMeta>();
    for (const p of products) {
      for (const v of p.variants) {
        if (v.sku) {
          variantBySku.set(v.sku.toUpperCase(), {
            variant_id: v.id,
            product_id: p.id,
            product_title: p.title,
            variant_title: v.title,
            sku: v.sku,
            cost_price: Number(v.cost_price) || Math.round(v.price * 0.65),
          });
        }
      }
    }
    const whByCode = new Map(warehouses.map((w) => [w.code.toUpperCase(), w]));
    return jsonResponse(validateWmsImportRows(rawRows, variantBySku, whByCode));
  }

  if (pathname === '/api/admin/wms/import/commit' && method === 'POST') {
    if (!canApproveStockDocs) {
      return jsonResponse({ error: 'Chỉ Quản lý hoặc Admin mới được xác nhận Import kho.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const rawRows = Array.isArray(body?.rows) ? (body.rows as Array<Record<string, unknown>>) : [];
    const { products, warehouses } = await loadEnrichedBatches();
    const variantBySku = new Map<string, VariantLookupMeta>();
    for (const p of products) {
      for (const v of p.variants) {
        if (v.sku) {
          variantBySku.set(v.sku.toUpperCase(), {
            variant_id: v.id,
            product_id: p.id,
            product_title: p.title,
            variant_title: v.title,
            sku: v.sku,
            cost_price: Number(v.cost_price) || Math.round(v.price * 0.65),
          });
        }
      }
    }
    const whByCode = new Map(warehouses.map((w) => [w.code.toUpperCase(), w]));
    const validated = validateWmsImportRows(rawRows, variantBySku, whByCode);
    if (validated.valid_rows.length === 0) {
      return jsonResponse({ error: 'Không có dòng hợp lệ để nhập kho.', error_rows: validated.error_rows }, 400);
    }

    const nowIso = new Date().toISOString();
    const docCode = generateDocCode('GRN-IMP');
    const ins = await db
      .prepare(
        `INSERT INTO stock_documents (doc_code, doc_type, status, source_warehouse_id, target_warehouse_id, supplier_name, total_qty, total_value, note, created_by, created_at)
         VALUES (?, 'purchase_in', 'draft', 1, 1, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        docCode,
        String(body?.supplier_name || 'Import CSV/JSON').trim(),
        validated.valid_rows.reduce((s, r) => s + r.quantity, 0),
        validated.valid_rows.reduce((s, r) => s + r.quantity * r.unit_cost, 0),
        String(body?.note || `Import ${validated.valid_rows.length} dòng`).trim(),
        currentAdmin.email,
        nowIso
      )
      .run();
    const docId = Number(ins.meta.last_row_id || 0);
    for (const r of validated.valid_rows) {
      await db
        .prepare(
          `INSERT INTO stock_document_items (document_id, variant_id, batch_code, expiry_date, quantity, unit_cost, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(docId, r.variant_id, r.batch_code, r.expiry_date || null, r.quantity, r.unit_cost, r.quantity * r.unit_cost)
        .run();
    }
    const approveRes = await approveDocD1(docId);
    const approveData = (await approveRes.json()) as Record<string, unknown>;
    return jsonResponse(
      {
        ...approveData,
        imported_count: validated.valid_rows.length,
        skipped_error_count: validated.error_rows.length,
      },
      approveRes.status === 200 ? 201 : approveRes.status
    );
  }

  // --- WMS Export ---
  if (pathname === '/api/admin/wms/export' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'inventory')) {
      return jsonResponse({ error: 'Không có quyền xuất dữ liệu kho.' }, 403);
    }
    const exportType = (url.searchParams.get('type') || 'batches').toLowerCase();
    const format = (url.searchParams.get('format') || 'csv').toLowerCase();
    const filename = `phuctho-${exportType}-${new Date().toISOString().slice(0, 10)}.csv`;
    let headers: string[] = [];
    let rows: Array<Array<unknown>> = [];

    if (exportType === 'cod') {
      const codRes = await db.prepare('SELECT * FROM cod_reconciliation_items ORDER BY id DESC').all<CodReconciliationItem>();
      headers = ['batch_code', 'order_code', 'tracking_code', 'carrier', 'expected_cod', 'received_cod', 'carrier_fee', 'discrepancy_amount', 'status'];
      rows = codRes.results.map((c) => [c.batch_code, c.order_code, c.tracking_code, c.carrier, c.expected_cod, c.received_cod, c.carrier_fee, c.discrepancy_amount, c.status]);
    } else if (exportType === 'documents') {
      const docsRes = await db.prepare('SELECT * FROM stock_documents ORDER BY id DESC').all<StockDocument>();
      headers = ['doc_code', 'doc_type', 'status', 'supplier_name', 'total_qty', 'total_value', 'approved_by', 'created_at'];
      rows = docsRes.results.map((d) => [d.doc_code, d.doc_type, d.status, d.supplier_name || '', d.total_qty, d.total_value, d.approved_by || '', d.created_at]);
    } else {
      const { batches, warehouses } = await loadEnrichedBatches();
      const whMap = new Map(warehouses.map((w) => [w.id, w.code]));
      headers = ['warehouse_code', 'sku', 'product_title', 'batch_code', 'expiry_date', 'on_hand_qty', 'reserved_qty', 'available_qty', 'unit_cost', 'status'];
      rows = batches.map((b) => [whMap.get(b.warehouse_id) || 'WH-MAIN', b.sku || '', b.product_title || '', b.batch_code, b.expiry_date || '', b.on_hand_qty, b.reserved_qty, b.available_qty ?? 0, b.unit_cost, b.status]);
    }

    if (format === 'json') return jsonResponse({ headers, rows, filename });
    return new Response(buildCsvContent(headers, rows), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  }

  // --- Shipments ---
  if (pathname === '/api/admin/shipments' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'orders')) {
      return jsonResponse({ error: 'Không có quyền xem vận đơn.' }, 403);
    }
    const res = await db.prepare('SELECT * FROM shipments ORDER BY id DESC LIMIT 200').all<Shipment>();
    return jsonResponse({ shipments: res.results });
  }

  if (pathname === '/api/admin/shipments' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'orders')) {
      return jsonResponse({ error: 'Không có quyền tạo vận đơn.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const orderId = Number(body?.order_id);
    const order = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first<Order>();
    if (!order) return jsonResponse({ error: 'Không tìm thấy đơn hàng.' }, 404);
    const carrier = String(body?.carrier || 'ghn').toLowerCase() as ShipmentCarrierCode;
    if (!VALID_CARRIERS.includes(carrier)) return jsonResponse({ error: 'Đơn vị vận chuyển không hợp lệ.' }, 400);

    const trackingCode = String(body?.tracking_code || '').trim() || generateTrackingCode(carrier);
    const nowIso = new Date().toISOString();
    const ins = await db
      .prepare(
        `INSERT INTO shipments
         (order_id, order_code, carrier, tracking_code, service_name, weight_grams, cod_amount, shipping_fee, status, restocked_on_return, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'created', 0, ?, ?, ?)`
      )
      .bind(
        order.id,
        order.order_code,
        carrier,
        trackingCode,
        String(body?.service_name || 'Giao hàng tiêu chuẩn').trim(),
        Math.max(100, Number(body?.weight_grams) || 500),
        body?.cod_amount !== undefined
          ? Math.max(0, Number(body.cod_amount) || 0)
          : order.payment_method === 'COD'
            ? order.total_price
            : 0,
        body?.shipping_fee !== undefined ? Math.max(0, Number(body.shipping_fee) || 0) : order.shipping_fee,
        currentAdmin.email,
        nowIso,
        nowIso
      )
      .run();

    await db
      .prepare(
        `UPDATE orders SET shipping_carrier = ?, tracking_code = ?, fulfillment_status = CASE WHEN fulfillment_status = 'unfulfilled' THEN 'packing' ELSE fulfillment_status END WHERE id = ?`
      )
      .bind(mapCarrierCodeToOrderCarrier(carrier), trackingCode, order.id)
      .run();

    const shipment = await db.prepare('SELECT * FROM shipments WHERE id = ?').bind(ins.meta.last_row_id).first<Shipment>();
    await deps.recordAudit(currentAdmin, 'SHIPMENT_CREATE', 'shipment', trackingCode, `Tạo vận đơn ${trackingCode}`);
    return jsonResponse({ shipment }, 201);
  }

  const shipPatchMatch = pathname.match(/^\/api\/admin\/shipments\/(\d+)\/status$/);
  if (shipPatchMatch && method === 'PATCH') {
    if (!canAccessAdminModule(currentAdmin.role, 'orders')) {
      return jsonResponse({ error: 'Không có quyền cập nhật vận đơn.' }, 403);
    }
    const id = Number(shipPatchMatch[1]);
    const shipment = await db.prepare('SELECT * FROM shipments WHERE id = ?').bind(id).first<Shipment>();
    if (!shipment) return jsonResponse({ error: 'Không tìm thấy vận đơn.' }, 404);
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const nextStatus = String(body?.status || '') as ShipmentStatus;
    if (!VALID_SHIPMENT_STATUSES.includes(nextStatus)) {
      return jsonResponse({ error: 'Trạng thái vận đơn không hợp lệ.' }, 400);
    }
    const nowIso = new Date().toISOString();
    await db
      .prepare('UPDATE shipments SET status = ?, updated_at = ? WHERE id = ?')
      .bind(nextStatus, nowIso, id)
      .run();

    if (nextStatus === 'delivered') {
      await db.prepare(`UPDATE orders SET fulfillment_status = 'delivered' WHERE id = ?`).bind(shipment.order_id).run();
    } else if (nextStatus === 'in_transit' || nextStatus === 'returning') {
      await db.prepare(`UPDATE orders SET fulfillment_status = 'shipping' WHERE id = ?`).bind(shipment.order_id).run();
    } else if (nextStatus === 'returned' && shipment.restocked_on_return === 0 && body?.restock_on_return !== false) {
      await db.prepare(`UPDATE orders SET fulfillment_status = 'returned' WHERE id = ?`).bind(shipment.order_id).run();
      await db.prepare(`UPDATE shipments SET restocked_on_return = 1 WHERE id = ?`).bind(id).run();
    }

    const updated = await db.prepare('SELECT * FROM shipments WHERE id = ?').bind(id).first<Shipment>();
    return jsonResponse({ shipment: updated });
  }

  // --- COD Reconciliations ---
  if (pathname === '/api/admin/cod-reconciliations' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'orders')) {
      return jsonResponse({ error: 'Không có quyền đối soát COD.' }, 403);
    }
    const res = await db.prepare('SELECT * FROM cod_reconciliation_items ORDER BY id DESC LIMIT 200').all<CodReconciliationItem>();
    const items = res.results;
    return jsonResponse({
      items,
      summary: {
        total_items: items.length,
        expected_total: items.reduce((s, i) => s + i.expected_cod, 0),
        received_total: items.reduce((s, i) => s + i.received_cod, 0),
        fee_total: items.reduce((s, i) => s + i.carrier_fee, 0),
        discrepancy_total: items.reduce((s, i) => s + i.discrepancy_amount, 0),
        discrepancy_count: items.filter((i) => i.status === 'discrepancy').length,
      },
    });
  }

  if (pathname === '/api/admin/cod-reconciliations' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'orders')) {
      return jsonResponse({ error: 'Không có quyền đối soát COD.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const rawItems = Array.isArray(body?.items)
      ? (body.items as Array<{ shipment_id: number; received_cod: number; carrier_fee?: number; note?: string; resolve?: boolean }>)
      : [];
    if (rawItems.length === 0) return jsonResponse({ error: 'Chọn ít nhất 1 vận đơn đối soát.' }, 400);

    const batchCode = String(body?.batch_code || '').trim() || generateDocCode('COD');
    const nowIso = new Date().toISOString();
    const created: CodReconciliationItem[] = [];

    for (const entry of rawItems) {
      const shipment = await db.prepare('SELECT * FROM shipments WHERE id = ?').bind(Number(entry.shipment_id)).first<Shipment>();
      if (!shipment) continue;
      const expected = Math.max(0, Number(shipment.cod_amount) || 0);
      const received = Math.max(0, Number(entry.received_cod) || 0);
      const fee = Math.max(0, Number(entry.carrier_fee ?? shipment.shipping_fee) || 0);
      const diff = received - expected;
      const status = entry.resolve ? 'resolved' : diff === 0 ? 'matched' : 'discrepancy';
      const ins = await db
        .prepare(
          `INSERT INTO cod_reconciliation_items
           (batch_code, shipment_id, order_code, tracking_code, carrier, expected_cod, received_cod, carrier_fee, discrepancy_amount, status, note, reconciled_by, reconciled_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(batchCode, shipment.id, shipment.order_code, shipment.tracking_code, shipment.carrier, expected, received, fee, diff, status, entry.note || null, currentAdmin.email, nowIso, nowIso)
        .run();
      const row = await db.prepare('SELECT * FROM cod_reconciliation_items WHERE id = ?').bind(ins.meta.last_row_id).first<CodReconciliationItem>();
      if (row) created.push(row);
    }
    return jsonResponse({ batch_code: batchCode, items: created }, 201);
  }

  // --- KiotViet Admin Config, Trigger & Jobs ---
  if (pathname === '/api/admin/kiotviet/config' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền xem cấu hình KiotViet.' }, 403);
    }
    const [config, jobsRes, mapRes, whRes] = await Promise.all([
      loadKvConfigD1(env),
      db.prepare('SELECT status FROM kv_sync_jobs').all<{ status: string }>(),
      db.prepare('SELECT COUNT(*) AS cnt FROM kv_entity_mappings').first<{ cnt: number }>(),
      db.prepare('SELECT COUNT(*) AS cnt FROM kv_webhook_events').first<{ cnt: number }>(),
    ]);
    return jsonResponse({
      config,
      stats: {
        mappings_count: mapRes?.cnt || 0,
        pending_jobs: jobsRes.results.filter((j) => j.status === 'pending' || j.status === 'processing').length,
        success_jobs: jobsRes.results.filter((j) => j.status === 'success').length,
        failed_jobs: jobsRes.results.filter((j) => j.status === 'failed').length,
        dead_letter_jobs: jobsRes.results.filter((j) => j.status === 'dead_letter').length,
        webhook_events_count: whRes?.cnt || 0,
      },
    });
  }

  if (pathname === '/api/admin/kiotviet/config' && method === 'PUT') {
    if (!isFullPrivilegedRole(currentAdmin.role)) {
      return jsonResponse({ error: 'Chỉ SuperAdmin/Chủ cửa hàng/Admin được sửa cấu hình KiotViet.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const current = await loadKvConfigD1(env);
    const nowIso = new Date().toISOString();
    await db
      .prepare(
        `UPDATE kv_sync_config
         SET is_enabled = ?, retailer = ?, default_branch_id = ?, sync_products = ?, sync_inventory = ?,
             sync_orders = ?, sync_invoices = ?, sync_customers = ?, inventory_source = ?,
             polling_interval_minutes = ?, updated_at = ?
         WHERE id = 1`
      )
      .bind(
        body?.is_enabled !== undefined ? (body.is_enabled ? 1 : 0) : current.is_enabled,
        typeof body?.retailer === 'string' ? body.retailer.trim() : current.retailer,
        body?.default_branch_id !== undefined ? (body.default_branch_id ? Number(body.default_branch_id) : null) : current.default_branch_id,
        body?.sync_products !== undefined ? (body.sync_products ? 1 : 0) : current.sync_products,
        body?.sync_inventory !== undefined ? (body.sync_inventory ? 1 : 0) : current.sync_inventory,
        body?.sync_orders !== undefined ? (body.sync_orders ? 1 : 0) : current.sync_orders,
        body?.sync_invoices !== undefined ? (body.sync_invoices ? 1 : 0) : current.sync_invoices,
        body?.sync_customers !== undefined ? (body.sync_customers ? 1 : 0) : current.sync_customers,
        body?.inventory_source === 'kiotviet' ? 'kiotviet' : body?.inventory_source === 'system' ? 'system' : current.inventory_source,
        body?.polling_interval_minutes !== undefined ? Math.max(5, Math.min(120, Number(body.polling_interval_minutes) || 15)) : current.polling_interval_minutes,
        nowIso
      )
      .run();

    const updated = await loadKvConfigD1(env);
    await deps.recordAudit(currentAdmin, 'KIOTVIET_CONFIG_UPDATE', 'kiotviet', updated.retailer || 'default', 'Cập nhật cấu hình KiotViet');
    return jsonResponse({ config: updated });
  }

  if (pathname === '/api/admin/kiotviet/sync/trigger' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền chạy đồng bộ KiotViet.' }, 403);
    }
    const body = await parseJsonBody<Record<string, unknown>>(request);
    const entityType = String(body?.entity_type || 'inventory').toLowerCase();
    const direction = body?.direction === 'pull' ? 'pull' : 'push';
    const nowIso = new Date().toISOString();
    const idempKey = buildKiotVietIdempotencyKey(direction, entityType, String(body?.entity_id || 'manual-batch'), 'manual_sync', `${Date.now()}`);

    const ins = await db
      .prepare(
        `INSERT INTO kv_sync_jobs
         (idempotency_key, direction, entity_type, entity_id, action, payload_json, status, retry_count, max_retries, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'manual_sync', ?, 'pending', 0, ?, ?, ?)`
      )
      .bind(
        idempKey,
        direction,
        entityType,
        String(body?.entity_id || 'manual-batch'),
        JSON.stringify({ triggered_by: currentAdmin.email, entity_type: entityType, direction }),
        KIOTVIET_MAX_RETRIES,
        nowIso,
        nowIso
      )
      .run();

    const job = await db.prepare('SELECT * FROM kv_sync_jobs WHERE id = ?').bind(ins.meta.last_row_id).first<KvSyncJob>();
    const cfg = await loadKvConfigD1(env);
    const processed = job ? await executeKvJobD1(env, job, cfg.retailer) : null;
    return jsonResponse({ job: processed }, 201);
  }

  if (pathname === '/api/admin/kiotviet/jobs' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền xem nhật ký KiotViet.' }, 403);
    }
    const status = (url.searchParams.get('status') || 'all').trim();
    const [jobsRes, whRes, mapRes] = await Promise.all([
      status && status !== 'all'
        ? db.prepare('SELECT * FROM kv_sync_jobs WHERE status = ? ORDER BY id DESC LIMIT 200').bind(status).all<KvSyncJob>()
        : db.prepare('SELECT * FROM kv_sync_jobs ORDER BY id DESC LIMIT 200').all<KvSyncJob>(),
      db.prepare('SELECT * FROM kv_webhook_events ORDER BY id DESC LIMIT 100').all<KvWebhookEvent>(),
      db.prepare('SELECT * FROM kv_entity_mappings ORDER BY id DESC LIMIT 200').all<KvEntityMapping>(),
    ]);
    return jsonResponse({ jobs: jobsRes.results, webhook_events: whRes.results, mappings: mapRes.results });
  }

  const retryMatch = pathname.match(/^\/api\/admin\/kiotviet\/jobs\/(\d+)\/retry$/);
  if (retryMatch && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền chạy lại job KiotViet.' }, 403);
    }
    const id = Number(retryMatch[1]);
    const job = await db.prepare('SELECT * FROM kv_sync_jobs WHERE id = ?').bind(id).first<KvSyncJob>();
    if (!job) return jsonResponse({ error: 'Không tìm thấy tác vụ KiotViet.' }, 404);
    const cfg = await loadKvConfigD1(env);
    const effectiveJob =
      job.status === 'dead_letter'
        ? { ...job, retry_count: Math.max(0, job.max_retries - 1) }
        : job;
    const processed = await executeKvJobD1(env, effectiveJob, cfg.retailer);
    return jsonResponse({ job: processed });
  }

  // ============================================================================
  // HARAVAN + KIOTVIET FEATURE-ONLY ROUTES (SINGLE CANONICAL SKU, ZERO DATA PURGE)
  // ============================================================================

  const r2Bucket = env.R2 || env.R2_BUCKET || env.MEDIA_BUCKET || env.BUCKET || null;
  const ALLOWED_MIRROR_MIMES = new Map<string, string>([
    ['image/webp', 'webp'],
    ['image/jpeg', 'jpg'],
    ['image/jpg', 'jpg'],
    ['image/png', 'png'],
    ['image/avif', 'avif'],
    ['image/gif', 'gif'],
  ]);
  const MAX_MIRROR_BYTES = 5 * 1024 * 1024;

  const mirrorExternalImageD1 = async (
    sourceUrl: string,
    codeKey: string,
    index1Based: number
  ): Promise<{ public_url: string; r2_key: string; mirrored: boolean } | null> => {
    const trimmed = String(sourceUrl || '').trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('/media/')) {
      return { public_url: trimmed, r2_key: trimmed.slice('/media/'.length), mirrored: false };
    }
    const existing = await db
      .prepare('SELECT r2_key FROM media WHERE source_url = ? LIMIT 1')
      .bind(trimmed)
      .first<{ r2_key: string }>();
    if (existing?.r2_key) {
      return {
        public_url: buildPublicMediaPathFromR2Key(existing.r2_key),
        r2_key: existing.r2_key,
        mirrored: false,
      };
    }
    if (!isSafeExternalImageUrl(trimmed)) {
      return null;
    }
    try {
      const resp = await fetch(trimmed, { redirect: 'follow' });
      if (!resp.ok) return null;
      const mime = String(resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const ext = ALLOWED_MIRROR_MIMES.get(mime);
      if (!ext) return null;
      const arrBuf = await resp.arrayBuffer();
      if (arrBuf.byteLength === 0 || arrBuf.byteLength > MAX_MIRROR_BYTES) return null;
      const r2Key = buildR2ProductImageKey(codeKey, index1Based, ext === 'jpg' ? 'webp' : ext);
      if (r2Bucket) {
        await r2Bucket.put(r2Key, arrBuf, {
          httpMetadata: {
            contentType: mime,
            cacheControl: 'public, max-age=31536000, immutable',
          },
        });
      }
      const mediaId = `med-${(await sha256Hex(`${trimmed}:${r2Key}`)).slice(0, 20)}`;
      await db
        .prepare(
          `INSERT OR REPLACE INTO media (id, r2_key, source_url, code_key, mime_type, byte_size, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(mediaId, r2Key, trimmed, codeKey, mime, arrBuf.byteLength, new Date().toISOString())
        .run();
      return {
        public_url: buildPublicMediaPathFromR2Key(r2Key),
        r2_key: r2Key,
        mirrored: true,
      };
    } catch {
      return null;
    }
  };

  // 1. PATCH /api/admin/products/:id/quick-toggle
  const quickToggleMatch = pathname.match(/^\/api\/admin\/products\/(\d+)\/quick-toggle$/);
  if (quickToggleMatch && method === 'PATCH') {
    if (!canAccessAdminModule(currentAdmin.role, 'products')) {
      return jsonResponse({ error: 'Không có quyền cập nhật nhanh sản phẩm.' }, 403);
    }
    const prodId = Number(quickToggleMatch[1]);
    const allProducts = await deps.loadProducts();
    const product = allProducts.find((p) => p.id === prodId);
    if (!product) {
      return jsonResponse({ error: 'Không tìm thấy sản phẩm.' }, 404);
    }
    const body = (await parseJsonBody<Record<string, unknown>>(request)) || {};
    const variantId = body.variant_id ? Number(body.variant_id) : product.variants[0]?.id;
    const targetVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
    const nowIso = new Date().toISOString();

    if (typeof body.sku === 'string' && body.sku.trim()) {
      const nextSku = body.sku.trim();
      const dup = allProducts.some(
        (p) =>
          p.id !== product.id &&
          (String(p.sku || '').toUpperCase() === nextSku.toUpperCase() ||
            p.variants.some((v) => v.sku.toUpperCase() === nextSku.toUpperCase()))
      );
      if (dup) {
        return jsonResponse({ error: `Mã SKU "${nextSku}" đã tồn tại ở sản phẩm khác.` }, 409);
      }
      if (targetVariant) {
        await db.prepare('UPDATE product_variants SET sku = ? WHERE id = ?').bind(nextSku, targetVariant.id).run();
      }
      if (!targetVariant || targetVariant.id === product.variants[0]?.id) {
        await db.prepare('UPDATE products SET sku = ?, updated_at = ? WHERE id = ?').bind(nextSku, nowIso, prodId).run();
      }
    }

    if (body.is_public !== undefined) {
      const nextPub = body.is_public === 0 || body.is_public === false || body.is_public === '0' ? 0 : 1;
      await db.prepare('UPDATE products SET is_public = ?, updated_at = ? WHERE id = ?').bind(nextPub, nowIso, prodId).run();
    }
    if (body.show_contact_price !== undefined) {
      const nextContact =
        body.show_contact_price === 1 || body.show_contact_price === true || body.show_contact_price === '1'
          ? 1
          : 0;
      await db
        .prepare('UPDATE products SET show_contact_price = ?, updated_at = ? WHERE id = ?')
        .bind(nextContact, nowIso, prodId)
        .run();
    }
    if (typeof body.unit_spec === 'string') {
      const spec = body.unit_spec.trim();
      await db.prepare('UPDATE products SET unit_spec = ?, updated_at = ? WHERE id = ?').bind(spec, nowIso, prodId).run();
      if (targetVariant) {
        await db.prepare('UPDATE product_variants SET unit_spec = ? WHERE id = ?').bind(spec, targetVariant.id).run();
      }
    }
    if (body.price !== undefined && targetVariant) {
      const nextPrice = Math.max(0, Math.round(Number(body.price) || 0));
      await db.prepare('UPDATE product_variants SET price = ? WHERE id = ?').bind(nextPrice, targetVariant.id).run();
    }
    if (body.compare_at_price !== undefined && targetVariant) {
      const rawComp = body.compare_at_price;
      const nextComp =
        rawComp === null || rawComp === '' || Number(rawComp) <= 0 ? null : Math.round(Number(rawComp));
      await db
        .prepare('UPDATE product_variants SET compare_at_price = ? WHERE id = ?')
        .bind(nextComp, targetVariant.id)
        .run();
    }
    if (body.cost_price !== undefined) {
      const nextCost = Math.max(0, Math.round(Number(body.cost_price) || 0));
      if (targetVariant) {
        try {
          await db.prepare('UPDATE product_variants SET cost_price = ? WHERE id = ?').bind(nextCost, targetVariant.id).run();
        } catch {
          // cost_price column optional before migration 0010
        }
      }
      if (!targetVariant || targetVariant.id === product.variants[0]?.id) {
        try {
          await db.prepare('UPDATE products SET cost_price = ?, updated_at = ? WHERE id = ?').bind(nextCost, nowIso, prodId).run();
        } catch {
          // ignore
        }
      }
    }

    await deps.invalidateCache?.();
    const refreshed = (await deps.loadProducts()).find((p) => p.id === prodId) || product;
    await deps.recordAudit(
      currentAdmin,
      'PRODUCT_QUICK_TOGGLE',
      'product',
      prodId,
      `Cập nhật nhanh #${prodId} (${getCanonicalProductSku(refreshed)})`
    );
    return jsonResponse({ product: refreshed });
  }

  // 2. POST /api/admin/products/bulk-visibility
  if (pathname === '/api/admin/products/bulk-visibility' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'products')) {
      return jsonResponse({ error: 'Không có quyền cập nhật hiển thị hàng loạt.' }, 403);
    }
    const body = (await parseJsonBody<{
      product_ids?: unknown[];
      is_public?: number | boolean;
      show_contact_price?: number | boolean;
    }>(request)) || {};
    const ids = Array.isArray(body.product_ids)
      ? body.product_ids.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0)
      : [];
    if (ids.length === 0) {
      return jsonResponse({ error: 'Vui lòng chọn ít nhất 1 sản phẩm.' }, 400);
    }
    const nowIso = new Date().toISOString();
    let updatedCount = 0;
    for (const prodId of ids) {
      if (body.is_public !== undefined) {
        const nextPub = body.is_public === 0 || body.is_public === false ? 0 : 1;
        await db.prepare('UPDATE products SET is_public = ?, updated_at = ? WHERE id = ?').bind(nextPub, nowIso, prodId).run();
      }
      if (body.show_contact_price !== undefined) {
        const nextContact = body.show_contact_price === 1 || body.show_contact_price === true ? 1 : 0;
        await db
          .prepare('UPDATE products SET show_contact_price = ?, updated_at = ? WHERE id = ?')
          .bind(nextContact, nowIso, prodId)
          .run();
      }
      updatedCount++;
    }
    await deps.invalidateCache?.();
    await deps.recordAudit(
      currentAdmin,
      'PRODUCT_BULK_VISIBILITY',
      'product',
      'bulk',
      `Cập nhật hiển thị hàng loạt ${updatedCount} sản phẩm`
    );
    return jsonResponse({ ok: true, updated_count: updatedCount, product_ids: ids });
  }

  // 3. GET /api/admin/products/export-public-json
  if (pathname === '/api/admin/products/export-public-json' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'products')) {
      return jsonResponse({ error: 'Không có quyền xuất JSON sản phẩm.' }, 403);
    }
    const allProducts = await deps.loadProducts();
    const publicProducts = allProducts
      .filter((p) => p.status === 'active' && p.is_public !== 0)
      .map((p) => ({
        id: p.id,
        sku: getCanonicalProductSku(p),
        title: p.title,
        handle: p.handle,
        vendor: p.vendor,
        product_type: p.product_type,
        unit_spec: p.unit_spec || '',
        is_public: p.is_public === 0 ? 0 : 1,
        show_contact_price: p.show_contact_price === 1 ? 1 : 0,
        price: p.variants[0]?.price ?? 0,
        compare_at_price: p.variants[0]?.compare_at_price ?? null,
        cost_price: p.variants[0]?.cost_price ?? p.cost_price ?? 0,
        inventory_quantity: p.variants.reduce((sum, v) => sum + v.inventory_quantity, 0),
        collection_handles: p.collection_handles,
        images: p.images.map((img) => img.src),
        variants: p.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          title: v.title,
          price: v.price,
          compare_at_price: v.compare_at_price,
          cost_price: v.cost_price ?? 0,
          weight_grams: v.weight_grams,
          inventory_quantity: v.inventory_quantity,
        })),
      }));
    return jsonResponse({
      exported_at: new Date().toISOString(),
      total: publicProducts.length,
      products: publicProducts,
    });
  }

  // 4. POST /api/admin/kiotviet/import (Preview -> Apply by single canonical SKU)
  if (pathname === '/api/admin/kiotviet/import' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền đọc/import file KiotViet.' }, 403);
    }
    const body = (await parseJsonBody<{
      mode?: 'preview' | 'apply';
      csv_text?: string;
      rows?: Array<Record<string, unknown>>;
      selected_skus?: string[];
    }>(request)) || {};
    const mode = body.mode === 'apply' ? 'apply' : 'preview';
    const allProducts = await deps.loadProducts();
    const parsed = parseKiotVietImportRows(
      { csv_text: body.csv_text, rows: body.rows },
      allProducts
    );
    if (mode === 'preview') {
      return jsonResponse({ mode: 'preview', rows: parsed.rows, summary: parsed.summary });
    }

    const selectedSet =
      Array.isArray(body.selected_skus) && body.selected_skus.length > 0
        ? new Set(body.selected_skus.map((s) => String(s).trim().toUpperCase()))
        : null;
    const nowIso = new Date().toISOString();
    let updatedCount = 0;
    let skippedCount = 0;

    for (const row of parsed.rows) {
      if (row.status !== 'matched_update' || !row.matched_product_id || !row.matched_variant_id) {
        skippedCount++;
        continue;
      }
      if (selectedSet && row.matched_sku && !selectedSet.has(row.matched_sku.toUpperCase())) {
        skippedCount++;
        continue;
      }
      const product = allProducts.find((p) => p.id === row.matched_product_id);
      const variant = product?.variants.find((v) => v.id === row.matched_variant_id);
      if (!product || !variant) {
        skippedCount++;
        continue;
      }
      if (row.price !== null && row.price > 0) {
        await db.prepare('UPDATE product_variants SET price = ? WHERE id = ?').bind(row.price, variant.id).run();
      }
      if (row.cost_price !== null && row.cost_price >= 0) {
        try {
          await db.prepare('UPDATE product_variants SET cost_price = ? WHERE id = ?').bind(row.cost_price, variant.id).run();
          if (variant.id === product.variants[0]?.id) {
            await db.prepare('UPDATE products SET cost_price = ? WHERE id = ?').bind(row.cost_price, product.id).run();
          }
        } catch {
          // optional
        }
      }
      if (row.unit_spec) {
        await db.prepare('UPDATE product_variants SET unit_spec = ? WHERE id = ?').bind(row.unit_spec, variant.id).run();
        if (variant.id === product.variants[0]?.id) {
          await db.prepare('UPDATE products SET unit_spec = ? WHERE id = ?').bind(row.unit_spec, product.id).run();
        }
      }
      if (row.stock_qty !== null && row.stock_qty >= 0) {
        const beforeQty = variant.inventory_quantity;
        const nextQty = Math.max(0, Math.floor(row.stock_qty));
        await db
          .prepare('UPDATE product_variants SET inventory_quantity = ? WHERE id = ?')
          .bind(nextQty, variant.id)
          .run();
        const existingBatch = await db
          .prepare(
            "SELECT * FROM inventory_batches WHERE variant_id = ? AND status = 'active' ORDER BY CASE WHEN expiry_date IS NULL THEN 1 ELSE 0 END, expiry_date ASC, id ASC LIMIT 1"
          )
          .bind(variant.id)
          .first<InventoryBatch>();
        if (existingBatch) {
          await db
            .prepare('UPDATE inventory_batches SET on_hand_qty = ?, unit_cost = ?, updated_at = ? WHERE id = ?')
            .bind(
              nextQty,
              row.cost_price !== null && row.cost_price >= 0 ? row.cost_price : existingBatch.unit_cost,
              nowIso,
              existingBatch.id
            )
            .run();
        } else {
          await db
            .prepare(
              `INSERT OR IGNORE INTO inventory_batches
               (warehouse_id, variant_id, batch_code, manufacture_date, expiry_date, unit_cost, on_hand_qty, reserved_qty, status, created_at, updated_at)
               VALUES (1, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?)`
            )
            .bind(
              variant.id,
              `LOT-KV-${nowIso.slice(0, 10).replace(/-/g, '')}-${variant.id}`,
              nowIso.slice(0, 10),
              new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10),
              row.cost_price !== null && row.cost_price >= 0 ? row.cost_price : Number(variant.cost_price || 0),
              nextQty,
              nowIso,
              nowIso
            )
            .run();
        }
        if (nextQty !== beforeQty) {
          try {
            await db
              .prepare(
                `INSERT INTO inventory_logs (variant_id, delta_quantity, quantity_before, quantity_after, reason, reference_order_code, note, admin_email, created_at)
                 VALUES (?, ?, ?, ?, 'MANUAL_ADJUST', ?, ?, ?, ?)`
              )
              .bind(
                variant.id,
                nextQty - beforeQty,
                beforeQty,
                nextQty,
                `KV-CSV-${nowIso.slice(0, 10)}`,
                'Cập nhật tồn kho từ công cụ Đọc Excel/CSV KiotViet theo SKU chuẩn',
                currentAdmin.email,
                nowIso
              )
              .run();
          } catch {
            // optional
          }
        }
      }
      await db.prepare('UPDATE products SET updated_at = ? WHERE id = ?').bind(nowIso, product.id).run();
      updatedCount++;
    }

    await deps.invalidateCache?.();
    await deps.recordAudit(
      currentAdmin,
      'KIOTVIET_CSV_IMPORT',
      'kiotviet',
      'csv-import',
      `Cập nhật ${updatedCount} mã SKU từ file KiotViet (bỏ qua ${skippedCount} dòng)`
    );
    return jsonResponse({
      mode: 'apply',
      updated_count: updatedCount,
      skipped_count: skippedCount,
      summary: parsed.summary,
    });
  }

  // 5. GET /api/admin/orders/export-kiotviet
  if (pathname === '/api/admin/orders/export-kiotviet' && method === 'GET') {
    if (
      !canAccessAdminModule(currentAdmin.role, 'kiotviet') &&
      !canAccessAdminModule(currentAdmin.role, 'orders')
    ) {
      return jsonResponse({ error: 'Không có quyền xuất CSV đơn hàng chuẩn KiotViet.' }, 403);
    }
    const allOrders = await deps.loadOrders();
    const csv = buildKiotVietOrdersCsv(allOrders);
    const filename = `kiotviet-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  }

  // 6. GET /api/admin/import/haravan/runs
  if (pathname === '/api/admin/import/haravan/runs' && method === 'GET') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền xem lịch sử đồng bộ Haravan.' }, 403);
    }
    const [runsRes, mapCountRow] = await Promise.all([
      db.prepare('SELECT * FROM sync_haravan_runs ORDER BY started_at DESC LIMIT 20').all<SyncHaravanRunRecord>(),
      db.prepare('SELECT COUNT(*) as cnt FROM haravan_kiotviet_map').first<{ cnt: number }>(),
    ]);
    return jsonResponse({
      runs: runsRes.results || [],
      mappings_count: Number(mapCountRow?.cnt || 0),
    });
  }

  // 7. POST /api/admin/import/haravan
  if (pathname === '/api/admin/import/haravan' && method === 'POST') {
    if (!canAccessAdminModule(currentAdmin.role, 'kiotviet')) {
      return jsonResponse({ error: 'Không có quyền chạy công cụ đối soát Haravan.' }, 403);
    }
    const body = (await parseJsonBody<{
      action?: 'dry-run' | 'start-cutover' | 'import-batch' | 'rollback-cutover';
      csv_text?: string;
      json_text?: string;
      products?: unknown[];
      items?: HaravanParsedProduct[];
      mode?: HaravanImportMode;
      run_id?: string;
      mirror_images?: boolean;
      finalize_cutover?: boolean;
      imported_d1_ids?: number[];
    }>(request)) || {};
    const action = body.action || 'dry-run';
    const allProducts = await deps.loadProducts();

    if (action === 'dry-run') {
      let parsed: HaravanParsedProduct[] = [];
      try {
        parsed = parseHaravanPayload({
          csv_text: body.csv_text,
          json_text: body.json_text,
          products: body.products || body.items,
        });
      } catch (err) {
        return jsonResponse(
          { error: `Không thể phân tích file Haravan: ${err instanceof Error ? err.message : String(err)}` },
          400
        );
      }
      const [savedMapRes, runsRes] = await Promise.all([
        db.prepare('SELECT * FROM haravan_kiotviet_map').all<SavedHaravanMapEntry>(),
        db.prepare('SELECT * FROM sync_haravan_runs ORDER BY started_at DESC LIMIT 10').all<SyncHaravanRunRecord>(),
      ]);
      const matches = buildHaravanDryRunRows(parsed, allProducts, savedMapRes.results || []);
      const candidates = toMatchCandidates(allProducts).map((c) => ({
        id: c.id,
        title: c.title,
        sku: c.sku,
        handle: c.handle,
        is_public: c.is_public,
        price: c.price,
      }));
      return jsonResponse({
        action: 'dry-run',
        parsed_products: parsed,
        matches,
        candidates,
        summary: {
          total: matches.length,
          matched_count: matches.filter((m) => m.matched_d1_product_id !== null).length,
          unmatched_count: matches.filter((m) => m.matched_d1_product_id === null).length,
          tier0_count: matches.filter((m) => m.match_method === 'manual_override' || m.match_method === 'saved_map').length,
          tier1_count: matches.filter((m) => m.match_method === 'sku_or_slug_exact').length,
          tier2_count: matches.filter((m) => m.match_method === 'normalized_name').length,
          tier3_count: matches.filter((m) => m.match_method === 'token_jaccard').length,
        },
        runs: runsRes.results || [],
      });
    }

    if (action === 'start-cutover') {
      const nowIso = new Date().toISOString();
      const runId = `hrv-run-${Date.now()}`;
      const publicProductIds = allProducts.filter((p) => p.is_public !== 0).map((p) => p.id);
      const allCols = deps.loadCollections ? await deps.loadCollections() : [];
      const publicCollectionIds = allCols.filter((c) => c.is_public !== 0).map((c) => c.id);
      const run: SyncHaravanRunRecord = {
        id: runId,
        started_at: nowIso,
        finished_at: null,
        status: 'running',
        hidden_product_ids_json: JSON.stringify(publicProductIds),
        hidden_category_ids_json: JSON.stringify(publicCollectionIds),
        matched_count: 0,
        created_count: 0,
        images_synced_count: 0,
        notes: `Snapshot trước one_way_cutover bởi ${currentAdmin.email}`,
      };
      await db
        .prepare(
          `INSERT INTO sync_haravan_runs
           (id, started_at, finished_at, status, hidden_product_ids_json, hidden_category_ids_json, matched_count, created_count, images_synced_count, notes)
           VALUES (?, ?, NULL, 'running', ?, ?, 0, 0, 0, ?)`
        )
        .bind(
          run.id,
          run.started_at,
          run.hidden_product_ids_json,
          run.hidden_category_ids_json,
          run.notes
        )
        .run();
      await deps.recordAudit(
        currentAdmin,
        'HARAVAN_START_CUTOVER',
        'haravan',
        runId,
        `Chụp snapshot ${publicProductIds.length} SP & ${publicCollectionIds.length} danh mục`
      );
      return jsonResponse({ action: 'start-cutover', run });
    }

    if (action === 'rollback-cutover') {
      const targetRun = body.run_id
        ? await db.prepare('SELECT * FROM sync_haravan_runs WHERE id = ?').bind(body.run_id).first<SyncHaravanRunRecord>()
        : await db
            .prepare("SELECT * FROM sync_haravan_runs WHERE status != 'rolled_back' ORDER BY started_at DESC LIMIT 1")
            .first<SyncHaravanRunRecord>();
      if (!targetRun) {
        return jsonResponse({ error: 'Không tìm thấy phiên cutover Haravan để Rollback.' }, 404);
      }
      const restoreProdIds = (JSON.parse(targetRun.hidden_product_ids_json || '[]') as number[]).filter(
        (n) => Number.isInteger(n) && n > 0
      );
      const restoreColIds = (JSON.parse(targetRun.hidden_category_ids_json || '[]') as number[]).filter(
        (n) => Number.isInteger(n) && n > 0
      );
      const nowIso = new Date().toISOString();
      let restoredProducts = 0;
      let restoredCols = 0;
      for (const pid of restoreProdIds) {
        const res = await db
          .prepare('UPDATE products SET is_public = 1, updated_at = ? WHERE id = ? AND is_public = 0')
          .bind(nowIso, pid)
          .run();
        if (res.meta.changes) restoredProducts += res.meta.changes;
      }
      for (const cid of restoreColIds) {
        const res = await db
          .prepare('UPDATE collections SET is_public = 1 WHERE id = ? AND is_public = 0')
          .bind(cid)
          .run();
        if (res.meta.changes) restoredCols += res.meta.changes;
      }
      await db
        .prepare("UPDATE sync_haravan_runs SET status = 'rolled_back', finished_at = ? WHERE id = ?")
        .bind(nowIso, targetRun.id)
        .run();
      await deps.invalidateCache?.();
      await deps.recordAudit(
        currentAdmin,
        'HARAVAN_ROLLBACK_CUTOVER',
        'haravan',
        targetRun.id,
        `Rollback cutover: khôi phục ${restoredProducts} SP và ${restoredCols} danh mục`
      );
      return jsonResponse({
        action: 'rollback-cutover',
        restored_products_count: restoredProducts,
        restored_collections_count: restoredCols,
        run: { ...targetRun, status: 'rolled_back', finished_at: nowIso },
      });
    }

    if (action === 'import-batch') {
      const mode: HaravanImportMode =
        body.mode === 'upsert_all' || body.mode === 'one_way_cutover' ? body.mode : 'patch_missing';
      const batchItems = Array.isArray(body.items) ? body.items.slice(0, 5) : [];
      const mirrorImages = body.mirror_images !== false;
      const nowIso = new Date().toISOString();
      const candidates = toMatchCandidates(allProducts);
      const savedMapRes = await db.prepare('SELECT * FROM haravan_kiotviet_map').all<SavedHaravanMapEntry>();
      const savedMapList = savedMapRes.results || [];

      let matchedCount = 0;
      let createdCount = 0;
      let skippedCount = 0;
      let imagesSyncedCount = 0;
      const processedD1Ids: number[] = [];

      for (const item of batchItems) {
        const saved =
          savedMapList.find(
            (m) =>
              m.haravan_product_id === item.haravan_product_id ||
              toVietSlug(m.haravan_slug) === toVietSlug(item.handle)
          ) || null;
        const match = matchHaravanProductToD1(item, candidates, saved);
        const canonicalSku = match.inherited_sku;
        const codeKey = buildR2CodeKey(canonicalSku, item.handle);

        const mirroredUrls: Array<{ src: string; r2_key: string }> = [];
        if (mirrorImages && Array.isArray(item.images)) {
          for (let imgIdx = 0; imgIdx < Math.min(item.images.length, 6); imgIdx++) {
            const mirrored = await mirrorExternalImageD1(item.images[imgIdx], codeKey, imgIdx + 1);
            if (mirrored) {
              mirroredUrls.push({ src: mirrored.public_url, r2_key: mirrored.r2_key });
              if (mirrored.mirrored) imagesSyncedCount++;
            }
          }
        }

        if (match.matched_d1_product_id !== null) {
          const target = allProducts.find((p) => p.id === match.matched_d1_product_id);
          if (!target) {
            skippedCount++;
            continue;
          }
          const preservedSku = getCanonicalProductSku(target);
          if (mode === 'patch_missing') {
            await db
              .prepare(
                `UPDATE products
                 SET sku = ?, haravan_product_id = ?, haravan_handle = ?,
                     body_html = CASE WHEN COALESCE(body_html, '') = '' THEN ? ELSE body_html END,
                     tags = CASE WHEN COALESCE(tags, '') = '' THEN ? ELSE tags END,
                     unit_spec = CASE WHEN COALESCE(unit_spec, '') = '' THEN ? ELSE unit_spec END,
                     updated_at = ?
                 WHERE id = ?`
              )
              .bind(
                preservedSku,
                item.haravan_product_id,
                item.handle,
                item.body_html || '',
                item.tags || '',
                item.unit_spec || '',
                nowIso,
                target.id
              )
              .run();
            if (target.images.length === 0 && mirroredUrls.length > 0) {
              for (let i = 0; i < mirroredUrls.length; i++) {
                await db
                  .prepare('INSERT INTO product_images (product_id, src, alt, position) VALUES (?, ?, ?, ?)')
                  .bind(target.id, mirroredUrls[i].src, target.title, i + 1)
                  .run();
              }
            }
          } else {
            await db
              .prepare(
                `UPDATE products
                 SET sku = ?, haravan_product_id = ?, haravan_handle = ?,
                     body_html = CASE WHEN ? != '' THEN ? ELSE body_html END,
                     vendor = CASE WHEN ? != '' THEN ? ELSE vendor END,
                     tags = CASE WHEN ? != '' THEN ? ELSE tags END,
                     unit_spec = CASE WHEN ? != '' THEN ? ELSE unit_spec END,
                     is_public = 1,
                     updated_at = ?
                 WHERE id = ?`
              )
              .bind(
                preservedSku,
                item.haravan_product_id,
                item.handle,
                item.body_html || '',
                item.body_html || '',
                item.vendor || '',
                item.vendor || '',
                item.tags || '',
                item.tags || '',
                item.unit_spec || '',
                item.unit_spec || '',
                nowIso,
                target.id
              )
              .run();
            if (item.price > 0 && target.variants[0]) {
              await db
                .prepare(
                  'UPDATE product_variants SET price = ?, compare_at_price = COALESCE(?, compare_at_price) WHERE id = ?'
                )
                .bind(item.price, item.compare_at_price ?? null, target.variants[0].id)
                .run();
            }
            if (mirroredUrls.length > 0) {
              await db.prepare('DELETE FROM product_images WHERE product_id = ?').bind(target.id).run();
              for (let i = 0; i < mirroredUrls.length; i++) {
                await db
                  .prepare('INSERT INTO product_images (product_id, src, alt, position) VALUES (?, ?, ?, ?)')
                  .bind(target.id, mirroredUrls[i].src, target.title, i + 1)
                  .run();
              }
            }
          }
          await db
            .prepare(
              `INSERT OR REPLACE INTO haravan_kiotviet_map
               (haravan_product_id, haravan_slug, d1_product_id, sku, match_method, confidence, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              item.haravan_product_id,
              item.handle,
              String(target.id),
              preservedSku,
              match.match_method,
              match.confidence,
              nowIso
            )
            .run();
          processedD1Ids.push(target.id);
          matchedCount++;
        } else if (mode === 'upsert_all' || mode === 'one_way_cutover') {
          let safeHandle = toVietSlug(item.handle || item.title) || `haravan-${Date.now()}`;
          const dupHandle = await db
            .prepare('SELECT id FROM products WHERE handle = ?')
            .bind(safeHandle)
            .first<{ id: number }>();
          if (dupHandle) safeHandle = `${safeHandle}-${Date.now().toString().slice(-4)}`;

          const insProd = await db
            .prepare(
              `INSERT INTO products
               (title, handle, body_html, vendor, product_type, tags, sku, haravan_product_id, haravan_handle, show_contact_price, is_public, unit_spec, is_new, status, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, 1, 'active', ?, ?)`
            )
            .bind(
              item.title,
              safeHandle,
              item.body_html || `<p>${item.title}</p>`,
              item.vendor || 'Phúc Thọ',
              item.product_type || 'Thực Phẩm Thực Dưỡng',
              item.tags || '',
              canonicalSku,
              item.haravan_product_id,
              item.handle,
              item.unit_spec || '',
              nowIso,
              nowIso
            )
            .run();
          const newId = Number(insProd.meta.last_row_id || 0);
          if (newId > 0) {
            await db
              .prepare(
                `INSERT INTO product_variants
                 (product_id, title, sku, haravan_variant_id, unit_spec, price, compare_at_price, weight_grams, inventory_quantity, inventory_policy, position)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'continue', 1)`
              )
              .bind(
                newId,
                item.variants[0]?.title || 'Mặc định',
                canonicalSku,
                item.variants[0]?.haravan_variant_id || '',
                item.unit_spec || '',
                item.price || 0,
                item.compare_at_price ?? null,
                item.weight_grams || 500,
                item.variants[0]?.inventory_quantity || 0
              )
              .run();
            for (let i = 0; i < mirroredUrls.length; i++) {
              await db
                .prepare('INSERT INTO product_images (product_id, src, alt, position) VALUES (?, ?, ?, ?)')
                .bind(newId, mirroredUrls[i].src, item.title, i + 1)
                .run();
            }
            await db
              .prepare(
                `INSERT OR REPLACE INTO haravan_kiotviet_map
                 (haravan_product_id, haravan_slug, d1_product_id, sku, match_method, confidence, updated_at)
                 VALUES (?, ?, ?, ?, 'unmatched', 0, ?)`
              )
              .bind(item.haravan_product_id, item.handle, String(newId), canonicalSku, nowIso)
              .run();
            processedD1Ids.push(newId);
            createdCount++;
          }
        } else {
          skippedCount++;
        }
      }

      let hiddenCount = 0;
      let updatedRun: SyncHaravanRunRecord | null = null;
      if (body.run_id) {
        await db
          .prepare(
            `UPDATE sync_haravan_runs
             SET matched_count = matched_count + ?, created_count = created_count + ?, images_synced_count = images_synced_count + ?
             WHERE id = ?`
          )
          .bind(matchedCount, createdCount, imagesSyncedCount, body.run_id)
          .run();

        const runRow = await db
          .prepare('SELECT * FROM sync_haravan_runs WHERE id = ?')
          .bind(body.run_id)
          .first<SyncHaravanRunRecord>();
        if (runRow && mode === 'one_way_cutover' && body.finalize_cutover) {
          const keepIds = new Set<number>([
            ...processedD1Ids,
            ...(Array.isArray(body.imported_d1_ids) ? body.imported_d1_ids.map(Number) : []),
          ]);
          const snapshotIds = (JSON.parse(runRow.hidden_product_ids_json || '[]') as number[]).filter(
            (n) => Number.isInteger(n) && n > 0
          );
          for (const pid of snapshotIds) {
            if (!keepIds.has(pid)) {
              const hideRes = await db
                .prepare('UPDATE products SET is_public = 0, updated_at = ? WHERE id = ?')
                .bind(nowIso, pid)
                .run();
              if (hideRes.meta.changes) hiddenCount += hideRes.meta.changes;
            }
          }
          await db
            .prepare("UPDATE sync_haravan_runs SET status = 'completed', finished_at = ? WHERE id = ?")
            .bind(nowIso, body.run_id)
            .run();
        }
        updatedRun = await db
          .prepare('SELECT * FROM sync_haravan_runs WHERE id = ?')
          .bind(body.run_id)
          .first<SyncHaravanRunRecord>();
      }

      await deps.invalidateCache?.();
      return jsonResponse({
        action: 'import-batch',
        mode,
        matched_count: matchedCount,
        created_count: createdCount,
        skipped_count: skippedCount,
        images_synced_count: imagesSyncedCount,
        hidden_count: hiddenCount,
        processed_d1_ids: processedD1Ids,
        run: updatedRun,
      });
    }

    return jsonResponse({ error: 'Hành động Haravan không hợp lệ.' }, 400);
  }

  return null;
}

