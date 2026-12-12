import type { Product } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import { resolveProductImageSrc } from '../data/catalogMedia';

export const CANONICAL_ORIGIN = 'https://thucduongphuctho.net';

export interface EdgeSeoPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  noindex?: boolean;
  jsonLd?: Array<Record<string, unknown>>;
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: string;
}

export function escapeHtmlAttr(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function stripHtml(html: string): string {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function toAbsoluteUrl(pathOrUrl: string | undefined, origin = CANONICAL_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const raw = (pathOrUrl || '').trim();
  if (!raw) return `${cleanOrigin}/blog-assets/bai-01-cover.jpg`;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('r2://phuctho-media/')) {
    return `${cleanOrigin}/r2/${raw.slice('r2://phuctho-media/'.length)}`;
  }
  return `${cleanOrigin}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

export function safeJsonLdSerialize(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/<\//g, '<\\/');
}

/**
 * Deterministically replaces head SEO meta/OG/Twitter/canonical tags and injects
 * edge JSON-LD scripts right before </head>. Never duplicates tags or allows </script> breakout.
 */
export function injectSeoIntoHtml(baseHtml: string, seo: EdgeSeoPayload): string {
  const cleaned = baseHtml
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\s+[^>]*name=["'](?:description|robots|twitter:[^"']+)["'][^>]*>\s*/gi, '')
    .replace(/<meta\s+[^>]*property=["']og:[^"']+["'][^>]*>\s*/gi, '')
    .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(
      /<script\s+[^>]*id=["']phuctho-jsonld-edge-\d+["'][^>]*>[\s\S]*?<\/script>\s*/gi,
      ''
    );

  const safeTitle = escapeHtmlAttr(seo.title);
  const safeDesc = escapeHtmlAttr(seo.description);
  const safeCanonical = escapeHtmlAttr(seo.canonicalUrl);
  const safeOgType = escapeHtmlAttr(seo.ogType || 'website');
  const robotsContent = seo.noindex ? 'noindex, nofollow' : 'index, follow';
  const absImg = seo.ogImage ? escapeHtmlAttr(toAbsoluteUrl(seo.ogImage)) : '';

  const tags: string[] = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<meta name="robots" content="${robotsContent}" />`,
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:site_name" content="Thực Dưỡng Phúc Thọ" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:type" content="${safeOgType}" />`,
    `<meta property="og:locale" content="vi_VN" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  ];

  if (absImg) {
    tags.push(`<meta property="og:image" content="${absImg}" />`);
    tags.push(`<meta name="twitter:image" content="${absImg}" />`);
  }

  if (Array.isArray(seo.jsonLd)) {
    seo.jsonLd.forEach((item, idx) => {
      tags.push(
        `<script id="phuctho-jsonld-edge-${idx}" type="application/ld+json">${safeJsonLdSerialize(item)}</script>`
      );
    });
  }

  const block = `    ${tags.join('\n    ')}\n  `;
  if (/<\/head>/i.test(cleaned)) {
    return cleaned.replace(/<\/head>/i, `${block}</head>`);
  }
  return `${block}${cleaned}`;
}

/**
 * Builds Schema.org Product JSON-LD with real offer data and NO fake aggregateRating.
 */
export function buildProductJsonLd(
  product: Product,
  canonicalOrigin = CANONICAL_ORIGIN
): Record<string, unknown> {
  const primaryVariant = product.variants?.[0];
  const imgSrc = resolveProductImageSrc(product.images?.[0]);
  const absImg = toAbsoluteUrl(imgSrc, canonicalOrigin);
  const fullUrl = `${canonicalOrigin.replace(/\/+$/, '')}/products/${encodeURIComponent(product.handle)}`;
  const rawDesc = stripHtml(product.body_html || '').slice(0, 240);
  const description =
    rawDesc ||
    `${product.title} tại Thực Dưỡng Phúc Thọ — Giao nhanh toàn quốc, miễn phí vận chuyển đơn từ 500.000₫.`;
  const inStock = (primaryVariant?.inventory_quantity ?? 1) > 0;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: [absImg],
    description,
    sku: primaryVariant?.sku || `PT-${product.id}`,
    brand: {
      '@type': 'Brand',
      name: product.vendor || 'Thực Dưỡng Phúc Thọ',
    },
    offers: {
      '@type': 'Offer',
      url: fullUrl,
      priceCurrency: 'VND',
      price: primaryVariant?.price || 0,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'Thực Dưỡng Hiện Đại Phúc Thọ',
      },
    },
  };
}

/**
 * Builds Schema.org Article (+ optional FAQPage) JSON-LD for a health article.
 */
export function buildArticleJsonLd(
  article: HealthArticleRecord,
  canonicalOrigin = CANONICAL_ORIGIN
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}/cam-nang-suc-khoe/${encodeURIComponent(article.slug)}`;
  const absCover = toAbsoluteUrl(article.cover_image_url, cleanOrigin);

  const list: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.meta_description,
      image: [absCover],
      datePublished: article.published_at,
      dateModified: article.published_at,
      keywords: article.primary_keyword,
      articleSection: article.cluster_name,
      inLanguage: 'vi-VN',
      author: {
        '@type': 'Organization',
        name: article.author || 'Ban Chuyên Môn Thực Dưỡng Phúc Thọ',
        url: cleanOrigin,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ',
        url: cleanOrigin,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': fullUrl,
      },
    },
  ];

  if (Array.isArray(article.faqs) && article.faqs.length > 0) {
    list.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: article.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return list;
}

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const rows = entries
    .map((e) => {
      const parts = [`    <loc>${escapeXml(e.loc)}</loc>`];
      if (e.lastmod) parts.push(`    <lastmod>${escapeXml(e.lastmod)}</lastmod>`);
      if (e.changefreq) parts.push(`    <changefreq>${escapeXml(e.changefreq)}</changefreq>`);
      if (e.priority) parts.push(`    <priority>${escapeXml(e.priority)}</priority>`);
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}
