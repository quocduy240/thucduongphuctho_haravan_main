import type { CartReward, StoreSettings } from '../types/commerce';
import { getEffectiveCartRewards } from './cartRewards';
import { formatVND } from './commerceRules';

/**
 * Returns the lowest active freeship threshold from StoreSettings (`cart_rewards` or `freeship_threshold`),
 * or null if custom `cart_rewards` are configured with all freeship tiers disabled/omitted.
 */
export function getFreeshipThreshold(
  settings?: Partial<StoreSettings> | null
): number | null {
  const active = getEffectiveCartRewards(settings);
  const tier = active.find((r) => r.type === 'freeship');
  if (tier) return tier.threshold;
  if (Array.isArray(settings?.cart_rewards) && settings.cart_rewards.length > 0) {
    return null;
  }
  return 500000;
}

/**
 * Returns the lowest active gift reward from StoreSettings (`cart_rewards`),
 * or null if no active gift tier exists.
 */
export function getGiftReward(
  settings?: Partial<StoreSettings> | null
): { threshold: number; label: string; reward: CartReward } | null {
  const active = getEffectiveCartRewards(settings);
  const tier = active.find((r) => r.type === 'gift');
  if (!tier) return null;
  return {
    threshold: tier.threshold,
    label: tier.label,
    reward: tier,
  };
}

/**
 * Formats an integer VND threshold in compact form (e.g. 500000 -> "500K").
 */
export function formatShortK(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  if (safe > 0 && safe % 1000 === 0) {
    return `${safe / 1000}K`;
  }
  return formatVND(safe);
}

/**
 * Builds a concise customer-facing reward summary strictly from StoreSettings.
 */
export function buildRewardsSummaryLine(
  settings?: Partial<StoreSettings> | null,
  style: 'short' | 'full' = 'full'
): string {
  const fmt = style === 'short' ? formatShortK : formatVND;
  const gift = getGiftReward(settings);
  const freeship = getFreeshipThreshold(settings);
  const parts: string[] = [];
  if (gift) {
    parts.push(`${gift.label} từ ${fmt(gift.threshold)}`);
  }
  if (freeship !== null && freeship > 0) {
    parts.push(`Freeship từ ${fmt(freeship)}`);
  }
  return parts.join(' · ');
}
