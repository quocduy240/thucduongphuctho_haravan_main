/**
 * Unified Edge / Server SEO & GEO Route Resolver
 *
 * Shared between Cloudflare Worker (worker.ts) and Express Server (server.ts)
 * to guarantee 100% parity across sitemap generation, Schema.org JSON-LD,
 * OpenGraph/Twitter tags, and semantic GEO SSR snapshots.
 */

import type { Collection, Product, StaticPage } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import { findHealthArticleBySlug } from '../data/healthArticles20';
import type { VideoLibraryRecord } from '../data/videoLibrary12';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { formatProductTitle } from '../utils/commerceRules';
import {
  CANONICAL_ORIGIN,
  buildArticleJsonLd,
  buildArticleSsrHtml,
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildCollectionSsrHtml,
  buildHealthGuideIndexJsonLd,
  buildHealthGuideIndexSsrHtml,
  buildHomeJsonLd,
  buildHomeSsrHtml,
  buildProductJsonLd,
  buildProductSsrHtml,
  buildStaticPageSsrHtml,
  buildVideoLibraryJsonLd,
  buildVideoLibrarySsrHtml,
  buildWebPageJsonLd,
  stripHtml,
  toAbsoluteUrl,
  type EdgeSeoPayload,
  type SitemapEntry,
} from './edgeSeo';

export interface StorefrontSeoData {
  collections: Collection[];
  products: Product[];
  pages: StaticPage[];
  articles: HealthArticleRecord[];
  videos: VideoLibraryRecord[];
  freeshipThreshold?: number;
  canonicalOrigin?: string;
}

export interface ResolvedEdgeSeoRoute {
  status: number;
  payload: EdgeSeoPayload;
  cacheKeySuffix: string;
}

export function isSeoInjectablePath(pathname: string): boolean {
  if (
    pathname === '/' ||
    pathname === '/cam-nang-suc-khoe' ||
    pathname === '/thu-vien-video-thuc-duong' ||
    pathname === '/thu-vien-sach-thuc-duong' ||
    pathname === '/thu-vien-sach' ||
    pathname === '/lien-he' ||
    pathname === '/tra-cuu-don-hang' ||
    pathname === '/cart' ||
    pathname === '/checkout' ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/products/') ||
    pathname.startsWith('/collections/') ||
    pathname.startsWith('/pages/') ||
    pathname.startsWith('/cam-nang-suc-khoe/') ||
    pathname.startsWith('/blogs/cam-nang-suc-khoe/')
  ) {
    return true;
  }
  return false;
}

/**
 * Builds full XML Sitemap entries including Google Image Sitemap metadata
 * for every active product and every published Health Guide article.
 */
