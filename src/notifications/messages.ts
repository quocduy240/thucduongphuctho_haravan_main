import type { AdminTodaySummary, CustomerAddress, Order } from '../types/commerce';
import { formatVND } from '../utils/commerceRules';
import { formatVnDateTimeShort } from '../utils/vnTime';

export function maskSecret(secret: string | null | undefined): string {
  const s = (secret || '').trim();
  if (!s) return '';
  if (s.length <= 4) return '••••';
  return `••••${s.slice(-4)}`;
}

function safeParseAddress(order: Order): CustomerAddress | null {
  if (order.shipping_address) return order.shipping_address;
  if (!order.shipping_address_json) return null;
  try {
    const parsed = JSON.parse(order.shipping_address_json) as CustomerAddress;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function safeParseUtmLine(utmJson: string | null | undefined): string {
  if (!utmJson) return '';
  try {
    const u = JSON.parse(utmJson) as Record<string, unknown>;
    if (!u || typeof u !== 'object') return '';
    const src = typeof u.utm_source === 'string' && u.utm_source.trim()
      ? u.utm_source.trim()
      : typeof u.source === 'string' && u.source.trim()
        ? u.source.trim()
        : '';
    const med = typeof u.utm_medium === 'string' && u.utm_medium.trim() ? u.utm_medium.trim() : '';
    const camp =
      typeof u.utm_campaign === 'string' && u.utm_campaign.trim() ? u.utm_campaign.trim() : '';
    const parts = [src, med, camp].filter(Boolean);
    return parts.join(' / ');
  } catch {
    return '';
  }
}

function formatPaymentLabel(order: Order): string {
  if (order.payment_method === 'BANK_TRANSFER_VIETQR') {
    return order.financial_status === 'paid'
      ? 'Chuyển khoản – đã thanh toán'
      : 'Chuyển khoản – chờ đối soát';
  }
  if (order.payment_method === 'COD') return 'COD';
  return order.payment_method || 'COD';
}

export function buildOrderCreatedSubject(order: Order): string {
  const payShort =
    order.payment_method === 'BANK_TRANSFER_VIETQR'
      ? 'Chuyển khoản'
      : order.payment_method || 'COD';
  return `[Phúc Thọ] Đơn mới ${order.order_code || ''} – ${formatVND(
    Number(order.total_price || 0)
  )} – ${payShort}`.trim();
}

export function buildOrderCreatedText(
  order: Order,
  opts?: { adminBaseUrl?: string }
): string {
  const baseUrl = (opts?.adminBaseUrl || 'https://thucduongphuctho.net').replace(/\/+$/, '');
  const timeStr = formatVnDateTimeShort(order.created_at || Date.now());
  const code = order.order_code || '';
  const lines: string[] = [];

  lines.push(`🛒 ĐƠN MỚI ${code}${timeStr ? ` — ${timeStr}` : ''}`.trim());

  const customerParts = [
    (order.customer_name || '').trim(),
    (order.customer_phone || '').trim(),
  ].filter(Boolean);
  if (customerParts.length > 0) {
    lines.push(`Khách: ${customerParts.join(' · ')}`);
  }

  const addr = safeParseAddress(order);
  if (addr) {
    const addrParts = [addr.ward_name, addr.district_name, addr.province_name]
      .map((p) => (typeof p === 'string' ? p.trim() : ''))
      .filter(Boolean);
    if (addrParts.length > 0) {
      lines.push(`Giao: ${addrParts.join(', ')}`);
    }
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const maxShown = 10;
  const shownItems = items.slice(0, maxShown);
  for (const item of shownItems) {
    const title = (item.title_snapshot || 'Sản phẩm').trim();
    const variant =
      item.variant_title_snapshot &&
      item.variant_title_snapshot !== 'Default Title' &&
      !title.toLowerCase().includes(item.variant_title_snapshot.toLowerCase())
        ? ` ${item.variant_title_snapshot.trim()}`
        : '';
    const qty = Number(item.quantity || 1);
    if (item.is_gift === 1) {
      lines.push(`— [Quà] ${title}${variant} × ${qty}`);
    } else {
      const lineTotal = Number(item.unit_price || 0) * qty;
      lines.push(`— ${title}${variant} × ${qty} = ${formatVND(lineTotal)}`);
    }
  }
  if (items.length > maxShown) {
    lines.push(`… và ${items.length - maxShown} sản phẩm khác`);
  }

  lines.push(
    `Tạm tính ${formatVND(Number(order.subtotal_price || 0))} · Ship ${formatVND(
      Number(order.shipping_fee || 0)
    )} · Giảm ${formatVND(Number(order.discount_amount || 0))}`
  );
  lines.push(`TỔNG ${formatVND(Number(order.total_price || 0))} · ${formatPaymentLabel(order)}`);

  if (order.confirm_status === 'pending_call') {
    lines.push('⚠️ CẦN GỌI XÁC NHẬN trước khi đóng gói');
  }

  const note = (order.customer_note || '').trim();
  if (note) {
    lines.push(`Ghi chú: ${note}`);
  }

  const utmLine = safeParseUtmLine(order.utm_json);
  if (utmLine) {
    lines.push(`Nguồn: ${utmLine}`);
  }

  if (code) {
    lines.push(`Mở đơn: ${baseUrl}/admin?tab=orders&order=${encodeURIComponent(code)}`);
  }

  return lines.join('\n');
}

export function buildDailySummaryText(
  data: AdminTodaySummary,
  dateYmd: string,
  opts?: { adminBaseUrl?: string }
): string {
  const baseUrl = (opts?.adminBaseUrl || 'https://thucduongphuctho.net').replace(/\/+$/, '');
  const q = data.queues;
  const lines = [
    `📊 TÓM TẮT CUỐI NGÀY ${dateYmd} (19:00)`,
    `Doanh thu hôm nay: ${formatVND(data.kpi.today.revenue)} (${data.kpi.today.orders} đơn · TB ${formatVND(data.kpi.today.aov)}/đơn)`,
    `— Cần gọi xác nhận: ${q.need_call} · Không nghe máy: ${q.no_answer}`,
    `— Chờ đóng gói: ${q.to_pack} · Chờ đối soát CK: ${q.awaiting_transfer}`,
    `— Giỏ bỏ dở chưa liên hệ: ${q.abandoned_open}`,
    `— SKU sắp hết hàng: ${data.stock.low_stock.length} · Lô hết hạn ≤30 ngày: ${data.stock.expiring_lots.length}`,
    `Mở tổng quan: ${baseUrl}/admin`,
  ];
  return lines.join('\n');
}
