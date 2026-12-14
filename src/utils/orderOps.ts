import type {
  FulfillmentStatus,
  Order,
  OrderConfirmStatus,
  OrderOpsSettings,
} from '../types/commerce';

export const DEFAULT_ORDER_OPS: OrderOpsSettings = {
  call_confirm_scope: 'cod',
  max_call_attempts: 3,
  abandoned_cart_minutes: 60,
  abandoned_cart_retention_days: 30,
};

export const NEEDS_CALL: ReadonlyArray<string> = ['pending_call', 'no_answer'];

export function getEffectiveOrderOps(
  raw?: Partial<OrderOpsSettings> | null
): OrderOpsSettings {
  return {
    call_confirm_scope: raw?.call_confirm_scope === 'all' ? 'all' : 'cod',
    max_call_attempts:
      typeof raw?.max_call_attempts === 'number' &&
      Number.isInteger(raw.max_call_attempts) &&
      raw.max_call_attempts >= 1 &&
      raw.max_call_attempts <= 10
        ? raw.max_call_attempts
        : DEFAULT_ORDER_OPS.max_call_attempts,
    abandoned_cart_minutes:
      typeof raw?.abandoned_cart_minutes === 'number' &&
      Number.isInteger(raw.abandoned_cart_minutes) &&
      raw.abandoned_cart_minutes >= 15 &&
      raw.abandoned_cart_minutes <= 1440
        ? raw.abandoned_cart_minutes
        : DEFAULT_ORDER_OPS.abandoned_cart_minutes,
    abandoned_cart_retention_days:
      typeof raw?.abandoned_cart_retention_days === 'number' &&
      Number.isInteger(raw.abandoned_cart_retention_days) &&
      raw.abandoned_cart_retention_days >= 7 &&
      raw.abandoned_cart_retention_days <= 90
        ? raw.abandoned_cart_retention_days
        : DEFAULT_ORDER_OPS.abandoned_cart_retention_days,
  };
}

export function validateOrderOpsSettings(
  input: unknown
): { ok: true; value: OrderOpsSettings } | { ok: false; error: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Cấu hình vận hành đơn hàng (order_ops) không hợp lệ.' };
  }
  const raw = input as Record<string, unknown>;
  const scope = raw.call_confirm_scope ?? DEFAULT_ORDER_OPS.call_confirm_scope;
  if (scope !== 'cod' && scope !== 'all') {
    return {
      ok: false,
      error: 'Phạm vi gọi xác nhận chỉ chấp nhận "cod" (mọi đơn COD) hoặc "all" (mọi đơn web).',
    };
  }
  const attempts = Number(raw.max_call_attempts ?? DEFAULT_ORDER_OPS.max_call_attempts);
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 10) {
    return {
      ok: false,
      error: 'Số lần gọi tối đa (max_call_attempts) phải là số nguyên từ 1 đến 10.',
    };
  }
  const minutes = Number(raw.abandoned_cart_minutes ?? DEFAULT_ORDER_OPS.abandoned_cart_minutes);
  if (!Number.isInteger(minutes) || minutes < 15 || minutes > 1440) {
    return {
      ok: false,
      error: 'Thời gian tính giỏ bỏ dở (abandoned_cart_minutes) phải từ 15 đến 1440 phút.',
    };
  }
  const retention = Number(
    raw.abandoned_cart_retention_days ?? DEFAULT_ORDER_OPS.abandoned_cart_retention_days
  );
  if (!Number.isInteger(retention) || retention < 7 || retention > 90) {
    return {
      ok: false,
      error: 'Thời hạn lưu giỏ hàng bỏ dở (abandoned_cart_retention_days) phải từ 7 đến 90 ngày.',
    };
  }

  return {
    ok: true,
    value: {
      call_confirm_scope: scope,
      max_call_attempts: attempts,
      abandoned_cart_minutes: minutes,
      abandoned_cart_retention_days: retention,
    },
  };
}

export function needsCallConfirm(o: Pick<Order, 'confirm_status'>): boolean {
  return NEEDS_CALL.includes(o.confirm_status ?? '');
}

/** Trả về thông báo lỗi tiếng Việt nếu không được chuyển trạng thái, null nếu được. */
export function checkFulfillmentTransition(
  o: Pick<Order, 'confirm_status' | 'financial_status'>,
  next: FulfillmentStatus
): string | null {
  if (o.financial_status === 'cancelled') {
    return 'Đơn đã hủy, không thể cập nhật vận chuyển.';
  }
  if (next !== 'unfulfilled' && next !== 'returned' && needsCallConfirm(o)) {
    return 'Đơn chưa gọi xác nhận. Hãy gọi khách và bấm "Đã xác nhận" trước khi đóng gói.';
  }
  if (next !== 'unfulfilled' && o.confirm_status === 'cancel_requested') {
    return 'Khách đã yêu cầu hủy. Hãy hủy đơn hoặc gọi lại để xác nhận.';
  }
  return null;
}

export function applyCallResult(
  o: Pick<Order, 'confirm_status' | 'confirm_attempts'>,
  result: 'confirmed' | 'no_answer' | 'cancel_requested' | 'skipped',
  maxAttempts: number
): { confirm_status: OrderConfirmStatus; confirm_attempts: number; suggestCancel: boolean } {
  const attempts = (o.confirm_attempts ?? 0) + (result === 'no_answer' ? 1 : 0);
  return {
    confirm_status: result,
    confirm_attempts: attempts,
    suggestCancel: result === 'no_answer' && attempts >= maxAttempts,
  };
}
