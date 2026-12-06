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
  PaymentMethod,
} from '../types/haravan';
import {
  INITIAL_STORE_SETTINGS,
  INITIAL_PROMOTIONS,
  INITIAL_ARTICLES,
  INITIAL_PAGES,
} from '../data/mockDb';
import { CATALOG_COLLECTIONS, CATALOG_PRODUCTS } from '../data/catalog';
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

export interface HomeBootstrapResponse {
  settings: StoreSettings;
  collections: Collection[];
  featured_banners: Collection[];
  new_products: Product[];
  best_selling_products: Product[];
  all_products: Product[];
  promotions: Promotion[];
  articles: Article[];
  pages: StaticPage[];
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

const CART_STORAGE_KEY = 'phuctho_haravan_cart_v1';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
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

export const HaravanApi = {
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
      worker: 'thucduongphuctho-haravan-main',
      items: HOMEPAGE_MEDIA_LIST,
      media_by_slot: HOMEPAGE_MEDIA_BY_SLOT,
    };
  },

  // Storefront API
  async getHomeData(): Promise<HomeBootstrapResponse> {
    try {
      const [homeRes, productsRes, homepageMediaRes] = await Promise.all([
        fetchJson<HomeBootstrapResponse>('/api/storefront/home').catch(() => null),
        this.getProducts(),
        this.getHomepageMedia(),
      ]);

      const allProducts =
        productsRes.products.length > 0
          ? productsRes.products
          : homeRes?.all_products && homeRes.all_products.length > 0
          ? homeRes.all_products
          : CATALOG_PRODUCTS;

      const rawCollections =
        productsRes.collections && productsRes.collections.length > 0
          ? productsRes.collections
          : homeRes?.collections && homeRes.collections.length > 0
          ? homeRes.collections
          : CATALOG_COLLECTIONS;

      const rawSettings = homeRes?.settings || INITIAL_STORE_SETTINGS;
      const { settings, collections } = applyHomepageMedia(
        rawSettings,
        rawCollections,
        homepageMediaRes.items
      );

      const newProducts = allProducts.filter((p) => p.is_new === 1).slice(0, 10);
      const bestSellingProducts = allProducts.filter((p) => p.is_best_seller === 1).slice(0, 10);

      return {
        settings,
        collections,
        featured_banners: collections.filter((c) => c.is_featured_banner === 1),
        new_products: newProducts.length > 0 ? newProducts : allProducts.slice(0, 10),
        best_selling_products:
          bestSellingProducts.length > 0 ? bestSellingProducts : allProducts.slice(0, 10),
        all_products: allProducts,
        promotions: homeRes?.promotions || INITIAL_PROMOTIONS,
        articles: homeRes?.articles || INITIAL_ARTICLES,
        pages: homeRes?.pages || INITIAL_PAGES,
      };
    } catch {
      const { settings, collections } = applyHomepageMedia(
        INITIAL_STORE_SETTINGS,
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
        promotions: INITIAL_PROMOTIONS,
        articles: INITIAL_ARTICLES,
        pages: INITIAL_PAGES,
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
  }> {
    return fetchJson(`/api/storefront/products/${encodeURIComponent(handle)}`);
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

  async forgotPassword(email: string): Promise<{ message: string }> {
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

  async createAdminUser(
    token: string,
    payload: {
      full_name: string;
      email: string;
      phone?: string;
      password: string;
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
      price: number;
      compare_at_price?: number | null;
      sku?: string;
      weight_grams?: number;
      inventory_quantity?: number;
      collection_handle?: string;
      has_gift_promo?: boolean;
      is_new?: boolean;
      is_best_seller?: boolean;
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
      price: number;
      compare_at_price: number | null;
      inventory_quantity: number;
      has_gift_promo: boolean;
      is_new: boolean;
      is_best_seller: boolean;
      status: 'active' | 'draft' | 'archived';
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
  ): Promise<{ order: Order }> {
    return fetchJson(`/api/admin/orders/${id}`, {
      method: 'PATCH',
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

  async getAdminLeads(token: string): Promise<{ leads: Lead[] }> {
    return fetchJson('/api/admin/leads', {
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
