import type { Express, Request, Response, NextFunction } from 'express';
import {
  canAccessAdminModule,
  isFullPrivilegedRole,
  normalizeVnPhone,
  type AdminModuleKey,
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
  InventoryLog,
  KvEntityMapping,
  KvSyncConfig,
  KvSyncJob,
  KvWebhookEvent,
  Order,
  OrderItem,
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

export interface AdminAuthedRequest extends Request {
  adminUser?: AdminUser;
}

export interface PosWmsExpressContext {
  getProducts: () => Product[];
  getCollections: () => Collection[];
  getOrders: () => Order[];
  getCustomers: () => Customer[];
  getStoreSettings: () => StoreSettings;
  storeMirroredMedia?: (r2Key: string, bytes: Uint8Array, contentType: string) => void;
  appendInventoryLog: (entry: Omit<InventoryLog, 'id' | 'created_at'>) => InventoryLog;
  recordAudit: (
    admin: AdminUser | undefined,
    action: string,
    entityType: string,
    entityId: string | number | null,
    summary: string
  ) => void;
  restockOrderItemsIfNeeded: (
    order: Order,
    adminEmail: string | null,
    reasonNote?: string
  ) => boolean;
  requireAdminAuth: (req: AdminAuthedRequest, res: Response, next: NextFunction) => void;
  requireModuleAccess: (
    moduleKey: AdminModuleKey
  ) => (req: AdminAuthedRequest, res: Response, next: NextFunction) => void;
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

export function registerPosWmsKiotVietExpressRoutes(
  app: Express,
  ctx: PosWmsExpressContext
): { getNearestExpiryByVariantId: (variantIds: number[]) => Map<number, string | null> } {
  // --- In-memory deterministic relational state for Dev Express Runtime ---
  const warehouses: Warehouse[] = [
    {
      id: 1,
      code: 'WH-MAIN',
      name: 'Kho Chính Thực Dưỡng Phúc Thọ',
      address: 'Số 123 Đường Cách Mạng Tháng 8, Quận 3, TP. Hồ Chí Minh',
      is_default: 1,
      kiotviet_branch_id: null,
      is_active: 1,
      created_at: new Date().toISOString(),
    },
  ];

  const batches: InventoryBatch[] = seedInitialBatchesFromCatalog(ctx.getProducts(), 1);
  const stockDocuments: StockDocument[] = [];
  const heldCarts: PosHeldCart[] = [];
  const debtLedger: CustomerDebtEntry[] = [];
  const shipments: Shipment[] = [];
  const codReconciliations: CodReconciliationItem[] = [];

  const kvConfig: KvSyncConfig = {
    id: 1,
    is_enabled: 0,
    retailer: process.env.KIOTVIET_RETAILER || '',
    default_branch_id: null,
    sync_products: 1,
    sync_inventory: 1,
    sync_orders: 1,
    sync_invoices: 1,
    sync_customers: 1,
    inventory_source: 'system',
    polling_interval_minutes: 15,
    last_synced_at: null,
    updated_at: new Date().toISOString(),
  };

  const kvMappings: KvEntityMapping[] = [];
  const kvJobs: KvSyncJob[] = [];
  const kvWebhookEvents: KvWebhookEvent[] = [];

  // Feature-only in-memory tables mirroring D1 migration 0012 (zero product delete/seed)
  const mirroredMediaIndex = new Map<
    string,
    { id: string; r2_key: string; source_url: string; code_key: string; mime_type: string; byte_size: number; created_at: string }
  >();
  const syncHaravanRuns: SyncHaravanRunRecord[] = [];
  const haravanKiotVietMap = new Map<string, SavedHaravanMapEntry>();

  // Initialize non-destructive default feature fields on existing products (single canonical sku)
  for (const p of ctx.getProducts()) {
    if (!p.sku && p.variants[0]?.sku) p.sku = p.variants[0].sku;
    if (p.is_public === undefined) p.is_public = 1;
    if (p.show_contact_price === undefined) p.show_contact_price = 0;
  }
  for (const c of ctx.getCollections()) {
    if (c.is_public === undefined) c.is_public = 1;
  }

  // Seed initial customer fields deterministically
  for (const c of ctx.getCustomers()) {
    if (typeof c.debt_balance !== 'number') c.debt_balance = 0;
    if (!c.customer_group) c.customer_group = c.orders_count >= 5 ? 'vip' : 'retail';
  }

  const nextId = (list: Array<{ id: number }>): number =>
    list.length > 0 ? Math.max(...list.map((i) => i.id)) + 1 : 1;

  const canApproveStockDocs = (admin?: AdminUser): boolean => {
    if (!admin) return false;
    return isFullPrivilegedRole(admin.role) || admin.role === 'manager';
  };

  const findProductAndVariant = (variantId: number) => {
    for (const p of ctx.getProducts()) {
      const v = p.variants.find((item) => item.id === variantId);
      if (v) return { product: p, variant: v };
    }
    return null;
  };

  const syncVariantTotalFromBatches = (variantId: number): number => {
    const found = findProductAndVariant(variantId);
    const total = batches
      .filter((b) => b.variant_id === variantId && b.status === 'active')
      .reduce((sum, b) => sum + Math.max(0, b.on_hand_qty), 0);
    if (found) {
      found.variant.inventory_quantity = total;
    }
    return total;
  };

  const enrichBatch = (b: InventoryBatch): InventoryBatch => {
    const found = findProductAndVariant(b.variant_id);
    const wh = warehouses.find((w) => w.id === b.warehouse_id);
    return {
      ...b,
      warehouse_name: wh?.name || 'Kho Chính',
      product_id: found?.product.id,
      product_title: found?.product.title,
      variant_title: found?.variant.title,
      sku: found?.variant.sku,
      barcode: found?.variant.barcode || found?.variant.sku,
      price: found?.variant.price,
      available_qty: computeAvailableQty(b.on_hand_qty, b.reserved_qty),
      days_to_expiry: computeDaysToExpiry(b.expiry_date),
    };
  };

  const enqueueKiotVietJob = (params: {
    direction: 'push' | 'pull';
    entity_type: string;
    entity_id: string | number;
    action: string;
    payload: unknown;
    idempotencyKey?: string;
  }): KvSyncJob => {
    const key =
      params.idempotencyKey ||
      buildKiotVietIdempotencyKey(
        params.direction,
        params.entity_type,
        params.entity_id,
        params.action,
        `${Date.now()}`
      );
    const existing = kvJobs.find((j) => j.idempotency_key === key);
    if (existing) return existing;

    const now = new Date().toISOString();
    const job: KvSyncJob = {
      id: nextId(kvJobs),
      idempotency_key: key,
      direction: params.direction,
      entity_type: params.entity_type,
      entity_id: String(params.entity_id),
      action: params.action,
      payload_json: JSON.stringify(params.payload ?? {}),
      status: 'pending',
      retry_count: 0,
      max_retries: KIOTVIET_MAX_RETRIES,
      next_retry_at: null,
      last_error: null,
      created_at: now,
      updated_at: now,
    };
    kvJobs.unshift(job);
    return job;
  };

  const executeKiotVietJob = async (job: KvSyncJob): Promise<KvSyncJob> => {
    job.status = 'processing';
    job.updated_at = new Date().toISOString();

    const clientId = process.env.KIOTVIET_CLIENT_ID || '';
    const clientSecret = process.env.KIOTVIET_CLIENT_SECRET || '';
    const retailer = kvConfig.retailer || process.env.KIOTVIET_RETAILER || '';

    const endpointMap: Record<string, string> = {
      product: '/products',
      inventory: '/products',
      order: '/orders',
      invoice: '/invoices',
      customer: '/customers',
    };
    const path = endpointMap[job.entity_type] || '/products';
    const method: 'GET' | 'POST' = job.direction === 'pull' ? 'GET' : 'POST';

    let payloadObj: unknown = undefined;
    try {
      payloadObj = JSON.parse(job.payload_json);
    } catch {
      payloadObj = {};
    }

    const result = await callKiotVietPublicApi({
      clientId,
      clientSecret,
      retailer,
      method,
      path,
      body: method === 'POST' ? payloadObj : undefined,
    });

    if (result.ok) {
      job.status = 'success';
      job.last_error = null;
      job.next_retry_at = null;
      job.updated_at = new Date().toISOString();
      kvConfig.last_synced_at = job.updated_at;
    } else {
      job.retry_count += 1;
      job.last_error = result.error;
      if (job.retry_count >= job.max_retries) {
        job.status = 'dead_letter';
        job.next_retry_at = null;
      } else {
        job.status = 'failed';
        job.next_retry_at = computeNextRetryIso(job.retry_count - 1);
      }
      job.updated_at = new Date().toISOString();
    }
    return job;
  };

  // Helper to approve a stock document atomically
  const approveStockDocumentInternal = (
    doc: StockDocument,
    admin: AdminUser | undefined
  ): { ok: true; doc: StockDocument } | { ok: false; status: number; error: string } => {
    if (doc.status !== 'draft') {
      return { ok: false, status: 400, error: 'Chỉ có thể duyệt phiếu kho đang ở trạng thái nháp.' };
    }

    const targetWarehouseId = doc.target_warehouse_id || 1;
    const sourceWarehouseId = doc.source_warehouse_id || 1;
    const nowIso = new Date().toISOString();

    for (const item of doc.items) {
      const found = findProductAndVariant(item.variant_id);
      if (!found) {
        return {
          ok: false,
          status: 400,
          error: `Không tìm thấy biến thể sản phẩm #${item.variant_id}.`,
        };
      }
      const { product, variant } = found;
      const qtyBefore = variant.inventory_quantity;

      if (doc.doc_type === 'purchase_in' || doc.doc_type === 'return_in') {
        const qtyIn = Math.max(1, Math.floor(item.quantity));
        const unitCost = Math.max(0, Number(item.unit_cost) || variant.cost_price || 0);
        const batchCode =
          (item.batch_code || '').trim() ||
          `LOT-${nowIso.slice(0, 10).replace(/-/g, '')}-${variant.id}`;

        // Weighted-average cost recalculation
        const oldCost = Number(variant.cost_price) || Number(product.cost_price) || unitCost;
        const newWeightedCost = calculateWeightedAverageCost(qtyBefore, oldCost, qtyIn, unitCost);
        variant.cost_price = newWeightedCost;

        const existingBatch = batches.find(
          (b) =>
            b.warehouse_id === targetWarehouseId &&
            b.variant_id === variant.id &&
            b.batch_code.toLowerCase() === batchCode.toLowerCase()
        );

        if (existingBatch) {
          existingBatch.unit_cost = calculateWeightedAverageCost(
            existingBatch.on_hand_qty,
            existingBatch.unit_cost,
            qtyIn,
            unitCost
          );
          existingBatch.on_hand_qty += qtyIn;
          if (item.expiry_date) existingBatch.expiry_date = item.expiry_date;
          existingBatch.status = 'active';
          existingBatch.updated_at = nowIso;
          item.batch_id = existingBatch.id;
        } else {
          const createdBatch: InventoryBatch = {
            id: nextId(batches),
            warehouse_id: targetWarehouseId,
            variant_id: variant.id,
            batch_code: batchCode,
            manufacture_date: nowIso.slice(0, 10),
            expiry_date: item.expiry_date || null,
            unit_cost: unitCost,
            on_hand_qty: qtyIn,
            reserved_qty: 0,
            status: 'active',
            created_at: nowIso,
            updated_at: nowIso,
          };
          batches.push(createdBatch);
          item.batch_id = createdBatch.id;
        }

        const qtyAfter = syncVariantTotalFromBatches(variant.id);
        ctx.appendInventoryLog({
          variant_id: variant.id,
          sku: variant.sku,
          product_title: product.title,
          variant_title: variant.title,
          delta_quantity: qtyIn,
          quantity_before: qtyBefore,
          quantity_after: qtyAfter,
          reason: doc.doc_type === 'return_in' ? 'ORDER_CANCELLED_RESTOCK' : 'PURCHASE_IN',
          reference_order_code: doc.doc_code,
          note: `Duyệt ${doc.doc_code} • Lô ${batchCode} • Giá vốn BQ: ${newWeightedCost.toLocaleString('vi-VN')}đ`,
          admin_email: admin?.email || null,
        });
      } else if (doc.doc_type === 'damage_out' || doc.doc_type === 'sale_out') {
        const qtyOut = Math.max(1, Math.floor(item.quantity));
        const variantBatches = batches.filter(
          (b) => b.warehouse_id === sourceWarehouseId && b.variant_id === variant.id
        );
        const alloc = allocateFefoBatches(variantBatches, qtyOut, item.batch_id);
        if (!alloc.ok) {
          return {
            ok: false,
            status: 400,
            error: `SKU ${variant.sku}: ${alloc.error}`,
          };
        }
        for (const chunk of alloc.allocations) {
          const b = batches.find((row) => row.id === chunk.batch_id);
          if (b) {
            b.on_hand_qty = Math.max(0, b.on_hand_qty - chunk.quantity);
            b.updated_at = nowIso;
          }
        }
        const qtyAfter = syncVariantTotalFromBatches(variant.id);
        ctx.appendInventoryLog({
          variant_id: variant.id,
          sku: variant.sku,
          product_title: product.title,
          variant_title: variant.title,
          delta_quantity: -qtyOut,
          quantity_before: qtyBefore,
          quantity_after: qtyAfter,
          reason: doc.doc_type === 'damage_out' ? 'DAMAGED' : 'ORDER_DEDUCT',
          reference_order_code: doc.doc_code,
          note: `Duyệt ${doc.doc_code}${doc.note ? ` • ${doc.note}` : ''}`,
          admin_email: admin?.email || null,
        });
      } else if (doc.doc_type === 'transfer') {
        const qtyMove = Math.max(1, Math.floor(item.quantity));
        const srcBatches = batches.filter(
          (b) => b.warehouse_id === sourceWarehouseId && b.variant_id === variant.id
        );
        const alloc = allocateFefoBatches(srcBatches, qtyMove, item.batch_id);
        if (!alloc.ok) {
          return { ok: false, status: 400, error: `SKU ${variant.sku}: ${alloc.error}` };
        }
        for (const chunk of alloc.allocations) {
          const src = batches.find((row) => row.id === chunk.batch_id);
          if (src) {
            src.on_hand_qty = Math.max(0, src.on_hand_qty - chunk.quantity);
            src.updated_at = nowIso;
          }
          const dest = batches.find(
            (row) =>
              row.warehouse_id === targetWarehouseId &&
              row.variant_id === variant.id &&
              row.batch_code === chunk.batch_code
          );
          if (dest) {
            dest.on_hand_qty += chunk.quantity;
            dest.updated_at = nowIso;
          } else {
            batches.push({
              id: nextId(batches),
              warehouse_id: targetWarehouseId,
              variant_id: variant.id,
              batch_code: chunk.batch_code,
              expiry_date: chunk.expiry_date,
              unit_cost: chunk.unit_cost,
              on_hand_qty: chunk.quantity,
              reserved_qty: 0,
              status: 'active',
              created_at: nowIso,
              updated_at: nowIso,
            });
          }
        }
        syncVariantTotalFromBatches(variant.id);
      } else if (doc.doc_type === 'stocktake') {
        const countedQty = Math.max(0, Math.floor(item.quantity));
        const targetBatch =
          (item.batch_id ? batches.find((b) => b.id === item.batch_id) : null) ||
          sortBatchesFefo(
            batches.filter((b) => b.warehouse_id === targetWarehouseId && b.variant_id === variant.id)
          )[0];

        if (targetBatch) {
          targetBatch.on_hand_qty = countedQty;
          targetBatch.updated_at = nowIso;
        } else {
          batches.push({
            id: nextId(batches),
            warehouse_id: targetWarehouseId,
            variant_id: variant.id,
            batch_code: item.batch_code || `LOT-ST-${variant.id}`,
            expiry_date: item.expiry_date || null,
            unit_cost: Number(variant.cost_price) || Math.round(variant.price * 0.65),
            on_hand_qty: countedQty,
            reserved_qty: 0,
            status: 'active',
            created_at: nowIso,
            updated_at: nowIso,
          });
        }
        const qtyAfter = syncVariantTotalFromBatches(variant.id);
        ctx.appendInventoryLog({
          variant_id: variant.id,
          sku: variant.sku,
          product_title: product.title,
          variant_title: variant.title,
          delta_quantity: qtyAfter - qtyBefore,
          quantity_before: qtyBefore,
          quantity_after: qtyAfter,
          reason: 'MANUAL_ADJUST',
          reference_order_code: doc.doc_code,
          note: `Kiểm kê ${doc.doc_code}: ${qtyBefore} -> ${qtyAfter}`,
          admin_email: admin?.email || null,
        });
      }
    }

    doc.status = 'approved';
    doc.approved_by = admin?.email || 'system';
    doc.approved_at = nowIso;

    if (kvConfig.is_enabled === 1 && kvConfig.sync_inventory === 1 && kvConfig.inventory_source === 'system') {
      enqueueKiotVietJob({
        direction: 'push',
        entity_type: 'inventory',
        entity_id: doc.doc_code,
        action: doc.doc_type,
        payload: {
          doc_code: doc.doc_code,
          doc_type: doc.doc_type,
          items: doc.items,
        },
      });
    }

    ctx.recordAudit(
      admin,
      'WMS_DOC_APPROVE',
      'stock_document',
      doc.doc_code,
      `Duyệt phiếu kho ${doc.doc_code} (${doc.doc_type}) • ${doc.total_qty} SP`
    );

    return { ok: true, doc };
  };

  // ============================================================================
  // 4.1 POS & CUSTOMER DEBT ROUTES
  // ============================================================================

  app.get(
    '/api/admin/pos/bootstrap',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('pos'),
    (_req: AdminAuthedRequest, res: Response) => {
      const allProducts = ctx.getProducts().filter((p) => p.status === 'active');
      const enrichedBatches = sortBatchesFefo(batches.filter((b) => b.status === 'active')).map(
        enrichBatch
      );
      const bankConfig = normalizeBankConfig(ctx.getStoreSettings().bank_config);

      res.json({
        warehouses: warehouses.filter((w) => w.is_active === 1),
        products: allProducts,
        batches: enrichedBatches,
        customers: ctx.getCustomers(),
        held_carts: heldCarts.map((hc) => ({
          ...hc,
          items: (() => {
            try {
              return JSON.parse(hc.items_json) as PosCartItemPayload[];
            } catch {
              return [];
            }
          })(),
        })),
        bank_config: bankConfig,
      });
    }
  );

  app.get(
    '/api/admin/pos/held-carts',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('pos'),
    (_req: AdminAuthedRequest, res: Response) => {
      res.json({
        held_carts: heldCarts.map((hc) => ({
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
  );

  app.post(
    '/api/admin/pos/held-carts',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('pos'),
    (req: AdminAuthedRequest, res: Response) => {
      const items = Array.isArray(req.body?.items) ? (req.body.items as PosCartItemPayload[]) : [];
      if (items.length === 0) {
        res.status(400).json({ error: 'Giỏ hàng lưu tạm phải có ít nhất 1 sản phẩm.' });
        return;
      }
      const now = new Date().toISOString();
      const idParam = Number(req.body?.id || 0);
      const label =
        String(req.body?.cart_label || '').trim() ||
        `Đơn tạm #${heldCarts.length + 1} (${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`;

      if (idParam > 0) {
        const existing = heldCarts.find((c) => c.id === idParam);
        if (existing) {
          existing.cart_label = label;
          existing.customer_id = req.body?.customer_id ? Number(req.body.customer_id) : null;
          existing.customer_name = req.body?.customer_name ? String(req.body.customer_name).trim() : null;
          existing.customer_phone = req.body?.customer_phone ? String(req.body.customer_phone).trim() : null;
          existing.items_json = JSON.stringify(items);
          existing.discount_amount = Math.max(0, Number(req.body?.discount_amount) || 0);
          existing.note = req.body?.note ? String(req.body.note).trim() : null;
          existing.updated_at = now;
          res.json({ held_cart: { ...existing, items } });
          return;
        }
      }

      const created: PosHeldCart = {
        id: nextId(heldCarts),
        cart_label: label,
        cashier_email: req.adminUser?.email || 'pos@thucduongphuctho.net',
        customer_id: req.body?.customer_id ? Number(req.body.customer_id) : null,
        customer_name: req.body?.customer_name ? String(req.body.customer_name).trim() : null,
        customer_phone: req.body?.customer_phone ? String(req.body.customer_phone).trim() : null,
        items_json: JSON.stringify(items),
        discount_amount: Math.max(0, Number(req.body?.discount_amount) || 0),
        note: req.body?.note ? String(req.body.note).trim() : null,
        created_at: now,
        updated_at: now,
      };
      heldCarts.unshift(created);
      res.status(201).json({ held_cart: { ...created, items } });
    }
  );

  app.delete(
    '/api/admin/pos/held-carts/:id',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('pos'),
    (req: AdminAuthedRequest, res: Response) => {
      const id = Number(req.params.id);
      const idx = heldCarts.findIndex((c) => c.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Không tìm thấy đơn lưu tạm.' });
        return;
      }
      heldCarts.splice(idx, 1);
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/pos/checkout',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('pos'),
    (req: AdminAuthedRequest, res: Response) => {
      const warehouseId = Number(req.body?.warehouse_id || 1);
      const rawItems = Array.isArray(req.body?.items) ? (req.body.items as PosCartItemPayload[]) : [];
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'Giỏ hàng POS trống. Vui lòng chọn sản phẩm.' });
        return;
      }

      // Step 1: Pre-validate FEFO stock allocation for ALL items (atomic rollback safety)
      const plannedAllocations: Array<{
        item: PosCartItemPayload;
        product: Product;
        variant: Product['variants'][number];
        allocations: Array<{ batch_id: number; batch_code: string; expiry_date: string | null; quantity: number; unit_cost: number }>;
      }> = [];

      for (const rawItem of rawItems) {
        const qty = Math.floor(Number(rawItem.quantity) || 0);
        if (qty <= 0) {
          res.status(400).json({ error: 'Số lượng sản phẩm phải lớn hơn 0.' });
          return;
        }
        const found = findProductAndVariant(Number(rawItem.variant_id));
        if (!found) {
          res.status(404).json({ error: `Không tìm thấy biến thể #${rawItem.variant_id}.` });
          return;
        }
        const variantBatches = batches.filter(
          (b) => b.warehouse_id === warehouseId && b.variant_id === found.variant.id
        );
        const alloc = allocateFefoBatches(variantBatches, qty, rawItem.batch_id);
        if (!alloc.ok) {
          res.status(400).json({
            error: `Không thể xuất "${found.product.title}" (${found.variant.sku}): ${alloc.error}`,
          });
          return;
        }
        plannedAllocations.push({
          item: { ...rawItem, quantity: qty },
          product: found.product,
          variant: found.variant,
          allocations: alloc.allocations,
        });
      }

      // Step 2: Calculate deterministic totals
      const subtotal = plannedAllocations.reduce((sum, entry) => {
        const linePrice = Math.max(0, Number(entry.item.unit_price ?? entry.variant.price));
        const lineDiscount = Math.max(0, Number(entry.item.discount_amount) || 0);
        return sum + Math.max(0, linePrice * entry.item.quantity - lineDiscount);
      }, 0);
      const orderDiscount = Math.max(0, Number(req.body?.discount_amount) || 0);
      const shippingFee = Math.max(0, Number(req.body?.shipping_fee) || 0);
      const totalPrice = Math.max(0, subtotal - orderDiscount + shippingFee);

      const paymentMethodRaw = String(req.body?.payment_method || 'CASH').toUpperCase();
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

      const paidAmountInput =
        req.body?.paid_amount !== undefined ? Math.max(0, Number(req.body.paid_amount) || 0) : null;
      let paidAmount = totalPrice;
      if (paymentMethod === 'DEBT') {
        paidAmount = 0;
      } else if (paymentMethod === 'SPLIT' && paidAmountInput !== null) {
        paidAmount = Math.min(totalPrice, paidAmountInput);
      } else if (paymentMethod === 'COD') {
        paidAmount = 0;
      } else if (paidAmountInput !== null) {
        paidAmount = Math.min(totalPrice, paidAmountInput);
      }
      const debtAmount = paymentMethod === 'COD' ? 0 : Math.max(0, totalPrice - paidAmount);

      // Step 3: Resolve or upsert Customer
      const allCustomers = ctx.getCustomers();
      let customer: Customer | undefined;
      if (req.body?.customer_id) {
        customer = allCustomers.find((c) => c.id === Number(req.body.customer_id));
      }
      const customerPhoneInput = String(req.body?.customer_phone || '').trim();
      const customerNameInput = String(req.body?.customer_name || '').trim();
      if (!customer && customerPhoneInput) {
        const norm = normalizeVnPhone(customerPhoneInput);
        customer = allCustomers.find((c) => normalizeVnPhone(c.phone) === norm);
      }
      if (!customer && (customerPhoneInput || customerNameInput)) {
        const createdCustomer: Customer = {
          id: nextId(allCustomers),
          email: String(req.body?.customer_email || '').trim(),
          phone: customerPhoneInput,
          full_name: customerNameInput || 'Khách lẻ tại quầy',
          accepts_marketing: 0,
          orders_count: 0,
          total_spent: 0,
          debt_balance: 0,
          customer_group: 'retail',
          created_at: new Date().toISOString(),
        };
        allCustomers.unshift(createdCustomer);
        customer = createdCustomer;
      }

      if (debtAmount > 0 && !customer) {
        res.status(400).json({
          error: 'Vui lòng chọn hoặc nhập thông tin khách hàng (Tên + SĐT) khi ghi công nợ.',
        });
        return;
      }

      // Step 4: Deduct FEFO batches, sync variant inventory, create stock_document + inventory_logs
      const nowIso = new Date().toISOString();
      const allOrders = ctx.getOrders();
      const orderId = nextId(allOrders);
      const orderCode = generateDocCode('POS');
      const docItems: StockDocumentItem[] = [];
      const orderItems: OrderItem[] = [];
      let nextItemId = 1;

      for (const plan of plannedAllocations) {
        const qtyBefore = plan.variant.inventory_quantity;
        for (const chunk of plan.allocations) {
          const b = batches.find((row) => row.id === chunk.batch_id);
          if (b) {
            b.on_hand_qty = Math.max(0, b.on_hand_qty - chunk.quantity);
            b.updated_at = nowIso;
          }
          docItems.push({
            variant_id: plan.variant.id,
            sku: plan.variant.sku,
            product_title: plan.product.title,
            variant_title: plan.variant.title,
            batch_id: chunk.batch_id,
            batch_code: chunk.batch_code,
            expiry_date: chunk.expiry_date,
            quantity: chunk.quantity,
            unit_cost: chunk.unit_cost,
            line_total: chunk.quantity * chunk.unit_cost,
          });
        }
        const qtyAfter = syncVariantTotalFromBatches(plan.variant.id);
        const batchSummary = plan.allocations
          .map((a) => `${a.batch_code}${a.expiry_date ? ` (HSD ${a.expiry_date})` : ''} x${a.quantity}`)
          .join(', ');

        ctx.appendInventoryLog({
          variant_id: plan.variant.id,
          sku: plan.variant.sku,
          product_title: plan.product.title,
          variant_title: plan.variant.title,
          delta_quantity: -plan.item.quantity,
          quantity_before: qtyBefore,
          quantity_after: qtyAfter,
          reason: 'ORDER_DEDUCT',
          reference_order_code: orderCode,
          note: `Bán POS ${orderCode} • FEFO: ${batchSummary}`,
          admin_email: req.adminUser?.email || null,
        });

        orderItems.push({
          id: nextItemId++,
          order_id: orderId,
          product_id: plan.product.id,
          variant_id: plan.variant.id,
          title_snapshot: plan.product.title,
          variant_title_snapshot: plan.variant.title,
          sku_snapshot: plan.variant.sku,
          unit_price: Math.max(0, Number(plan.item.unit_price ?? plan.variant.price)),
          quantity: plan.item.quantity,
          is_gift: 0,
          image_src: plan.product.images[0]?.src,
        });
      }

      const saleDoc: StockDocument = {
        id: nextId(stockDocuments),
        doc_code: generateDocCode('PX-POS'),
        doc_type: 'sale_out',
        status: 'approved',
        source_warehouse_id: warehouseId,
        target_warehouse_id: null,
        reference_order_code: orderCode,
        total_qty: docItems.reduce((s, i) => s + i.quantity, 0),
        total_value: docItems.reduce((s, i) => s + i.line_total, 0),
        note: `Xuất bán hàng POS ${orderCode}`,
        created_by: req.adminUser?.email || null,
        approved_by: req.adminUser?.email || null,
        approved_at: nowIso,
        created_at: nowIso,
        items: docItems,
      };
      stockDocuments.unshift(saleDoc);

      // Step 5: Create Order
      const createShipmentPayload = req.body?.create_shipment as
        | { carrier?: ShipmentCarrierCode; weight_grams?: number; cod_amount?: number; service_name?: string }
        | undefined;

      const financialStatus =
        paidAmount >= totalPrice ? 'paid' : paidAmount > 0 ? 'partial' : 'pending';
      const fulfillmentStatus = createShipmentPayload ? 'packing' : 'delivered';

      const vietqrInfo =
        paymentMethod === 'BANK_TRANSFER_VIETQR' || paymentMethod === 'SPLIT'
          ? buildVietQrInfo({
              orderCode,
              customerPhone: customer?.phone || customerPhoneInput || '',
              amount: paidAmount > 0 ? paidAmount : totalPrice,
              bankConfig: ctx.getStoreSettings().bank_config,
              qrSvgDataUri: '',
            })
          : undefined;

      const newOrder: Order = {
        id: orderId,
        order_code: orderCode,
        customer_id: customer?.id ?? null,
        customer_name: customer?.full_name || customerNameInput || 'Khách lẻ tại quầy',
        customer_phone: customer?.phone || customerPhoneInput || '',
        customer_email: customer?.email || '',
        shipping_address_json: JSON.stringify({
          recipient_name: customer?.full_name || customerNameInput || 'Khách lẻ tại quầy',
          phone: customer?.phone || customerPhoneInput || '',
          street_address: createShipmentPayload
            ? String(req.body?.shipping_address || 'Giao theo địa chỉ khách hàng')
            : 'Mua trực tiếp tại Cửa hàng Phúc Thọ',
        }),
        subtotal_price: subtotal,
        discount_amount: orderDiscount,
        shipping_fee: shippingFee,
        total_price: totalPrice,
        payment_method: paymentMethod,
        financial_status: financialStatus,
        fulfillment_status: fulfillmentStatus,
        shipping_carrier: createShipmentPayload?.carrier
          ? mapCarrierCodeToOrderCarrier(createShipmentPayload.carrier)
          : null,
        tracking_code: null,
        promo_code: null,
        customer_note: req.body?.note ? String(req.body.note).trim() : null,
        admin_note: `POS • Thu ngân: ${req.adminUser?.full_name || req.adminUser?.email || 'Admin'}`,
        payment_verified_at: financialStatus === 'paid' ? nowIso : null,
        channel: 'pos',
        warehouse_id: warehouseId,
        paid_amount: paidAmount,
        debt_amount: debtAmount,
        sync_source: 'system',
        created_at: nowIso,
        items: orderItems,
        vietqr_info: vietqrInfo,
      };
      allOrders.unshift(newOrder);

      // Step 6: Update Customer totals & debt ledger
      if (customer) {
        customer.orders_count = (customer.orders_count || 0) + 1;
        customer.total_spent = (customer.total_spent || 0) + totalPrice;
        if (debtAmount > 0) {
          const beforeDebt = Number(customer.debt_balance) || 0;
          const afterDebt = beforeDebt + debtAmount;
          customer.debt_balance = afterDebt;
          debtLedger.unshift({
            id: nextId(debtLedger),
            customer_id: customer.id,
            entry_type: 'order_debt',
            amount: debtAmount,
            balance_before: beforeDebt,
            balance_after: afterDebt,
            reference_code: orderCode,
            payment_method: paymentMethod,
            note: `Công nợ từ đơn POS ${orderCode}`,
            created_by: req.adminUser?.email || null,
            created_at: nowIso,
          });
        }
      }

      // Step 7: Optional Shipment creation from POS
      let createdShipment: Shipment | null = null;
      if (createShipmentPayload && VALID_CARRIERS.includes(createShipmentPayload.carrier || 'ghn')) {
        const carrier = createShipmentPayload.carrier || 'ghn';
        const trackingCode = generateTrackingCode(carrier);
        createdShipment = {
          id: nextId(shipments),
          order_id: newOrder.id,
          order_code: newOrder.order_code,
          customer_name: newOrder.customer_name,
          customer_phone: newOrder.customer_phone,
          carrier,
          tracking_code: trackingCode,
          service_name: createShipmentPayload.service_name || 'Chuẩn',
          weight_grams: Math.max(100, Number(createShipmentPayload.weight_grams) || 500),
          cod_amount:
            createShipmentPayload.cod_amount !== undefined
              ? Math.max(0, Number(createShipmentPayload.cod_amount) || 0)
              : paymentMethod === 'COD'
                ? totalPrice
                : 0,
          shipping_fee: shippingFee,
          status: 'created',
          restocked_on_return: 0,
          created_by: req.adminUser?.email || null,
          created_at: nowIso,
          updated_at: nowIso,
        };
        shipments.unshift(createdShipment);
        newOrder.tracking_code = trackingCode;
      }

      // Step 8: Clear held cart if checked out from a held cart
      const heldCartId = Number(req.body?.held_cart_id || 0);
      if (heldCartId > 0) {
        const hcIdx = heldCarts.findIndex((c) => c.id === heldCartId);
        if (hcIdx >= 0) heldCarts.splice(hcIdx, 1);
      }

      // Step 9: Enqueue KiotViet sync job if enabled
      if (kvConfig.is_enabled === 1 && (kvConfig.sync_orders === 1 || kvConfig.sync_invoices === 1)) {
        enqueueKiotVietJob({
          direction: 'push',
          entity_type: kvConfig.sync_invoices === 1 ? 'invoice' : 'order',
          entity_id: newOrder.order_code,
          action: 'create',
          payload: {
            order_code: newOrder.order_code,
            total_price: newOrder.total_price,
            paid_amount: paidAmount,
            debt_amount: debtAmount,
            items: newOrder.items,
          },
        });
      }

      ctx.recordAudit(
        req.adminUser,
        'POS_CHECKOUT',
        'order',
        newOrder.order_code,
        `Bán POS ${newOrder.order_code} • ${totalPrice.toLocaleString('vi-VN')}đ (Đã thu: ${paidAmount.toLocaleString('vi-VN')}đ, Nợ: ${debtAmount.toLocaleString('vi-VN')}đ)`
      );

      res.status(201).json({
        order: newOrder,
        stock_document: saleDoc,
        shipment: createdShipment,
        customer: customer || null,
      });
    }
  );

  app.get(
    '/api/admin/customers/:id/debt-ledger',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('crm'),
    (req: AdminAuthedRequest, res: Response) => {
      const customerId = Number(req.params.id);
      const customer = ctx.getCustomers().find((c) => c.id === customerId);
      if (!customer) {
        res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
        return;
      }
      res.json({
        customer,
        entries: debtLedger.filter((e) => e.customer_id === customerId),
      });
    }
  );

  app.post(
    '/api/admin/customers/:id/debt-payment',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      if (
        !req.adminUser ||
        (!canAccessAdminModule(req.adminUser.role, 'crm') &&
          !canAccessAdminModule(req.adminUser.role, 'pos'))
      ) {
        res.status(403).json({ error: 'Bạn không có quyền thu công nợ khách hàng.' });
        return;
      }
      const customerId = Number(req.params.id);
      const customer = ctx.getCustomers().find((c) => c.id === customerId);
      if (!customer) {
        res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
        return;
      }
      const amount = Math.round(Number(req.body?.amount) || 0);
      if (amount <= 0) {
        res.status(400).json({ error: 'Số tiền thu công nợ phải lớn hơn 0.' });
        return;
      }
      const before = Number(customer.debt_balance) || 0;
      const applied = Math.min(before > 0 ? before : amount, amount);
      const after = Math.max(0, before - amount);
      customer.debt_balance = after;

      const entry: CustomerDebtEntry = {
        id: nextId(debtLedger),
        customer_id: customer.id,
        entry_type: 'payment_in',
        amount,
        balance_before: before,
        balance_after: after,
        reference_code: generateDocCode('PT-CN'),
        payment_method: String(req.body?.payment_method || 'CASH').toUpperCase(),
        note: String(req.body?.note || 'Thu công nợ khách hàng').trim(),
        created_by: req.adminUser.email,
        created_at: new Date().toISOString(),
      };
      debtLedger.unshift(entry);

      ctx.recordAudit(
        req.adminUser,
        'DEBT_PAYMENT',
        'customer',
        customer.id,
        `Thu công nợ ${customer.full_name}: ${applied.toLocaleString('vi-VN')}đ (Còn nợ: ${after.toLocaleString('vi-VN')}đ)`
      );

      res.status(201).json({ customer, entry });
    }
  );

  // ============================================================================
  // 4.2 WMS FEFO, STOCK DOCUMENTS & IMPORT/EXPORT ROUTES
  // ============================================================================

  app.get(
    '/api/admin/wms/batches',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (req: AdminAuthedRequest, res: Response) => {
      const warehouseId = req.query.warehouse_id ? Number(req.query.warehouse_id) : null;
      const variantId = req.query.variant_id ? Number(req.query.variant_id) : null;
      const expiringDays = req.query.expiring_days ? Number(req.query.expiring_days) : null;
      const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let list = sortBatchesFefo(batches).map(enrichBatch);
      if (warehouseId) list = list.filter((b) => b.warehouse_id === warehouseId);
      if (variantId) list = list.filter((b) => b.variant_id === variantId);
      if (statusFilter && statusFilter !== 'all') list = list.filter((b) => b.status === statusFilter);
      if (expiringDays !== null && Number.isFinite(expiringDays)) {
        list = list.filter(
          (b) => b.days_to_expiry !== null && b.days_to_expiry !== undefined && b.days_to_expiry <= expiringDays
        );
      }
      if (q) {
        list = list.filter(
          (b) =>
            (b.sku || '').toLowerCase().includes(q) ||
            (b.product_title || '').toLowerCase().includes(q) ||
            b.batch_code.toLowerCase().includes(q)
        );
      }

      const summary = {
        total_batches: list.length,
        total_on_hand: list.reduce((s, b) => s + b.on_hand_qty, 0),
        total_reserved: list.reduce((s, b) => s + b.reserved_qty, 0),
        total_available: list.reduce((s, b) => s + (b.available_qty || 0), 0),
        expiring_30d_count: list.filter(
          (b) => b.days_to_expiry !== null && b.days_to_expiry !== undefined && b.days_to_expiry >= 0 && b.days_to_expiry <= 30 && b.on_hand_qty > 0
        ).length,
        expired_count: list.filter(
          (b) => b.days_to_expiry !== null && b.days_to_expiry !== undefined && b.days_to_expiry < 0 && b.on_hand_qty > 0
        ).length,
      };

      res.json({ warehouses, batches: list, summary });
    }
  );

  app.get(
    '/api/admin/wms/documents',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (_req: AdminAuthedRequest, res: Response) => {
      res.json({ documents: stockDocuments, warehouses });
    }
  );

  app.post(
    '/api/admin/wms/documents',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (req: AdminAuthedRequest, res: Response) => {
      const docType = String(req.body?.doc_type || 'purchase_in') as StockDocumentType;
      if (!VALID_DOC_TYPES.includes(docType)) {
        res.status(400).json({ error: 'Loại phiếu kho không hợp lệ.' });
        return;
      }
      const rawItems = Array.isArray(req.body?.items) ? (req.body.items as StockDocumentItem[]) : [];
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'Phiếu kho cần ít nhất 1 dòng sản phẩm.' });
        return;
      }

      const normalizedItems: StockDocumentItem[] = [];
      for (const raw of rawItems) {
        const found = findProductAndVariant(Number(raw.variant_id));
        if (!found) {
          res.status(400).json({ error: `Biến thể #${raw.variant_id} không tồn tại.` });
          return;
        }
        const qty = Math.floor(Number(raw.quantity) || 0);
        if (docType !== 'stocktake' && qty <= 0) {
          res.status(400).json({ error: `Số lượng của ${found.variant.sku} phải lớn hơn 0.` });
          return;
        }
        const unitCost = Math.max(0, Number(raw.unit_cost) || Number(found.variant.cost_price) || 0);
        normalizedItems.push({
          variant_id: found.variant.id,
          sku: found.variant.sku,
          product_title: found.product.title,
          variant_title: found.variant.title,
          batch_id: raw.batch_id ? Number(raw.batch_id) : null,
          batch_code: raw.batch_code ? String(raw.batch_code).trim() : null,
          expiry_date: raw.expiry_date ? String(raw.expiry_date).trim() : null,
          quantity: qty,
          unit_cost: unitCost,
          line_total: qty * unitCost,
        });
      }

      const prefixMap: Record<StockDocumentType, string> = {
        purchase_in: 'GRN',
        sale_out: 'PX',
        return_in: 'PN-TH',
        damage_out: 'PX-HUY',
        transfer: 'CK',
        stocktake: 'KK',
      };

      const doc: StockDocument = {
        id: nextId(stockDocuments),
        doc_code: generateDocCode(prefixMap[docType] || 'WMS'),
        doc_type: docType,
        status: 'draft',
        source_warehouse_id: Number(req.body?.source_warehouse_id || 1),
        target_warehouse_id: Number(req.body?.target_warehouse_id || 1),
        supplier_name: req.body?.supplier_name ? String(req.body.supplier_name).trim() : null,
        reference_order_code: req.body?.reference_order_code
          ? String(req.body.reference_order_code).trim()
          : null,
        total_qty: normalizedItems.reduce((s, i) => s + i.quantity, 0),
        total_value: normalizedItems.reduce((s, i) => s + i.line_total, 0),
        note: req.body?.note ? String(req.body.note).trim() : null,
        created_by: req.adminUser?.email || null,
        created_at: new Date().toISOString(),
        items: normalizedItems,
      };
      stockDocuments.unshift(doc);

      if (req.body?.auto_approve === true && canApproveStockDocs(req.adminUser)) {
        const approved = approveStockDocumentInternal(doc, req.adminUser);
        if (!approved.ok) {
          stockDocuments.shift();
          res.status(approved.status).json({ error: approved.error });
          return;
        }
        res.status(201).json({ document: approved.doc });
        return;
      }

      ctx.recordAudit(
        req.adminUser,
        'WMS_DOC_CREATE',
        'stock_document',
        doc.doc_code,
        `Tạo phiếu nháp ${doc.doc_code} (${doc.doc_type})`
      );
      res.status(201).json({ document: doc });
    }
  );

  app.post(
    '/api/admin/wms/documents/:id/approve',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (req: AdminAuthedRequest, res: Response) => {
      if (!canApproveStockDocs(req.adminUser)) {
        res.status(403).json({
          error: 'Chỉ Quản lý (Manager), Admin hoặc Chủ cửa hàng mới có quyền duyệt phiếu kho.',
        });
        return;
      }
      const docId = Number(req.params.id);
      const doc = stockDocuments.find((d) => d.id === docId);
      if (!doc) {
        res.status(404).json({ error: 'Không tìm thấy phiếu kho.' });
        return;
      }
      const result = approveStockDocumentInternal(doc, req.adminUser);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ document: result.doc });
    }
  );

  const buildVariantLookupMap = (): Map<string, VariantLookupMeta> => {
    const map = new Map<string, VariantLookupMeta>();
    for (const p of ctx.getProducts()) {
      for (const v of p.variants) {
        if (v.sku) {
          map.set(v.sku.trim().toUpperCase(), {
            variant_id: v.id,
            product_id: p.id,
            product_title: p.title,
            variant_title: v.title,
            sku: v.sku,
            cost_price: Number(v.cost_price) || Number(p.cost_price) || Math.round(v.price * 0.65),
          });
        }
      }
    }
    return map;
  };

  app.post(
    '/api/admin/wms/import/preview',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (req: AdminAuthedRequest, res: Response) => {
      let rawRows: Array<Record<string, unknown>> = [];
      if (typeof req.body?.csv_text === 'string' && req.body.csv_text.trim()) {
        rawRows = parseCsvText(req.body.csv_text);
      } else if (Array.isArray(req.body?.rows)) {
        rawRows = req.body.rows as Array<Record<string, unknown>>;
      }
      if (rawRows.length === 0) {
        res.status(400).json({ error: 'Không có dòng dữ liệu nào để kiểm tra.' });
        return;
      }
      const warehouseMap = new Map(warehouses.map((w) => [w.code.toUpperCase(), w]));
      const preview = validateWmsImportRows(rawRows, buildVariantLookupMap(), warehouseMap);
      res.json(preview);
    }
  );

  app.post(
    '/api/admin/wms/import/commit',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (req: AdminAuthedRequest, res: Response) => {
      if (!canApproveStockDocs(req.adminUser)) {
        res.status(403).json({
          error: 'Chỉ Quản lý hoặc Admin mới có quyền xác nhận Import nhập kho.',
        });
        return;
      }
      const rawRows = Array.isArray(req.body?.rows)
        ? (req.body.rows as Array<Record<string, unknown>>)
        : [];
      const warehouseMap = new Map(warehouses.map((w) => [w.code.toUpperCase(), w]));
      const validated = validateWmsImportRows(rawRows, buildVariantLookupMap(), warehouseMap);
      if (validated.valid_rows.length === 0) {
        res.status(400).json({
          error: 'Không có dòng hợp lệ nào để nhập kho.',
          error_rows: validated.error_rows,
        });
        return;
      }

      const items: StockDocumentItem[] = validated.valid_rows.map((r) => ({
        variant_id: r.variant_id!,
        sku: r.sku,
        product_title: r.product_title,
        batch_code: r.batch_code,
        expiry_date: r.expiry_date || null,
        quantity: r.quantity,
        unit_cost: r.unit_cost,
        line_total: r.quantity * r.unit_cost,
      }));

      const doc: StockDocument = {
        id: nextId(stockDocuments),
        doc_code: generateDocCode('GRN-IMP'),
        doc_type: 'purchase_in',
        status: 'draft',
        source_warehouse_id: 1,
        target_warehouse_id: 1,
        supplier_name: String(req.body?.supplier_name || 'Import CSV/JSON').trim(),
        total_qty: items.reduce((s, i) => s + i.quantity, 0),
        total_value: items.reduce((s, i) => s + i.line_total, 0),
        note: String(req.body?.note || `Import ${items.length} dòng hợp lệ`).trim(),
        created_by: req.adminUser?.email || null,
        created_at: new Date().toISOString(),
        items,
      };
      stockDocuments.unshift(doc);

      const approved = approveStockDocumentInternal(doc, req.adminUser);
      if (!approved.ok) {
        stockDocuments.shift();
        res.status(approved.status).json({ error: approved.error });
        return;
      }

      res.status(201).json({
        document: approved.doc,
        imported_count: validated.valid_rows.length,
        skipped_error_count: validated.error_rows.length,
      });
    }
  );

  app.get(
    '/api/admin/wms/export',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('inventory'),
    (req: AdminAuthedRequest, res: Response) => {
      const exportType = String(req.query.type || 'batches').toLowerCase();
      const format = String(req.query.format || 'csv').toLowerCase();

      let headers: string[] = [];
      let rows: Array<Array<unknown>> = [];
      let filename = `phuctho-${exportType}-${new Date().toISOString().slice(0, 10)}.csv`;

      if (exportType === 'documents') {
        headers = ['doc_code', 'doc_type', 'status', 'supplier_name', 'total_qty', 'total_value', 'approved_by', 'created_at'];
        rows = stockDocuments.map((d) => [
          d.doc_code,
          d.doc_type,
          d.status,
          d.supplier_name || '',
          d.total_qty,
          d.total_value,
          d.approved_by || '',
          d.created_at,
        ]);
      } else if (exportType === 'cod') {
        headers = ['batch_code', 'order_code', 'tracking_code', 'carrier', 'expected_cod', 'received_cod', 'carrier_fee', 'discrepancy_amount', 'status'];
        rows = codReconciliations.map((c) => [
          c.batch_code,
          c.order_code,
          c.tracking_code,
          c.carrier,
          c.expected_cod,
          c.received_cod,
          c.carrier_fee,
          c.discrepancy_amount,
          c.status,
        ]);
      } else if (exportType === 'debt') {
        headers = ['customer_id', 'entry_type', 'amount', 'balance_before', 'balance_after', 'reference_code', 'payment_method', 'note', 'created_at'];
        rows = debtLedger.map((e) => [
          e.customer_id,
          e.entry_type,
          e.amount,
          e.balance_before,
          e.balance_after,
          e.reference_code || '',
          e.payment_method || '',
          e.note || '',
          e.created_at,
        ]);
      } else {
        headers = ['warehouse_code', 'sku', 'product_title', 'batch_code', 'expiry_date', 'on_hand_qty', 'reserved_qty', 'available_qty', 'unit_cost', 'status'];
        rows = sortBatchesFefo(batches)
          .map(enrichBatch)
          .map((b) => [
            warehouses.find((w) => w.id === b.warehouse_id)?.code || 'WH-MAIN',
            b.sku || '',
            b.product_title || '',
            b.batch_code,
            b.expiry_date || '',
            b.on_hand_qty,
            b.reserved_qty,
            b.available_qty ?? 0,
            b.unit_cost,
            b.status,
          ]);
      }

      if (format === 'json') {
        res.json({ headers, rows, filename });
        return;
      }

      const csv = buildCsvContent(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
    }
  );

  // ============================================================================
  // 4.3 SHIPPING & COD RECONCILIATION ROUTES
  // ============================================================================

  const applyShipmentStatusUpdate = (
    shipment: Shipment,
    nextStatus: ShipmentStatus,
    actor: AdminUser | undefined,
    restockOnReturn: boolean = true
  ): Shipment => {
    shipment.status = nextStatus;
    shipment.updated_at = new Date().toISOString();

    const order = ctx.getOrders().find((o) => o.id === shipment.order_id);
    if (order) {
      if (nextStatus === 'created' || nextStatus === 'picked') {
        order.fulfillment_status = 'packing';
      } else if (nextStatus === 'in_transit' || nextStatus === 'returning') {
        order.fulfillment_status = 'shipping';
      } else if (nextStatus === 'delivered') {
        order.fulfillment_status = 'delivered';
        if (order.payment_method === 'COD' && order.financial_status !== 'paid') {
          order.financial_status = 'paid';
          order.paid_amount = order.total_price;
          order.payment_verified_at = shipment.updated_at;
        }
      } else if (nextStatus === 'returned') {
        order.fulfillment_status = 'returned';
        if (restockOnReturn && shipment.restocked_on_return === 0) {
          ctx.restockOrderItemsIfNeeded(
            order,
            actor?.email || 'shipping-webhook',
            `Hoàn kho tự động do vận đơn ${shipment.tracking_code} hoàn hàng`
          );
          // Also restore on_hand_qty in earliest batch for each item
          for (const item of order.items) {
            if (item.is_gift) continue;
            const b = sortBatchesFefo(batches.filter((row) => row.variant_id === item.variant_id))[0];
            if (b) {
              b.on_hand_qty += Math.max(1, item.quantity);
              b.updated_at = shipment.updated_at;
            }
          }
          shipment.restocked_on_return = 1;
        }
      }
    }
    return shipment;
  };

  app.get(
    '/api/admin/shipments',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('orders'),
    (_req: AdminAuthedRequest, res: Response) => {
      res.json({ shipments });
    }
  );

  app.post(
    '/api/admin/shipments',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('orders'),
    (req: AdminAuthedRequest, res: Response) => {
      const orderId = Number(req.body?.order_id);
      const order = ctx.getOrders().find((o) => o.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Không tìm thấy đơn hàng để tạo vận đơn.' });
        return;
      }
      const carrier = String(req.body?.carrier || 'ghn').toLowerCase() as ShipmentCarrierCode;
      if (!VALID_CARRIERS.includes(carrier)) {
        res.status(400).json({ error: 'Đơn vị vận chuyển không hợp lệ.' });
        return;
      }

      const trackingCode =
        String(req.body?.tracking_code || '').trim() || generateTrackingCode(carrier);
      if (shipments.some((s) => s.tracking_code.toLowerCase() === trackingCode.toLowerCase())) {
        res.status(409).json({ error: `Mã vận đơn "${trackingCode}" đã tồn tại.` });
        return;
      }

      const nowIso = new Date().toISOString();
      const shipment: Shipment = {
        id: nextId(shipments),
        order_id: order.id,
        order_code: order.order_code,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        carrier,
        tracking_code: trackingCode,
        service_name: String(req.body?.service_name || 'Giao hàng tiêu chuẩn').trim(),
        weight_grams: Math.max(100, Number(req.body?.weight_grams) || 500),
        cod_amount:
          req.body?.cod_amount !== undefined
            ? Math.max(0, Number(req.body.cod_amount) || 0)
            : order.payment_method === 'COD'
              ? order.total_price
              : 0,
        shipping_fee:
          req.body?.shipping_fee !== undefined
            ? Math.max(0, Number(req.body.shipping_fee) || 0)
            : order.shipping_fee,
        status: 'created',
        restocked_on_return: 0,
        created_by: req.adminUser?.email || null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      shipments.unshift(shipment);

      order.shipping_carrier = mapCarrierCodeToOrderCarrier(carrier);
      order.tracking_code = trackingCode;
      if (order.fulfillment_status === 'unfulfilled') {
        order.fulfillment_status = 'packing';
      }

      ctx.recordAudit(
        req.adminUser,
        'SHIPMENT_CREATE',
        'shipment',
        trackingCode,
        `Tạo vận đơn ${trackingCode} (${carrier.toUpperCase()}) cho đơn ${order.order_code}`
      );
      res.status(201).json({ shipment, order });
    }
  );

  app.patch(
    '/api/admin/shipments/:id/status',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('orders'),
    (req: AdminAuthedRequest, res: Response) => {
      const id = Number(req.params.id);
      const shipment = shipments.find((s) => s.id === id);
      if (!shipment) {
        res.status(404).json({ error: 'Không tìm thấy vận đơn.' });
        return;
      }
      const nextStatus = String(req.body?.status || '') as ShipmentStatus;
      if (!VALID_SHIPMENT_STATUSES.includes(nextStatus)) {
        res.status(400).json({ error: 'Trạng thái vận đơn không hợp lệ.' });
        return;
      }
      const updated = applyShipmentStatusUpdate(
        shipment,
        nextStatus,
        req.adminUser,
        req.body?.restock_on_return !== false
      );
      ctx.recordAudit(
        req.adminUser,
        'SHIPMENT_STATUS_UPDATE',
        'shipment',
        shipment.tracking_code,
        `Cập nhật vận đơn ${shipment.tracking_code} -> ${nextStatus}`
      );
      res.json({ shipment: updated });
    }
  );

  app.post('/api/webhooks/shipping/:carrier', async (req: Request, res: Response) => {
    const carrier = String(req.params.carrier || '').toLowerCase() as ShipmentCarrierCode;
    const rawBody = JSON.stringify(req.body ?? {});
    const secret = process.env.SHIPPING_WEBHOOK_SECRET || '';
    const sigHeader =
      (req.headers['x-webhook-signature'] as string) ||
      (req.headers['x-signature'] as string) ||
      '';

    if (secret) {
      const valid = await verifyHmacSha256Hex(secret, rawBody, sigHeader);
      if (!valid) {
        res.status(401).json({ error: 'Chữ ký webhook vận chuyển không hợp lệ.' });
        return;
      }
    }

    const trackingCode = String(req.body?.tracking_code || req.body?.order_code || '').trim();
    const rawStatus = String(req.body?.status || '').toLowerCase() as ShipmentStatus;
    const shipment = shipments.find(
      (s) => s.tracking_code.toLowerCase() === trackingCode.toLowerCase()
    );
    if (!shipment) {
      res.status(404).json({ error: 'Không tìm thấy vận đơn khớp mã theo dõi.' });
      return;
    }
    if (!VALID_SHIPMENT_STATUSES.includes(rawStatus)) {
      res.status(400).json({ error: 'Trạng thái webhook vận chuyển không hợp lệ.' });
      return;
    }
    shipment.carrier_payload_json = rawBody;
    applyShipmentStatusUpdate(shipment, rawStatus, undefined, true);
    res.json({ ok: true, carrier, shipment });
  });

  app.get(
    '/api/admin/cod-reconciliations',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('orders'),
    (_req: AdminAuthedRequest, res: Response) => {
      const summary = {
        total_items: codReconciliations.length,
        expected_total: codReconciliations.reduce((s, i) => s + i.expected_cod, 0),
        received_total: codReconciliations.reduce((s, i) => s + i.received_cod, 0),
        fee_total: codReconciliations.reduce((s, i) => s + i.carrier_fee, 0),
        discrepancy_total: codReconciliations.reduce((s, i) => s + i.discrepancy_amount, 0),
        discrepancy_count: codReconciliations.filter((i) => i.status === 'discrepancy').length,
      };
      res.json({ items: codReconciliations, summary });
    }
  );

  app.post(
    '/api/admin/cod-reconciliations',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('orders'),
    (req: AdminAuthedRequest, res: Response) => {
      const rawItems = Array.isArray(req.body?.items)
        ? (req.body.items as Array<{
            shipment_id: number;
            received_cod: number;
            carrier_fee?: number;
            note?: string;
            resolve?: boolean;
          }>)
        : [];
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 vận đơn để đối soát COD.' });
        return;
      }

      const batchCode = String(req.body?.batch_code || '').trim() || generateDocCode('COD');
      const nowIso = new Date().toISOString();
      const created: CodReconciliationItem[] = [];

      for (const entry of rawItems) {
        const shipment = shipments.find((s) => s.id === Number(entry.shipment_id));
        if (!shipment) continue;
        const expected = Math.max(0, Number(shipment.cod_amount) || 0);
        const received = Math.max(0, Number(entry.received_cod) || 0);
        const carrierFee = Math.max(0, Number(entry.carrier_fee ?? shipment.shipping_fee) || 0);
        const discrepancy = received - expected;
        const status: CodReconciliationItem['status'] = entry.resolve
          ? 'resolved'
          : discrepancy === 0
            ? 'matched'
            : 'discrepancy';

        const item: CodReconciliationItem = {
          id: nextId(codReconciliations),
          batch_code: batchCode,
          shipment_id: shipment.id,
          order_code: shipment.order_code,
          tracking_code: shipment.tracking_code,
          carrier: shipment.carrier,
          expected_cod: expected,
          received_cod: received,
          carrier_fee: carrierFee,
          discrepancy_amount: discrepancy,
          status,
          note: entry.note ? String(entry.note).trim() : null,
          reconciled_by: req.adminUser?.email || null,
          reconciled_at: nowIso,
          created_at: nowIso,
        };
        codReconciliations.unshift(item);
        created.push(item);
      }

      ctx.recordAudit(
        req.adminUser,
        'COD_RECONCILE',
        'cod_reconciliation',
        batchCode,
        `Đối soát COD phiên ${batchCode}: ${created.length} vận đơn`
      );
      res.status(201).json({ batch_code: batchCode, items: created });
    }
  );

  // ============================================================================
  // 4.4 KIOTVIET 2-WAY SYNC & WEBHOOK ROUTES
  // ============================================================================

  app.get(
    '/api/admin/kiotviet/config',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    (_req: AdminAuthedRequest, res: Response) => {
      res.json({
        config: {
          ...kvConfig,
          credentials_configured: Boolean(
            process.env.KIOTVIET_CLIENT_ID && process.env.KIOTVIET_CLIENT_SECRET
          ),
          webhook_secret_configured: Boolean(process.env.KIOTVIET_WEBHOOK_SECRET),
        },
        stats: {
          mappings_count: kvMappings.length,
          pending_jobs: kvJobs.filter((j) => j.status === 'pending' || j.status === 'processing').length,
          success_jobs: kvJobs.filter((j) => j.status === 'success').length,
          failed_jobs: kvJobs.filter((j) => j.status === 'failed').length,
          dead_letter_jobs: kvJobs.filter((j) => j.status === 'dead_letter').length,
          webhook_events_count: kvWebhookEvents.length,
        },
      });
    }
  );

  app.put(
    '/api/admin/kiotviet/config',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    (req: AdminAuthedRequest, res: Response) => {
      if (!req.adminUser || !isFullPrivilegedRole(req.adminUser.role)) {
        res.status(403).json({
          error: 'Chỉ SuperAdmin, Chủ cửa hàng hoặc Admin mới được thay đổi cấu hình KiotViet.',
        });
        return;
      }
      if (req.body?.is_enabled !== undefined) kvConfig.is_enabled = req.body.is_enabled ? 1 : 0;
      if (typeof req.body?.retailer === 'string') kvConfig.retailer = req.body.retailer.trim();
      if (req.body?.default_branch_id !== undefined) {
        kvConfig.default_branch_id = req.body.default_branch_id
          ? Number(req.body.default_branch_id)
          : null;
      }
      if (req.body?.sync_products !== undefined) kvConfig.sync_products = req.body.sync_products ? 1 : 0;
      if (req.body?.sync_inventory !== undefined) kvConfig.sync_inventory = req.body.sync_inventory ? 1 : 0;
      if (req.body?.sync_orders !== undefined) kvConfig.sync_orders = req.body.sync_orders ? 1 : 0;
      if (req.body?.sync_invoices !== undefined) kvConfig.sync_invoices = req.body.sync_invoices ? 1 : 0;
      if (req.body?.sync_customers !== undefined) kvConfig.sync_customers = req.body.sync_customers ? 1 : 0;
      if (req.body?.inventory_source === 'system' || req.body?.inventory_source === 'kiotviet') {
        kvConfig.inventory_source = req.body.inventory_source;
      }
      if (req.body?.polling_interval_minutes !== undefined) {
        kvConfig.polling_interval_minutes = Math.max(
          5,
          Math.min(120, Number(req.body.polling_interval_minutes) || 15)
        );
      }
      kvConfig.updated_at = new Date().toISOString();

      ctx.recordAudit(
        req.adminUser,
        'KIOTVIET_CONFIG_UPDATE',
        'kiotviet',
        kvConfig.retailer || 'default',
        `Cập nhật cấu hình đồng bộ KiotViet (enabled=${kvConfig.is_enabled}, inventory_source=${kvConfig.inventory_source})`
      );

      res.json({
        config: {
          ...kvConfig,
          credentials_configured: Boolean(
            process.env.KIOTVIET_CLIENT_ID && process.env.KIOTVIET_CLIENT_SECRET
          ),
          webhook_secret_configured: Boolean(process.env.KIOTVIET_WEBHOOK_SECRET),
        },
      });
    }
  );

  app.post(
    '/api/admin/kiotviet/sync/trigger',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    async (req: AdminAuthedRequest, res: Response) => {
      const entityType = String(req.body?.entity_type || 'inventory').toLowerCase();
      const direction = req.body?.direction === 'pull' ? 'pull' : 'push';
      const allowedEntities = ['product', 'inventory', 'order', 'invoice', 'customer'];
      if (!allowedEntities.includes(entityType)) {
        res.status(400).json({ error: 'Loại dữ liệu đồng bộ KiotViet không hợp lệ.' });
        return;
      }

      const job = enqueueKiotVietJob({
        direction,
        entity_type: entityType,
        entity_id: String(req.body?.entity_id || 'manual-batch'),
        action: 'manual_sync',
        payload: {
          triggered_by: req.adminUser?.email,
          entity_type: entityType,
          direction,
          snapshot_count:
            entityType === 'product'
              ? ctx.getProducts().length
              : entityType === 'order' || entityType === 'invoice'
                ? ctx.getOrders().length
                : entityType === 'customer'
                  ? ctx.getCustomers().length
                  : batches.length,
        },
      });

      const processed = await executeKiotVietJob(job);
      ctx.recordAudit(
        req.adminUser,
        'KIOTVIET_SYNC_TRIGGER',
        'kiotviet_job',
        processed.id,
        `Chạy đồng bộ KiotViet (${direction} ${entityType}) -> ${processed.status}`
      );
      res.status(201).json({ job: processed });
    }
  );

  app.get(
    '/api/admin/kiotviet/jobs',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    (req: AdminAuthedRequest, res: Response) => {
      const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';
      const filteredJobs =
        status && status !== 'all' ? kvJobs.filter((j) => j.status === status) : kvJobs;
      res.json({
        jobs: filteredJobs.slice(0, 200),
        webhook_events: kvWebhookEvents.slice(0, 100),
        mappings: kvMappings.slice(0, 200),
      });
    }
  );

  app.post(
    '/api/admin/kiotviet/jobs/:id/retry',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    async (req: AdminAuthedRequest, res: Response) => {
      const id = Number(req.params.id);
      const job = kvJobs.find((j) => j.id === id);
      if (!job) {
        res.status(404).json({ error: 'Không tìm thấy tác vụ đồng bộ KiotViet.' });
        return;
      }
      if (job.status === 'dead_letter') {
        job.retry_count = Math.max(0, job.max_retries - 1);
      }
      const processed = await executeKiotVietJob(job);
      ctx.recordAudit(
        req.adminUser,
        'KIOTVIET_JOB_RETRY',
        'kiotviet_job',
        job.id,
        `Chạy lại job KiotViet #${job.id} (lần ${processed.retry_count}/${processed.max_retries}) -> ${processed.status}`
      );
      res.json({ job: processed });
    }
  );

  app.post('/api/webhooks/kiotviet', async (req: Request, res: Response) => {
    const rawBody = JSON.stringify(req.body ?? {});
    const secret = process.env.KIOTVIET_WEBHOOK_SECRET || '';
    const signature =
      (req.headers['x-hub-signature'] as string) ||
      (req.headers['x-kiotviet-signature'] as string) ||
      (req.headers['x-webhook-signature'] as string) ||
      '';

    let signatureValid = 1;
    if (secret) {
      signatureValid = (await verifyHmacSha256Hex(secret, rawBody, signature)) ? 1 : 0;
    }

    const eventType = String(
      req.body?.Notifications?.[0]?.Action || req.body?.event_type || req.body?.action || 'unknown'
    ).trim();
    const explicitKey = String(req.body?.Id || req.body?.event_key || '').trim();
    const eventKey = explicitKey || (await sha256Hex(`${eventType}:${rawBody}`));

    // Deduplication by event_key
    const duplicate = kvWebhookEvents.find((e) => e.event_key === eventKey);
    if (duplicate) {
      res.json({ ok: true, duplicate: true, event_key: eventKey });
      return;
    }

    const nowIso = new Date().toISOString();
    const eventRecord: KvWebhookEvent = {
      id: nextId(kvWebhookEvents),
      event_key: eventKey,
      event_type: eventType,
      payload_json: rawBody,
      signature_valid: signatureValid,
      processed_status: signatureValid ? 'received' : 'failed',
      error_message: signatureValid ? null : 'Chữ ký HMAC-SHA256 không hợp lệ.',
      received_at: nowIso,
      processed_at: signatureValid ? null : nowIso,
    };
    kvWebhookEvents.unshift(eventRecord);

    if (!signatureValid) {
      res.status(401).json({ error: 'Chữ ký KiotViet Webhook không hợp lệ.' });
      return;
    }

    // Apply deterministic KiotViet updates with sync_source = 'kiotviet_webhook' (anti-loop!)
    try {
      const dataItems = Array.isArray(req.body?.Notifications?.[0]?.Data)
        ? (req.body.Notifications[0].Data as Array<Record<string, unknown>>)
        : Array.isArray(req.body?.data)
          ? (req.body.data as Array<Record<string, unknown>>)
          : req.body?.data
            ? [req.body.data as Record<string, unknown>]
            : [];

      if (eventType.toLowerCase().includes('stock')) {
        if (kvConfig.inventory_source !== 'kiotviet') {
          eventRecord.processed_status = 'ignored';
          eventRecord.error_message = 'Bỏ qua vì nguồn tồn kho chuẩn đang đặt là Hệ thống (system).';
        } else {
          for (const row of dataItems) {
            const sku = String(row.ProductCode || row.sku || '').trim().toUpperCase();
            const onHand = Number(row.OnHand ?? row.on_hand);
            if (!sku || !Number.isFinite(onHand)) continue;
            for (const p of ctx.getProducts()) {
              const v = p.variants.find((item) => item.sku.toUpperCase() === sku);
              if (v) {
                const before = v.inventory_quantity;
                const nextQty = Math.max(0, Math.floor(onHand));
                v.inventory_quantity = nextQty;
                const firstBatch = sortBatchesFefo(batches.filter((b) => b.variant_id === v.id))[0];
                if (firstBatch) {
                  firstBatch.on_hand_qty = nextQty;
                  firstBatch.updated_at = nowIso;
                }
                ctx.appendInventoryLog({
                  variant_id: v.id,
                  sku: v.sku,
                  product_title: p.title,
                  variant_title: v.title,
                  delta_quantity: nextQty - before,
                  quantity_before: before,
                  quantity_after: nextQty,
                  reason: 'MANUAL_ADJUST',
                  reference_order_code: `KV-WH-${eventKey.slice(0, 8)}`,
                  note: 'Đồng bộ tồn kho từ KiotViet Webhook (sync_source=kiotviet_webhook)',
                  admin_email: 'kiotviet-webhook',
                });
              }
            }
          }
          eventRecord.processed_status = 'processed';
        }
      } else {
        eventRecord.processed_status = 'processed';
      }
      eventRecord.processed_at = new Date().toISOString();
      res.json({ ok: true, duplicate: false, event_key: eventKey, status: eventRecord.processed_status });
    } catch (err) {
      eventRecord.processed_status = 'failed';
      eventRecord.error_message = err instanceof Error ? err.message : String(err);
      eventRecord.processed_at = new Date().toISOString();
      res.status(500).json({ error: eventRecord.error_message });
    }
  });

  // ============================================================================
  // HARAVAN + KIOTVIET FEATURE-ONLY ROUTES (SINGLE CANONICAL SKU, ZERO DATA PURGE)
  // ============================================================================

  const ALLOWED_MIRROR_MIMES = new Map<string, string>([
    ['image/webp', 'webp'],
    ['image/jpeg', 'jpg'],
    ['image/jpg', 'jpg'],
    ['image/png', 'png'],
    ['image/avif', 'avif'],
    ['image/gif', 'gif'],
  ]);
  const MAX_MIRROR_BYTES = 5 * 1024 * 1024;

  async function mirrorExternalImageSafe(
    sourceUrl: string,
    codeKey: string,
    index1Based: number
  ): Promise<{ public_url: string; r2_key: string; mirrored: boolean } | null> {
    const trimmed = String(sourceUrl || '').trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('/media/')) {
      return { public_url: trimmed, r2_key: trimmed.slice('/media/'.length), mirrored: false };
    }
    const existing = mirroredMediaIndex.get(trimmed);
    if (existing) {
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
      const ext = ALLOWED_MIRROR_MIMES.get(mime) || 'webp';
      if (!ALLOWED_MIRROR_MIMES.has(mime)) return null;
      const arrBuf = await resp.arrayBuffer();
      if (arrBuf.byteLength === 0 || arrBuf.byteLength > MAX_MIRROR_BYTES) return null;
      const bytes = new Uint8Array(arrBuf);
      const r2Key = buildR2ProductImageKey(codeKey, index1Based, ext === 'jpg' ? 'webp' : ext);
      ctx.storeMirroredMedia?.(r2Key, bytes, mime);
      const id = `med-${await sha256Hex(`${trimmed}:${r2Key}`)}`.slice(0, 24);
      mirroredMediaIndex.set(trimmed, {
        id,
        r2_key: r2Key,
        source_url: trimmed,
        code_key: codeKey,
        mime_type: mime,
        byte_size: bytes.byteLength,
        created_at: new Date().toISOString(),
      });
      return {
        public_url: buildPublicMediaPathFromR2Key(r2Key),
        r2_key: r2Key,
        mirrored: true,
      };
    } catch {
      return null;
    }
  }

  // 1. PATCH /api/admin/products/:id/quick-toggle (1-tap Public, Contact Price, Pricebook inline edit)
  app.patch(
    '/api/admin/products/:id/quick-toggle',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('products'),
    (req: AdminAuthedRequest, res: Response) => {
      const prodId = Number(req.params.id);
      const allProducts = ctx.getProducts();
      const product = allProducts.find((p) => p.id === prodId);
      if (!product) {
        res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
        return;
      }

      const b = (req.body || {}) as Record<string, unknown>;
      const variantId = b.variant_id ? Number(b.variant_id) : product.variants[0]?.id;
      const targetVariant =
        product.variants.find((v) => v.id === variantId) || product.variants[0];

      // Validate canonical SKU uniqueness if changed
      if (typeof b.sku === 'string' && b.sku.trim()) {
        const nextSku = b.sku.trim();
        const dup = allProducts.some(
          (p) =>
            p.id !== product.id &&
            (String(p.sku || '').toUpperCase() === nextSku.toUpperCase() ||
              p.variants.some((v) => v.sku.toUpperCase() === nextSku.toUpperCase()))
        );
        if (dup) {
          res.status(409).json({ error: `Mã SKU "${nextSku}" đã tồn tại ở sản phẩm khác.` });
          return;
        }
        if (targetVariant) {
          targetVariant.sku = nextSku;
        }
        if (!targetVariant || targetVariant.id === product.variants[0]?.id) {
          product.sku = nextSku;
        }
      }

      if (b.is_public !== undefined) {
        product.is_public = b.is_public === 0 || b.is_public === false || b.is_public === '0' ? 0 : 1;
      }
      if (b.show_contact_price !== undefined) {
        product.show_contact_price =
          b.show_contact_price === 1 || b.show_contact_price === true || b.show_contact_price === '1'
            ? 1
            : 0;
      }
      if (typeof b.unit_spec === 'string') {
        product.unit_spec = b.unit_spec.trim();
        if (targetVariant) targetVariant.unit_spec = b.unit_spec.trim();
      }
      if (b.price !== undefined && targetVariant) {
        const nextPrice = Math.max(0, Math.round(Number(b.price) || 0));
        targetVariant.price = nextPrice;
      }
      if (b.compare_at_price !== undefined && targetVariant) {
        const rawComp = b.compare_at_price;
        targetVariant.compare_at_price =
          rawComp === null || rawComp === '' || Number(rawComp) <= 0
            ? null
            : Math.round(Number(rawComp));
      }
      if (b.cost_price !== undefined) {
        const nextCost = Math.max(0, Math.round(Number(b.cost_price) || 0));
        if (targetVariant) targetVariant.cost_price = nextCost;
        if (!targetVariant || targetVariant.id === product.variants[0]?.id) {
          product.cost_price = nextCost;
        }
      }

      product.updated_at = new Date().toISOString();
      ctx.recordAudit(
        req.adminUser,
        'PRODUCT_QUICK_TOGGLE',
        'product',
        product.id,
        `Cập nhật nhanh #${product.id} (${getCanonicalProductSku(product)}): public=${product.is_public}, contact_price=${product.show_contact_price}`
      );
      res.json({ product });
    }
  );

  // 2. POST /api/admin/products/bulk-visibility
  app.post(
    '/api/admin/products/bulk-visibility',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('products'),
    (req: AdminAuthedRequest, res: Response) => {
      const b = (req.body || {}) as {
        product_ids?: unknown[];
        is_public?: number | boolean;
        show_contact_price?: number | boolean;
      };
      const ids = Array.isArray(b.product_ids)
        ? b.product_ids.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0)
        : [];
      if (ids.length === 0) {
        res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 sản phẩm.' });
        return;
      }
      const idSet = new Set(ids);
      const nowIso = new Date().toISOString();
      let updatedCount = 0;

      for (const p of ctx.getProducts()) {
        if (!idSet.has(p.id)) continue;
        if (b.is_public !== undefined) {
          p.is_public = b.is_public === 0 || b.is_public === false ? 0 : 1;
        }
        if (b.show_contact_price !== undefined) {
          p.show_contact_price = b.show_contact_price === 1 || b.show_contact_price === true ? 1 : 0;
        }
        p.updated_at = nowIso;
        updatedCount++;
      }

      ctx.recordAudit(
        req.adminUser,
        'PRODUCT_BULK_VISIBILITY',
        'product',
        'bulk',
        `Cập nhật hiển thị hàng loạt ${updatedCount} sản phẩm`
      );
      res.json({ ok: true, updated_count: updatedCount, product_ids: ids });
    }
  );

  // 3. GET /api/admin/products/export-public-json
  app.get(
    '/api/admin/products/export-public-json',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('products'),
    (_req: AdminAuthedRequest, res: Response) => {
      const publicProducts = ctx
        .getProducts()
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

      res.json({
        exported_at: new Date().toISOString(),
        total: publicProducts.length,
        products: publicProducts,
      });
    }
  );

  // 4. POST /api/admin/kiotviet/import (Preview -> Apply by single canonical SKU, updates price/cost & FEFO batch)
  app.post(
    '/api/admin/kiotviet/import',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    (req: AdminAuthedRequest, res: Response) => {
      const b = (req.body || {}) as {
        mode?: 'preview' | 'apply';
        csv_text?: string;
        rows?: Array<Record<string, unknown>>;
        selected_skus?: string[];
      };
      const mode = b.mode === 'apply' ? 'apply' : 'preview';
      const parsed = parseKiotVietImportRows(
        { csv_text: b.csv_text, rows: b.rows },
        ctx.getProducts()
      );

      if (mode === 'preview') {
        res.json({
          mode: 'preview',
          rows: parsed.rows,
          summary: parsed.summary,
        });
        return;
      }

      const selectedSet =
        Array.isArray(b.selected_skus) && b.selected_skus.length > 0
          ? new Set(b.selected_skus.map((s) => String(s).trim().toUpperCase()))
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
        const product = ctx.getProducts().find((p) => p.id === row.matched_product_id);
        const variant = product?.variants.find((v) => v.id === row.matched_variant_id);
        if (!product || !variant) {
          skippedCount++;
          continue;
        }

        if (row.price !== null && row.price > 0) {
          variant.price = row.price;
        }
        if (row.cost_price !== null && row.cost_price >= 0) {
          variant.cost_price = row.cost_price;
          if (variant.id === product.variants[0]?.id) {
            product.cost_price = row.cost_price;
          }
        }
        if (row.unit_spec) {
          variant.unit_spec = row.unit_spec;
          if (variant.id === product.variants[0]?.id) {
            product.unit_spec = row.unit_spec;
          }
        }
        if (row.stock_qty !== null && row.stock_qty >= 0) {
          const beforeQty = variant.inventory_quantity;
          const nextQty = Math.max(0, Math.floor(row.stock_qty));
          variant.inventory_quantity = nextQty;
          const existingBatches = sortBatchesFefo(
            batches.filter((bt) => bt.variant_id === variant.id && bt.status === 'active')
          );
          if (existingBatches.length > 0) {
            const delta = nextQty - existingBatches.reduce((s, bt) => s + bt.on_hand_qty, 0);
            existingBatches[0].on_hand_qty = Math.max(0, existingBatches[0].on_hand_qty + delta);
            if (row.cost_price !== null && row.cost_price >= 0) {
              existingBatches[0].unit_cost = row.cost_price;
            }
            existingBatches[0].updated_at = nowIso;
          } else {
            batches.push({
              id: nextId(batches),
              warehouse_id: 1,
              variant_id: variant.id,
              batch_code: `LOT-KV-${nowIso.slice(0, 10).replace(/-/g, '')}-${variant.id}`,
              manufacture_date: nowIso.slice(0, 10),
              expiry_date: new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10),
              unit_cost: Number(variant.cost_price || product.cost_price || 0),
              on_hand_qty: nextQty,
              reserved_qty: 0,
              status: 'active',
              created_at: nowIso,
              updated_at: nowIso,
            });
          }
          if (nextQty !== beforeQty) {
            ctx.appendInventoryLog({
              variant_id: variant.id,
              sku: variant.sku,
              product_title: product.title,
              variant_title: variant.title,
              delta_quantity: nextQty - beforeQty,
              quantity_before: beforeQty,
              quantity_after: nextQty,
              reason: 'MANUAL_ADJUST',
              reference_order_code: `KV-CSV-${nowIso.slice(0, 10)}`,
              note: 'Cập nhật tồn kho & giá từ công cụ Đọc Excel/CSV KiotViet theo SKU chuẩn',
              admin_email: req.adminUser?.email || 'admin',
            });
          }
        }
        product.updated_at = nowIso;
        updatedCount++;
      }

      ctx.recordAudit(
        req.adminUser,
        'KIOTVIET_CSV_IMPORT',
        'kiotviet',
        'csv-import',
        `Cập nhật ${updatedCount} mã SKU từ file KiotViet (bỏ qua ${skippedCount} dòng)`
      );
      res.json({
        mode: 'apply',
        updated_count: updatedCount,
        skipped_count: skippedCount,
        summary: parsed.summary,
      });
    }
  );

  // 5. GET /api/admin/orders/export-kiotviet
  app.get(
    '/api/admin/orders/export-kiotviet',
    ctx.requireAdminAuth,
    (req: AdminAuthedRequest, res: Response) => {
      if (
        !req.adminUser ||
        (!canAccessAdminModule(req.adminUser.role, 'kiotviet') &&
          !canAccessAdminModule(req.adminUser.role, 'orders'))
      ) {
        res.status(403).json({ error: 'Không có quyền xuất CSV đơn hàng chuẩn KiotViet.' });
        return;
      }
      const csv = buildKiotVietOrdersCsv(ctx.getOrders());
      const filename = `kiotviet-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
    }
  );

  // 6. GET /api/admin/import/haravan/runs
  app.get(
    '/api/admin/import/haravan/runs',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    (_req: AdminAuthedRequest, res: Response) => {
      res.json({
        runs: syncHaravanRuns.slice(0, 20),
        mappings_count: haravanKiotVietMap.size,
      });
    }
  );

  // 7. POST /api/admin/import/haravan (dry-run, start-cutover, import-batch 5 SP/req, rollback-cutover)
  app.post(
    '/api/admin/import/haravan',
    ctx.requireAdminAuth,
    ctx.requireModuleAccess('kiotviet'),
    async (req: AdminAuthedRequest, res: Response) => {
      const b = (req.body || {}) as {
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
      };

      const action = b.action || 'dry-run';
      const allProducts = ctx.getProducts();
      const allCollections = ctx.getCollections();

      if (action === 'dry-run') {
        let parsed: HaravanParsedProduct[] = [];
        try {
          parsed = parseHaravanPayload({
            csv_text: b.csv_text,
            json_text: b.json_text,
            products: b.products || b.items,
          });
        } catch (err) {
          res.status(400).json({
            error: `Không thể phân tích file Haravan: ${err instanceof Error ? err.message : String(err)}`,
          });
          return;
        }
        const savedList = Array.from(haravanKiotVietMap.values());
        const matches = buildHaravanDryRunRows(parsed, allProducts, savedList);
        const candidates = toMatchCandidates(allProducts).map((c) => ({
          id: c.id,
          title: c.title,
          sku: c.sku,
          handle: c.handle,
          is_public: c.is_public,
          price: c.price,
        }));
        res.json({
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
          runs: syncHaravanRuns.slice(0, 10),
        });
        return;
      }

      if (action === 'start-cutover') {
        const nowIso = new Date().toISOString();
        const runId = `hrv-run-${Date.now()}`;
        const publicProductIds = allProducts
          .filter((p) => p.is_public !== 0)
          .map((p) => p.id);
        const publicCollectionIds = allCollections
          .filter((c) => c.is_public !== 0)
          .map((c) => c.id);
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
          notes: `Snapshot trước one_way_cutover bởi ${req.adminUser?.email || 'admin'}`,
        };
        syncHaravanRuns.unshift(run);
        ctx.recordAudit(
          req.adminUser,
          'HARAVAN_START_CUTOVER',
          'haravan',
          runId,
          `Chụp snapshot ${publicProductIds.length} SP & ${publicCollectionIds.length} danh mục trước cutover`
        );
        res.json({ action: 'start-cutover', run });
        return;
      }

      if (action === 'rollback-cutover') {
        const targetRun = b.run_id
          ? syncHaravanRuns.find((r) => r.id === b.run_id)
          : syncHaravanRuns.find((r) => r.hidden_product_ids_json && r.status !== 'rolled_back') ||
            syncHaravanRuns[0];
        if (!targetRun) {
          res.status(404).json({ error: 'Không tìm thấy phiên cutover Haravan để Rollback.' });
          return;
        }
        const restoreProdIds = new Set<number>(
          JSON.parse(targetRun.hidden_product_ids_json || '[]') as number[]
        );
        const restoreColIds = new Set<number>(
          JSON.parse(targetRun.hidden_category_ids_json || '[]') as number[]
        );
        let restoredProducts = 0;
        let restoredCols = 0;
        const nowIso = new Date().toISOString();

        for (const p of allProducts) {
          if (restoreProdIds.has(p.id) && p.is_public === 0) {
            p.is_public = 1;
            p.updated_at = nowIso;
            restoredProducts++;
          }
        }
        for (const c of allCollections) {
          if (restoreColIds.has(c.id) && c.is_public === 0) {
            c.is_public = 1;
            restoredCols++;
          }
        }
        targetRun.status = 'rolled_back';
        targetRun.finished_at = nowIso;
        ctx.recordAudit(
          req.adminUser,
          'HARAVAN_ROLLBACK_CUTOVER',
          'haravan',
          targetRun.id,
          `Rollback cutover: khôi phục ${restoredProducts} SP và ${restoredCols} danh mục`
        );
        res.json({
          action: 'rollback-cutover',
          restored_products_count: restoredProducts,
          restored_collections_count: restoredCols,
          run: targetRun,
        });
        return;
      }

      if (action === 'import-batch') {
        const mode: HaravanImportMode =
          b.mode === 'upsert_all' || b.mode === 'one_way_cutover' ? b.mode : 'patch_missing';
        const batchItems = Array.isArray(b.items) ? b.items.slice(0, 5) : [];
        const mirrorImages = b.mirror_images !== false;
        const nowIso = new Date().toISOString();
        const candidates = toMatchCandidates(allProducts);

        let matchedCount = 0;
        let createdCount = 0;
        let skippedCount = 0;
        let imagesSyncedCount = 0;
        const processedD1Ids: number[] = [];

        for (const item of batchItems) {
          const saved =
            haravanKiotVietMap.get(item.haravan_product_id) ||
            Array.from(haravanKiotVietMap.values()).find(
              (m) => toVietSlug(m.haravan_slug) === toVietSlug(item.handle)
            ) ||
            null;
          const match = matchHaravanProductToD1(item, candidates, saved);
          const canonicalSku = match.inherited_sku;
          const codeKey = buildR2CodeKey(canonicalSku, item.handle);

          // Mirror images idempotently to R2/media by canonical SKU key
          const mirroredUrls: Array<{ src: string; r2_key: string }> = [];
          if (mirrorImages && Array.isArray(item.images)) {
            for (let imgIdx = 0; imgIdx < Math.min(item.images.length, 6); imgIdx++) {
              const mirrored = await mirrorExternalImageSafe(item.images[imgIdx], codeKey, imgIdx + 1);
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
            // Preserve canonical SKU strictly!
            target.sku = getCanonicalProductSku(target);
            target.haravan_product_id = item.haravan_product_id;
            target.haravan_handle = item.handle;
            if (mode === 'patch_missing') {
              if (!target.body_html && item.body_html) target.body_html = item.body_html;
              if (!target.tags && item.tags) target.tags = item.tags;
              if (!target.unit_spec && item.unit_spec) target.unit_spec = item.unit_spec;
              if (target.images.length === 0 && mirroredUrls.length > 0) {
                target.images = mirroredUrls.map((m, i) => ({
                  id: target.id * 100 + i + 1,
                  product_id: target.id,
                  variant_id: null,
                  src: m.src,
                  r2_key: m.r2_key,
                  fallback_src: '/media/defaults/product-placeholder.svg',
                  alt: target.title,
                  position: i + 1,
                }));
              }
            } else {
              if (item.body_html) target.body_html = item.body_html;
              if (item.vendor) target.vendor = item.vendor;
              if (item.tags) target.tags = item.tags;
              if (item.unit_spec) target.unit_spec = item.unit_spec;
              target.is_public = 1;
              if (item.price > 0 && target.variants[0]) {
                target.variants[0].price = item.price;
                if (item.compare_at_price) {
                  target.variants[0].compare_at_price = item.compare_at_price;
                }
              }
              if (mirroredUrls.length > 0) {
                target.images = mirroredUrls.map((m, i) => ({
                  id: target.id * 100 + i + 1,
                  product_id: target.id,
                  variant_id: null,
                  src: m.src,
                  r2_key: m.r2_key,
                  fallback_src: '/media/defaults/product-placeholder.svg',
                  alt: target.title,
                  position: i + 1,
                }));
              }
            }
            target.updated_at = nowIso;
            haravanKiotVietMap.set(item.haravan_product_id, {
              haravan_product_id: item.haravan_product_id,
              haravan_slug: item.handle,
              d1_product_id: String(target.id),
              sku: target.sku,
              match_method: match.match_method,
              confidence: match.confidence,
              updated_at: nowIso,
            });
            processedD1Ids.push(target.id);
            matchedCount++;
          } else if (mode === 'upsert_all' || mode === 'one_way_cutover') {
            const newId = nextId(allProducts);
            const existingHandles = new Set(allProducts.map((p) => p.handle));
            let safeHandle = toVietSlug(item.handle || item.title) || `haravan-${newId}`;
            if (existingHandles.has(safeHandle)) safeHandle = `${safeHandle}-${newId}`;
            const newVarId =
              allProducts.reduce((m, p) => Math.max(m, ...p.variants.map((v) => v.id), 1000), 1000) +
              1;
            const newProd: Product = {
              id: newId,
              title: item.title,
              handle: safeHandle,
              body_html: item.body_html || `<p>${item.title}</p>`,
              vendor: item.vendor || 'Phúc Thọ',
              product_type: item.product_type || 'Thực Phẩm Thực Dưỡng',
              tags: item.tags || '',
              sku: canonicalSku,
              haravan_product_id: item.haravan_product_id,
              haravan_handle: item.handle,
              show_contact_price: 0,
              is_public: 1,
              unit_spec: item.unit_spec || '',
              cost_price: item.cost_price || Math.round((item.price || 0) * 0.65),
              has_gift_promo: 0,
              is_new: 1,
              is_best_seller: 0,
              status: 'active',
              created_at: nowIso,
              updated_at: nowIso,
              collection_handles:
                item.collection_handles.length > 0 ? item.collection_handles : ['gao-sach-huu-co'],
              variants: [
                {
                  id: newVarId,
                  product_id: newId,
                  title: item.variants[0]?.title || 'Mặc định',
                  sku: canonicalSku,
                  haravan_variant_id: item.variants[0]?.haravan_variant_id || '',
                  unit_spec: item.unit_spec || '',
                  price: item.price || 0,
                  compare_at_price: item.compare_at_price ?? null,
                  cost_price: item.cost_price || Math.round((item.price || 0) * 0.65),
                  weight_grams: item.weight_grams || 500,
                  volume_ml: 0,
                  option1_label: 'Quy cách',
                  option1_value: item.variants[0]?.title || 'Mặc định',
                  inventory_quantity: item.variants[0]?.inventory_quantity || 0,
                  inventory_policy: 'continue',
                  position: 1,
                },
              ],
              images: mirroredUrls.map((m, i) => ({
                id: newId * 100 + i + 1,
                product_id: newId,
                variant_id: null,
                src: m.src,
                r2_key: m.r2_key,
                fallback_src: '/media/defaults/product-placeholder.svg',
                alt: item.title,
                position: i + 1,
              })),
            };
            allProducts.unshift(newProd);
            haravanKiotVietMap.set(item.haravan_product_id, {
              haravan_product_id: item.haravan_product_id,
              haravan_slug: item.handle,
              d1_product_id: String(newId),
              sku: canonicalSku,
              match_method: 'unmatched',
              confidence: 0,
              updated_at: nowIso,
            });
            processedD1Ids.push(newId);
            createdCount++;
          } else {
            skippedCount++;
          }
        }

        // Update run metrics & optional cutover finalization (hide non-imported products, NEVER delete!)
        const activeRun = b.run_id ? syncHaravanRuns.find((r) => r.id === b.run_id) : undefined;
        let hiddenCount = 0;
        if (activeRun) {
          activeRun.matched_count += matchedCount;
          activeRun.created_count += createdCount;
          activeRun.images_synced_count += imagesSyncedCount;
          if (mode === 'one_way_cutover' && b.finalize_cutover) {
            const keepIds = new Set<number>([
              ...processedD1Ids,
              ...(Array.isArray(b.imported_d1_ids) ? b.imported_d1_ids.map(Number) : []),
            ]);
            const snapshotIds = new Set<number>(
              JSON.parse(activeRun.hidden_product_ids_json || '[]') as number[]
            );
            for (const p of allProducts) {
              if (snapshotIds.has(p.id) && !keepIds.has(p.id)) {
                p.is_public = 0;
                p.updated_at = nowIso;
                hiddenCount++;
              }
            }
            activeRun.status = 'completed';
            activeRun.finished_at = nowIso;
          }
        }

        res.json({
          action: 'import-batch',
          mode,
          matched_count: matchedCount,
          created_count: createdCount,
          skipped_count: skippedCount,
          images_synced_count: imagesSyncedCount,
          hidden_count: hiddenCount,
          processed_d1_ids: processedD1Ids,
          run: activeRun || null,
        });
        return;
      }

      res.status(400).json({ error: 'Hành động Haravan không hợp lệ.' });
    }
  );

  return {
    getNearestExpiryByVariantId(variantIds: number[]): Map<number, string | null> {
      const result = new Map<number, string | null>();
      const todayIso = new Date().toISOString().slice(0, 10);
      const idSet = new Set(variantIds);
      for (const batch of batches) {
        if (!idSet.has(batch.variant_id)) continue;
        if (batch.status !== 'active') continue;
        const available = (Number(batch.on_hand_qty) || 0) - (Number(batch.reserved_qty) || 0);
        if (available <= 0) continue;
        const exp = typeof batch.expiry_date === 'string' ? batch.expiry_date.trim() : '';
        if (!exp || exp <= todayIso) continue;
        const prev = result.get(batch.variant_id);
        if (!prev || exp < prev) {
          result.set(batch.variant_id, exp);
        }
      }
      return result;
    },
  };
}

