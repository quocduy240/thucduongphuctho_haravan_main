/**
 * Pure Web Standard deterministic engine for:
 * - Weighted-average unit cost calculation
 * - FEFO (First Expired, First Out) inventory batch allocation & expiry tracking
 * - Two-step CSV/JSON Import validation & UTF-8 CSV export
 * - Web Crypto HMAC-SHA256 webhook signature verification
 * - KiotViet OAuth 2.0 client_credentials + exponential backoff retry schedule
 *
 * Strictly zero Node.js APIs (no fs, path, Buffer, node:crypto) and zero LLM calls.
 * Safe to import identically in both server.ts (Node/Express) and worker.ts (Cloudflare Workers).
 */

import type {
  InventoryBatch,
  Product,
  ShipmentCarrierCode,
  Warehouse,
  WmsImportPreviewRow,
} from '../types/commerce';

export const KIOTVIET_RETRY_DELAYS_SEC = [10, 30, 90, 270, 810] as const;
export const KIOTVIET_MAX_RETRIES = 5;

export interface FefoAllocationChunk {
  batch_id: number;
  batch_code: string;
  expiry_date: string | null;
  quantity: number;
  unit_cost: number;
}

export type FefoAllocationResult =
  | {
      ok: true;
      allocations: FefoAllocationChunk[];
      available_qty: number;
    }
  | {
      ok: false;
      error: string;
      available_qty: number;
    };

/**
 * Weighted-average unit cost (Giá vốn bình quân gia quyền).
 * cost_new = ((on_hand_old * cost_old) + (qty_in * unit_cost)) / (on_hand_old + qty_in)
 */
export function calculateWeightedAverageCost(
  onHandOld: number,
  costOld: number,
  qtyIn: number,
  unitCost: number
): number {
  const safeOnHand = Math.max(0, Number(onHandOld) || 0);
  const safeCostOld = Math.max(0, Number(costOld) || 0);
  const safeQtyIn = Math.max(0, Number(qtyIn) || 0);
  const safeUnitCost = Math.max(0, Number(unitCost) || 0);

  const totalQty = safeOnHand + safeQtyIn;
  if (totalQty <= 0) {
    return Math.round(safeUnitCost);
  }
  if (safeOnHand <= 0) {
    return Math.round(safeUnitCost);
  }
  const weighted = (safeOnHand * safeCostOld + safeQtyIn * safeUnitCost) / totalQty;
  return Math.round(weighted);
}

/**
 * Available sellable quantity = MAX(0, on_hand_qty - reserved_qty)
 */
export function computeAvailableQty(onHandQty: number, reservedQty: number): number {
  return Math.max(0, (Number(onHandQty) || 0) - (Number(reservedQty) || 0));
}

