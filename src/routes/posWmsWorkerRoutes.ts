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
import type {
  AdminUser,
  CodReconciliationItem,
  Customer,
  CustomerDebtEntry,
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

export interface PosWmsWorkerEnv {
  DB?: WorkerD1Database;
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
  loadOrders: () => Promise<Order[]>;
  loadStoreSettings: () => Promise<StoreSettings>;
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

  return null;
}
