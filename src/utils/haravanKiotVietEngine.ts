/**
 * 100% Pure Web Standard TypeScript Engine for:
 * - Single Canonical SKU Normalization & Vietnamese Slug Helpers
 * - Weight/Unit Spec Extraction & Anti-Mismatch Guard (`areProductSpecsCompatible`)
 * - 4-Tier Deterministic Haravan -> D1 Matcher (`matchHaravanProductToD1`)
 * - R2 Media Key Builder by Single Canonical SKU (`buildR2CodeKey`, `buildR2ProductImageKey`)
 * - Haravan CSV / JSON Parser (`parseHaravanCsvToProducts`, `parseHaravanPayload`)
 * - KiotViet Excel/CSV Product Import Parser (`parseKiotVietImportRows`) & Order CSV Exporter
 * - SSRF-Safe External Image URL Validator
 *
 * Strictly zero Node.js APIs (no fs, path, Buffer, node:*) and zero LLM/AI calls.
 * Shared identically across Express (server.ts) and Cloudflare Workers (worker.ts).
 */

import type {
  HaravanDryRunMatchRow,
  HaravanMatchMethod,
  HaravanParsedProduct,
  HaravanParsedVariant,
  KiotVietImportPreviewRow,
  Order,
  Product,
} from '../types/commerce';
import { buildCsvContent, parseCsvText } from './posWmsKiotViet';

export interface D1MatchCandidate {
  id: number;
  title: string;
  handle: string;
  haravan_handle?: string;
  sku: string;
  variant_skus: string[];
  weight_grams: number;
  is_public: number;
  status: string;
  price: number;
}

export interface SavedHaravanMapEntry {
  haravan_product_id: string;
  haravan_slug: string;
  d1_product_id: string;
  sku: string;
  match_method: string;
  confidence: number;
  updated_at: string;
}