export function buildStorefrontSitemapEntries(data: {
  collections: Collection[];
  products: Product[];
  pages: StaticPage[];
  articles: HealthArticleRecord[];
  canonicalOrigin?: string;
}): SitemapEntry[] {
  const origin = (data.canonicalOrigin || CANONICAL_ORIGIN).replace(/\/+$/, '');
  const entries: SitemapEntry[] = [
    {
      loc: `${origin}/`,
      changefreq: 'daily',
      priority: '1.0',
      images: [
        {
          loc: `${origin}/blog-assets/bai-01-cover.webp`,
          title: 'Thực Dưỡng Hiện Đại Phúc Thọ — Gạo Lứt Sạch Hữu Cơ',
        },
      ],
    },
    { loc: `${origin}/collections/all`, changefreq: 'daily', priority: '0.9' },
    { loc: `${origin}/collections/combo-lieu-trinh`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${origin}/collections/chon-theo-nhu-cau`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${origin}/cam-nang-suc-khoe`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${origin}/thu-vien-video-thuc-duong`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${origin}/thu-vien-sach-thuc-duong`, changefreq: 'weekly', priority: '0.85' },
    { loc: `${origin}/lien-he`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${origin}/tra-cuu-don-hang`, changefreq: 'monthly', priority: '0.5' },
  ];

  for (const p of data.pages) {
    if (p.is_published !== 0 && p.handle) {
      entries.push({
        loc: `${origin}/pages/${encodeURIComponent(p.handle)}`,
        changefreq: 'monthly',
        priority: '0.6',
      });
    }
  }

  for (const c of data.collections) {
    if (c.is_active !== 0 && c.is_public !== 0 && c.handle && c.handle !== 'all') {
      entries.push({
        loc: `${origin}/collections/${encodeURIComponent(c.handle)}`,
        changefreq: 'weekly',
        priority: '0.8',
        images: c.banner_url
          ? [{ loc: toAbsoluteUrl(c.banner_url, origin), title: c.title }]
          : undefined,
      });
    }
  }

  for (const prod of data.products) {
    if (prod.status === 'active' && prod.handle) {
      const cleanName = formatProductTitle(prod.title);
      const prodImages = (prod.images || [])
        .slice(0, 3)
        .map((img) => ({
          loc: toAbsoluteUrl(resolveProductImageSrc(img), origin),
          title: img.alt || cleanName,
        }))
        .filter((img) => Boolean(img.loc));

      entries.push({
        loc: `${origin}/products/${encodeURIComponent(prod.handle)}`,
        lastmod: prod.updated_at ? String(prod.updated_at).slice(0, 10) : undefined,
        changefreq: 'weekly',
        priority: '0.85',
        images: prodImages.length > 0 ? prodImages : undefined,
      });
    }
  }

  for (const art of data.articles) {
    if (art.is_published !== 0 && art.slug) {
      entries.push({
        loc: `${origin}/cam-nang-suc-khoe/${encodeURIComponent(art.slug)}`,
        lastmod: art.published_at ? String(art.published_at).slice(0, 10) : undefined,
        changefreq: 'monthly',
        priority: '0.8',
        images: art.cover_image_url
          ? [
              {
                loc: toAbsoluteUrl(art.cover_image_url, origin),
                title: art.cover_image_alt || art.title,
              },
            ]
          : undefined,
      });
    }
  }

  return entries;
}

/**
 * Resolves full SEO + GEO payload for any storefront route (Homepage, Products,
 * Collections, Health Guide Index & Articles, Video Library, Static Pages, Private/Noindex).
 */
export function resolveStorefrontSeoRoute(
  pathname: string,
  data: StorefrontSeoData
): ResolvedEdgeSeoRoute | null {
  const origin = (data.canonicalOrigin || CANONICAL_ORIGIN).replace(/\/+$/, '');
  const freeship = data.freeshipThreshold ?? 500000;
  const activeProducts = data.products.filter((p) => p.status === 'active');
  const publishedArticles = data.articles.filter((a) => a.is_published !== 0);

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return {
      status: 200,
      cacheKeySuffix: 'private:admin',
      payload: {
        title: 'Quản trị nội bộ — Thực Dưỡng Phúc Thọ',
        description: 'Cổng quản trị cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ.',
        canonicalUrl: `${origin}/admin`,
        noindex: true,
      },
    };
  }

  if (pathname === '/cart' || pathname === '/checkout') {
    const isCheckout = pathname === '/checkout';
    return {
      status: 200,
      cacheKeySuffix: `private:${isCheckout ? 'checkout' : 'cart'}`,
      payload: {
        title: isCheckout
          ? 'Thanh Toán An Toàn | Thực Dưỡng Phúc Thọ'
          : 'Giỏ Hàng | Thực Dưỡng Phúc Thọ',
        description: 'Hoàn tất đặt hàng thực phẩm thực dưỡng chính hãng tại Thực Dưỡng Phúc Thọ.',
        canonicalUrl: `${origin}${pathname}`,
        noindex: true,
      },
    };
  }

  if (pathname === '/') {
    const bestSellers = activeProducts.filter((p) => p.is_best_seller === 1);
    const featured = bestSellers.length > 0 ? bestSellers : activeProducts;
    return {
      status: 200,
      cacheKeySuffix: 'home:root',
      payload: {
        title: 'Thực Dưỡng Phúc Thọ — Gạo Lứt Sạch Hữu Cơ & Thực Phẩm Thực Dưỡng Hiện Đại',
        description:
          'Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ chuyên cung cấp gạo lứt sạch hữu cơ, tương Tamari ủ tự nhiên, canh dưỡng sinh, trà dưỡng sinh và gia vị thuận tự nhiên giao toàn quốc.',
        canonicalUrl: `${origin}/`,
        ogType: 'website',
        ogImage: '/blog-assets/bai-01-cover.webp',
        ogImageAlt: 'Thực Dưỡng Hiện Đại Phúc Thọ — Gạo Lứt Sạch Hữu Cơ & Thực Phẩm Thuận Tự Nhiên',
        jsonLd: buildHomeJsonLd(featured, origin, freeship),
        ssrBodyHtml: buildHomeSsrHtml(data.collections, featured, publishedArticles),
      },
    };
  }

  if (pathname.startsWith('/products/')) {
    const slug = decodeURIComponent(pathname.slice('/products/'.length).split('/')[0] || '').trim();
    if (!slug) return null;
    const prod = activeProducts.find((p) => p.handle.toLowerCase() === slug.toLowerCase()) || null;
    if (prod) {
      const cleanName = formatProductTitle(prod.title);
      const bodySnippet = stripHtml(prod.body_html || '').slice(0, 155);
      const v0 = prod.variants?.[0];
      return {
        status: 200,
        cacheKeySuffix: `product:${prod.handle.toLowerCase()}`,
        payload: {
          title: `${cleanName} | Thực Dưỡng Phúc Thọ`,
          description:
            bodySnippet ||
            `Mua ${cleanName} chính hãng tại Thực Dưỡng Phúc Thọ. Giao nhanh toàn quốc, miễn phí vận chuyển đơn từ ${freeship.toLocaleString('vi-VN')}₫.`,
          canonicalUrl: `${origin}/products/${encodeURIComponent(prod.handle)}`,
          ogType: 'product',
          ogImage: resolveProductImageSrc(prod.images?.[0]),
          ogImageAlt: cleanName,
          productPriceVnd: v0?.price || 0,
          productInStock: (v0?.inventory_quantity ?? 1) > 0,
          jsonLd: [
            buildProductJsonLd(prod, origin, freeship),
            buildBreadcrumbJsonLd(
              [
                { name: 'Trang chủ', path: '/' },
                { name: 'Sản phẩm', path: '/collections/all' },
                { name: cleanName, path: `/products/${encodeURIComponent(prod.handle)}` },
              ],
              origin
            ),
          ],
          ssrBodyHtml: buildProductSsrHtml(prod, origin),
        },
      };
    }
    return {
      status: 404,
      cacheKeySuffix: `product-404:${slug.toLowerCase()}`,
      payload: {
        title: 'Không tìm thấy sản phẩm | Thực Dưỡng Phúc Thọ',
        description: 'Sản phẩm bạn tìm kiếm hiện không tồn tại hoặc đã ngừng kinh doanh.',
        canonicalUrl: `${origin}/products/${encodeURIComponent(slug)}`,
        noindex: true,
      },
    };
  }

  if (pathname.startsWith('/collections/')) {
    const slug = decodeURIComponent(pathname.slice('/collections/'.length).split('/')[0] || '').trim();
    if (!slug) return null;
    const lower = slug.toLowerCase();
    if (lower === 'all' || lower === 'combo-lieu-trinh' || lower === 'chon-theo-nhu-cau') {
      const virtualTitle =
        lower === 'combo-lieu-trinh'
          ? 'Combo Liệu Trình Thực Dưỡng Tiết Kiệm'
          : lower === 'chon-theo-nhu-cau'
            ? 'Chọn Sản Phẩm Thực Dưỡng Theo Nhu Cầu Sức Khỏe'
            : 'Tất Cả Sản Phẩm Thực Dưỡng';
      const desc = `${virtualTitle} — Tuyển chọn gạo lứt hữu cơ, gia vị ủ tự nhiên, trà dưỡng sinh tại Thực Dưỡng Phúc Thọ.`;
      const list =
        lower === 'combo-lieu-trinh'
          ? activeProducts.filter((p) => p.collection_handles.includes('combo-lieu-trinh'))
          : activeProducts;
      const effectiveList = list.length > 0 ? list : activeProducts;
      return {
        status: 200,
        cacheKeySuffix: `collection:${lower}`,
        payload: {
          title: `${virtualTitle} | Thực Dưỡng Phúc Thọ`,
          description: desc,
          canonicalUrl: `${origin}/collections/${encodeURIComponent(lower)}`,
          ogType: 'website',
          ogImage: '/blog-assets/bai-01-cover.webp',
          ogImageAlt: virtualTitle,
          jsonLd: buildCollectionJsonLd(
            { handle: lower, title: virtualTitle, description: desc, products: effectiveList },
            origin
          ),
          ssrBodyHtml: buildCollectionSsrHtml(virtualTitle, desc, effectiveList),
        },
      };
    }

    const col = data.collections.find((c) => c.handle.toLowerCase() === lower && c.is_active !== 0) || null;
    if (col) {
      const desc =
        stripHtml(col.description || '').slice(0, 160) ||
        `${col.title} — Tuyển chọn thực phẩm thực dưỡng hiện đại chính hãng tại Thực Dưỡng Phúc Thọ.`;
      const colProducts = activeProducts.filter((p) =>
        p.collection_handles.some((h) => h.toLowerCase() === lower)
      );
      return {
        status: 200,
        cacheKeySuffix: `collection:${col.handle.toLowerCase()}`,
        payload: {
          title: `${col.title} | Thực Dưỡng Phúc Thọ`,
          description: desc,
          canonicalUrl: `${origin}/collections/${encodeURIComponent(col.handle)}`,
          ogType: 'website',
          ogImage: col.banner_url || '/blog-assets/bai-01-cover.webp',
          ogImageAlt: col.title,
          jsonLd: buildCollectionJsonLd(
            {
              handle: col.handle,
              title: col.title,
              description: desc,
              products: colProducts.length > 0 ? colProducts : activeProducts.slice(0, 12),
            },
            origin
          ),
          ssrBodyHtml: buildCollectionSsrHtml(col.title, desc, colProducts),
        },
      };
    }

    return {
      status: 404,
      cacheKeySuffix: `collection-404:${lower}`,
      payload: {
        title: 'Không tìm thấy danh mục | Thực Dưỡng Phúc Thọ',
        description: 'Danh mục sản phẩm bạn tìm kiếm không tồn tại.',
        canonicalUrl: `${origin}/collections/${encodeURIComponent(slug)}`,
        noindex: true,
      },
    };
  }

  if (pathname === '/cam-nang-suc-khoe') {
    const title = `Cẩm Nang Sức Khỏe — ${publishedArticles.length} Bài Chuẩn Khoa Học | Thực Dưỡng Phúc Thọ`;
    const desc = `Hệ thống ${publishedArticles.length} bài viết thực dưỡng hiện đại (12 cụm chuyên sâu) có trích dẫn PubMed/WHO/FDA/AHA/NIH/EFSA/KDIGO về tiểu đường, tim mạch, tiêu hóa và lộ trình ăn lành.`;
    return {
      status: 200,
      cacheKeySuffix: 'health:index',
      payload: {
        title,
        description: desc,
        canonicalUrl: `${origin}/cam-nang-suc-khoe`,
        ogType: 'website',
        ogImage: '/blog-assets/bai-01-cover.webp',
        ogImageAlt: 'Cẩm Nang Sức Khỏe Thực Dưỡng Hiện Đại Phúc Thọ',
        jsonLd: buildHealthGuideIndexJsonLd(publishedArticles, origin),
        ssrBodyHtml: buildHealthGuideIndexSsrHtml(publishedArticles),
      },
    };
  }

  if (
    pathname.startsWith('/cam-nang-suc-khoe/') ||
    pathname.startsWith('/blogs/cam-nang-suc-khoe/')
  ) {
    const prefix = pathname.startsWith('/cam-nang-suc-khoe/')
      ? '/cam-nang-suc-khoe/'
      : '/blogs/cam-nang-suc-khoe/';
    const slug = decodeURIComponent(pathname.slice(prefix.length).split('/')[0] || '').trim();
    if (!slug) return null;
    const art = findHealthArticleBySlug(publishedArticles, slug);
    if (art) {
      return {
        status: 200,
        cacheKeySuffix: `article:${art.slug.toLowerCase()}`,
        payload: {
          title: art.meta_title || `${art.title} | Thực Dưỡng Phúc Thọ`,
          description: art.meta_description,
          canonicalUrl: `${origin}/cam-nang-suc-khoe/${encodeURIComponent(art.slug)}`,
          ogType: 'article',
          ogImage: art.cover_image_url,
          ogImageAlt: art.cover_image_alt || art.title,
          articlePublishedTime: art.published_at,
          articleModifiedTime: art.published_at,
          articleSection: art.cluster_name,
          jsonLd: buildArticleJsonLd(art, origin),
          ssrBodyHtml: buildArticleSsrHtml(art, origin),
        },
      };
    }
    return {
      status: 404,
      cacheKeySuffix: `article-404:${slug.toLowerCase()}`,
      payload: {
        title: 'Không tìm thấy bài viết | Thực Dưỡng Phúc Thọ',
        description: 'Bài viết Cẩm Nang Sức Khỏe bạn tìm kiếm không tồn tại.',
        canonicalUrl: `${origin}/cam-nang-suc-khoe/${encodeURIComponent(slug)}`,
        noindex: true,
      },
    };
  }

  if (pathname === '/thu-vien-video-thuc-duong') {
    const title = 'Thư Viện Video Thực Dưỡng Hiện Đại — Duy Võ | Thực Dưỡng Phúc Thọ';
    const desc =
      '12 chuyên đề video thực dưỡng hiện đại từ kênh Duy Võ (@quocduy2401) kèm chuyên luận 4 lớp Đông – Tây Y, mốc thời gian tua nhanh và combo sản phẩm thực hành.';
    return {
      status: 200,
      cacheKeySuffix: 'video:library',
      payload: {
        title,
        description: desc,
        canonicalUrl: `${origin}/thu-vien-video-thuc-duong`,
        ogType: 'website',
        ogImage: '/blog-assets/bai-01-cover.webp',
        ogImageAlt: title,
        jsonLd: buildVideoLibraryJsonLd(data.videos, origin),
        ssrBodyHtml: buildVideoLibrarySsrHtml(data.videos),
      },
    };
  }

  if (pathname === '/thu-vien-sach-thuc-duong' || pathname === '/thu-vien-sach') {
    const title = 'Thư Viện Sách Thực Dưỡng Phúc Thọ — Tải Sách PDF Miễn Phí';
    const desc =
      'Kho sách thực dưỡng hiện đại miễn phí định dạng PDF của Thực Dưỡng Phúc Thọ, tự động cập nhật đầu sách mới theo số thứ tự và lưu đầy đủ lịch sử các phiên bản tái bản.';
    return {
      status: 200,
      cacheKeySuffix: 'book:library',
      payload: {
        title,
        description: desc,
        canonicalUrl: `${origin}/thu-vien-sach-thuc-duong`,
        ogType: 'website',
        ogImage: '/blog-assets/bai-01-cover.webp',
        ogImageAlt: title,
        jsonLd: buildWebPageJsonLd(
          {
            path: '/thu-vien-sach-thuc-duong',
            title,
            description: desc,
            pageType: 'CollectionPage',
          },
          origin
        ),
        ssrBodyHtml: buildStaticPageSsrHtml(
          'Thư Viện Sách Thực Dưỡng Phúc Thọ — Tải Sách PDF Miễn Phí',
          desc
        ),
      },
    };
  }

  if (pathname.startsWith('/pages/')) {
    const handle = decodeURIComponent(pathname.slice('/pages/'.length).split('/')[0] || '').trim();
    if (!handle) return null;
    const pg =
      data.pages.find(
        (item) => item.is_published !== 0 && item.handle.toLowerCase() === handle.toLowerCase()
      ) || null;
    if (pg) {
      const desc =
        stripHtml(pg.body_html || '').slice(0, 155) ||
        `${pg.title} tại Thực Dưỡng Hiện Đại Phúc Thọ.`;
      return {
        status: 200,
        cacheKeySuffix: `page:${pg.handle.toLowerCase()}`,
        payload: {
          title: `${pg.title} | Thực Dưỡng Phúc Thọ`,
          description: desc,
          canonicalUrl: `${origin}/pages/${encodeURIComponent(pg.handle)}`,
          ogType: 'website',
          ogImage: '/blog-assets/bai-01-cover.webp',
          ogImageAlt: pg.title,
          jsonLd: buildWebPageJsonLd(
            {
              path: `/pages/${encodeURIComponent(pg.handle)}`,
              title: pg.title,
              description: desc,
              pageType: pg.handle.includes('gioi-thieu') ? 'AboutPage' : 'WebPage',
            },
            origin
          ),
          ssrBodyHtml: buildStaticPageSsrHtml(pg.title, desc, pg.body_html),
        },
      };
    }
    return {
      status: 404,
      cacheKeySuffix: `page-404:${handle.toLowerCase()}`,
      payload: {
        title: 'Không tìm thấy trang | Thực Dưỡng Phúc Thọ',
        description: 'Trang thông tin bạn tìm kiếm không tồn tại.',
        canonicalUrl: `${origin}/pages/${encodeURIComponent(handle)}`,
        noindex: true,
      },
    };
  }

  if (pathname === '/lien-he') {
    const desc =
      'Liên hệ Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ tại 97A Đường số 19, KDC Bình Hưng, Ấp 1, Xã Bình Hưng, TP.HCM. Hotline & Zalo 0767.518.592 – 0858.816.070.';
    return {
      status: 200,
      cacheKeySuffix: 'static:lien-he',
      payload: {
        title: 'Liên Hệ Tư Vấn Thực Dưỡng | Thực Dưỡng Phúc Thọ',
        description: desc,
        canonicalUrl: `${origin}/lien-he`,
        ogType: 'website',
        ogImage: '/blog-assets/bai-01-cover.webp',
        jsonLd: buildWebPageJsonLd(
          {
            path: '/lien-he',
            title: 'Liên Hệ Tư Vấn Thực Dưỡng',
            description: desc,
            pageType: 'ContactPage',
          },
          origin
        ),
        ssrBodyHtml: buildStaticPageSsrHtml('Liên Hệ Tư Vấn Thực Dưỡng Phúc Thọ', desc),
      },
    };
  }

  if (pathname === '/tra-cuu-don-hang') {
    const desc =
      'Tra cứu tình trạng xử lý và vận chuyển đơn hàng tại Thực Dưỡng Hiện Đại Phúc Thọ theo mã đơn hàng hoặc số điện thoại.';
    return {
      status: 200,
      cacheKeySuffix: 'static:tra-cuu',
      payload: {
        title: 'Kiểm Tra Đơn Hàng | Thực Dưỡng Phúc Thọ',
        description: desc,
        canonicalUrl: `${origin}/tra-cuu-don-hang`,
        ogType: 'website',
        ogImage: '/blog-assets/bai-01-cover.webp',
        jsonLd: buildWebPageJsonLd(
          {
            path: '/tra-cuu-don-hang',
            title: 'Kiểm Tra Đơn Hàng',
            description: desc,
          },
          origin
        ),
        ssrBodyHtml: buildStaticPageSsrHtml('Kiểm Tra Đơn Hàng Thực Dưỡng Phúc Thọ', desc),
      },
    };
  }

  return null;
}
