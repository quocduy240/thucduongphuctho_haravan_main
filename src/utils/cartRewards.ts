import type { CartReward, StoreSettings } from '../types/commerce';

export const DEFAULT_CART_REWARDS: CartReward[] = [
  {
    id: 'gift-tra-la-sen',
    threshold: 350000,
    type: 'gift',
    label: 'Tặng Trà Lá Sen (20 gói)',
    gift_product_handle: 'tra-la-sen-20-goi',
    gift_value: 45000,
    is_active: true,
  },
  {
    id: 'freeship-toan-quoc',
    threshold: 500000,
    type: 'freeship',
    label: 'Miễn phí vận chuyển toàn quốc',
    is_active: true,
  },
];

export interface CartRewardTierStatus extends CartReward {
  unlocked: boolean;
}

export interface CartRewardsEvaluation {
  tiers: CartRewardTierStatus[];
  unlocked: CartReward[];
  unlockedGifts: CartReward[];
  nextTier: CartReward | null;
  amountToNext: number;
  hasFreeship: boolean;
  freeshipThreshold: number;
  discountAmount: number;
  progressPercent: number;
}

export function getEffectiveCartRewards(
  settings?: Partial<StoreSettings> | null
): CartReward[] {
  if (Array.isArray(settings?.cart_rewards) && settings.cart_rewards.length > 0) {
    return settings.cart_rewards
      .filter((r) => r && typeof r === 'object' && r.is_active)
      .map((r) => ({
        ...r,
        threshold: Math.max(0, Math.round(Number(r.threshold) || 0)),
      }))
      .sort((a, b) => a.threshold - b.threshold);
  }

  const customFreeship =
    typeof settings?.freeship_threshold === 'number' &&
    Number.isFinite(settings.freeship_threshold) &&
    settings.freeship_threshold > 0
      ? Math.round(settings.freeship_threshold)
      : 500000;

  return DEFAULT_CART_REWARDS.map((tier) =>
    tier.type === 'freeship' ? { ...tier, threshold: customFreeship } : { ...tier }
  ).sort((a, b) => a.threshold - b.threshold);
}

export function validateCartRewards(input: unknown): {
  ok: boolean;
  error?: string;
  rewards: CartReward[];
} {
  if (!Array.isArray(input)) {
    return { ok: false, error: 'Danh sách thang quà tặng phải là một mảng hợp lệ.', rewards: [] };
  }
  if (input.length > 10) {
    return { ok: false, error: 'Tối đa 10 mốc quà tặng / ưu đãi giỏ hàng.', rewards: [] };
  }

  const allowedTypes = new Set(['gift', 'freeship', 'discount_amount']);
  const seenIds = new Set<string>();
  const out: CartReward[] = [];

  for (let i = 0; i < input.length; i++) {
    const raw = input[i] as Partial<CartReward> | null;
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: `Mốc ưu đãi #${i + 1} không hợp lệ.`, rewards: [] };
    }
    const id = String(raw.id || `reward-${i + 1}`)
      .trim()
      .slice(0, 64);
    if (!id || seenIds.has(id)) {
      return { ok: false, error: `Mã mốc ưu đãi "${id || i + 1}" bị trống hoặc trùng lặp.`, rewards: [] };
    }
    seenIds.add(id);

    const threshold = Math.round(Number(raw.threshold));
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100_000_000) {
      return {
        ok: false,
        error: `Ngưỡng tiền của mốc "${raw.label || id}" phải từ 0₫ đến 100.000.000₫.`,
        rewards: [],
      };
    }

    const type = String(raw.type || '') as CartReward['type'];
    if (!allowedTypes.has(type)) {
      return {
        ok: false,
        error: `Loại ưu đãi "${type}" không hợp lệ (chỉ hỗ trợ gift, freeship, discount_amount).`,
        rewards: [],
      };
    }

    const label = String(raw.label || '').trim().slice(0, 120);
    if (!label) {
      return { ok: false, error: `Mốc ưu đãi #${i + 1} cần có nhãn hiển thị.`, rewards: [] };
    }

    const giftValue =
      raw.gift_value !== undefined && raw.gift_value !== null
        ? Math.max(0, Math.round(Number(raw.gift_value) || 0))
        : undefined;

    const discountAmt =
      raw.discount_amount !== undefined && raw.discount_amount !== null
        ? Math.max(0, Math.round(Number(raw.discount_amount) || 0))
        : undefined;

    if (type === 'discount_amount' && (!discountAmt || discountAmt <= 0)) {
      return {
        ok: false,
        error: `Mốc giảm tiền "${label}" cần số tiền giảm lớn hơn 0₫.`,
        rewards: [],
      };
    }

    out.push({
      id,
      threshold,
      type,
      label,
      gift_product_handle:
        typeof raw.gift_product_handle === 'string' && raw.gift_product_handle.trim()
          ? raw.gift_product_handle.trim().slice(0, 160)
          : undefined,
      gift_value: giftValue,
      discount_amount: discountAmt,
      is_active: raw.is_active !== false,
    });
  }

  out.sort((a, b) => a.threshold - b.threshold);
  return { ok: true, rewards: out };
}