export function toVietSlug(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Normalizes product name & measurement units deterministically for Vietnamese macrobiotic products:
 * - 0,5kg / 0.5 kg / 500 gr / 500gram -> 500g
 * - 1000g / 1000gr / 1 kg / 1,0kg -> 1kg
 * - 60 gói / 60 goi -> 60goi
 */
export function normalizeHaravanMatchName(input: string): string {
  let text = String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

  // Normalize decimal kilograms like 0,5kg / 0.5 kg / 1,0kg / 1.5 kg
  text = text.replace(
    /(\d+)[.,](\d+)\s*(?:kg|kilogram|ki\s*lo\s*gam)\b/g,
    (_m, wholeStr: string, fracStr: string) => {
      const val = Number(`${wholeStr}.${fracStr}`);
      if (!Number.isFinite(val) || val <= 0) return _m;
      const grams = Math.round(val * 1000);
      if (grams >= 1000 && grams % 1000 === 0) {
        return `${grams / 1000}kg`;
      }
      return `${grams}g`;
    }
  );

  // Normalize integer kilograms like 1 kg -> 1kg
  text = text.replace(/(\d+)\s*(?:kg|kilogram)\b/g, '$1kg');

  // Normalize grams like 500 gr / 500gram / 500 gam / 1000g
  text = text.replace(
    /(\d+)\s*(?:gr|gam|gram|grams|g)\b/g,
    (_m, numStr: string) => {
      const grams = Number(numStr);
      if (!Number.isFinite(grams) || grams <= 0) return _m;
      if (grams >= 1000 && grams % 1000 === 0) {
        return `${grams / 1000}kg`;
      }
      return `${grams}g`;
    }
  );

  // Normalize liters & milliliters like 1,0l / 1000ml -> 1l, 500 ml -> 500ml
  text = text.replace(
    /(\d+)[.,](\d+)\s*(?:lit|l)\b/g,
    (_m, wholeStr: string, fracStr: string) => {
      const val = Number(`${wholeStr}.${fracStr}`);
      if (!Number.isFinite(val) || val <= 0) return _m;
      const ml = Math.round(val * 1000);
      if (ml >= 1000 && ml % 1000 === 0) {
        return `${ml / 1000}l`;
      }
      return `${ml}ml`;
    }
  );
  text = text.replace(/(\d+)\s*(?:lit|l)\b/g, '$1l');
  text = text.replace(
    /(\d+)\s*(?:ml|cc)\b/g,
    (_m, numStr: string) => {
      const ml = Number(numStr);
      if (!Number.isFinite(ml) || ml <= 0) return _m;
      if (ml >= 1000 && ml % 1000 === 0) {
        return `${ml / 1000}l`;
      }
      return `${ml}ml`;
    }
  );

  // Normalize pack/unit counts: 60 gói / 60 goi -> 60goi, 30 vien -> 30vien
  text = text.replace(
    /(\d+)\s*(goi|tui|vien|hop|chai|hu|lon|bich|ly|ong)\b/g,
    '$1$2'
  );

  return text
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractWeightOrSpecTokens(
  input: string,
  fallbackWeightGrams?: number | null
): string[] {
  const normalized = normalizeHaravanMatchName(input);
  const found = new Set<string>();

  const regex = /\b(\d+(?:g|kg|ml|l|goi|tui|vien|hop|chai|hu|lon|bich|ly|ong))\b/g;
  let match: RegExpExecArray | null = regex.exec(normalized);
  while (match !== null) {
    found.add(match[1]);
    match = regex.exec(normalized);
  }

  const hasMassToken = Array.from(found).some((t) => /^\d+(?:g|kg)$/.test(t));
  if (!hasMassToken && fallbackWeightGrams && Number(fallbackWeightGrams) > 0) {
    const g = Math.round(Number(fallbackWeightGrams));
    if (g >= 1000 && g % 1000 === 0) {
      found.add(`${g / 1000}kg`);
    } else {
      found.add(`${g}g`);
    }
  }

  return Array.from(found).sort();
}

function classifySpecTokens(tokens: string[]): {
  mass: string[];
  volume: string[];
  pack: string[];
} {
  const mass: string[] = [];
  const volume: string[] = [];
  const pack: string[] = [];

  for (const t of tokens) {
    if (/^\d+(?:g|kg)$/.test(t)) {
      mass.push(t);
    } else if (/^\d+(?:ml|l)$/.test(t)) {
      volume.push(t);
    } else {
      pack.push(t);
    }
  }
  return { mass, volume, pack };
}

function hasIntersection(a: string[], b: string[]): boolean {
  const setB = new Set(b);
  return a.some((x) => setB.has(x));
}

/**
 * Strictly blocks mismatched weight/volume/pack specs (e.g., 110g != 450g, 200g != 450g != 1kg).
 */
export function areProductSpecsCompatible(
  nameA: string,
  nameB: string,
  weightA?: number | null,
  weightB?: number | null
): boolean {
  const tokensA = extractWeightOrSpecTokens(nameA, weightA);
  const tokensB = extractWeightOrSpecTokens(nameB, weightB);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return true;
  }

  const classA = classifySpecTokens(tokensA);
  const classB = classifySpecTokens(tokensB);

  if (classA.mass.length > 0 && classB.mass.length > 0) {
    if (!hasIntersection(classA.mass, classB.mass)) {
      return false;
    }
  }

  if (classA.volume.length > 0 && classB.volume.length > 0) {
    if (!hasIntersection(classA.volume, classB.volume)) {
      return false;
    }
  }

  if (classA.pack.length > 0 && classB.pack.length > 0) {
    if (!hasIntersection(classA.pack, classB.pack)) {
      return false;
    }
  }

  return true;
}

export function getCanonicalProductSku(product: Product): string {
  const direct = String(product.sku || '').trim();
  if (direct) return direct;
  const firstVarSku = String(product.variants?.[0]?.sku || '').trim();
  if (firstVarSku) return firstVarSku;
  return `PT-${String(product.id).padStart(3, '0')}-1`;
}

export function toMatchCandidates(products: Product[]): D1MatchCandidate[] {
  return products.map((p) => {
    const primaryVar = p.variants?.[0];
    const canonicalSku = getCanonicalProductSku(p);
    const variantSkus = (p.variants || [])
      .map((v) => String(v.sku || '').trim())
      .filter(Boolean);
    if (canonicalSku && !variantSkus.includes(canonicalSku)) {
      variantSkus.unshift(canonicalSku);
    }
    return {
      id: p.id,
      title: p.title,
      handle: p.handle,
      haravan_handle: p.haravan_handle || '',
      sku: canonicalSku,
      variant_skus: variantSkus,
      weight_grams: Number(primaryVar?.weight_grams || 0),
      is_public: p.is_public === 0 ? 0 : 1,
      status: p.status,
      price: Number(primaryVar?.price || 0),
    };
  });
}

function tokenizeNormalized(norm: string): Set<string> {
  return new Set(
    norm
      .split(' ')
      .map((w) => w.trim())
      .filter((w) => w.length > 0)
  );
}

function computeTokenSimilarity(setA: Set<string>, setB: Set<string>): {
  jaccard: number;
  dice: number;
} {
  if (setA.size === 0 || setB.size === 0) return { jaccard: 0, dice: 0 };
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  const jaccard = union > 0 ? intersection / union : 0;
  const dice = (2 * intersection) / (setA.size + setB.size);
  return { jaccard, dice };
}

export interface HaravanMatchResult {
  matched_d1_product_id: number | null;
  matched_d1_title: string | null;
  inherited_sku: string;
  match_method: HaravanMatchMethod;
  confidence: number;
  spec_tokens: string[];
}

/**
 * 4-Tier deterministic matcher that preserves the single canonical `sku` on D1:
 * - Tier 0: manual_override / saved_map (1.0)
 * - Tier 1: sku_or_slug_exact (1.0)
 * - Tier 2: normalized_name + areProductSpecsCompatible (0.95)
 * - Tier 3: token_jaccard >= 0.72 (tie-break Dice) + areProductSpecsCompatible
 * - Fallback: unmatched (0)
 */
export function matchHaravanProductToD1(
  item: HaravanParsedProduct,
  candidates: D1MatchCandidate[],
  savedMapOverride?: SavedHaravanMapEntry | null
): HaravanMatchResult {
  // Prioritize public & active candidates first
  const sortedCandidates = [...candidates].sort((a, b) => {
    if (a.is_public !== b.is_public) return b.is_public - a.is_public;
    if (a.status !== b.status) {
      if (a.status === 'active') return -1;
      if (b.status === 'active') return 1;
    }
    return a.id - b.id;
  });

  const itemSpecTokens = extractWeightOrSpecTokens(item.title, item.weight_grams);
  const itemSkuUpper = String(item.sku || '').trim().toUpperCase();
  const itemHandleLower = toVietSlug(item.handle || item.title);

  // Tier 0A: Manual dropdown override from Admin
  if (item.manual_d1_product_id !== undefined && item.manual_d1_product_id !== null) {
    const manualId = Number(item.manual_d1_product_id);
    if (manualId > 0) {
      const manualCand = sortedCandidates.find((c) => c.id === manualId);
      if (manualCand) {
        return {
          matched_d1_product_id: manualCand.id,
          matched_d1_title: manualCand.title,
          inherited_sku: manualCand.sku,
          match_method: 'manual_override',
          confidence: 1.0,
          spec_tokens: itemSpecTokens,
        };
      }
    }
  }

  // Tier 0B: Saved persistent mapping in haravan_kiotviet_map
  if (savedMapOverride) {
    const savedId = Number(savedMapOverride.d1_product_id);
    const savedCand = sortedCandidates.find(
      (c) =>
        c.id === savedId ||
        (savedMapOverride.sku &&
          c.sku.toUpperCase() === savedMapOverride.sku.trim().toUpperCase())
    );
    if (savedCand) {
      return {
        matched_d1_product_id: savedCand.id,
        matched_d1_title: savedCand.title,
        inherited_sku: savedCand.sku,
        match_method: 'saved_map',
        confidence: 1.0,
        spec_tokens: itemSpecTokens,
      };
    }
  }

  // Tier 1: Exact canonical SKU or Handle / Haravan Handle match (1.0)
  for (const cand of sortedCandidates) {
    const candSkusUpper = cand.variant_skus.map((s) => s.toUpperCase());
    if (itemSkuUpper && (cand.sku.toUpperCase() === itemSkuUpper || candSkusUpper.includes(itemSkuUpper))) {
      return {
        matched_d1_product_id: cand.id,
        matched_d1_title: cand.title,
        inherited_sku: cand.sku,
        match_method: 'sku_or_slug_exact',
        confidence: 1.0,
        spec_tokens: itemSpecTokens,
      };
    }
    const candHandle = toVietSlug(cand.handle);
    const candHrvHandle = cand.haravan_handle ? toVietSlug(cand.haravan_handle) : '';
    if (itemHandleLower && (candHandle === itemHandleLower || (candHrvHandle && candHrvHandle === itemHandleLower))) {
      return {
        matched_d1_product_id: cand.id,
        matched_d1_title: cand.title,
        inherited_sku: cand.sku,
        match_method: 'sku_or_slug_exact',
        confidence: 1.0,
        spec_tokens: itemSpecTokens,
      };
    }
  }

  // Tier 2: Exact normalized name + compatible weight/spec (0.95)
  const itemNormName = normalizeHaravanMatchName(item.title);
  if (itemNormName) {
    for (const cand of sortedCandidates) {
      const candNormName = normalizeHaravanMatchName(cand.title);
      if (
        candNormName === itemNormName &&
        areProductSpecsCompatible(item.title, cand.title, item.weight_grams, cand.weight_grams)
      ) {
        return {
          matched_d1_product_id: cand.id,
          matched_d1_title: cand.title,
          inherited_sku: cand.sku,
          match_method: 'normalized_name',
          confidence: 0.95,
          spec_tokens: itemSpecTokens,
        };
      }
    }
  }

  // Tier 3: Token Jaccard >= 0.72 (tie-break higher Dice) + compatible weight/spec
  const itemTokens = tokenizeNormalized(itemNormName);
  let bestCand: D1MatchCandidate | null = null;
  let bestJaccard = 0;
  let bestDice = 0;

  if (itemTokens.size > 0) {
    for (const cand of sortedCandidates) {
      if (!areProductSpecsCompatible(item.title, cand.title, item.weight_grams, cand.weight_grams)) {
        continue;
      }
      const candTokens = tokenizeNormalized(normalizeHaravanMatchName(cand.title));
      const { jaccard, dice } = computeTokenSimilarity(itemTokens, candTokens);
      if (jaccard >= 0.72) {
        const isBetter =
          jaccard > bestJaccard + 1e-6 ||
          (Math.abs(jaccard - bestJaccard) <= 1e-6 && dice > bestDice + 1e-6);
        if (isBetter) {
          bestJaccard = jaccard;
          bestDice = dice;
          bestCand = cand;
        }
      }
    }
  }

  if (bestCand) {
    return {
      matched_d1_product_id: bestCand.id,
      matched_d1_title: bestCand.title,
      inherited_sku: bestCand.sku,
      match_method: 'token_jaccard',
      confidence: Number(bestJaccard.toFixed(3)),
      spec_tokens: itemSpecTokens,
    };
  }

  // Fallback: unmatched
  const fallbackSku =
    String(item.sku || '').trim() ||
    `HRV-${(toVietSlug(item.handle || item.title) || 'ITEM').toUpperCase().slice(0, 28)}`;

  return {
    matched_d1_product_id: null,
    matched_d1_title: null,
    inherited_sku: fallbackSku,
    match_method: 'unmatched',
    confidence: 0,
    spec_tokens: itemSpecTokens,
  };
}

/**
 * R2 code_key strictly derived from single canonical SKU (unless empty or synthetic HRV-*).
 */
export function buildR2CodeKey(sku: string, slug: string): string {
  const trimmedSku = String(sku || '').trim();
  if (trimmedSku && !/^hrv-/i.test(trimmedSku)) {
    const skuKey = toVietSlug(trimmedSku);
    if (skuKey) return skuKey;
  }
  return toVietSlug(slug) || 'product';
}

export function buildR2ProductImageKey(
  codeKey: string,
  index1Based: number,
  ext: string = 'webp'
): string {
  const safeKey = toVietSlug(codeKey) || 'product';
  const safeExt = String(ext || 'webp')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'webp';
  const idxStr = String(Math.max(1, Math.floor(index1Based))).padStart(2, '0');
  return `products/${safeKey}/${safeKey}-${idxStr}.${safeExt}`;
}

export function buildPublicMediaPathFromR2Key(r2Key: string): string {
  return `/media/${String(r2Key || '').replace(/^\/+/, '')}`;
}

/**
 * Strict SSRF guard for external image URLs fetched during Haravan image mirroring.
 */
export function isSafeExternalImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (!host) return false;
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    // Reject private / loopback / link-local IPv4
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return false;
      }
    }
    // Reject IPv6 ULA / link-local
    if (host.includes(':') && /^(?:\[)?(?:fc|fd|fe80|::1)/i.test(host)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function parseVnNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const raw = String(val ?? '').trim();
  if (!raw) return 0;
  // Handle Vietnamese thousand separators like "125.000" or "125,000"
  const stripped = raw.replace(/\s|₫|đ|vnd/gi, '');
  if (/^\d{1,3}(\.\d{3})+$/.test(stripped)) {
    return Number(stripped.replace(/\./g, '')) || 0;
  }
  if (/^\d{1,3}(,\d{3})+$/.test(stripped)) {
    return Number(stripped.replace(/,/g, '')) || 0;
  }
  const normalized = stripped.replace(/,/g, '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : 0;
}

function pickField(row: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const direct = row[k];
    if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
      return String(direct).trim();
    }
    const lower = k.toLowerCase();
    for (const [rk, rv] of Object.entries(row)) {
      if (rk.trim().toLowerCase() === lower && rv !== undefined && rv !== null && String(rv).trim() !== '') {
        return String(rv).trim();
      }
    }
  }
  return '';
}

