/**
 * Cloudflare Worker Backend — Thực Dưỡng Hiện Đại PHÚC THỌ (Haravan Commerce Core)
 * Bound Infrastructure:
 * - D1 Database (DB): thucduongphuctho-haravanbackup-db (41721ef3-7398-4204-9ada-43ee8e3bc049)
 * - KV Namespace (KV): thucduongphuctho-haravanbackup-kv (3e7553792d064b7ea305ba7991d91cfd)
 * - R2 Bucket (R2): thucduongphuctho-haravanbackup-r2
 */

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { last_row_id?: number; changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

export interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface R2ObjectBody {
  body: ReadableStream | null;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
}

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  ADMIN_PASSCODE?: string;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function verifyAdminBearer(request: Request, env: Env): Promise<boolean> {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice('Bearer '.length).trim();
  if (!token) return false;
  const sessionVal = await env.KV.get(`admin_session:${token}`);
  return sessionVal === 'active';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. R2 Media Asset Serving (/r2/*)
    if (pathname.startsWith('/r2/') && request.method === 'GET') {
      const objectKey = pathname.slice('/r2/'.length);
      if (!objectKey || objectKey.includes('..')) {
        return jsonResponse({ error: 'Invalid R2 key' }, 400);
      }
      const obj = await env.R2.get(objectKey);
      if (!obj) {
        return jsonResponse({ error: 'Asset not found in R2' }, 404);
      }
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('Cache-Control', 'public, max-age=31536000');
      return new Response(obj.body, { headers });
    }

    // 2. Storefront Home Bootstrap (D1 + KV Edge Cache)
    if (pathname === '/api/storefront/home' && request.method === 'GET') {
      const cached = await env.KV.get('cache:storefront:home');
      if (cached) {
        return new Response(cached, {
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }

      const [productsRes, variantsRes, collectionsRes, promosRes, pagesRes] = await Promise.all([
        env.DB.prepare("SELECT * FROM products WHERE status = 'active' ORDER BY id ASC").all(),
        env.DB.prepare('SELECT * FROM product_variants ORDER BY position ASC').all(),
        env.DB.prepare('SELECT * FROM collections ORDER BY sort_order ASC').all(),
        env.DB.prepare('SELECT * FROM promotions WHERE is_active = 1').all(),
        env.DB.prepare('SELECT * FROM pages WHERE is_published = 1').all(),
      ]);

      const payload = JSON.stringify({
        products: productsRes.results,
        variants: variantsRes.results,
        collections: collectionsRes.results,
        promotions: promosRes.results,
        pages: pagesRes.results,
      });

      await env.KV.put('cache:storefront:home', payload, { expirationTtl: 60 });
      return new Response(payload, {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    // 3. Storefront Orders Creation (D1 Transaction Batch)
    if (pathname === '/api/storefront/orders' && request.method === 'POST') {
      const body = (await request.json()) as {
        customer_name?: string;
        customer_phone?: string;
        customer_email?: string;
        shipping_address?: Record<string, string>;
        payment_method?: string;
        promo_code?: string;
        customer_note?: string;
        subtotal_price?: number;
        discount_amount?: number;
        shipping_fee?: number;
        total_price?: number;
      };

      if (!body.customer_name || !body.customer_phone || !body.shipping_address) {
        return jsonResponse({ error: 'Thiếu thông tin người nhận hoặc địa chỉ giao hàng.' }, 400);
      }

      const orderCode = `PT2026${Date.now().toString().slice(-4)}`;
      await env.DB.prepare(
        `INSERT INTO orders (
          order_code, customer_name, customer_phone, customer_email,
          shipping_address_json, subtotal_price, discount_amount, shipping_fee,
          total_price, payment_method, promo_code, customer_note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          orderCode,
          body.customer_name.trim(),
          body.customer_phone.trim(),
          body.customer_email || '',
          JSON.stringify(body.shipping_address),
          Number(body.subtotal_price) || 0,
          Number(body.discount_amount) || 0,
          Number(body.shipping_fee) || 0,
          Number(body.total_price) || 0,
          body.payment_method || 'COD',
          body.promo_code || null,
          body.customer_note || null
        )
        .run();

      return jsonResponse({ order_code: orderCode, status: 'created' }, 201);
    }

    // 4. Protected Admin Routes (/api/admin/*)
    if (pathname.startsWith('/api/admin/') && !pathname.startsWith('/api/admin/auth/')) {
      const isAuthorized = await verifyAdminBearer(request, env);
      if (!isAuthorized) {
        return jsonResponse({ error: 'Unauthorized Admin Request' }, 401);
      }

      if (pathname === '/api/admin/r2-upload' && request.method === 'POST') {
        const key = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
        await env.R2.put(key, request.body!, {
          httpMetadata: { contentType: request.headers.get('Content-Type') || 'image/webp' },
        });
        return jsonResponse({ key, public_url: `/r2/${key}` }, 201);
      }
    }

    // 5. Fallback to static SPA assets
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse({ status: 'ok', service: 'thucduongphuctho-haravanbackup' });
  },
};
