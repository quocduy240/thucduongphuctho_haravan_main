import type {
  AdminLibraryOverviewResponse,
  LibraryBook,
  LibraryBooksResponse,
  LibraryConfigSummary,
  LibrarySyncResponse,
} from '../types/bookLibrary';
import type {
  QuickQaAdminOverviewResponse,
  QuickQaConfigSummary,
  QuickQaItem,
  QuickQaPublicResponse,
  QuickQaSyncResponse,
} from '../types/quickQa';
import type {
  Product,
  Collection,
  Promotion,
  Article,
  StaticPage,
  StoreSettings,
  Order,
  Lead,
  Customer,
  CustomerAddress,
  AdminUser,
  AdminRole,
  PaymentMethod,
  ProductVariant,
  ProductCombo,
  ProductReview,
  InventoryLog,
  AdminAuditLog,
  SiteMediaRecord,
  AdminAnalyticsOverview,
  BankConfig,
  Warehouse,
  InventoryBatch,
  StockDocument,
  StockDocumentItem,
  StockDocumentType,
  PosHeldCart,
  PosCartItemPayload,
  CustomerDebtEntry,
  Shipment,
  ShipmentCarrierCode,
  ShipmentStatus,
  CodReconciliationItem,
  KvSyncConfig,
  KvEntityMapping,
  KvSyncJob,
  KvWebhookEvent,
  WmsImportPreviewRow,
  HaravanDryRunMatchRow,
  HaravanImportMode,
  HaravanParsedProduct,
  KiotVietImportPreviewRow,
  SyncHaravanRunRecord,
  OmniChannelConfig,
  OmniConfigChannelKey,
  OmniPublicConfig,
  OmniPublicCommentItem,
  OmniThread,
  OmniMessage,
  OmniThreadStatus,
  OmniWebhookLog,
} from '../types/commerce';
import {
  HOMEPAGE_MEDIA_LIST,
  HOMEPAGE_MEDIA_BY_SLOT,
  toHomepageMediaBySlot,
  applyHomepageMedia,
  type HomepageMediaItem,
} from '../data/homepageMedia';
import {
  filterAndSortProducts,
  type PromoValidationResult,
  type OrderCalculationResult,
} from '../utils/commerceRules';
import {
  INITIAL_THEME_SCHEDULER_CONFIG,
  computeThemeState,
  type ThemeSchedulerConfig,
  type ComputedThemeState,
} from '../data/themes';
import {
  enrichProductV2,
  getHealthGoalStats,
  filterProductsV2,
  getSmartBundleForProduct,
  evaluateCartV2,
  type HealthGoalStat,
  type EnrichedProductV2,
  type SmartBundleResult,
  type CartEvaluationV2,
  type PrepStep,
  type YinYangNature,
} from '../data/v2Catalog';
import type {
  HealthArticleRecord,
  HealthClusterDefinition,
} from '../data/healthArticles20';
import type { CartItem } from '../types/commerce';

let quickQaBrowserMemCache: {
  savedAt: number;
  etag?: string;
  data: QuickQaPublicResponse;
} | null = null;

export interface HomeBootstrapResponse {
  settings: StoreSettings;
  collections: Collection[];
  homepage_media?: HomepageMediaItem[];
  featured_banners: Collection[];
  new_products: Product[];
  best_selling_products: Product[];
  all_products: Product[];
  promotions: Promotion[];
  articles: Article[];
  pages: StaticPage[];
}

declare global {
  interface Window {
    __PT_HOME_PREFETCH__?: Promise<HomeBootstrapResponse | null> | null;
  }
}

export interface ProductsApiResponse {
  products: Product[];
  collections?: Collection[];
  total: number;
}

export interface HomepageMediaApiResponse {
  worker?: string;
  items: HomepageMediaItem[];
  media_by_slot: Record<string, HomepageMediaItem>;
}

export interface StorefrontReviewsResponse {
  reviews: ProductReview[];
  summary: {
    count: number;
    average: number;
    verified_count: number;
  };
  page: number;
  has_more: boolean;
}