/**
 * Parses Haravan CSV export text into grouped structured products.
 */
export function parseHaravanCsvToProducts(csvText: string): HaravanParsedProduct[] {
  const rows = parseCsvText(csvText);
  if (rows.length === 0) return [];

  const byHandle = new Map<string, HaravanParsedProduct>();

  rows.forEach((rawRow, idx) => {
    const row = rawRow as Record<string, unknown>;
    const rawHandle = pickField(row, [
      'handle',
      'url',
      'duong dan',
      'đường dẫn',
      'slug',
    ]);
    const rawTitle = pickField(row, [
      'title',
      'ten san pham',
      'tên sản phẩm',
      'name',
      'product title',
    ]);

    const handle = toVietSlug(rawHandle || rawTitle || `haravan-item-${idx + 1}`);
    if (!handle) return;

    const existing = byHandle.get(handle);
    const haravanProductId = pickField(row, ['product id', 'haravan_product_id', 'id']) || `hrv-${handle}`;
    const bodyHtml = pickField(row, ['body (html)', 'body_html', 'mo ta', 'mô tả', 'description']);
    const vendor = pickField(row, ['vendor', 'nha cung cap', 'nhà cung cấp', 'thuong hieu', 'thương hiệu']) || 'Phúc Thọ';
    const productType = pickField(row, ['type', 'product_type', 'loai', 'loại sản phẩm']) || 'Thực Phẩm Thực Dưỡng';
    const tags = pickField(row, ['tags', 'the', 'thẻ']);
    const collectionHandle = toVietSlug(
      pickField(row, ['collection', 'danh muc', 'danh mục', 'nhom san pham', 'nhóm sản phẩm'])
    );

    const varSku = pickField(row, ['variant sku', 'sku', 'ma sku', 'mã sku', 'ma hang', 'mã hàng']);
    const varTitle = pickField(row, ['option1 value', 'variant title', 'quy cach', 'quy cách', 'phân loại']) || 'Mặc định';
    const varPrice = Math.round(parseVnNumber(pickField(row, ['variant price', 'price', 'gia', 'giá bán', 'giá'])));
    const varCompareRaw = pickField(row, ['variant compare at price', 'compare_at_price', 'gia so sanh', 'giá so sánh', 'gia goc']);
    const varCompare = varCompareRaw ? Math.round(parseVnNumber(varCompareRaw)) : null;
    const varCost = Math.round(parseVnNumber(pickField(row, ['variant cost', 'cost_price', 'gia von', 'giá vốn'])));
    const varGrams = Math.round(parseVnNumber(pickField(row, ['variant grams', 'weight_grams', 'khoi luong', 'khối lượng', 'trong luong'])));
    const varQty = Math.max(0, Math.round(parseVnNumber(pickField(row, ['variant inventory qty', 'inventory_quantity', 'ton kho', 'tồn kho', 'so luong']))));
    const varId = pickField(row, ['variant id', 'haravan_variant_id']);
    const imageSrc = pickField(row, ['image src', 'image', 'anh dai dien', 'ảnh đại diện', 'hinh anh', 'hình ảnh']);

    const variantObj: HaravanParsedVariant = {
      haravan_variant_id: varId,
      title: varTitle,
      sku: varSku,
      price: varPrice,
      compare_at_price: varCompare && varCompare > 0 ? varCompare : null,
      cost_price: varCost,
      weight_grams: varGrams,
      inventory_quantity: varQty,
      unit_spec: varTitle !== 'Mặc định' ? varTitle : '',
    };

    if (!existing) {
      byHandle.set(handle, {
        haravan_product_id: haravanProductId,
        handle,
        title: rawTitle || handle,
        body_html: bodyHtml,
        vendor,
        product_type: productType,
        tags,
        sku: varSku,
        price: varPrice,
        compare_at_price: varCompare && varCompare > 0 ? varCompare : null,
        cost_price: varCost,
        weight_grams: varGrams,
        unit_spec: extractWeightOrSpecTokens(rawTitle || varTitle, varGrams)[0] || '',
        collection_handles: collectionHandle ? [collectionHandle] : [],
        images: imageSrc ? [imageSrc] : [],
        variants: [variantObj],
      });
    } else {
      if (imageSrc && !existing.images.includes(imageSrc)) {
        existing.images.push(imageSrc);
      }
      if (collectionHandle && !existing.collection_handles.includes(collectionHandle)) {
        existing.collection_handles.push(collectionHandle);
      }
      if (varPrice > 0 || varSku) {
        const dupVar = existing.variants.some(
          (v) => (varSku && v.sku === varSku) || (v.title === varTitle && v.price === varPrice)
        );
        if (!dupVar) {
          existing.variants.push(variantObj);
        }
      }
      if (!existing.sku && varSku) {
        existing.sku = varSku;
      }
    }
  });

  return Array.from(byHandle.values());
}