export function isValidIsoDateYmd(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function computeDaysToExpiry(
  expiryDate: string | null | undefined,
  nowMs: number = Date.now()
): number | null {
  if (!expiryDate || !isValidIsoDateYmd(expiryDate)) return null;
  const [y, m, d] = expiryDate.split('-').map(Number);
  const expiryUtc = Date.UTC(y, m - 1, d, 23, 59, 59);
  const diffMs = expiryUtc - nowMs;
  return Math.floor(diffMs / 86_400_000);
}

export function isBatchExpired(
  expiryDate: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  const days = computeDaysToExpiry(expiryDate, nowMs);
  return days !== null && days < 0;
}

export function isExpiringSoon(
  expiryDate: string | null | undefined,
  thresholdDays: number = 30,
  nowMs: number = Date.now()
): boolean {
  const days = computeDaysToExpiry(expiryDate, nowMs);
  return days !== null && days >= 0 && days <= thresholdDays;
}

/**
 * Sort batches strictly by FEFO:
 * 1) Earliest expiry_date ascending
 * 2) Null/missing expiry_date placed last
 * 3) Deterministic tie-breaker by batch id ascending
 */
export function sortBatchesFefo<T extends Pick<InventoryBatch, 'id' | 'expiry_date'>>(
  batches: T[]
): T[] {
  return [...batches].sort((a, b) => {
    const aExp = a.expiry_date && isValidIsoDateYmd(a.expiry_date) ? a.expiry_date : null;
    const bExp = b.expiry_date && isValidIsoDateYmd(b.expiry_date) ? b.expiry_date : null;
    if (aExp && bExp && aExp !== bExp) {
      return aExp < bExp ? -1 : 1;
    }
    if (aExp && !bExp) return -1;
    if (!aExp && bExp) return 1;
    return a.id - b.id;
  });
}

/**
 * Allocates requested quantity from active, non-expired batches following FEFO.
 * If preferredBatchId is provided, allocates from that batch first before falling back to FEFO order.
 * Blocks overselling with a clear Vietnamese message.
 */
export function allocateFefoBatches(
  batches: InventoryBatch[],
  requestedQty: number,
  preferredBatchId?: number | null,
  nowMs: number = Date.now()
): FefoAllocationResult {
  const qtyNeeded = Math.floor(Number(requestedQty) || 0);
  if (qtyNeeded <= 0) {
    return { ok: false, error: 'Số lượng xuất phải lớn hơn 0.', available_qty: 0 };
  }

  const eligible = sortBatchesFefo(
    batches.filter((b) => {
      if (b.status !== 'active') return false;
      if (isBatchExpired(b.expiry_date, nowMs)) return false;
      return computeAvailableQty(b.on_hand_qty, b.reserved_qty) > 0;
    })
  );

  const ordered = preferredBatchId
    ? [
        ...eligible.filter((b) => b.id === preferredBatchId),
        ...eligible.filter((b) => b.id !== preferredBatchId),
      ]
    : eligible;

  const totalAvailable = ordered.reduce(
    (sum, b) => sum + computeAvailableQty(b.on_hand_qty, b.reserved_qty),
    0
  );

  if (totalAvailable < qtyNeeded) {
    return {
      ok: false,
      error: `Không đủ tồn kho khả dụng (chỉ còn ${totalAvailable} sản phẩm trong các lô còn hạn, yêu cầu ${qtyNeeded}).`,
      available_qty: totalAvailable,
    };
  }

  let remaining = qtyNeeded;
  const allocations: FefoAllocationChunk[] = [];

  for (const batch of ordered) {
    if (remaining <= 0) break;
    const avail = computeAvailableQty(batch.on_hand_qty, batch.reserved_qty);
    if (avail <= 0) continue;
    const take = Math.min(avail, remaining);
    allocations.push({
      batch_id: batch.id,
      batch_code: batch.batch_code,
      expiry_date: batch.expiry_date ?? null,
      quantity: take,
      unit_cost: Number(batch.unit_cost) || 0,
    });
    remaining -= take;
  }

  return {
    ok: true,
    allocations,
    available_qty: totalAvailable,
  };
}

/**
 * Pure RFC-4180 style CSV parser supporting quoted fields & UTF-8 BOM.
 */
export function parseCsvText(csvText: string): Array<Record<string, string>> {
  const cleaned = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }
  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = (cols[idx] ?? '').trim();
    });
    return record;
  });
}

export interface VariantLookupMeta {
  variant_id: number;
  product_id: number;
  product_title: string;
  variant_title: string;
  sku: string;
  cost_price: number;
}

/**
 * Validates WMS Import rows (from CSV or JSON) and separates valid_rows vs error_rows.
 */