const CART_STORAGE_KEY = 'phuctho_cart_v1';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const PhucThoApi = {
  // Primary Products API (D1 via Cloudflare Worker GET /api/products, fallback to products-catalog.json)
  async getProducts(params?: { collection?: string; q?: string }): Promise<ProductsApiResponse> {
    const qs = new URLSearchParams();
    if (params?.collection) qs.set('collection', params.collection);
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    try {
      const data = await fetchJson<ProductsApiResponse>(`/api/products${suffix}`);
      if (Array.isArray(data.products) && data.products.length > 0) {
        return data;
      }
      if (Array.isArray(data.products) && (params?.collection || params?.q)) {
        return data;
      }
    } catch {
      // Fallback to local static products-catalog.json
    }
    const { CATALOG_PRODUCTS, CATALOG_COLLECTIONS } = await import('../data/catalogSeed');
    const fallbackProducts =
      params?.collection || params?.q
        ? filterAndSortProducts(CATALOG_PRODUCTS, {
            collectionHandle: params.collection,
            searchQuery: params.q,
            sort: 'featured',
          })
        : CATALOG_PRODUCTS;
    return {
      products: fallbackProducts,
      collections: CATALOG_COLLECTIONS,
      total: fallbackProducts.length,
    };
  },

  // Homepage Media API (D1 site_media via GET /api/homepage-media, fallback to homepage-media.json)
  async getHomepageMedia(): Promise<HomepageMediaApiResponse> {
    try {
      const data = await fetchJson<HomepageMediaApiResponse>('/api/homepage-media');
      if (Array.isArray(data.items) && data.items.length > 0) {
        return {
          worker: data.worker,
          items: data.items,
          media_by_slot: data.media_by_slot || toHomepageMediaBySlot(data.items),
        };
      }
    } catch {
      // Fallback to local static src/data/homepage-media.json
    }
    return {
      worker: 'thucduongphuctho-phuctho-main',
      items: HOMEPAGE_MEDIA_LIST,
      media_by_slot: HOMEPAGE_MEDIA_BY_SLOT,
    };
  },

  // Instant stale-while-revalidate cache for storefront bootstrap (eliminates skeleton flash on repeat loads)
  loadCachedHomeData(): HomeBootstrapResponse | null {
    try {
      const raw = sessionStorage.getItem('phuctho_home_cache_v2');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { ts?: number; data?: HomeBootstrapResponse };
      if (!parsed?.data || typeof parsed.ts !== 'number') return null;
      // Valid for 5 minutes for instant paint before background refresh completes
      if (Date.now() - parsed.ts > 5 * 60 * 1000) return null;
      if (!Array.isArray(parsed.data.all_products) || parsed.data.all_products.length === 0) {
        return null;
      }
      return parsed.data;
    } catch {
      return null;
    }
  },

  // Storefront API (single-request bootstrap; falls back to /api/products only if /api/storefront/home fails)
  async getHomeData(): Promise<HomeBootstrapResponse> {
    try {
      const prefetched =
        typeof window !== 'undefined' ? window.__PT_HOME_PREFETCH__ : null;
      if (typeof window !== 'undefined' && prefetched) {
        window.__PT_HOME_PREFETCH__ = null;
      }

      const homeRes =
        (prefetched ? await prefetched.catch(() => null) : null) ||
        (await fetchJson<HomeBootstrapResponse>('/api/storefront/home').catch(() => null));

      let allProducts: Product[] =
        homeRes?.all_products && homeRes.all_products.length > 0 ? homeRes.all_products : [];
      let rawCollections: Collection[] =
        homeRes?.collections && homeRes.collections.length > 0 ? homeRes.collections : [];
      let homepageMediaItems: HomepageMediaItem[] = homeRes?.homepage_media || [];

      // Only issue fallback requests if /api/storefront/home failed or lacked catalog data
      if (allProducts.length === 0 || rawCollections.length === 0) {
        const [productsRes, homepageMediaRes] = await Promise.all([
          this.getProducts(),
          homepageMediaItems.length > 0
            ? Promise.resolve({ items: homepageMediaItems })
            : this.getHomepageMedia(),
        ]);
        if (allProducts.length === 0 && productsRes.products.length > 0) {
          allProducts = productsRes.products;
        }
        if (rawCollections.length === 0 && productsRes.collections && productsRes.collections.length > 0) {
          rawCollections = productsRes.collections;
        }
        if (homepageMediaItems.length === 0) {
          homepageMediaItems = homepageMediaRes.items;
        }
      }

      if (allProducts.length === 0 || rawCollections.length === 0) {
        const seedMod = await import('../data/catalogSeed');
        if (allProducts.length === 0) allProducts = seedMod.CATALOG_PRODUCTS;
        if (rawCollections.length === 0) rawCollections = seedMod.CATALOG_COLLECTIONS;
      }

      const needsMockFallback =
        !homeRes?.settings || !homeRes?.promotions || !homeRes?.articles || !homeRes?.pages;
      const mockMod = needsMockFallback ? await import('../data/mockDb') : null;

      const rawSettings = homeRes?.settings || mockMod!.INITIAL_STORE_SETTINGS;
      const { settings, collections } =
        homepageMediaItems.length > 0
          ? applyHomepageMedia(rawSettings, rawCollections, homepageMediaItems)
          : { settings: rawSettings, collections: rawCollections };

      const newProducts = allProducts.filter((p) => p.is_new === 1).slice(0, 10);
      const bestSellingProducts = allProducts.filter((p) => p.is_best_seller === 1).slice(0, 10);

      const result: HomeBootstrapResponse = {
        settings,
        collections,
        featured_banners: collections.filter((c) => c.is_featured_banner === 1),
        new_products: newProducts.length > 0 ? newProducts : allProducts.slice(0, 10),
        best_selling_products:
          bestSellingProducts.length > 0 ? bestSellingProducts : allProducts.slice(0, 10),
        all_products: allProducts,
        promotions: homeRes?.promotions || mockMod!.INITIAL_PROMOTIONS,
        articles: homeRes?.articles || mockMod!.INITIAL_ARTICLES,
        pages: homeRes?.pages || mockMod!.INITIAL_PAGES,
      };

      try {
        sessionStorage.setItem(
          'phuctho_home_cache_v2',
          JSON.stringify({ ts: Date.now(), data: result })
        );
      } catch {
        // Ignore storage quota restrictions
      }

      return result;
    } catch {
      const [{ CATALOG_PRODUCTS, CATALOG_COLLECTIONS }, mockMod] = await Promise.all([
        import('../data/catalogSeed'),
        import('../data/mockDb'),
      ]);
      const { settings, collections } = applyHomepageMedia(
        mockMod.INITIAL_STORE_SETTINGS,
        CATALOG_COLLECTIONS,
        HOMEPAGE_MEDIA_LIST
      );
      return {
        settings,
        collections,
        featured_banners: collections.filter((c) => c.is_featured_banner === 1),
        new_products: CATALOG_PRODUCTS.filter((p) => p.is_new === 1).slice(0, 10),
        best_selling_products: CATALOG_PRODUCTS.filter((p) => p.is_best_seller === 1).slice(0, 10),
        all_products: CATALOG_PRODUCTS,
        promotions: mockMod.INITIAL_PROMOTIONS,
        articles: mockMod.INITIAL_ARTICLES,
        pages: mockMod.INITIAL_PAGES,
      };
    }
  },

  async searchProducts(query: string): Promise<Product[]> {
    const q = query.trim();
    if (!q) return [];
    try {
      const res = await fetchJson<{ results: Product[] }>(
        `/api/storefront/search?q=${encodeURIComponent(q)}`
      );
      return res.results;
    } catch {
      const fallback = await this.getProducts({ q });
      return fallback.products.slice(0, 8);
    }
  },

  async getProductByHandle(handle: string): Promise<{
    product: Product;
    related_products: Product[];
    gift_promotion: Promotion | null;
    combos?: ProductCombo[];
    reviews?: ProductReview[];
  }> {
    return fetchJson(`/api/storefront/products/${encodeURIComponent(handle)}`);
  },

  async lookupOrder(code: string, phone: string): Promise<{ order: Order }> {
    const qs = new URLSearchParams({ code: code.trim(), phone: phone.trim() });
    return fetchJson<{ order: Order }>(`/api/storefront/orders/lookup?${qs.toString()}`);
  },

  async getStorefrontReviews(params?: {
    scope?: 'store' | 'product' | 'all';
    product_id?: number;
    page?: number;
    limit?: number;
  }): Promise<StorefrontReviewsResponse> {
    const qs = new URLSearchParams();
    if (params?.scope) qs.set('scope', params.scope);
    if (params?.product_id !== undefined) qs.set('product_id', String(params.product_id));
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<StorefrontReviewsResponse>(`/api/storefront/reviews${suffix}`);
  },

  async submitProductReview(payload: {
    product_id: number;
    author_name?: string;
    customer_name?: string;
    author_phone?: string;
    customer_phone?: string;
    author_location?: string;
    order_code?: string;
    rating?: number;
    content?: string;
    comment?: string;
    review_type?: 'REVIEW' | 'QA';
    is_question?: boolean;
  }): Promise<{ review: ProductReview; message: string }> {
    const body = {
      product_id: payload.product_id,
      author_name: payload.author_name ?? payload.customer_name ?? '',
      author_phone: payload.author_phone ?? payload.customer_phone,
      author_location: payload.author_location,
      order_code: payload.order_code,
      rating: payload.rating,
      content: payload.content ?? payload.comment ?? '',
      review_type: payload.review_type ?? (payload.is_question ? 'QA' : 'REVIEW'),
    };
    return fetchJson('/api/storefront/reviews', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async getCustomerOrders(token: string): Promise<{ orders: Order[] }> {
    return fetchJson('/api/auth/me/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async validateProductPromo(productId: number, quantity: number): Promise<PromoValidationResult> {
    return fetchJson<PromoValidationResult>('/api/storefront/cart/validate-promo', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    });
  },

  async validateOrderCoupon(params: {
    subtotal: number;
    province_code: string;
    promo_code: string;
  }): Promise<OrderCalculationResult & { promotion: Promotion | null }> {
    return fetchJson('/api/storefront/cart/validate-promo', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async createOrder(payload: {
    customer_name: string;
    customer_phone: string;
    customer_email?: string;
    shipping_address: CustomerAddress;
    payment_method: PaymentMethod;
    promo_code?: string | null;
    customer_note?: string;
    items: Array<{ product_id: number; variant_id: number; quantity: number }>;
  }): Promise<{ order: Order }> {
    return fetchJson<{ order: Order }>('/api/storefront/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async submitLead(payload: {
    lead_type: 'NEWSLETTER' | 'CONTACT_MESSAGE';
    full_name?: string;
    email?: string;
    phone?: string;
    message?: string;
    interests?: string[];
  }): Promise<{ lead: Lead }> {
    return fetchJson<{ lead: Lead }>('/api/storefront/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Customer Auth
  async registerCustomer(payload: {
    full_name: string;
    email: string;
    phone?: string;
    password: string;
  }): Promise<{ customer: Customer; token: string }> {
    return fetchJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async loginCustomer(payload: {
    email: string;
    password: string;
  }): Promise<{ customer: Customer; token: string }> {
    return fetchJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async forgotPassword(email: string): Promise<{ message: string; zalo_url?: string }> {
    return fetchJson('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  // Admin Portal API (uses in-memory Bearer token — SuperAdmin Google + Store Admin Email/Phone)
  async getAdminAuthStatus(): Promise<{
    configured: boolean;
    uses_env_passcode?: boolean;
    google_enabled?: boolean;
    superadmin_email?: string;
    methods?: string[];
  }> {
    return fetchJson('/api/admin/auth/status');
  },

  async loginAdmin(
    identifier: string,
    password: string
  ): Promise<{ token: string; admin: AdminUser }> {
    return fetchJson('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
  },

  async loginAdminWithGoogle(
    accessToken: string,
    idToken?: string
  ): Promise<{ token: string; admin: AdminUser }> {
    return fetchJson('/api/admin/auth/google', {
      method: 'POST',
      body: JSON.stringify({ access_token: accessToken, id_token: idToken }),
    });
  },

  async getAdminMe(token: string): Promise<{ admin: AdminUser }> {
    return fetchJson('/api/admin/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async changeAdminPassword(
    token: string,
    payload: {
      current_password?: string;
      new_password: string;
      confirm_password: string;
    }
  ): Promise<{ ok: boolean; admin?: AdminUser; message?: string }> {
    return fetchJson('/api/admin/auth/change-password', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async logoutAdmin(token: string): Promise<{ ok: boolean }> {
    return fetchJson('/api/admin/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminUsers(token: string): Promise<{ users: AdminUser[] }> {
    return fetchJson('/api/admin/users', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminAnalytics(token: string): Promise<AdminAnalyticsOverview> {
    return fetchJson('/api/admin/analytics/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminUser(
    token: string,
    payload: {
      full_name: string;
      email: string;
      phone?: string;
      password: string;
      role?: AdminRole;
    }
  ): Promise<{ user: AdminUser }> {
    return fetchJson('/api/admin/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminUser(
    token: string,
    id: number,
    payload: {
      full_name?: string;
      phone?: string;
      password?: string;
      is_active?: boolean;
      role?: AdminRole;
    }
  ): Promise<{ user: AdminUser }> {
    return fetchJson(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminUser(token: string, id: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/users/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminProducts(token: string): Promise<{ products: Product[] }> {
    return fetchJson('/api/admin/products', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminProduct(
    token: string,
    payload: {
      title: string;
      vendor: string;
      product_type?: string;
      price: number;
      compare_at_price?: number | null;
      cost_price?: number;
      sku?: string;
      weight_grams?: number;
      inventory_quantity?: number;
      collection_handle?: string;
      collection_handles?: string[];
      has_gift_promo?: boolean;
      gift_min_quantity?: number;
      is_new?: boolean;
      is_best_seller?: boolean;
      body_html?: string;
      tags?: string;
      health_needs?: string;
      tab_ingredients_html?: string;
      tab_usage_html?: string;
      tab_benefits_html?: string;
      tab_preservation_html?: string;
      images?: Array<{ src: string; alt_text?: string }>;
    }
  ): Promise<{ product: Product }> {
    return fetchJson('/api/admin/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminProduct(
    token: string,
    id: number,
    payload: Partial<{
      title: string;
      vendor: string;
      product_type: string;
      price: number;
      compare_at_price: number | null;
      cost_price: number;
      inventory_quantity: number;
      has_gift_promo: boolean;
      gift_min_quantity: number;
      is_new: boolean;
      is_best_seller: boolean;
      status: 'active' | 'draft' | 'archived';
      body_html: string;
      tags: string;
      health_needs: string;
      tab_ingredients_html: string;
      tab_usage_html: string;
      tab_benefits_html: string;
      tab_preservation_html: string;
      seo_title: string;
      seo_description: string;
      collection_handles: string[];
      images: Array<{ src: string; alt_text?: string }>;
    }>
  ): Promise<{ product: Product }> {
    return fetchJson(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminProduct(token: string, id: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminVariant(
    token: string,
    productId: number,
    payload: Partial<ProductVariant>
  ): Promise<{ variant: ProductVariant }> {
    return fetchJson(`/api/admin/products/${productId}/variants`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminVariant(
    token: string,
    variantId: number,
    payload: Partial<ProductVariant>
  ): Promise<{ variant: ProductVariant }> {
    return fetchJson(`/api/admin/variants/${variantId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminVariant(token: string, variantId: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/variants/${variantId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminProductCombos(
    token: string,
    productId: number,
    combos: Array<{ companion_product_id: number; bundle_note?: string; discount_percent?: number }>
  ): Promise<{ combos: ProductCombo[] }> {
    return fetchJson(`/api/admin/products/${productId}/combos`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ combos }),
    });
  },

  async getAdminCollections(token: string): Promise<{ collections: Collection[] }> {
    return fetchJson('/api/admin/collections', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminCollection(
    token: string,
    payload: Partial<Collection>
  ): Promise<{ collection: Collection }> {
    return fetchJson('/api/admin/collections', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminCollection(
    token: string,
    id: number,
    payload: Partial<Collection>
  ): Promise<{ collection: Collection }> {
    return fetchJson(`/api/admin/collections/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminCollection(token: string, id: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/collections/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminOrders(token: string): Promise<{ orders: Order[] }> {
    return fetchJson('/api/admin/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminOrder(
    token: string,
    id: number,
    payload: Partial<{
      financial_status: string;
      fulfillment_status: string;
      shipping_carrier: string | null;
      tracking_code: string | null;
      admin_note: string | null;
    }>
  ): Promise<{ order: Order; auto_restocked_units?: number }> {
    return fetchJson(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async restockAdminOrder(
    token: string,
    id: number
  ): Promise<{ order: Order; restocked_units: number }> {
    return fetchJson(`/api/admin/orders/${id}/restock`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminInventory(token: string): Promise<{
    items: Array<{
      variant_id: number;
      product_id: number;
      product_title: string;
      product_handle: string;
      variant_title: string;
      sku: string;
      price: number;
      cost_price: number;
      inventory_quantity: number;
      low_stock_threshold: number;
      is_low_stock: boolean;
      retail_value: number;
      cost_value: number;
    }>;
    logs: InventoryLog[];
    summary: {
      total_skus: number;
      total_units: number;
      low_stock_count: number;
      total_retail_value: number;
      total_cost_value: number;
    };
  }> {
    return fetchJson('/api/admin/inventory', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async adjustAdminInventory(
    token: string,
    payload: {
      variant_id: number;
      change_amount: number;
      reason: string;
      cost_price?: number;
      low_stock_threshold?: number;
    }
  ): Promise<{ variant: ProductVariant; log: InventoryLog }> {
    return fetchJson('/api/admin/inventory/adjust', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getAdminPromotions(token: string): Promise<{ promotions: Promotion[] }> {
    return fetchJson('/api/admin/promotions', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminPromotion(
    token: string,
    payload: {
      name: string;
      code?: string;
      promo_type: string;
      min_order_amount: number;
      min_quantity: number;
      discount_value: number;
      gift_variant_id?: number | null;
      starts_at?: string;
      ends_at?: string;
      usage_limit?: number;
    }
  ): Promise<{ promotion: Promotion }> {
    return fetchJson('/api/admin/promotions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async toggleAdminPromotion(
    token: string,
    id: number,
    isActive: boolean
  ): Promise<{ promotion: Promotion }> {
    return fetchJson(`/api/admin/promotions/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_active: isActive }),
    });
  },

  async deleteAdminPromotion(token: string, id: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/promotions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminCustomers(token: string): Promise<{ customers: Customer[] }> {
    return fetchJson('/api/admin/customers', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminLeads(token: string): Promise<{ leads: Lead[] }> {
    return fetchJson('/api/admin/leads', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminLead(
    token: string,
    id: number,
    payload: { status?: Lead['status']; admin_note?: string }
  ): Promise<{ lead: Lead }> {
    return fetchJson(`/api/admin/leads/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getAdminReviews(token: string): Promise<{ reviews: ProductReview[] }> {
    return fetchJson('/api/admin/reviews', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminReview(
    token: string,
    id: number,
    payload: { is_approved?: number; is_pinned?: number; admin_reply?: string | null }
  ): Promise<{ review: ProductReview }> {
    return fetchJson(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async importAdminReview(
    token: string,
    payload: {
      source: 'zalo' | 'facebook' | 'shopee' | 'tiktok' | 'lazada' | 'google';
      author_name: string;
      author_location?: string;
      product_id: number;
      rating: number;
      content: string;
      evidence_note: string;
    }
  ): Promise<{ review: ProductReview }> {
    return fetchJson('/api/admin/reviews/import', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminReview(token: string, id: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/reviews/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminArticles(token: string): Promise<{ articles: Article[] }> {
    return fetchJson('/api/admin/articles', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminArticle(token: string, payload: Partial<Article>): Promise<{ article: Article }> {
    return fetchJson('/api/admin/articles', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminArticle(
    token: string,
    id: number,
    payload: Partial<Article>
  ): Promise<{ article: Article }> {
    return fetchJson(`/api/admin/articles/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminArticle(token: string, id: number): Promise<{ deleted_id: number }> {
    return fetchJson(`/api/admin/articles/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminPages(token: string): Promise<{ pages: StaticPage[] }> {
    return fetchJson('/api/admin/pages', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminPage(
    token: string,
    slug: string,
    payload: { title?: string; content_html: string }
  ): Promise<{ page: StaticPage }> {
    return fetchJson(`/api/admin/pages/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getAdminMediaSlots(token: string): Promise<{ items: SiteMediaRecord[] }> {
    return fetchJson('/api/admin/media-slots', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminMediaSlot(
    token: string,
    slotKey: string,
    payload: Partial<SiteMediaRecord>
  ): Promise<{ item: SiteMediaRecord }> {
    return fetchJson(`/api/admin/media-slots/${encodeURIComponent(slotKey)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async listAdminR2Objects(
    token: string,
    prefix = ''
  ): Promise<{
    bucket_bound: boolean;
    bucket_name: string;
    total_objects: number;
    r2_objects_count?: number;
    truncated: boolean;
    objects: Array<{
      key: string;
      size: number;
      uploaded: string;
      public_url: string;
      in_r2?: boolean;
    }>;
  }> {
    const qs = prefix.trim() ? `?prefix=${encodeURIComponent(prefix.trim())}` : '';
    return fetchJson(`/api/admin/r2-list${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async syncBundledMediaToR2(
    token: string,
    offset = 0,
    limit = 20
  ): Promise<{
    total: number;
    offset: number;
    next_offset: number;
    done: boolean;
    uploaded: number;
    skipped: number;
    failed: number;
  }> {
    return fetchJson('/api/admin/r2-sync-bundled', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ offset, limit }),
    });
  },

  async uploadAdminR2Image(
    token: string,
    file: File,
    folder: 'products' | 'banners' | 'articles' | 'media' = 'products',
    customKey?: string
  ): Promise<{ url: string; r2_key: string; content_type: string; size: number }> {
    const qs = new URLSearchParams({
      folder,
      filename: file.name || 'image.webp',
    });
    if (customKey?.trim()) {
      qs.set('custom_key', customKey.trim());
    }
    const res = await fetch(`/api/admin/r2-upload?${qs.toString()}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': file.type || 'image/webp',
      },
      body: file,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Upload failed (${res.status})`);
    }
    return data;
  },

  async getAdminAuditLogs(token: string): Promise<{ logs: AdminAuditLog[] }> {
    return fetchJson('/api/admin/audit-logs', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminSettings(
    token: string,
    payload: Partial<StoreSettings>
  ): Promise<{ settings: StoreSettings }> {
    return fetchJson('/api/admin/settings', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  // Dynamic Multi-Theme Scheduler API
  async getPublicThemeState(): Promise<ComputedThemeState> {
    try {
      return await fetchJson<ComputedThemeState>('/api/public/theme-state');
    } catch {
      return computeThemeState(INITIAL_THEME_SCHEDULER_CONFIG);
    }
  },

  async getAdminThemeConfig(token: string): Promise<{
    config: ThemeSchedulerConfig;
    state: ComputedThemeState;
  }> {
    return fetchJson('/api/admin/theme-config', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminThemeConfig(
    token: string,
    payload: Partial<ThemeSchedulerConfig>
  ): Promise<{
    config: ThemeSchedulerConfig;
    state: ComputedThemeState;
  }> {
    return fetchJson('/api/admin/theme-config', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getCloudflareBlueprint(token: string): Promise<{
    project_dir: string;
    d1: { binding: string; database_name: string; database_id: string; tables_count: number };
    kv: { binding: string; namespace_name: string; id: string };
    r2: { binding: string; bucket_name: string };
    live_sql_dump: string;
  }> {
    return fetchJson('/api/admin/cloudflare/blueprint', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // ============================================================================
  // UPGRADE PLAN V2 — DETERMINISTIC API CLIENT METHODS
  // ============================================================================

  async getV2HealthGoals(): Promise<{ health_goals: HealthGoalStat[]; total_groups: number }> {
    try {
      return await fetchJson('/api/v2/health-goals');
    } catch {
      const { CATALOG_PRODUCTS } = await import('../data/catalogSeed');
      const goals = getHealthGoalStats(CATALOG_PRODUCTS);
      return { health_goals: goals, total_groups: goals.length };
    }
  },

  async getV2Products(params?: {
    goal?: string;
    diet?: string;
    max_prep?: number | null;
    q?: string;
    collection?: string;
  }): Promise<{ products: EnrichedProductV2[]; total: number }> {
    const qs = new URLSearchParams();
    if (params?.goal) qs.set('goal', params.goal);
    if (params?.diet) qs.set('diet', params.diet);
    if (params?.max_prep) qs.set('max_prep', String(params.max_prep));
    if (params?.q) qs.set('q', params.q);
    if (params?.collection) qs.set('collection', params.collection);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';

    try {
      return await fetchJson(`/api/v2/products${suffix}`);
    } catch {
      const { CATALOG_PRODUCTS } = await import('../data/catalogSeed');
      const filtered = filterProductsV2(CATALOG_PRODUCTS, {
        goal: params?.goal,
        diet: params?.diet,
        maxPrep: params?.max_prep ?? null,
        q: params?.q,
        collection: params?.collection,
      });
      return { products: filtered, total: filtered.length };
    }
  },

  async getV2ProductDetail(
    slug: string,
    fallbackProducts?: Product[]
  ): Promise<{
    product: EnrichedProductV2;
    five_no_flags: string[];
    prep_steps: PrepStep[];
    yin_yang_nature: YinYangNature;
    yin_yang_note: string;
    prep_minutes: number;
    diet_tags: string[];
    clean_ingredients: string;
    smart_bundle: SmartBundleResult;
  } | null> {
    try {
      return await fetchJson(`/api/v2/products/${encodeURIComponent(slug)}`);
    } catch {
      const pool =
        fallbackProducts && fallbackProducts.length > 0
          ? fallbackProducts
          : (await import('../data/catalogSeed')).CATALOG_PRODUCTS;
      const found = pool.find((p) => p.handle === slug);
      if (!found) return null;
      const enriched = enrichProductV2(found);
      return {
        product: enriched,
        five_no_flags: enriched.v2.five_no_flags,
        prep_steps: enriched.v2.prep_steps,
        yin_yang_nature: enriched.v2.yin_yang_nature,
        yin_yang_note: enriched.v2.yin_yang_note,
        prep_minutes: enriched.v2.prep_minutes,
        diet_tags: enriched.v2.diet_tags,
        clean_ingredients: enriched.v2.clean_ingredients,
        smart_bundle: getSmartBundleForProduct(found, pool),
      };
    }
  },

  async evaluateV2Cart(
    cartItems: CartItem[],
    fallbackProducts?: Product[]
  ): Promise<CartEvaluationV2> {
    try {
      return await fetchJson<CartEvaluationV2>('/api/v2/cart/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
        }),
      });
    } catch {
      const pool =
        fallbackProducts && fallbackProducts.length > 0
          ? fallbackProducts
          : (await import('../data/catalogSeed')).CATALOG_PRODUCTS;
      return evaluateCartV2(cartItems, pool);
    }
  },

  async getV2OrderReorderLink(orderIdOrCode: string): Promise<{
    order_id: number;
    order_code: string;
    reorder_path: string;
    reorder_cycle_days: number;
    next_reorder_date: string;
    next_reorder_display: string;
    recommended_goal_name: string;
    items: CartItem[];
    reminder_message: string;
  }> {
    return fetchJson(`/api/v2/orders/${encodeURIComponent(orderIdOrCode)}/reorder-link`);
  },

  // ============================================================================
  // HEALTH GUIDE 20-ARTICLE BLUEPRINT CLIENT METHODS
  // ============================================================================
  async getHealthArticles(params?: {
    cluster?: number | null;
    q?: string;
  }): Promise<{
    articles: HealthArticleRecord[];
    total: number;
    clusters: Array<HealthClusterDefinition & { article_count: number }>;
  }> {
    const qs = new URLSearchParams();
    if (params?.cluster) qs.set('cluster', String(params.cluster));
    if (params?.q) qs.set('q', params.q);
    try {
      return await fetchJson(`/api/articles${qs.toString() ? `?${qs.toString()}` : ''}`);
    } catch {
      const { HEALTH_ARTICLES_20, HEALTH_CLUSTERS, filterHealthArticles } = await import(
        '../data/healthArticles20'
      );
      const filtered = filterHealthArticles(HEALTH_ARTICLES_20, {
        clusterId: params?.cluster || null,
        q: params?.q || '',
      });
      return {
        articles: filtered,
        total: filtered.length,
        clusters: HEALTH_CLUSTERS.map((c) => ({
          ...c,
          article_count: HEALTH_ARTICLES_20.filter((a) => a.cluster_id === c.id).length,
        })),
      };
    }
  },

  async getHealthArticleBySlug(
    slug: string,
    fallbackProducts?: Product[]
  ): Promise<{
    article: HealthArticleRecord;
    embedded_products: Product[];
    related_articles: HealthArticleRecord[];
  } | null> {
    try {
      return await fetchJson(`/api/articles/${encodeURIComponent(slug)}`);
    } catch {
      const { HEALTH_ARTICLES_20, findHealthArticleBySlug, getRelatedHealthArticles } =
        await import('../data/healthArticles20');
      const article = findHealthArticleBySlug(HEALTH_ARTICLES_20, slug);
      if (!article) return null;
      const pool =
        fallbackProducts && fallbackProducts.length > 0
          ? fallbackProducts
          : (await import('../data/catalogSeed')).CATALOG_PRODUCTS;
      const handles = new Set([
        ...article.product_links.map((l) => l.product_handle),
        ...article.combo_cta.product_handles,
      ]);
      return {
        article,
        embedded_products: pool.filter((p) => handles.has(p.handle)),
        related_articles: getRelatedHealthArticles(HEALTH_ARTICLES_20, article, 3),
      };
    }
  },

  async getRelatedArticlesByProduct(handle: string): Promise<
    Array<{
      id: number;
      slug: string;
      title: string;
      meta_description: string;
      cluster_id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
      cluster_name: string;
      cover_image_url: string;
      cover_image_alt: string;
      reading_minutes: number;
      custom_badge?: string | null;
      embed_position: 'mid_article' | 'end_combo';
    }>
  > {
    try {
      const res = await fetchJson<{
        articles: Array<{
          id: number;
          slug: string;
          title: string;
          meta_description: string;
          cluster_id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
          cluster_name: string;
          cover_image_url: string;
          cover_image_alt: string;
          reading_minutes: number;
          custom_badge?: string | null;
          embed_position: 'mid_article' | 'end_combo';
        }>;
      }>(`/api/articles/by-product/${encodeURIComponent(handle)}`);
      return res.articles || [];
    } catch {
      const { HEALTH_ARTICLES_20, getRelatedArticlesForProductHandle } = await import(
        '../data/healthArticles20'
      );
      return getRelatedArticlesForProductHandle(HEALTH_ARTICLES_20, handle, 3).map((m) => ({
        id: m.article.id,
        slug: m.article.slug,
        title: m.article.title,
        meta_description: m.article.meta_description,
        cluster_id: m.article.cluster_id,
        cluster_name: m.article.cluster_name,
        cover_image_url: m.article.cover_image_url,
        cover_image_alt: m.article.cover_image_alt,
        reading_minutes: m.article.reading_minutes,
        custom_badge: m.custom_badge || null,
        embed_position: m.embed_position,
      }));
    }
  },

  async addToCartApi(payload: {
    product_id: number;
    variant_id?: number;
    handle?: string;
    quantity?: number;
  }): Promise<{ ok: boolean; item?: CartItem }> {
    try {
      return await fetchJson('/api/cart/add', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      return { ok: false };
    }
  },

  // ============================================================================
  // POS, CUSTOMER DEBT, WMS FEFO, SHIPPING/COD & KIOTVIET 2-WAY SYNC METHODS
  // ============================================================================

  async getPosBootstrap(token: string): Promise<{
    warehouses: Warehouse[];
    products: Product[];
    batches: InventoryBatch[];
    customers: Customer[];
    held_carts: PosHeldCart[];
    bank_config: BankConfig;
  }> {
    return fetchJson('/api/admin/pos/bootstrap', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async savePosHeldCart(
    token: string,
    payload: {
      id?: number;
      cart_label?: string;
      customer_id?: number | null;
      customer_name?: string | null;
      customer_phone?: string | null;
      items: PosCartItemPayload[];
      discount_amount?: number;
      note?: string | null;
    }
  ): Promise<{ held_cart: PosHeldCart }> {
    return fetchJson('/api/admin/pos/held-carts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async deletePosHeldCart(token: string, id: number): Promise<{ ok: boolean }> {
    return fetchJson(`/api/admin/pos/held-carts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async checkoutPos(
    token: string,
    payload: {
      warehouse_id?: number;
      items: PosCartItemPayload[];
      customer_id?: number | null;
      customer_name?: string;
      customer_phone?: string;
      customer_email?: string;
      discount_amount?: number;
      shipping_fee?: number;
      payment_method: PaymentMethod;
      paid_amount?: number;
      note?: string;
      held_cart_id?: number | null;
      shipping_address?: string;
      create_shipment?: {
        carrier: ShipmentCarrierCode;
        weight_grams?: number;
        cod_amount?: number;
        service_name?: string;
      };
    }
  ): Promise<{
    order: Order;
    stock_document?: StockDocument;
    shipment?: Shipment | null;
    customer?: Customer | null;
  }> {
    return fetchJson('/api/admin/pos/checkout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getCustomerDebtLedger(
    token: string,
    customerId: number
  ): Promise<{ customer: Customer; entries: CustomerDebtEntry[] }> {
    return fetchJson(`/api/admin/customers/${customerId}/debt-ledger`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async recordCustomerDebtPayment(
    token: string,
    customerId: number,
    payload: { amount: number; payment_method?: string; note?: string }
  ): Promise<{ customer: Customer; entry: CustomerDebtEntry }> {
    return fetchJson(`/api/admin/customers/${customerId}/debt-payment`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getWmsBatches(
    token: string,
    params?: { warehouse_id?: number; q?: string; expiring_days?: number; status?: string }
  ): Promise<{
    warehouses: Warehouse[];
    batches: InventoryBatch[];
    summary: {
      total_batches: number;
      total_on_hand: number;
      total_reserved: number;
      total_available: number;
      expiring_30d_count: number;
      expired_count: number;
    };
  }> {
    const qs = new URLSearchParams();
    if (params?.warehouse_id) qs.set('warehouse_id', String(params.warehouse_id));
    if (params?.q) qs.set('q', params.q);
    if (params?.expiring_days !== undefined) qs.set('expiring_days', String(params.expiring_days));
    if (params?.status) qs.set('status', params.status);
    return fetchJson(`/api/admin/wms/batches${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getWmsDocuments(
    token: string
  ): Promise<{ documents: StockDocument[]; warehouses: Warehouse[] }> {
    return fetchJson('/api/admin/wms/documents', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createWmsDocument(
    token: string,
    payload: {
      doc_type: StockDocumentType;
      source_warehouse_id?: number;
      target_warehouse_id?: number;
      supplier_name?: string;
      reference_order_code?: string;
      note?: string;
      auto_approve?: boolean;
      items: Array<Partial<StockDocumentItem> & { variant_id: number; quantity: number }>;
    }
  ): Promise<{ document: StockDocument }> {
    return fetchJson('/api/admin/wms/documents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async approveWmsDocument(token: string, docId: number): Promise<{ document: StockDocument }> {
    return fetchJson(`/api/admin/wms/documents/${docId}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async previewWmsImport(
    token: string,
    payload: { csv_text?: string; rows?: Array<Record<string, unknown>> }
  ): Promise<{
    valid_rows: WmsImportPreviewRow[];
    error_rows: WmsImportPreviewRow[];
    total_rows: number;
  }> {
    return fetchJson('/api/admin/wms/import/preview', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async commitWmsImport(
    token: string,
    payload: {
      rows: WmsImportPreviewRow[];
      supplier_name?: string;
      note?: string;
    }
  ): Promise<{
    document: StockDocument;
    imported_count: number;
    skipped_error_count: number;
  }> {
    return fetchJson('/api/admin/wms/import/commit', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async downloadWmsExportCsv(
    token: string,
    type: 'batches' | 'documents' | 'debt' | 'cod'
  ): Promise<{ csvText: string; filename: string }> {
    const res = await fetch(`/api/admin/wms/export?type=${encodeURIComponent(type)}&format=csv`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error('Không thể xuất file CSV.');
    }
    const csvText = await res.text();
    const filename = `phuctho-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    return { csvText, filename };
  },

  async getAdminShipments(token: string): Promise<{ shipments: Shipment[] }> {
    return fetchJson('/api/admin/shipments', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createAdminShipment(
    token: string,
    payload: {
      order_id: number;
      carrier: ShipmentCarrierCode;
      tracking_code?: string;
      service_name?: string;
      weight_grams?: number;
      cod_amount?: number;
      shipping_fee?: number;
    }
  ): Promise<{ shipment: Shipment; order?: Order }> {
    return fetchJson('/api/admin/shipments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminShipmentStatus(
    token: string,
    shipmentId: number,
    payload: { status: ShipmentStatus; restock_on_return?: boolean }
  ): Promise<{ shipment: Shipment }> {
    return fetchJson(`/api/admin/shipments/${shipmentId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getCodReconciliations(token: string): Promise<{
    items: CodReconciliationItem[];
    summary: {
      total_items: number;
      expected_total: number;
      received_total: number;
      fee_total: number;
      discrepancy_total: number;
      discrepancy_count: number;
    };
  }> {
    return fetchJson('/api/admin/cod-reconciliations', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createCodReconciliation(
    token: string,
    payload: {
      batch_code?: string;
      items: Array<{
        shipment_id: number;
        received_cod: number;
        carrier_fee?: number;
        note?: string;
        resolve?: boolean;
      }>;
    }
  ): Promise<{ batch_code: string; items: CodReconciliationItem[] }> {
    return fetchJson('/api/admin/cod-reconciliations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getKiotVietConfig(token: string): Promise<{
    config: KvSyncConfig;
    stats: {
      mappings_count: number;
      pending_jobs: number;
      success_jobs: number;
      failed_jobs: number;
      dead_letter_jobs: number;
      webhook_events_count: number;
    };
  }> {
    return fetchJson('/api/admin/kiotviet/config', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateKiotVietConfig(
    token: string,
    payload: Partial<KvSyncConfig>
  ): Promise<{ config: KvSyncConfig }> {
    return fetchJson('/api/admin/kiotviet/config', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async triggerKiotVietSync(
    token: string,
    payload: { entity_type: string; direction: 'push' | 'pull'; entity_id?: string }
  ): Promise<{ job: KvSyncJob }> {
    return fetchJson('/api/admin/kiotviet/sync/trigger', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async getKiotVietJobs(
    token: string,
    status: string = 'all'
  ): Promise<{
    jobs: KvSyncJob[];
    webhook_events: KvWebhookEvent[];
    mappings: KvEntityMapping[];
  }> {
    return fetchJson(`/api/admin/kiotviet/jobs?status=${encodeURIComponent(status)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async retryKiotVietJob(token: string, jobId: number): Promise<{ job: KvSyncJob }> {
    return fetchJson(`/api/admin/kiotviet/jobs/${jobId}/retry`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // --- Haravan + KiotViet Feature-Only Single-SKU Methods ---

  async quickToggleAdminProduct(
    token: string,
    productId: number,
    payload: {
      variant_id?: number;
      sku?: string;
      is_public?: number | boolean;
      show_contact_price?: number | boolean;
      price?: number;
      compare_at_price?: number | null;
      cost_price?: number;
      unit_spec?: string;
    }
  ): Promise<{ product: Product }> {
    return fetchJson(`/api/admin/products/${productId}/quick-toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async bulkUpdateAdminProductVisibility(
    token: string,
    payload: {
      product_ids: number[];
      is_public?: number | boolean;
      show_contact_price?: number | boolean;
    }
  ): Promise<{ ok: boolean; updated_count: number; product_ids: number[] }> {
    return fetchJson('/api/admin/products/bulk-visibility', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async exportPublicProductsJson(token: string): Promise<{
    exported_at: string;
    total: number;
    products: Array<Record<string, unknown>>;
  }> {
    return fetchJson('/api/admin/products/export-public-json', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async kiotVietImport(
    token: string,
    payload: {
      mode: 'preview' | 'apply';
      csv_text?: string;
      rows?: Array<Record<string, unknown>>;
      selected_skus?: string[];
    }
  ): Promise<{
    mode: 'preview' | 'apply';
    rows?: KiotVietImportPreviewRow[];
    updated_count?: number;
    skipped_count?: number;
    summary: {
      total_rows: number;
      matched_count: number;
      new_sku_count: number;
      skipped_service_count: number;
      error_count: number;
    };
  }> {
    return fetchJson('/api/admin/kiotviet/import', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async downloadKiotVietOrdersCsv(
    token: string
  ): Promise<{ csvText: string; filename: string }> {
    const res = await fetch('/api/admin/orders/export-kiotviet', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error('Không thể xuất CSV đơn hàng chuẩn KiotViet.');
    }
    const csvText = await res.text();
    const filename = `kiotviet-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    return { csvText, filename };
  },

  async getHaravanSyncRuns(
    token: string
  ): Promise<{ runs: SyncHaravanRunRecord[]; mappings_count: number }> {
    return fetchJson('/api/admin/import/haravan/runs', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async runHaravanDryRun(
    token: string,
    payload: { csv_text?: string; json_text?: string; products?: unknown[] }
  ): Promise<{
    action: 'dry-run';
    parsed_products: HaravanParsedProduct[];
    matches: HaravanDryRunMatchRow[];
    candidates: Array<{
      id: number;
      title: string;
      sku: string;
      handle: string;
      is_public: number;
      price: number;
    }>;
    summary: {
      total: number;
      matched_count: number;
      unmatched_count: number;
      tier0_count: number;
      tier1_count: number;
      tier2_count: number;
      tier3_count: number;
    };
    runs: SyncHaravanRunRecord[];
  }> {
    return fetchJson('/api/admin/import/haravan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'dry-run', ...payload }),
    });
  },

  async startHaravanCutover(
    token: string
  ): Promise<{ action: 'start-cutover'; run: SyncHaravanRunRecord }> {
    return fetchJson('/api/admin/import/haravan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'start-cutover' }),
    });
  },

  async runHaravanImportBatch(
    token: string,
    payload: {
      items: HaravanParsedProduct[];
      mode: HaravanImportMode;
      run_id?: string;
      mirror_images?: boolean;
      finalize_cutover?: boolean;
      imported_d1_ids?: number[];
    }
  ): Promise<{
    action: 'import-batch';
    mode: HaravanImportMode;
    matched_count: number;
    created_count: number;
    skipped_count: number;
    images_synced_count: number;
    hidden_count: number;
    processed_d1_ids: number[];
    run: SyncHaravanRunRecord | null;
  }> {
    return fetchJson('/api/admin/import/haravan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'import-batch', ...payload }),
    });
  },

  async rollbackHaravanCutover(
    token: string,
    runId?: string
  ): Promise<{
    action: 'rollback-cutover';
    restored_products_count: number;
    restored_collections_count: number;
    run: SyncHaravanRunRecord;
  }> {
    return fetchJson('/api/admin/import/haravan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'rollback-cutover', run_id: runId }),
    });
  },

  // ============================================================================
  // OMNICHANNEL 2-WAY CONSULTATION & MULTI-PLATFORM COMMENTS API
  // ============================================================================

  async getOmniSessionStatus(): Promise<{ authenticated: boolean; admin: AdminUser | null }> {
    try {
      return await fetchJson<{ authenticated: boolean; admin: AdminUser | null }>(
        '/api/omni/session-status'
      );
    } catch {
      return { authenticated: false, admin: null };
    }
  },

  async getOmniPublicConfig(): Promise<OmniPublicConfig> {
    try {
      return await fetchJson<OmniPublicConfig>('/api/omni/public-config');
    } catch {
      return {
        zalo_personal_enabled: true,
        zalo_personal_phone: '0767518592',
        zalo_secondary_phone: '0858816070',
        zalo_personal_label: 'Kết bạn Zalo tư vấn ngay',
        zalo_oa_enabled: false,
        zalo_oa_id: '',
        welcome_message:
          'Chào bạn, Thực Dưỡng Phúc Thọ sẵn sàng tư vấn sản phẩm và cách dùng!',
        messenger_enabled: false,
        messenger_url: '',
        hotline_phone: '0767518592',
      };
    }
  },

  async getOmniPublicComments(
    productId?: string | number | null
  ): Promise<{ comments: OmniPublicCommentItem[] }> {
    const qs = productId ? `?product_id=${encodeURIComponent(String(productId))}` : '';
    try {
      return await fetchJson<{ comments: OmniPublicCommentItem[] }>(
        `/api/omni/public-comments${qs}`
      );
    } catch {
      return { comments: [] };
    }
  },

  async submitOmniPublicComment(payload: {
    customer_name: string;
    phone?: string;
    body: string;
    product_id?: string | number | null;
    product_sku?: string | null;
    product_title?: string | null;
  }): Promise<{ ok: boolean; comment: OmniPublicCommentItem }> {
    return fetchJson('/api/omni/public-comments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getAdminOmniConfigs(token: string): Promise<{ configs: OmniChannelConfig[] }> {
    return fetchJson('/api/admin/omni/configs', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateAdminOmniConfig(
    token: string,
    channel: OmniConfigChannelKey,
    payload: {
      is_enabled?: number | boolean;
      connection_mode?: 'direct' | 'bridge';
      config_parsed?: Record<string, string>;
      access_token?: string;
      refresh_token?: string;
      token_expires_at?: string | null;
    }
  ): Promise<{ ok: boolean; config: OmniChannelConfig }> {
    return fetchJson(`/api/admin/omni/configs/${encodeURIComponent(channel)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async regenerateAdminOmniSecret(
    token: string,
    channel: OmniConfigChannelKey
  ): Promise<{ ok: boolean; config: OmniChannelConfig }> {
    return fetchJson(`/api/admin/omni/configs/${encodeURIComponent(channel)}/regenerate-secret`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async testAdminOmniWebhook(
    token: string,
    channel: OmniConfigChannelKey
  ): Promise<{ ok: boolean; thread: OmniThread; message: OmniMessage; config: OmniChannelConfig }> {
    return fetchJson(`/api/admin/omni/configs/${encodeURIComponent(channel)}/test`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminOmniLogs(token: string): Promise<{ logs: OmniWebhookLog[] }> {
    return fetchJson('/api/admin/omni/logs', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminOmniThreads(
    token: string,
    params?: { channel?: string; status?: string; q?: string; limit?: number }
  ): Promise<{
    threads: OmniThread[];
    total_unread: number;
    unread_by_channel: Record<string, number>;
  }> {
    const qs = new URLSearchParams();
    if (params?.channel && params.channel !== 'all') qs.set('channel', params.channel);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson(`/api/admin/omni/threads${suffix}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getAdminOmniThreadMessages(
    token: string,
    threadId: string
  ): Promise<{ thread: OmniThread; messages: OmniMessage[] }> {
    return fetchJson(`/api/admin/omni/threads/${encodeURIComponent(threadId)}/messages`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async replyAdminOmniThread(
    token: string,
    threadId: string,
    body: string
  ): Promise<{ ok: boolean; message: OmniMessage; thread: OmniThread }> {
    return fetchJson(`/api/admin/omni/threads/${encodeURIComponent(threadId)}/reply`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ body }),
    });
  },

  async approveAdminOmniMessage(
    token: string,
    messageId: string,
    isPublicApproved: boolean
  ): Promise<{ ok: boolean; message: OmniMessage }> {
    return fetchJson(`/api/admin/omni/messages/${encodeURIComponent(messageId)}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_public_approved: isPublicApproved ? 1 : 0 }),
    });
  },

  async updateAdminOmniThreadStatus(
    token: string,
    threadId: string,
    status: OmniThreadStatus
  ): Promise<{ ok: boolean; thread: OmniThread }> {
    return fetchJson(`/api/admin/omni/threads/${encodeURIComponent(threadId)}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
  },

  // ============================================================================
  // THƯ VIỆN SÁCH THỰC DƯỠNG PHÚC THỌ (GOOGLE DRIVE AUTO-SYNC & VERSIONING)
  // ============================================================================

  async getLibraryBooks(params?: {
    q?: string;
    category?: string;
    sort?: 'number' | 'updated' | 'downloads';
  }): Promise<LibraryBooksResponse> {
    const qs = new URLSearchParams();
    if (params?.q?.trim()) qs.set('q', params.q.trim());
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.sort) qs.set('sort', params.sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<LibraryBooksResponse>(`/api/library/books${suffix}`);
  },

  async getLibraryBookDetail(slug: string): Promise<{ book: LibraryBook }> {
    return fetchJson<{ book: LibraryBook }>(
      `/api/library/books/${encodeURIComponent(slug)}`
    );
  },

  async syncLibraryFromGoogleDrive(googleAccessToken?: string): Promise<LibrarySyncResponse> {
    const headers: Record<string, string> = {};
    if (googleAccessToken) {
      headers.Authorization = `Bearer ${googleAccessToken}`;
    }
    return fetchJson<LibrarySyncResponse>('/api/library/sync', {
      method: 'POST',
      headers,
    });
  },

  async downloadLibraryPdfAuthenticated(
    driveFileId: string,
    fileName: string,
    googleAccessToken: string
  ): Promise<void> {
    const res = await fetch(`/api/library/download/${encodeURIComponent(driveFileId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${googleAccessToken}`,
      },
    });
    if (!res.ok) {
      throw new Error(`Không thể tải tệp PDF (${res.status}).`);
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15_000);
  },

  async getAdminLibraryOverview(token: string): Promise<AdminLibraryOverviewResponse> {
    return fetchJson<AdminLibraryOverviewResponse>('/api/admin/library/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async syncAdminLibraryFromGoogleDrive(
    token: string,
    params?: { googleAccessToken?: string; rootFolderId?: string }
  ): Promise<LibrarySyncResponse> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (params?.googleAccessToken) {
      headers['X-Google-Access-Token'] = params.googleAccessToken;
    }
    return fetchJson<LibrarySyncResponse>('/api/admin/library/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        root_folder_id: params?.rootFolderId || undefined,
      }),
    });
  },

  async updateAdminLibrarySettings(
    token: string,
    payload: {
      root_folder_id?: string;
      auto_sync_interval_minutes?: number;
      is_auto_sync_enabled?: boolean;
    }
  ): Promise<{ config: LibraryConfigSummary }> {
    return fetchJson<{ config: LibraryConfigSummary }>('/api/admin/library/settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  async updateAdminLibraryBook(
    token: string,
    bookId: string,
    payload: {
      title?: string;
      author?: string;
      category?: string;
      description?: string;
      is_published?: boolean;
      pinned_version_id?: string;
    }
  ): Promise<{ book: LibraryBook }> {
    return fetchJson<{ book: LibraryBook }>(
      `/api/admin/library/books/${encodeURIComponent(bookId)}`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    );
  },

  async updateAdminLibraryVersion(
    token: string,
    versionId: string,
    payload: {
      version_label?: string;
      release_notes?: string;
      is_active?: boolean;
      promote_to_latest?: boolean;
    }
  ): Promise<{ book: LibraryBook }> {
    return fetchJson<{ book: LibraryBook }>(
      `/api/admin/library/versions/${encodeURIComponent(versionId)}`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    );
  },

  // Quick Q&A ("Hỏi nhanh Thực Dưỡng") Public & Admin APIs
  // Multi-layer browser SWR (RAM + localStorage + ETag 304) => ZERO KV/D1/R2 reads on repeat visits
  async getQuickQaKnowledge(): Promise<QuickQaPublicResponse> {
    return fetchJson<QuickQaPublicResponse>('/api/quick-qa/knowledge');
  },

  clearQuickQaKnowledgeCache(): void {
    quickQaBrowserMemCache = null;
    try {
      localStorage.removeItem('phuctho_quickqa_kb_v5');
      localStorage.removeItem('phuctho_quickqa_kb_v4');
      localStorage.removeItem('phuctho_quickqa_kb_v3');
      localStorage.removeItem('phuctho_quickqa_kb_v2');
    } catch {
      // ignore storage errors
    }
  },

  async getQuickQaKnowledgeCached(forceRefresh = false): Promise<QuickQaPublicResponse> {
    const STORAGE_KEY = 'phuctho_quickqa_kb_v5';
    const FRESH_MS = 15 * 60 * 1000; // 15 minutes instant browser hit (0 network / 0 KV / 0 D1)
    let cached: { savedAt: number; etag?: string; data: QuickQaPublicResponse } | null =
      !forceRefresh ? quickQaBrowserMemCache : null;

    if (!forceRefresh && cached && Date.now() - cached.savedAt < FRESH_MS) {
      return cached.data;
    }

    if (!forceRefresh && !cached) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            savedAt?: number;
            etag?: string;
            data?: QuickQaPublicResponse;
          };
          if (parsed?.data && Array.isArray(parsed.data.items)) {
            cached = {
              savedAt: Number(parsed.savedAt || 0),
              etag: parsed.etag,
              data: parsed.data,
            };
            quickQaBrowserMemCache = cached;
            if (Date.now() - cached.savedAt < FRESH_MS) {
              return cached.data;
            }
          }
        }
      } catch {
        // ignore corrupted cache
      }
    }

    try {
      const headers: Record<string, string> = {};
      if (!forceRefresh && cached?.etag) {
        headers['If-None-Match'] = cached.etag;
      }
      const res = await fetch('/api/quick-qa/knowledge', { headers });
      if (res.status === 304 && cached) {
        const refreshed = { savedAt: Date.now(), etag: cached.etag, data: cached.data };
        quickQaBrowserMemCache = refreshed;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(refreshed));
        } catch {
          // QuotaExceededError fallback handled safely by quickQaBrowserMemCache
        }
        return cached.data;
      }
      if (!res.ok) {
        if (cached) return cached.data;
        throw new Error(`Quick Q&A HTTP ${res.status}`);
      }
      const data = (await res.json()) as QuickQaPublicResponse;
      const etag = res.headers.get('ETag') || undefined;
      const entry = { savedAt: Date.now(), etag, data };
      quickQaBrowserMemCache = entry;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
      } catch {
        // QuotaExceededError on 1,000+ Q&A payloads handled safely by in-memory cache + Edge 304
      }
      return data;
    } catch (err) {
      if (cached) return cached.data;
      throw err;
    }
  },

  async logQuickQaQuestion(payload: {
    original_query: string;
    corrected_query?: string;
    matched_item_id?: string | null;
    matched_topic?: string;
    best_score?: number;
    is_gap?: boolean;
  }): Promise<{ ok: boolean }> {
    try {
      return await fetchJson<{ ok: boolean }>('/api/quick-qa/log-question', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      return { ok: false };
    }
  },

  async getAdminQuickQaOverview(token: string): Promise<QuickQaAdminOverviewResponse> {
    return fetchJson<QuickQaAdminOverviewResponse>('/api/admin/quick-qa/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async syncAdminQuickQa(
    token: string,
    options?: { mirror_r2?: boolean },
  ): Promise<QuickQaSyncResponse> {
    const res = await fetchJson<QuickQaSyncResponse>('/api/admin/quick-qa/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ mirror_r2: options?.mirror_r2 !== false }),
    });
    this.clearQuickQaKnowledgeCache();
    return res;
  },

  async updateAdminQuickQaConfig(
    token: string,
    payload: {
      sheets_folder_url?: string;
      media_folder_url?: string;
      auto_sync_interval_minutes?: number;
      is_auto_sync_enabled?: boolean;
    },
  ): Promise<{ ok: boolean; config: QuickQaConfigSummary }> {
    const res = await fetchJson<{ ok: boolean; config: QuickQaConfigSummary }>(
      '/api/admin/quick-qa/config',
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      },
    );
    this.clearQuickQaKnowledgeCache();
    return res;
  },

  async upsertAdminQuickQaItem(
    token: string,
    payload: Partial<QuickQaItem> & { from_unanswered_id?: string },
  ): Promise<{ ok: boolean; id: string }> {
    const res = await fetchJson<{ ok: boolean; id: string }>('/api/admin/quick-qa/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    this.clearQuickQaKnowledgeCache();
    return res;
  },

  async deleteAdminQuickQaItem(token: string, id: string): Promise<{ ok: boolean }> {
    const res = await fetchJson<{ ok: boolean }>(
      `/api/admin/quick-qa/items/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    this.clearQuickQaKnowledgeCache();
    return res;
  },

  async dismissAdminQuickQaUnanswered(token: string, id: string): Promise<{ ok: boolean }> {
    return fetchJson<{ ok: boolean }>(
      `/api/admin/quick-qa/unanswered/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      },
    );
  },

  async uploadAdminQuickQaMedia(
    token: string,
    payload: { file_name: string; content_type: string; base64_data: string },
  ): Promise<{ ok: boolean; url: string; r2_key: string }> {
    return fetchJson<{ ok: boolean; url: string; r2_key: string }>(
      '/api/admin/quick-qa/upload-media',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      },
    );
  },

  // Cart storage helper (non-credential shopping cart items only)
  loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveCart(items: unknown[]) {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  },
};
