import type {
  AdminAnalyticsOverview,
  AdminRole,
  BankConfig,
  Lead,
  Order,
  Product,
  ProductReview,
  VietQrInfo,
} from '../types/commerce';

export const DEFAULT_BANK_CONFIG: BankConfig = {
  bank_id: 'BIDV',
  bank_bin: '970418',
  bank_name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)',
  account_no: '8610312888',
  account_name: 'HO KINH DOANH CUA HANG PHUC THO',
  branch: 'Chi nhánh TP. Hồ Chí Minh',
};

export const VALID_ADMIN_ROLES: AdminRole[] = [
  'superadmin',
  'owner',
  'manager',
  'admin',
  'editor',
  'staff',
];

export function normalizeBankConfig(raw?: Partial<BankConfig> | null): BankConfig {
  return {
    bank_id: (raw?.bank_id || DEFAULT_BANK_CONFIG.bank_id).trim().toUpperCase(),
    bank_bin: (raw?.bank_bin || DEFAULT_BANK_CONFIG.bank_bin).trim(),
    bank_name: (raw?.bank_name || DEFAULT_BANK_CONFIG.bank_name).trim(),
    account_no: (raw?.account_no || DEFAULT_BANK_CONFIG.account_no).replace(/\s+/g, '').trim(),
    account_name: (raw?.account_name || DEFAULT_BANK_CONFIG.account_name).trim().toUpperCase(),
    branch: (raw?.branch || DEFAULT_BANK_CONFIG.branch || '').trim(),
  };
}

export function buildVietQrInfo(opts: {
  orderCode: string;
  customerPhone: string;
  amount: number;
  bankConfig?: Partial<BankConfig> | null;
  qrSvgDataUri: string;
}): VietQrInfo {
  const bank = normalizeBankConfig(opts.bankConfig);
  const safeAmount = Math.max(0, Math.round(Number(opts.amount) || 0));
  const cleanPhone = (opts.customerPhone || '').replace(/\s+/g, '').trim();
  const transferContent = `PHUCTHO ${opts.orderCode} ${cleanPhone}`.trim();
  const qrImageUrl = `https://img.vietqr.io/image/${encodeURIComponent(bank.bank_id)}-${encodeURIComponent(
    bank.account_no
  )}-compact2.png?amount=${safeAmount}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=${encodeURIComponent(bank.account_name)}`;

  return {
    bank_id: bank.bank_id,
    bank_bin: bank.bank_bin,
    bank_name: bank.bank_name,
    account_no: bank.account_no,
    account_name: bank.account_name,
    amount: safeAmount,
    transfer_content: transferContent,
    qr_image_url: qrImageUrl,
    qr_svg_data_uri: opts.qrSvgDataUri,
  };
}

export const MACROBIOTIC_PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FAF7F2"/>
      <stop offset="100%" stop-color="#EFE9DD"/>
    </linearGradient>
    <linearGradient id="pouch" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2D4A3E"/>
      <stop offset="100%" stop-color="#1D352B"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="300" r="210" fill="#2D4A3E" opacity="0.06"/>
  <path d="M180 130 Q300 112 420 130 L444 478 Q300 496 156 478 Z" fill="url(#pouch)" stroke="#B8863B" stroke-width="3"/>
  <rect x="206" y="185" width="188" height="214" rx="14" fill="#FAF7F2"/>
  <circle cx="300" cy="236" r="24" fill="#2D4A3E" opacity="0.12"/>
  <path d="M289 240 Q300 218 315 230 Q304 250 289 240 Z" fill="#2D4A3E"/>
  <text x="300" y="286" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#2D4A3E" letter-spacing="1.5">PHÚC THỌ</text>
  <text x="300" y="314" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="600" fill="#B8863B">THỰC DƯỠNG HIỆN ĐẠI</text>
  <rect x="230" y="336" width="140" height="28" rx="4" fill="#2D4A3E"/>
  <text x="300" y="354" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#FAF7F2">ĂN LÀNH · SỐNG THỌ</text>
  <text x="300" y="446" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="#FAF7F2" opacity="0.9">thucduongphuctho.net</text>