export function evaluateCartRewards(
  subtotal: number,
  rewards: CartReward[]
): CartRewardsEvaluation {
  const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
  const activeTiers = rewards
    .filter((r) => r.is_active)
    .sort((a, b) => a.threshold - b.threshold);

  const tiers: CartRewardTierStatus[] = activeTiers.map((tier) => ({
    ...tier,
    unlocked: safeSubtotal >= tier.threshold,
  }));

  const unlocked = tiers.filter((t) => t.unlocked).map(({ unlocked: _u, ...rest }) => rest);
  const unlockedGifts = unlocked.filter((t) => t.type === 'gift');
  const nextTierObj = tiers.find((t) => !t.unlocked) || null;
  const nextTier = nextTierObj ? (({ unlocked: _u, ...rest }) => rest)(nextTierObj) : null;
  const amountToNext = nextTier ? Math.max(0, nextTier.threshold - safeSubtotal) : 0;

  const freeshipTier = activeTiers.find((t) => t.type === 'freeship');
  const freeshipThreshold = freeshipTier ? freeshipTier.threshold : 500000;
  const hasFreeship = unlocked.some((t) => t.type === 'freeship');

  const rawDiscount = unlocked
    .filter((t) => t.type === 'discount_amount')
    .reduce((sum, t) => sum + Math.max(0, Math.round(Number(t.discount_amount) || 0)), 0);
  const discountAmount = Math.min(safeSubtotal, rawDiscount);

  const maxThreshold =
    activeTiers.length > 0 ? activeTiers[activeTiers.length - 1].threshold : freeshipThreshold;
  const progressPercent =
    maxThreshold > 0 ? Math.min(100, Math.round((safeSubtotal / maxThreshold) * 100)) : 100;

  return {
    tiers,
    unlocked,
    unlockedGifts,
    nextTier,
    amountToNext,
    hasFreeship,
    freeshipThreshold,
    discountAmount,
    progressPercent,
  };
}

export function parseOrderRewardsSnapshot(rewardsJson?: string | null): CartReward[] {
  if (!rewardsJson || typeof rewardsJson !== 'string') return [];
  try {
    const parsed = JSON.parse(rewardsJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartReward =>
        Boolean(item) && typeof item === 'object' && typeof item.label === 'string'
    );
  } catch {
    return [];
  }
}

/**
 * Formats a product variant's nearest batch expiry date into a customer-facing badge.
 * Returns null if missing, invalid, or fewer than 60 days from nowMs (avoiding anxiety on near-expiry stock).
 */
export function formatExpiryBadge(
  expiryDate?: string | null,
  nowMs: number = Date.now()
): string | null {
  if (!expiryDate || typeof expiryDate !== 'string') return null;
  const trimmed = expiryDate.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let parsedMs: number;
  let dd: string;
  let mm: string;
  let yyyy: string;

  if (isoMatch) {
    yyyy = isoMatch[1];
    mm = isoMatch[2];
    dd = isoMatch[3];
    parsedMs = Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd));
  } else {
    const d = new Date(trimmed);
    if (Number.isNaN(d.getTime())) return null;
    parsedMs = d.getTime();
    dd = String(d.getUTCDate()).padStart(2, '0');
    mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    yyyy = String(d.getUTCFullYear());
  }

  const diffDays = Math.floor((parsedMs - nowMs) / (24 * 60 * 60 * 1000));
  if (diffDays < 60) return null;

  return `Lô đang bán: HSD đến ${dd}/${mm}/${yyyy}`;
}