export function validateWmsImportRows(
  rawRows: Array<Record<string, unknown>>,
  variantBySku: Map<string, VariantLookupMeta>,
  warehouseByCode: Map<string, Warehouse>
): {
  valid_rows: WmsImportPreviewRow[];
  error_rows: WmsImportPreviewRow[];
  total_rows: number;
} {
  const valid_rows: WmsImportPreviewRow[] = [];
  const error_rows: WmsImportPreviewRow[] = [];

  rawRows.forEach((raw, idx) => {
    const row_number = idx + 1;
    const sku = String(raw.sku ?? raw.SKU ?? '').trim();
    const batch_code =
      String(raw.batch_code ?? raw.batch ?? raw.ma_lo ?? '').trim() ||
      `LOT-IMP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(row_number).padStart(3, '0')}`;
    const expiryRaw = String(raw.expiry_date ?? raw.hsd ?? raw.han_su_dung ?? '').trim();
    const expiry_date = expiryRaw.length > 0 ? expiryRaw : null;
    const quantity = Number(raw.quantity ?? raw.qty ?? raw.so_luong);
    const unit_cost = Number(raw.unit_cost ?? raw.cost_price ?? raw.gia_von ?? 0);
    const warehouse_code = String(raw.warehouse_code ?? raw.kho ?? 'WH-MAIN').trim() || 'WH-MAIN';

    const errors: string[] = [];
    if (!sku) {
      errors.push('Thiếu mã SKU');
    }
    const matchedVariant = sku ? variantBySku.get(sku.toUpperCase()) : undefined;
    if (sku && !matchedVariant) {
      errors.push(`Không tìm thấy SKU "${sku}" trong danh mục sản phẩm`);
    }
    if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity <= 0) {
      errors.push('Số lượng phải là số nguyên dương (> 0)');
    }
    if (!Number.isFinite(unit_cost) || unit_cost < 0) {
      errors.push('Giá vốn đơn vị phải là số >= 0');
    }
    if (expiry_date && !isValidIsoDateYmd(expiry_date)) {
      errors.push(`Hạn sử dụng "${expiry_date}" không đúng định dạng YYYY-MM-DD`);
    }
    if (warehouse_code && !warehouseByCode.has(warehouse_code.toUpperCase())) {
      errors.push(`Mã kho "${warehouse_code}" không tồn tại`);
    }

    const row: WmsImportPreviewRow = {
      row_number,
      sku,
      variant_id: matchedVariant?.variant_id,
      product_title: matchedVariant
        ? `${matchedVariant.product_title}${matchedVariant.variant_title && matchedVariant.variant_title !== 'Default Title' ? ` (${matchedVariant.variant_title})` : ''}`
        : undefined,
      batch_code,
      expiry_date,
      quantity: Number.isFinite(quantity) ? quantity : 0,
      unit_cost: Number.isFinite(unit_cost) ? unit_cost : 0,
      warehouse_code,
      valid: errors.length === 0,
      errors,
    };

    if (row.valid) {
      valid_rows.push(row);
    } else {
      error_rows.push(row);
    }
  });

  return {
    valid_rows,
    error_rows,
    total_rows: rawRows.length,
  };
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return '\uFEFF' + lines.join('\r\n');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export async function computeHmacSha256Hex(secret: string, rawPayload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(rawPayload));
  return bytesToHex(new Uint8Array(sigBuf));
}

/**
 * Pure Web Crypto HMAC-SHA256 webhook signature verifier.
 * Accepts both raw hex and `sha256=<hex>` header formats.
 */
export async function verifyHmacSha256Hex(
  secret: string,
  rawPayload: string,
  providedSignature: string | null | undefined
): Promise<boolean> {
  if (!secret || !providedSignature) return false;
  const normalized = providedSignature.trim().toLowerCase().replace(/^sha256=/, '');
  if (!/^[0-9a-f]{64}$/.test(normalized)) return false;
  const expected = await computeHmacSha256Hex(secret, rawPayload);
  return constantTimeEqual(expected, normalized);
}

/**
 * Exponential backoff schedule for KiotViet sync retries:
 * Retry 1 -> 10s, 2 -> 30s, 3 -> 90s, 4 -> 270s, 5 -> 810s.
 * After max_retries (5), status transitions to 'dead_letter'.
 */
export function computeNextRetryIso(
  retryCount: number,
  nowMs: number = Date.now()
): string | null {
  if (retryCount >= KIOTVIET_MAX_RETRIES) return null;
  const idx = Math.max(0, Math.min(retryCount, KIOTVIET_RETRY_DELAYS_SEC.length - 1));
  const delaySec = KIOTVIET_RETRY_DELAYS_SEC[idx];
  return new Date(nowMs + delaySec * 1000).toISOString();
}

