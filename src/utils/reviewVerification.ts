import { normalizeVnPhone } from '../data/adminUsers';

export interface VerifiableOrderItem {
  product_id: number;
}

export interface VerifiableOrder {
  order_code?: string | null;
  customer_phone?: string | null;
  fulfillment_status?: string | null;
  financial_status?: string | null;
  items?: VerifiableOrderItem[];
}

export interface VerifyPurchaseParams {
  order: VerifiableOrder | null | undefined;
  phone: string | null | undefined;
  productId: number;
}

/**
 * Deterministic verified-purchase check for customer reviews:
 * - Order must exist and have fulfillment_status === 'delivered' (and not cancelled)
 * - Normalized phone must match order.customer_phone
 * - If productId > 0, the order must contain that product_id; if productId === 0 (store-level review),
 *   any delivered order with matching phone qualifies.
 */
export function isVerifiedPurchase({ order, phone, productId }: VerifyPurchaseParams): boolean {
  if (!order) return false;
  if (order.financial_status === 'cancelled') return false;
  if (order.fulfillment_status !== 'delivered') return false;

  const cleanInputPhone = normalizeVnPhone(phone);
  const cleanOrderPhone = normalizeVnPhone(order.customer_phone);
  if (!cleanInputPhone || !cleanOrderPhone || cleanInputPhone !== cleanOrderPhone) {
    return false;
  }

  if (productId === 0) {
    return true;
  }

  if (!Number.isFinite(productId) || productId < 0) {
    return false;
  }

  const items = Array.isArray(order.items) ? order.items : [];
  return items.some((item) => Number(item.product_id) === productId);
}
