import type { StoreTrackingSettings } from '../types/commerce';

export type ConsentChoice = 'granted' | 'denied';

export type AnalyticsEventName =
  | 'view_item'
  | 'add_to_cart'
  | 'begin_checkout'
  | 'add_payment_info'
  | 'purchase'
  | 'generate_lead';

export interface AnalyticsEventParams {
  currency?: string;
  value?: number;
  transaction_id?: string;
  payment_type?: string;
  lead_source?: string;
  items?: Array<{
    item_id: string;
    item_name: string;
    price?: number;
    quantity?: number;
  }>;
  [key: string]: unknown;
}

export const CONSENT_STORAGE_KEY = 'pt_consent';

const TRACKING_REGEX: Record<keyof StoreTrackingSettings, RegExp> = {
  ga4_id: /^G-[A-Z0-9]+$/,
  meta_pixel_id: /^\d{10,20}$/,
  tiktok_pixel_id: /^[A-Z0-9]{10,30}$/,
  clarity_id: /^[a-z0-9]{8,20}$/,
};

export interface TrackingValidationResult {
  ok: boolean;
  error?: string;
  tracking: StoreTrackingSettings;
}

/**
 * Pure validator shared between client, worker.ts, and server.ts.
 * Empty strings clear the ID; non-empty strings must match official vendor format.
 */
export function validateTrackingSettings(
  input: Partial<StoreTrackingSettings> | null | undefined
): TrackingValidationResult {
  const raw = input || {};
  const out: StoreTrackingSettings = {};

  const labels: Record<keyof StoreTrackingSettings, string> = {
    ga4_id: 'GA4 Measurement ID (ví dụ: G-XXXXXXXXXX)',
    meta_pixel_id: 'Meta Pixel ID (10–20 chữ số)',
    tiktok_pixel_id: 'TikTok Pixel ID (10–30 ký tự chữ hoa/số)',
    clarity_id: 'Microsoft Clarity Project ID (8–20 ký tự chữ thường/số)',
  };

  for (const key of Object.keys(TRACKING_REGEX) as Array<keyof StoreTrackingSettings>) {
    const val = typeof raw[key] === 'string' ? raw[key]!.trim() : '';
    if (!val) continue;
    if (!TRACKING_REGEX[key].test(val)) {
      return {
        ok: false,
        error: `${labels[key]} không đúng định dạng.`,
        tracking: {},
      };
    }
    out[key] = val;
  }

  return { ok: true, tracking: out };
}

export function getAnalyticsConsent(): ConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'granted' || raw === 'denied') return raw;
    return null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(choice: ConsentChoice): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    ttq?: {
      track?: (event: string, data?: Record<string, unknown>) => void;
      page?: () => void;
      load?: (id: string) => void;
    };
    clarity?: (...args: unknown[]) => void;
  }
}

let initializedIds = {
  ga4_id: '',
  meta_pixel_id: '',
  tiktok_pixel_id: '',
  clarity_id: '',
};

function scheduleDeferred(fn: () => void): void {
  if (typeof window === 'undefined') return;
  const runIdle = () => {
    const ric = (
      window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void;
      }
    ).requestIdleCallback;
    if (typeof ric === 'function') {
      ric(fn, { timeout: 2500 });
    } else {
      window.setTimeout(fn, 1200);
    }
  };
  if (document.readyState === 'complete') {
    runIdle();
  } else {
    window.addEventListener('load', runIdle, { once: true });
  }
}

function appendExternalScript(id: string, src: string): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const s = document.createElement('script');
  s.id = id;
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/**
 * Lazily injects GA4, Meta Pixel, TikTok Pixel, and Microsoft Clarity ONLY when:
 * 1) User explicitly granted cookie consent (`pt_consent === 'granted'`)
 * 2) Respective IDs are configured and pass strict regex validation
 * 3) Deferred after window load + idle callback so LCP/INP are never impacted.
 */