/**
 * Accepts Haravan CSV string, Haravan Admin API JSON (`{ products: [...] }` or `[...]`), or pre-parsed array.
 */
export function parseHaravanPayload(input: {
  csv_text?: string;
  json_text?: string;
  products?: unknown[];
}): HaravanParsedProduct[] {
  if (typeof input.csv_text === 'string' && input.csv_text.trim().length > 0) {
    const trimmed = input.csv_text.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return parseHaravanPayload({ json_text: trimmed });
    }
    return parseHaravanCsvToProducts(trimmed);
  }

  let rawList: unknown[] = [];
  if (Array.isArray(input.products)) {
    rawList = input.products;
  } else if (typeof input.json_text === 'string' && input.json_text.trim().length > 0) {
    const parsed = JSON.parse(input.json_text.trim()) as unknown;
    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { products?: unknown[] }).products)) {
      rawList = (parsed as { products: unknown[] }).products;
    }
  }

  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((obj, idx) => {
      const title = String(obj.title || obj.name || '').trim() || `Sản phẩm Haravan #${idx + 1}`;
      const handle = toVietSlug(String(obj.handle || obj.slug || title)) || `haravan-${idx + 1}`;
      const rawVariants = Array.isArray(obj.variants) ? (obj.variants as Array<Record<string, unknown>>) : [];
      const parsedVariants: HaravanParsedVariant[] =
        rawVariants.length > 0
          ? rawVariants.map((v) => ({
              haravan_variant_id: String(v.haravan_variant_id || v.id || ''),
              title: String(v.title || v.option1 || 'Mặc định'),
              sku: String(v.sku || '').trim(),
              price: Math.round(parseVnNumber(v.price)),
              compare_at_price: v.compare_at_price ? Math.round(parseVnNumber(v.compare_at_price)) : null,
              cost_price: Math.round(parseVnNumber(v.cost_price)),
              weight_grams: Math.round(parseVnNumber(v.grams ?? v.weight_grams ?? v.weight)),
              inventory_quantity: Math.max(0, Math.round(parseVnNumber(v.inventory_quantity ?? v.qty))),
              unit_spec: String(v.unit_spec || v.option1 || ''),
            }))
          : [
              {
                haravan_variant_id: '',
                title: 'Mặc định',
                sku: String(obj.sku || '').trim(),
                price: Math.round(parseVnNumber(obj.price)),
                compare_at_price: obj.compare_at_price ? Math.round(parseVnNumber(obj.compare_at_price)) : null,
                cost_price: Math.round(parseVnNumber(obj.cost_price)),
                weight_grams: Math.round(parseVnNumber(obj.weight_grams ?? obj.grams)),
                inventory_quantity: Math.max(0, Math.round(parseVnNumber(obj.inventory_quantity))),
                unit_spec: String(obj.unit_spec || ''),
              },
            ];

      const primaryVar = parsedVariants[0];
      const rawImages = Array.isArray(obj.images) ? obj.images : [];
      const images: string[] = [];
      for (const img of rawImages) {
        if (typeof img === 'string' && img.trim()) {
          images.push(img.trim());
        } else if (img && typeof img === 'object' && typeof (img as { src?: unknown }).src === 'string') {
          const s = ((img as { src: string }).src || '').trim();
          if (s) images.push(s);
        }
      }
      if (images.length === 0 && typeof obj.image === 'string' && obj.image.trim()) {
        images.push(obj.image.trim());
      } else if (
        images.length === 0 &&
        obj.image &&
        typeof obj.image === 'object' &&
        typeof (obj.image as { src?: unknown }).src === 'string'
      ) {
        images.push((obj.image as { src: string }).src.trim());
      }

      const rawCols = Array.isArray(obj.collection_handles)
        ? (obj.collection_handles as unknown[]).map((c) => toVietSlug(String(c))).filter(Boolean)
        : [];

      return {
        haravan_product_id: String(obj.haravan_product_id || obj.id || `hrv-${handle}`),
        handle,
        title,
        body_html: String(obj.body_html || obj.description || ''),
        vendor: String(obj.vendor || 'Phúc Thọ').trim() || 'Phúc Thọ',
        product_type: String(obj.product_type || 'Thực Phẩm Thực Dưỡng').trim() || 'Thực Phẩm Thực Dưỡng',
        tags: String(obj.tags || ''),
        sku: String(obj.sku || primaryVar?.sku || '').trim(),
        price: primaryVar?.price || Math.round(parseVnNumber(obj.price)),
        compare_at_price: primaryVar?.compare_at_price ?? null,
        cost_price: primaryVar?.cost_price || Math.round(parseVnNumber(obj.cost_price)),
        weight_grams: primaryVar?.weight_grams || Math.round(parseVnNumber(obj.weight_grams)),
        unit_spec:
          String(obj.unit_spec || '').trim() ||
          extractWeightOrSpecTokens(title, primaryVar?.weight_grams)[0] ||
          '',
        collection_handles: rawCols,
        images: Array.from(new Set(images)),
        variants: parsedVariants,
        manual_d1_product_id:
          obj.manual_d1_product_id !== undefined && obj.manual_d1_product_id !== null
            ? Number(obj.manual_d1_product_id)
            : null,
      };
    });
}

