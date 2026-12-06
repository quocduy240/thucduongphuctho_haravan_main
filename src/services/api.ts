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
  PaymentMethod,
} from '../types/haravan';
import {
  INITIAL_STORE_SETTINGS,
  INITIAL_COLLECTIONS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOTIONS,
  INITIAL_ARTICLES,
  INITIAL_PAGES,
} from '../data/mockDb';
import type { PromoValidationResult, OrderCalculationResult } from '../utils/commerceRules';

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
  // Storefront API
  async getHomeData(): Promise<HomeBootstrapResponse> {
    try {
      return await fetchJson<HomeBootstrapResponse>('/api/storefront/home');
    } catch {
      return {
        settings: INITIAL_STORE_SETTINGS,
        collections: INITIAL_COLLECTIONS,
        featured_banners: INITIAL_COLLECTIONS.filter((c) => c.is_featured_banner === 1),
        new_products: INITIAL_PRODUCTS.filter((p) => p.is_new === 1),
        best_selling_products: INITIAL_PRODUCTS.filter((p) => p.is_best_seller === 1),
        all_products: INITIAL_PRODUCTS,
        promotions: INITIAL_PROMOTIONS,
        articles: INITIAL_ARTICLES,
        pages: INITIAL_PAGES,
      };
    }
  },

  async searchProducts(query: string): Promise<Product[]> {
    const q = query.trim();
    if (!q) return [];
    const res = await fetchJson<{ results: Product[] }>(
      `/api/storefront/search?q=${encodeURIComponent(q)}`
    );
    return res.results;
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

  // Admin Portal API (uses in-memory Bearer token)
  async getAdminAuthStatus(): Promise<{ configured: boolean; uses_env_passcode: boolean }> {
    return fetchJson('/api/admin/auth/status');
  },

  async claimAdminPassword(password: string): Promise<{ token: string }> {
    return fetchJson('/api/admin/auth/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  async loginAdmin(password: string): Promise<{ token: string }> {
    return fetchJson('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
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