</svg>`;

export function slugifyVietnamese(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildAdminAnalyticsOverview(
  orders: Order[],
  products: Product[],
  leads: Lead[],
  reviews: ProductReview[]
): AdminAnalyticsOverview {
  const validOrders = orders.filter((o) => o.financial_status !== 'cancelled');
  const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.total_price) || 0), 0);
  const paidRevenue = orders
    .filter((o) => o.financial_status === 'paid')
    .reduce((sum, o) => sum + (Number(o.total_price) || 0), 0);
  const pendingOrders = orders.filter(
    (o) =>
      o.financial_status !== 'cancelled' &&
      (o.fulfillment_status === 'unfulfilled' || o.fulfillment_status === 'packing')
  ).length;
  const newLeadsCount = leads.filter((l) => !l.status || l.status === 'new').length;
  const pendingReviewsCount = reviews.filter((r) => r.is_approved === 0).length;

  // Low stock variants + inventory valuation
  const lowStockVariants: AdminAnalyticsOverview['low_stock_variants'] = [];
  let totalCostVal = 0;
  let totalRetailVal = 0;

  for (const p of products) {
    for (const v of p.variants || []) {
      const qty = Math.max(0, Number(v.inventory_quantity) || 0);
      const threshold = Math.max(1, Number(v.low_stock_threshold ?? 10));
      const cost = Number(v.cost_price ?? p.cost_price ?? Math.round(v.price * 0.65));
      totalCostVal += qty * cost;
      totalRetailVal += qty * (Number(v.price) || 0);
      if (qty <= threshold) {
        lowStockVariants.push({
          variant_id: v.id,
          product_id: p.id,
          product_title: p.title,
          variant_title: v.title,
          sku: v.sku,
          inventory_quantity: qty,
          low_stock_threshold: threshold,
          price: v.price,
        });
      }
    }
  }
  lowStockVariants.sort((a, b) => a.inventory_quantity - b.inventory_quantity);

  // Build 7-day & 30-day revenue series anchored to latest order date or today
  const anchorTime = Date.now();
  const buildSeries = (days: number) => {
    const map = new Map<string, { date: string; label: string; revenue: number; orders: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(anchorTime - i * 86400000);
      const isoDate = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}`;
      map.set(isoDate, { date: isoDate, label, revenue: 0, orders: 0 });
    }
    for (const o of validOrders) {
      const isoDate = String(o.created_at || '').slice(0, 10);
      const bucket = map.get(isoDate);
      if (bucket) {
        bucket.revenue += Number(o.total_price) || 0;
        bucket.orders += 1;
      }
    }
    return Array.from(map.values());
  };

  // Top products
  const prodStats = new Map<number, { product_id: number; title: string; units_sold: number; revenue: number }>();
  for (const o of validOrders) {
    for (const it of o.items || []) {
      if (it.is_gift) continue;
      const cur = prodStats.get(it.product_id) || {
        product_id: it.product_id,
        title: it.title_snapshot,
        units_sold: 0,
        revenue: 0,
      };
      cur.units_sold += Number(it.quantity) || 0;
      cur.revenue += (Number(it.unit_price) || 0) * (Number(it.quantity) || 0);
      prodStats.set(it.product_id, cur);
    }
  }
  const topProducts = Array.from(prodStats.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  return {
    total_revenue: totalRevenue,
    paid_revenue: paidRevenue,
    total_orders: orders.length,
    pending_orders: pendingOrders,
    new_leads_count: newLeadsCount,
    pending_reviews_count: pendingReviewsCount,
    low_stock_variants: lowStockVariants.slice(0, 15),
    revenue_series_7d: buildSeries(7),
    revenue_series_30d: buildSeries(30),
    top_products: topProducts,
    total_inventory_cost_value: totalCostVal,
    total_inventory_retail_value: totalRetailVal,
  };
}