export function buildHaravanDryRunRows(
  items: HaravanParsedProduct[],
  products: Product[],
  savedMapList: SavedHaravanMapEntry[] = []
): HaravanDryRunMatchRow[] {
  const candidates = toMatchCandidates(products);
  const mapById = new Map<string, SavedHaravanMapEntry>();
  const mapBySlug = new Map<string, SavedHaravanMapEntry>();
  for (const m of savedMapList) {
    if (m.haravan_product_id) mapById.set(m.haravan_product_id, m);
    if (m.haravan_slug) mapBySlug.set(toVietSlug(m.haravan_slug), m);
  }

  return items.map((item) => {
    const saved =
      mapById.get(item.haravan_product_id) || mapBySlug.get(toVietSlug(item.handle)) || null;
    const match = matchHaravanProductToD1(item, candidates, saved);
    const codeKey = buildR2CodeKey(match.inherited_sku, item.handle);
    return {
      haravan_product_id: item.haravan_product_id,
      haravan_handle: item.handle,
      haravan_title: item.title,
      haravan_sku: item.sku,
      price: item.price,
      compare_at_price: item.compare_at_price,
      weight_grams: item.weight_grams,
      images_count: item.images.length,
      first_image_url: item.images[0] || '',
      matched_d1_product_id: match.matched_d1_product_id,
      matched_d1_title: match.matched_d1_title,
      inherited_sku: match.inherited_sku,
      r2_code_key: codeKey,
      r2_primary_path: buildPublicMediaPathFromR2Key(buildR2ProductImageKey(codeKey, 1, 'webp')),
      match_method: match.match_method,
      confidence: match.confidence,
      spec_tokens: match.spec_tokens,
    };
  });
}