export function initAnalytics(tracking?: StoreTrackingSettings | null): void {
  if (typeof window === 'undefined' || !tracking) return;
  if (getAnalyticsConsent() !== 'granted') return;

  const validated = validateTrackingSettings(tracking);
  if (!validated.ok) return;
  const cfg = validated.tracking;

  scheduleDeferred(() => {
    if (getAnalyticsConsent() !== 'granted') return;

    if (cfg.ga4_id && initializedIds.ga4_id !== cfg.ga4_id) {
      initializedIds.ga4_id = cfg.ga4_id;
      window.dataLayer = window.dataLayer || [];
      if (!window.gtag) {
        window.gtag = function gtag(...args: unknown[]) {
          window.dataLayer?.push(args);
        };
      }
      window.gtag('js', new Date());
      window.gtag('config', cfg.ga4_id, { anonymize_ip: true });
      appendExternalScript(
        'pt-ga4-script',
        `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4_id)}`
      );
    }

    if (cfg.meta_pixel_id && initializedIds.meta_pixel_id !== cfg.meta_pixel_id) {
      initializedIds.meta_pixel_id = cfg.meta_pixel_id;
      if (!window.fbq) {
        const fbqStub = function (...args: unknown[]) {
          (fbqStub as unknown as { queue: unknown[] }).queue.push(args);
        } as unknown as ((...args: unknown[]) => void) & {
          queue: unknown[];
          loaded?: boolean;
          version?: string;
        };
        fbqStub.queue = [];
        fbqStub.loaded = true;
        fbqStub.version = '2.0';
        window.fbq = fbqStub;
        window._fbq = fbqStub;
      }
      window.fbq('init', cfg.meta_pixel_id);
      window.fbq('track', 'PageView');
      appendExternalScript(
        'pt-meta-pixel-script',
        'https://connect.facebook.net/en_US/fbevents.js'
      );
    }

    if (cfg.tiktok_pixel_id && initializedIds.tiktok_pixel_id !== cfg.tiktok_pixel_id) {
      initializedIds.tiktok_pixel_id = cfg.tiktok_pixel_id;
      appendExternalScript(
        'pt-tiktok-pixel-script',
        `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(cfg.tiktok_pixel_id)}&lib=ttq`
      );
    }

    if (cfg.clarity_id && initializedIds.clarity_id !== cfg.clarity_id) {
      initializedIds.clarity_id = cfg.clarity_id;
      if (!window.clarity) {
        const clarityStub = function (...args: unknown[]) {
          ((clarityStub as unknown as { q: unknown[] }).q =
            (clarityStub as unknown as { q: unknown[] }).q || []).push(args);
        };
        window.clarity = clarityStub;
      }
      appendExternalScript(
        'pt-clarity-script',
        `https://www.clarity.ms/tag/${encodeURIComponent(cfg.clarity_id)}`
      );
    }
  });
}

/**
 * Deterministic event dispatcher for the 6 core e-commerce events.
 * Strictly gated by user consent and deduplicates `purchase` by order_code via sessionStorage.
 */
export function track(event: AnalyticsEventName, params: AnalyticsEventParams = {}): void {
  if (typeof window === 'undefined') return;
  if (getAnalyticsConsent() !== 'granted') return;

  if (event === 'purchase' && params.transaction_id) {
    const dedupKey = `pt_purchase_${String(params.transaction_id).trim().toUpperCase()}`;
    try {
      if (window.sessionStorage.getItem(dedupKey)) return;
      window.sessionStorage.setItem(dedupKey, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
  }

  const currency = params.currency || 'VND';
  const payload = { ...params, currency };

  // 1. Google Analytics 4
  if (typeof window.gtag === 'function') {
    try {
      window.gtag('event', event, payload);
    } catch {
      // Non-blocking
    }
  }

  // 2. Meta Pixel
  if (typeof window.fbq === 'function') {
    const metaMap: Record<AnalyticsEventName, string> = {
      view_item: 'ViewContent',
      add_to_cart: 'AddToCart',
      begin_checkout: 'InitiateCheckout',
      add_payment_info: 'AddPaymentInfo',
      purchase: 'Purchase',
      generate_lead: 'Lead',
    };
    try {
      window.fbq('track', metaMap[event], {
        currency,
        value: typeof params.value === 'number' ? params.value : 0,
        content_ids: params.items?.map((i) => i.item_id) || undefined,
        content_type: params.items?.length ? 'product' : undefined,
      });
    } catch {
      // Non-blocking
    }
  }

  // 3. TikTok Pixel
  if (window.ttq && typeof window.ttq.track === 'function') {
    const ttMap: Record<AnalyticsEventName, string> = {
      view_item: 'ViewContent',
      add_to_cart: 'AddToCart',
      begin_checkout: 'InitiateCheckout',
      add_payment_info: 'AddPaymentInfo',
      purchase: 'CompletePayment',
      generate_lead: 'Contact',
    };
    try {
      window.ttq.track(ttMap[event], {
        currency,
        value: typeof params.value === 'number' ? params.value : 0,
      });
    } catch {
      // Non-blocking
    }
  }
}