export function buildKiotVietIdempotencyKey(
  direction: 'push' | 'pull',
  entityType: string,
  entityId: string | number,
  action: string,
  versionTag?: string
): string {
  const tag = versionTag || new Date().toISOString().slice(0, 19);
  return `kv:${direction}:${entityType}:${String(entityId)}:${action}:${tag}`;
}

// --- KiotViet OAuth 2.0 Client (Pure Web Fetch) ---

interface CachedKvToken {
  token: string;
  expiresAtMs: number;
  cacheKey: string;
}

let cachedKvToken: CachedKvToken | null = null;

export async function fetchKiotVietAccessToken(
  clientId: string,
  clientSecret: string,
  forceRefresh: boolean = false
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      error: 'Chưa cấu hình biến môi trường KIOTVIET_CLIENT_ID / KIOTVIET_CLIENT_SECRET trên server.',
    };
  }

  const cacheKey = `${clientId.slice(0, 8)}`;
  if (
    !forceRefresh &&
    cachedKvToken &&
    cachedKvToken.cacheKey === cacheKey &&
    cachedKvToken.expiresAtMs > Date.now() + 60_000
  ) {
    return { ok: true, token: cachedKvToken.token };
  }

  try {
    const body = new URLSearchParams({
      scopes: 'PublicApi.Access',
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    });
    const res = await fetch('https://id.kiotviet.vn/connect/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        error: `KiotViet OAuth thất bại (HTTP ${res.status}): ${errText.slice(0, 180)}`,
      };
    }
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      return { ok: false, error: 'KiotViet OAuth không trả về access_token hợp lệ.' };
    }
    const ttlSec = Math.max(300, Number(data.expires_in) || 3600);
    cachedKvToken = {
      token: data.access_token,
      expiresAtMs: Date.now() + ttlSec * 1000,
      cacheKey,
    };
    return { ok: true, token: data.access_token };
  } catch (err) {
    return {
      ok: false,
      error: `Lỗi kết nối KiotViet OAuth: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function callKiotVietPublicApi(opts: {
  clientId: string;
  clientSecret: string;
  retailer: string;
  method: 'GET' | 'POST' | 'PUT';
  path: string;
  body?: unknown;
}): Promise<{ ok: true; status: number; data: unknown } | { ok: false; status: number; error: string }> {
  if (!opts.retailer) {
    return { ok: false, status: 400, error: 'Chưa cấu hình tên gian hàng KiotViet (Retailer).' };
  }

  const execute = async (forceRefresh: boolean) => {
    const tokenRes = await fetchKiotVietAccessToken(opts.clientId, opts.clientSecret, forceRefresh);
    if (!tokenRes.ok) {
      return { ok: false as const, status: 401, error: tokenRes.error };
    }
    const url = `https://public.kiotapi.com${opts.path.startsWith('/') ? opts.path : `/${opts.path}`}`;
    const res = await fetch(url, {
      method: opts.method,
      headers: {
        Retailer: opts.retailer,
        Authorization: `Bearer ${tokenRes.token}`,
        'Content-Type': 'application/json',
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    return { ok: true as const, res };
  };

  try {
    let attempt = await execute(false);
    if (!attempt.ok) return attempt;
    if (attempt.res.status === 401) {
      attempt = await execute(true);
      if (!attempt.ok) return attempt;
    }
    const text = await attempt.res.text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      // keep raw text
    }
    if (!attempt.res.ok) {
      return {
        ok: false,
        status: attempt.res.status,
        error: `KiotViet API HTTP ${attempt.res.status}: ${typeof parsed === 'string' ? parsed.slice(0, 200) : JSON.stringify(parsed).slice(0, 200)}`,
      };
    }
    return { ok: true, status: attempt.res.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      error: `Không thể kết nối KiotViet Public API: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export function generateDocCode(prefix: string): string {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randBytes = new Uint8Array(2);
  crypto.getRandomValues(randBytes);
  const randHex = bytesToHex(randBytes).toUpperCase();
  return `${prefix}-${ymd}-${randHex}`;
}

export function generateTrackingCode(carrier: ShipmentCarrierCode): string {
  const prefixMap: Record<ShipmentCarrierCode, string> = {
    ghn: 'GHN',
    ghtk: 'GHTK',
    viettel_post: 'VTP',
    vnpost: 'VNP',
    self_delivery: 'PTSELF',
  };
  const randBytes = new Uint8Array(3);
  crypto.getRandomValues(randBytes);
  return `${prefixMap[carrier] || 'SHIP'}${bytesToHex(randBytes).toUpperCase()}`;
}

export function mapCarrierCodeToOrderCarrier(
  carrier: ShipmentCarrierCode
): 'GHN' | 'GHTK' | 'VIETTEL_POST' | 'VNPOST' | 'SELF_DELIVERY' {
  switch (carrier) {
    case 'ghn':
      return 'GHN';
    case 'ghtk':
      return 'GHTK';
    case 'viettel_post':
      return 'VIETTEL_POST';
    case 'vnpost':
      return 'VNPOST';
    default:
      return 'SELF_DELIVERY';
  }
}

/**
 * Deterministically generates initial FEFO batches for existing catalog products
 * so every SKU immediately has batch-tracked inventory with realistic manufacture/expiry dates.
 */
export function seedInitialBatchesFromCatalog(
  products: Product[],
  warehouseId: number = 1
): InventoryBatch[] {
  const now = new Date();
  const batches: InventoryBatch[] = [];
  let nextId = 1;

  const formatOffsetDays = (daysOffset: number): string => {
    const dt = new Date(now.getTime() + daysOffset * 86_400_000);
    return dt.toISOString().slice(0, 10);
  };

  products.forEach((product, pIdx) => {
    product.variants.forEach((variant, vIdx) => {
      const totalQty = Math.max(0, Number(variant.inventory_quantity) || 0);
      const unitCost =
        Number(variant.cost_price) ||
        Number(product.cost_price) ||
        Math.round(variant.price * 0.65);

      // Split larger stocks into 2 FEFO batches (one sooner expiry for FEFO testing, one fresher)
      if (totalQty >= 12 && (pIdx + vIdx) % 3 === 0) {
        const soonQty = Math.max(3, Math.floor(totalQty * 0.3));
        const freshQty = totalQty - soonQty;
        const soonExpiryDays = 18 + ((pIdx * 7 + vIdx * 3) % 24); // 18-41 days
        const freshExpiryDays = 180 + ((pIdx * 11) % 150);

        batches.push({
          id: nextId++,
          warehouse_id: warehouseId,
          variant_id: variant.id,
          batch_code: `LOT-26A-${String(variant.id).padStart(4, '0')}`,
          manufacture_date: formatOffsetDays(-90),
          expiry_date: formatOffsetDays(soonExpiryDays),
          unit_cost: unitCost,
          on_hand_qty: soonQty,
          reserved_qty: 0,
          status: 'active',
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        });

        batches.push({
          id: nextId++,
          warehouse_id: warehouseId,
          variant_id: variant.id,
          batch_code: `LOT-26B-${String(variant.id).padStart(4, '0')}`,
          manufacture_date: formatOffsetDays(-15),
          expiry_date: formatOffsetDays(freshExpiryDays),
          unit_cost: unitCost,
          on_hand_qty: freshQty,
          reserved_qty: 0,
          status: 'active',
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        });
      } else {
        const expiryDays = 95 + ((pIdx * 13 + vIdx * 5) % 220);
        batches.push({
          id: nextId++,
          warehouse_id: warehouseId,
          variant_id: variant.id,
          batch_code: `LOT-26A-${String(variant.id).padStart(4, '0')}`,
          manufacture_date: formatOffsetDays(-30),
          expiry_date: formatOffsetDays(expiryDays),
          unit_cost: unitCost,
          on_hand_qty: totalQty,
          reserved_qty: 0,
          status: 'active',
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        });
      }
    });
  });

  return batches;
}