/**
 * Parses KiotViet Excel/CSV rows and matches against existing D1 products strictly via canonical `sku`
 * (with fallback normalized name + compatible weight spec).
 */
export function parseKiotVietImportRows(
  input: { csv_text?: string; rows?: Array<Record<string, unknown>> },
  existingProducts: Product[]
): {
  rows: KiotVietImportPreviewRow[];
  summary: {
    total_rows: number;
    matched_count: number;
    new_sku_count: number;
    skipped_service_count: number;
    error_count: number;
  };
} {
  let rawRows: Array<Record<string, unknown>> = [];
  if (Array.isArray(input.rows) && input.rows.length > 0) {
    rawRows = input.rows;
  } else if (typeof input.csv_text === 'string' && input.csv_text.trim().length > 0) {
    const text = input.csv_text.trim();
    // Support tab-separated paste directly from Excel as well as comma-separated CSV
    const firstLine = text.split(/\r?\n/)[0] || '';
    if (firstLine.includes('\t') && !firstLine.includes(',')) {
      const normalizedCsv = text
        .split(/\r?\n/)
        .map((line) =>
          line
            .split('\t')
            .map((cell) => {
              const trimmed = cell.trim();
              return /[",\n\r]/.test(trimmed) ? `"${trimmed.replace(/"/g, '""')}"` : trimmed;
            })
            .join(',')
        )
        .join('\n');
      rawRows = parseCsvText(normalizedCsv);
    } else {
      rawRows = parseCsvText(text);
    }
  }

  const skuLookup = new Map<string, { product: Product; variantId: number; currentPrice: number; currentCost: number; currentStock: number }>();
  for (const p of existingProducts) {
    const prodSku = String(p.sku || '').trim().toUpperCase();
    const firstVar = p.variants[0];
    if (prodSku && firstVar) {
      skuLookup.set(prodSku, {
        product: p,
        variantId: firstVar.id,
        currentPrice: firstVar.price,
        currentCost: Number(firstVar.cost_price ?? p.cost_price ?? 0),
        currentStock: firstVar.inventory_quantity,
      });
    }
    for (const v of p.variants) {
      const vSku = String(v.sku || '').trim().toUpperCase();
      if (vSku) {
        skuLookup.set(vSku, {
          product: p,
          variantId: v.id,
          currentPrice: v.price,
          currentCost: Number(v.cost_price ?? p.cost_price ?? 0),
          currentStock: v.inventory_quantity,
        });
      }
    }
  }

  const candidates = toMatchCandidates(existingProducts);
  let matchedCount = 0;
  let newSkuCount = 0;
  let skippedServiceCount = 0;
  let errorCount = 0;

  const previewRows: KiotVietImportPreviewRow[] = rawRows.map((raw, idx) => {
    const rowNumber = idx + 1;
    const sku = pickField(raw, ['mã hàng', 'ma hang', 'sku', 'code', 'product_code', 'productcode', 'mã sku']);
    const title = pickField(raw, ['tên hàng', 'ten hang', 'tên sản phẩm', 'name', 'title', 'fullname']);
    const itemType = pickField(raw, ['loại hàng', 'loai hang', 'type', 'product_type']);
    const categoryName = pickField(raw, ['nhóm hàng(3 cấp)', 'nhóm hàng', 'nhom hang', 'category', 'collection']);
    const unitSpec = pickField(raw, ['đvt', 'đơn vị tính', 'don vi tinh', 'unit', 'unit_spec']);
    const priceRaw = pickField(raw, ['giá bán', 'gia ban', 'price', 'baseprice']);
    const costRaw = pickField(raw, ['giá vốn', 'gia von', 'cost_price', 'cost']);
    const stockRaw = pickField(raw, ['tồn kho', 'ton kho', 'on_hand', 'onhand', 'inventory', 'stock', 'quantity']);
    const weightRaw = pickField(raw, ['trọng lượng', 'trong luong', 'weight', 'weight_grams']);

    const price = priceRaw ? Math.round(parseVnNumber(priceRaw)) : null;
    const costPrice = costRaw ? Math.round(parseVnNumber(costRaw)) : null;
    const stockQty = stockRaw !== '' ? Math.max(0, Math.round(parseVnNumber(stockRaw))) : null;
    const weightGrams = weightRaw ? Math.round(parseVnNumber(weightRaw)) : 0;

    // Skip service/shipping/non-inventory rows deterministically
    const lowerType = toVietSlug(itemType);
    const lowerTitle = toVietSlug(title);
    if (
      lowerType.includes('dich-vu') ||
      lowerType === 'service' ||
      lowerTitle.includes('phi-van-chuyen') ||
      lowerTitle.includes('phi-giao-hang') ||
      lowerTitle.includes('phi-ship')
    ) {
      skippedServiceCount++;
      return {
        row_number: rowNumber,
        sku,
        title: title || sku || `Dòng #${rowNumber}`,
        item_type: itemType || 'Dịch vụ',
        category_name: categoryName,
        unit_spec: unitSpec,
        price,
        cost_price: costPrice,
        stock_qty: stockQty,
        status: 'skipped_service',
        match_method: 'none',
        matched_product_id: null,
        matched_variant_id: null,
        matched_sku: null,
        matched_title: null,
        current_price: null,
        current_cost: null,
        current_stock: null,
        reason: 'Bỏ qua dòng dịch vụ / phí vận chuyển',
      };
    }

    if (!sku && !title) {
      errorCount++;
      return {
        row_number: rowNumber,
        sku: '',
        title: '',
        item_type: itemType,
        category_name: categoryName,
        unit_spec: unitSpec,
        price,
        cost_price: costPrice,
        stock_qty: stockQty,
        status: 'error',
        match_method: 'none',
        matched_product_id: null,
        matched_variant_id: null,
        matched_sku: null,
        matched_title: null,
        current_price: null,
        current_cost: null,
        current_stock: null,
        reason: 'Thiếu cả Mã hàng (SKU) và Tên hàng',
      };
    }

    // 1. Exact canonical SKU match
    const exactHit = sku ? skuLookup.get(sku.toUpperCase()) : undefined;
    if (exactHit) {
      matchedCount++;
      return {
        row_number: rowNumber,
        sku,
        title: title || exactHit.product.title,
        item_type: itemType || 'Hàng hóa',
        category_name: categoryName,
        unit_spec: unitSpec,
        price,
        cost_price: costPrice,
        stock_qty: stockQty,
        status: 'matched_update',
        match_method: 'sku_exact',
        matched_product_id: exactHit.product.id,
        matched_variant_id: exactHit.variantId,
        matched_sku: getCanonicalProductSku(exactHit.product),
        matched_title: exactHit.product.title,
        current_price: exactHit.currentPrice,
        current_cost: exactHit.currentCost,
        current_stock: exactHit.currentStock,
        reason: 'Khớp chính xác mã SKU chuẩn',
      };
    }

    // 2. Normalized name + spec compatibility fallback
    if (title) {
      const normTitle = normalizeHaravanMatchName(title);
      const nameCand = candidates.find(
        (c) =>
          normalizeHaravanMatchName(c.title) === normTitle &&
          areProductSpecsCompatible(title, c.title, weightGrams, c.weight_grams)
      );
      if (nameCand) {
        const hit = skuLookup.get(nameCand.sku.toUpperCase());
        matchedCount++;
        return {
          row_number: rowNumber,
          sku: sku || nameCand.sku,
          title,
          item_type: itemType || 'Hàng hóa',
          category_name: categoryName,
          unit_spec: unitSpec,
          price,
          cost_price: costPrice,
          stock_qty: stockQty,
          status: 'matched_update',
          match_method: 'normalized_name',
          matched_product_id: nameCand.id,
          matched_variant_id: hit?.variantId ?? null,
          matched_sku: nameCand.sku,
          matched_title: nameCand.title,
          current_price: hit?.currentPrice ?? nameCand.price,
          current_cost: hit?.currentCost ?? 0,
          current_stock: hit?.currentStock ?? 0,
          reason: `Khớp tên chuẩn hóa + quy cách (kế thừa SKU ${nameCand.sku})`,
        };
      }
    }

    newSkuCount++;
    return {
      row_number: rowNumber,
      sku: sku || `KV-${toVietSlug(title).toUpperCase().slice(0, 20)}`,
      title: title || sku,
      item_type: itemType || 'Hàng hóa',
      category_name: categoryName,
      unit_spec: unitSpec,
      price,
      cost_price: costPrice,
      stock_qty: stockQty,
      status: 'new_sku',
      match_method: 'none',
      matched_product_id: null,
      matched_variant_id: null,
      matched_sku: null,
      matched_title: null,
      current_price: null,
      current_cost: null,
      current_stock: null,
      reason: 'Mã SKU chưa có trong hệ thống (không tự ghi đè dữ liệu gốc)',
    };
  });

  return {
    rows: previewRows,
    summary: {
      total_rows: previewRows.length,
      matched_count: matchedCount,
      new_sku_count: newSkuCount,
      skipped_service_count: skippedServiceCount,
      error_count: errorCount,
    },
  };
}

/**
 * Exports Orders to KiotViet-compatible CSV using canonical `sku_snapshot` (`Mã hàng`).
 */
export function buildKiotVietOrdersCsv(orders: Order[]): string {
  const headers = [
    'Mã đơn hàng',
    'Thời gian',
    'Kênh bán',
    'Tên khách hàng',
    'Điện thoại',
    'Mã hàng',
    'Tên hàng hóa',
    'Phân loại',
    'Số lượng',
    'Đơn giá',
    'Thành tiền',
    'Giảm giá đơn',
    'Phí giao hàng',
    'Tổng cộng đơn',
    'Phương thức TT',
    'Trạng thái TT',
    'Trạng thái giao',
    'Ghi chú',
  ];

  const rows: Array<Array<unknown>> = [];
  for (const order of orders) {
    const items = Array.isArray(order.items) && order.items.length > 0 ? order.items : [];
    if (items.length === 0) {
      rows.push([
        order.order_code,
        order.created_at,
        order.channel || 'web',
        order.customer_name,
        order.customer_phone,
        '',
        '',
        '',
        0,
        0,
        0,
        order.discount_amount,
        order.shipping_fee,
        order.total_price,
        order.payment_method,
        order.financial_status,
        order.fulfillment_status,
        order.customer_note || order.admin_note || '',
      ]);
      continue;
    }

    items.forEach((item, idx) => {
      rows.push([
        order.order_code,
        order.created_at,
        order.channel || 'web',
        order.customer_name,
        order.customer_phone,
        item.sku_snapshot || '',
        item.title_snapshot,
        item.variant_title_snapshot || '',
        item.quantity,
        item.unit_price,
        item.unit_price * item.quantity,
        idx === 0 ? order.discount_amount : 0,
        idx === 0 ? order.shipping_fee : 0,
        idx === 0 ? order.total_price : 0,
        order.payment_method,
        order.financial_status,
        order.fulfillment_status,
        idx === 0 ? order.customer_note || order.admin_note || '' : '',
      ]);
    });
  }

  return buildCsvContent(headers, rows);
}
