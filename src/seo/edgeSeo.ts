import type { Collection, Product } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import type { VideoLibraryRecord } from '../data/videoLibrary12';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { formatProductTitle } from '../utils/commerceRules';

export const CANONICAL_ORIGIN = 'https://thucduongphuctho.net';
export const ORG_ENTITY_ID = `${CANONICAL_ORIGIN}/#organization`;
export const WEBSITE_ENTITY_ID = `${CANONICAL_ORIGIN}/#website`;

export interface EdgeSeoPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  ogImageAlt?: string;
  noindex?: boolean;
  articlePublishedTime?: string;
  articleModifiedTime?: string;
  articleSection?: string;
  productPriceVnd?: number;
  productInStock?: boolean;
  jsonLd?: Array<Record<string, unknown>>;
  /**
   * Clean semantic HTML injected inside <div id="root"></div> for instant
   * non-JS crawler & AI search engine (GEO) readability. Replaced seamlessly
   * by React createRoot on client mount.
   */
  ssrBodyHtml?: string;
}

export interface SitemapImage {
  loc: string;
  title?: string;
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: string;
  images?: SitemapImage[];
}

export interface BreadcrumbItem {
  name: string;
  path: string;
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
  if (!raw) return `${cleanOrigin}/blog-assets/bai-01-cover.webp`;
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
 * Converts a duration string like "45:19" or "1:05:30" into ISO-8601 duration ("PT45M19S").
 */
export function toIso8601Duration(duration: string): string {
  const parts = String(duration || '')
    .trim()
    .split(':')
    .map((n) => Number.parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n >= 0);

  if (parts.length === 3) {
    const [h, m, s] = parts;
    return `PT${h > 0 ? `${h}H` : ''}${m > 0 ? `${m}M` : ''}${s}S`;
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    return `PT${m > 0 ? `${m}M` : ''}${s}S`;
  }
  if (parts.length === 1 && parts[0] > 0) {
    return `PT${parts[0]}M`;
  }
  return 'PT15M';
}

function formatVndPlain(amount: number): string {
  return `${Math.round(amount || 0).toLocaleString('vi-VN')}₫`;
}

/**
 * Deterministically replaces head SEO meta/OG/Twitter/canonical/hreflang tags,
 * injects edge JSON-LD scripts right before </head>, and optionally embeds
 * semantic SSR HTML inside <div id="root"></div> for AI & Search crawlers.
 */
export function injectSeoIntoHtml(baseHtml: string, seo: EdgeSeoPayload): string {
  const cleaned = baseHtml
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\s+[^>]*name=["'](?:description|robots|twitter:[^"']+)["'][^>]*>\s*/gi, '')
    .replace(
      /<meta\s+[^>]*property=["'](?:og:[^"']+|article:[^"']+|product:[^"']+)["'][^>]*>\s*/gi,
      ''
    )
    .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(/<link\s+[^>]*rel=["']alternate["'][^>]*hreflang=["'][^"']+["'][^>]*>\s*/gi, '')
    .replace(
      /<script\s+[^>]*id=["']phuctho-jsonld-edge-\d+["'][^>]*>[\s\S]*?<\/script>\s*/gi,
      ''
    );

  const safeTitle = escapeHtmlAttr(seo.title);
  const safeDesc = escapeHtmlAttr(seo.description);
  const safeCanonical = escapeHtmlAttr(seo.canonicalUrl);
  const safeOgType = escapeHtmlAttr(seo.ogType || 'website');
  const robotsContent = seo.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const absImg = seo.ogImage ? escapeHtmlAttr(toAbsoluteUrl(seo.ogImage)) : '';
  const safeImgAlt = escapeHtmlAttr(seo.ogImageAlt || seo.title);

  const tags: string[] = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<meta name="robots" content="${robotsContent}" />`,
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<link rel="alternate" hreflang="vi-VN" href="${safeCanonical}" />`,
    `<link rel="alternate" hreflang="x-default" href="${safeCanonical}" />`,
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
    tags.push(`<meta property="og:image:alt" content="${safeImgAlt}" />`);
    tags.push(`<meta name="twitter:image" content="${absImg}" />`);
  }

  if (seo.ogType === 'article') {
    if (seo.articlePublishedTime) {
      tags.push(
        `<meta property="article:published_time" content="${escapeHtmlAttr(seo.articlePublishedTime)}" />`
      );
    }
    if (seo.articleModifiedTime || seo.articlePublishedTime) {
      tags.push(
        `<meta property="article:modified_time" content="${escapeHtmlAttr(seo.articleModifiedTime || seo.articlePublishedTime || '')}" />`
      );
    }
    if (seo.articleSection) {
      tags.push(
        `<meta property="article:section" content="${escapeHtmlAttr(seo.articleSection)}" />`
      );
    }
  }

  if (seo.ogType === 'product' && typeof seo.productPriceVnd === 'number' && seo.productPriceVnd > 0) {
    tags.push(`<meta property="product:price:amount" content="${Math.round(seo.productPriceVnd)}" />`);
    tags.push(`<meta property="product:price:currency" content="VND" />`);
    tags.push(
      `<meta property="product:availability" content="${seo.productInStock === false ? 'out of stock' : 'in stock'}" />`
    );
  }

  if (Array.isArray(seo.jsonLd)) {
    seo.jsonLd.forEach((item, idx) => {
      tags.push(
        `<script id="phuctho-jsonld-edge-${idx}" type="application/ld+json">${safeJsonLdSerialize(item)}</script>`
      );
    });
  }

  const block = `    ${tags.join('\n    ')}\n  `;
  let output = /<\/head>/i.test(cleaned)
    ? cleaned.replace(/<\/head>/i, `${block}</head>`)
    : `${block}${cleaned}`;

  if (seo.ssrBodyHtml && /<div\s+id=["']root["']\s*><\/div>/i.test(output)) {
    output = output.replace(
      /<div\s+id=["']root["']\s*><\/div>/i,
      `<div id="root">${seo.ssrBodyHtml}</div>`
    );
  }

  return output;
}

/**
 * Builds Schema.org BreadcrumbList JSON-LD for clear site hierarchy in Google SERP & AI citations.
 */
export function buildBreadcrumbJsonLd(
  items: BreadcrumbItem[],
  canonicalOrigin = CANONICAL_ORIGIN
): Record<string, unknown> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${cleanOrigin}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  };
}

function buildMerchantShippingDetails(freeshipThreshold = 500000): Record<string, unknown> {
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: 0,
      currency: 'VND',
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: 'VN',
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: 0,
        maxValue: 1,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: 1,
        maxValue: 3,
        unitCode: 'DAY',
      },
    },
    description: `Miễn phí vận chuyển toàn quốc cho đơn từ ${formatVndPlain(freeshipThreshold)}.`,
  };
}

function buildMerchantReturnPolicy(): Record<string, unknown> {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'VN',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 7,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/FreeReturn',
  };
}

/**
 * Builds Schema.org Product JSON-LD with real offer(s), shipping/return merchant policy,
 * multi-variant AggregateOffer support, and NO fake aggregateRating.
 */
export function buildProductJsonLd(
  product: Product,
  canonicalOrigin = CANONICAL_ORIGIN,
  freeshipThreshold = 500000
): Record<string, unknown> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const variants = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants : [];
  const primaryVariant = variants[0];
  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images.map((img) => toAbsoluteUrl(resolveProductImageSrc(img), cleanOrigin))
      : [toAbsoluteUrl(resolveProductImageSrc(undefined), cleanOrigin)];
  const fullUrl = `${cleanOrigin}/products/${encodeURIComponent(product.handle)}`;
  const cleanTitle = formatProductTitle(product.title);
  const rawDesc = stripHtml(product.body_html || '').slice(0, 260);
  const description =
    rawDesc ||
    `${cleanTitle} tại Thực Dưỡng Phúc Thọ — Giao nhanh toàn quốc, miễn phí vận chuyển đơn từ ${formatVndPlain(freeshipThreshold)}.`;
  const shippingDetails = buildMerchantShippingDetails(freeshipThreshold);
  const hasMerchantReturnPolicy = buildMerchantReturnPolicy();
  const seller = {
    '@type': 'Organization',
    '@id': ORG_ENTITY_ID,
    name: 'Thực Dưỡng Hiện Đại Phúc Thọ',
    url: cleanOrigin,
  };

  const singleOffer = (v: Product['variants'][number]): Record<string, unknown> => ({
    '@type': 'Offer',
    url: fullUrl,
    priceCurrency: 'VND',
    price: v?.price || 0,
    sku: v?.sku || `PT-${product.id}`,
    itemCondition: 'https://schema.org/NewCondition',
    availability:
      (v?.inventory_quantity ?? 1) > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    seller,
    shippingDetails,
    hasMerchantReturnPolicy,
  });

  const prices = variants.map((v) => v.price).filter((p) => Number.isFinite(p) && p > 0);
  const offers =
    variants.length > 1 && prices.length > 0
      ? {
          '@type': 'AggregateOffer',
          url: fullUrl,
          priceCurrency: 'VND',
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: variants.length,
          availability: variants.some((v) => (v.inventory_quantity ?? 1) > 0)
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          offers: variants.map(singleOffer),
        }
      : singleOffer(primaryVariant);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${fullUrl}#product`,
    name: cleanTitle,
    image: images,
    description,
    sku: primaryVariant?.sku || `PT-${product.id}`,
    category: product.product_type || 'Thực phẩm thực dưỡng hiện đại',
    brand: {
      '@type': 'Brand',
      name: product.vendor || 'Thực Dưỡng Phúc Thọ',
    },
    offers,
  };
}

/**
 * Builds Schema.org Article (with GEO citations, abstract, reading time, speakable)
 * + optional FAQPage + BreadcrumbList JSON-LD for a Health Guide article.
 */
export function buildArticleJsonLd(
  article: HealthArticleRecord,
  canonicalOrigin = CANONICAL_ORIGIN
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}/cam-nang-suc-khoe/${encodeURIComponent(article.slug)}`;
  const absCover = toAbsoluteUrl(article.cover_image_url, cleanOrigin);
  const plainBody = stripHtml(article.content_markdown || '');
  const wordCount = plainBody ? plainBody.split(/\s+/).filter(Boolean).length : undefined;
  const citations = Array.isArray(article.references)
    ? article.references.map((r) => r.url).filter((u) => /^https?:\/\//i.test(u))
    : [];

  const articleSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${fullUrl}#article`,
    headline: article.title,
    description: article.meta_description,
    abstract: Array.isArray(article.summary_points) ? article.summary_points.join(' ') : article.meta_description,
    image: [absCover],
    datePublished: article.published_at,
    dateModified: article.published_at,
    keywords: [article.primary_keyword, ...(article.tags || [])].filter(Boolean).join(', '),
    articleSection: article.cluster_name,
    inLanguage: 'vi-VN',
    isAccessibleForFree: true,
    timeRequired: `PT${Math.max(1, article.reading_minutes || 6)}M`,
    author: {
      '@type': 'Organization',
      '@id': ORG_ENTITY_ID,
      name: article.author || 'Ban Chuyên Môn Thực Dưỡng Phúc Thọ',
      url: cleanOrigin,
    },
    publisher: {
      '@type': 'Organization',
      '@id': ORG_ENTITY_ID,
      name: 'Thực Dưỡng Hiện Đại Phúc Thọ',
      url: cleanOrigin,
      logo: {
        '@type': 'ImageObject',
        url: `${cleanOrigin}/blog-assets/bai-01-cover.webp`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': fullUrl,
    },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '[data-geo-summary]', '[data-geo-faq]'],
    },
  };

  if (wordCount && wordCount > 50) {
    articleSchema.wordCount = wordCount;
  }
  if (citations.length > 0) {
    articleSchema.citation = citations;
  }

  const list: Array<Record<string, unknown>> = [
    articleSchema,
    buildBreadcrumbJsonLd(
      [
        { name: 'Trang chủ', path: '/' },
        { name: 'Cẩm Nang Sức Khỏe', path: '/cam-nang-suc-khoe' },
        { name: article.title, path: `/cam-nang-suc-khoe/${encodeURIComponent(article.slug)}` },
      ],
      cleanOrigin
    ),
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

/**
 * Builds Schema.org CollectionPage + ItemList + BreadcrumbList for product collections.
 */
export function buildCollectionJsonLd(
  opts: {
    handle: string;
    title: string;
    description: string;
    products: Product[];
  },
  canonicalOrigin = CANONICAL_ORIGIN
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const path = `/collections/${encodeURIComponent(opts.handle)}`;
  const fullUrl = `${cleanOrigin}${path}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${fullUrl}#webpage`,
      url: fullUrl,
      name: opts.title,
      description: opts.description,
      inLanguage: 'vi-VN',
      isPartOf: { '@id': WEBSITE_ENTITY_ID },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: opts.products.length,
        itemListElement: opts.products.slice(0, 24).map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${cleanOrigin}/products/${encodeURIComponent(p.handle)}`,
          name: formatProductTitle(p.title),
        })),
      },
    },
    buildBreadcrumbJsonLd(
      [
        { name: 'Trang chủ', path: '/' },
        { name: 'Sản phẩm', path: '/collections/all' },
        ...(opts.handle !== 'all' ? [{ name: opts.title, path }] : []),
      ],
      cleanOrigin
    ),
  ];
}

/**
 * Builds Schema.org CollectionPage + ItemList for the Health Guide Index (/cam-nang-suc-khoe).
 */
export function buildHealthGuideIndexJsonLd(
  articles: HealthArticleRecord[],
  canonicalOrigin = CANONICAL_ORIGIN
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}/cam-nang-suc-khoe`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${fullUrl}#webpage`,
      url: fullUrl,
      name: `Cẩm Nang Sức Khỏe Thực Dưỡng Hiện Đại (${articles.length} Bài Chuẩn Khoa Học)`,
      description: `Thư viện ${articles.length} bài chuyên luận thực dưỡng hiện đại có trích dẫn PubMed, WHO, AHA, NIH, KDIGO về đường huyết, tim mạch, tiêu hóa và thực hành ăn lành.`,
      inLanguage: 'vi-VN',
      isPartOf: { '@id': WEBSITE_ENTITY_ID },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: articles.length,
        itemListElement: articles.slice(0, 30).map((a, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${cleanOrigin}/cam-nang-suc-khoe/${encodeURIComponent(a.slug)}`,
          name: a.title,
        })),
      },
    },
    buildBreadcrumbJsonLd(
      [
        { name: 'Trang chủ', path: '/' },
        { name: 'Cẩm Nang Sức Khỏe', path: '/cam-nang-suc-khoe' },
      ],
      cleanOrigin
    ),
  ];
}

/**
 * Builds Schema.org CollectionPage + ItemList of VideoObject (with Clip chapters & ISO duration)
 * for /thu-vien-video-thuc-duong.
 */
export function buildVideoLibraryJsonLd(
  videos: VideoLibraryRecord[],
  canonicalOrigin = CANONICAL_ORIGIN
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}/thu-vien-video-thuc-duong`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${fullUrl}#webpage`,
      url: fullUrl,
      name: 'Thư Viện Video Thực Dưỡng Hiện Đại — Duy Võ | Thực Dưỡng Phúc Thọ',
      description:
        '12 chuyên đề video thực dưỡng hiện đại từ kênh Duy Võ (@quocduy2401) kèm chuyên luận 4 lớp Đông – Tây Y và mốc thời gian tua nhanh.',
      inLanguage: 'vi-VN',
      isPartOf: { '@id': WEBSITE_ENTITY_ID },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: videos.length,
        itemListElement: videos.map((v, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'VideoObject',
            name: v.title,
            description: v.summary,
            thumbnailUrl: [`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`],
            uploadDate: '2026-01-15T00:00:00+07:00',
            duration: toIso8601Duration(v.duration),
            contentUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
            embedUrl: `https://www.youtube.com/embed/${v.videoId}`,
            inLanguage: 'vi-VN',
            publisher: { '@id': ORG_ENTITY_ID },
            hasPart: v.chapters.slice(0, 8).map((ch) => ({
              '@type': 'Clip',
              name: ch.label,
              startOffset: ch.seconds,
              url: `https://www.youtube.com/watch?v=${v.videoId}&t=${ch.seconds}s`,
            })),
          },
        })),
      },
    },
    buildBreadcrumbJsonLd(
      [
        { name: 'Trang chủ', path: '/' },
        { name: 'Thư Viện Video Thực Dưỡng', path: '/thu-vien-video-thuc-duong' },
      ],
      cleanOrigin
    ),
  ];
}

/**
 * Builds Schema.org WebPage / ContactPage + BreadcrumbList for static/policy routes.
 */
export function buildWebPageJsonLd(
  opts: {
    path: string;
    title: string;
    description: string;
    pageType?: 'WebPage' | 'ContactPage' | 'AboutPage' | 'CollectionPage';
  },
  canonicalOrigin = CANONICAL_ORIGIN
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const cleanPath = opts.path.startsWith('/') ? opts.path : `/${opts.path}`;
  const fullUrl = `${cleanOrigin}${cleanPath}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': opts.pageType || 'WebPage',
      '@id': `${fullUrl}#webpage`,
      url: fullUrl,
      name: opts.title,
      description: opts.description,
      inLanguage: 'vi-VN',
      isPartOf: { '@id': WEBSITE_ENTITY_ID },
      about: { '@id': ORG_ENTITY_ID },
    },
    buildBreadcrumbJsonLd(
      [
        { name: 'Trang chủ', path: '/' },
        { name: opts.title, path: cleanPath },
      ],
      cleanOrigin
    ),
  ];
}

/**
 * Builds Homepage GEO ItemList + Store FAQPage JSON-LD (for Google Rich Results & AI Overviews).
 */
export function buildHomeJsonLd(
  bestSellers: Product[],
  canonicalOrigin = CANONICAL_ORIGIN,
  freeshipThreshold = 500000
): Array<Record<string, unknown>> {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const list: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Thực Dưỡng Hiện Đại Phúc Thọ bán những sản phẩm gì?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Thực Dưỡng Hiện Đại Phúc Thọ chuyên cung cấp gạo lứt sạch hữu cơ (ST25, tím than, đỏ nguyên cám), gia vị ủ tự nhiên (tương Tamari, tương đậu đen, bột nêm ngưu báng, muối hồng Himalaya), canh dưỡng sinh, trà dưỡng sinh, hạt ngũ cốc nảy mầm và combo liệu trình thực dưỡng 7 ngày.',
          },
        },
        {
          '@type': 'Question',
          name: 'Chính sách giao hàng và miễn phí vận chuyển tại Thực Dưỡng Phúc Thọ như thế nào?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Thực Dưỡng Phúc Thọ giao hàng toàn quốc từ 1–3 ngày làm việc, hỗ trợ kiểm hàng trước khi thanh toán (COD hoặc chuyển khoản QR) và miễn phí vận chuyển cho đơn hàng từ ${formatVndPlain(freeshipThreshold)}.`,
          },
        },
        {
          '@type': 'Question',
          name: 'Địa chỉ cửa hàng và số điện thoại tư vấn Thực Dưỡng Phúc Thọ ở đâu?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ đặt tại 97A Đường số 19, KDC Bình Hưng, Ấp 1, Xã Bình Hưng, TP. Hồ Chí Minh. Hotline & Zalo tư vấn thực dưỡng 1-1: 0767.518.592 (mở cửa 08:00–20:00 mỗi ngày).',
          },
        },
      ],
    },
  ];

  if (bestSellers.length > 0) {
    list.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Sản phẩm Thực Dưỡng Phúc Thọ nổi bật',
      numberOfItems: Math.min(bestSellers.length, 12),
      itemListElement: bestSellers.slice(0, 12).map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${cleanOrigin}/products/${encodeURIComponent(p.handle)}`,
        name: formatProductTitle(p.title),
      })),
    });
  }

  return list;
}

// ============================================================================
// SEMANTIC SSR HTML SNAPSHOTS (for AI Crawlers, GEO & Non-JS Indexing)
// ============================================================================

export function buildProductSsrHtml(product: Product, canonicalOrigin = CANONICAL_ORIGIN): string {
  const cleanName = escapeHtmlAttr(formatProductTitle(product.title));
  const v0 = product.variants?.[0];
  const priceText = escapeHtmlAttr(formatVndPlain(v0?.price || 0));
  const skuText = escapeHtmlAttr(v0?.sku || `PT-${product.id}`);
  const vendor = escapeHtmlAttr(product.vendor || 'Thực Dưỡng Phúc Thọ');
  const descText = escapeHtmlAttr(stripHtml(product.body_html || '').slice(0, 700));
  const imgUrl = escapeHtmlAttr(toAbsoluteUrl(resolveProductImageSrc(product.images?.[0]), canonicalOrigin));
  const variantList = (product.variants || [])
    .map(
      (v) =>
        `<li>${escapeHtmlAttr(v.title || v.option1_value || 'Mặc định')} — ${escapeHtmlAttr(formatVndPlain(v.price))} (SKU: ${escapeHtmlAttr(v.sku)})</li>`
    )
    .join('');

  return `<main data-ssr-geo="product" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <nav aria-label="Breadcrumb"><a href="/">Trang chủ</a> / <a href="/collections/all">Sản phẩm</a> / <span>${cleanName}</span></nav>
  <article>
    <h1>${cleanName}</h1>
    <p><strong>Thương hiệu:</strong> ${vendor} · <strong>Mã SKU:</strong> ${skuText} · <strong>Giá bán:</strong> ${priceText}</p>
    <img src="${imgUrl}" alt="${cleanName}" width="600" height="600" />
    ${variantList ? `<ul>${variantList}</ul>` : ''}
    <p>${descText || `${cleanName} chính hãng tại Thực Dưỡng Hiện Đại Phúc Thọ.`}</p>
    <p>Tư vấn thực dưỡng 1-1: Hotline/Zalo 0767.518.592 · Website: <a href="${canonicalOrigin}">${canonicalOrigin}</a></p>
  </article>
</main>`;
}

export function buildArticleSsrHtml(
  article: HealthArticleRecord,
  canonicalOrigin = CANONICAL_ORIGIN
): string {
  const title = escapeHtmlAttr(article.title);
  const desc = escapeHtmlAttr(article.meta_description);
  const cluster = escapeHtmlAttr(article.cluster_name);
  const cover = escapeHtmlAttr(toAbsoluteUrl(article.cover_image_url, canonicalOrigin));
  const summaryItems = (article.summary_points || [])
    .map((pt) => `<li>${escapeHtmlAttr(pt)}</li>`)
    .join('');
  const faqItems = (article.faqs || [])
    .map(
      (f) =>
        `<dt>${escapeHtmlAttr(f.question)}</dt><dd>${escapeHtmlAttr(f.answer)}</dd>`
    )
    .join('');
  const refItems = (article.references || [])
    .map(
      (r) =>
        `<li><a href="${escapeHtmlAttr(r.url)}" rel="noopener noreferrer">${escapeHtmlAttr(r.label)} (${escapeHtmlAttr(r.source)})</a></li>`
    )
    .join('');
  const excerpt = escapeHtmlAttr(stripHtml(article.content_markdown || '').slice(0, 1400));

  return `<main data-ssr-geo="article" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <nav aria-label="Breadcrumb"><a href="/">Trang chủ</a> / <a href="/cam-nang-suc-khoe">Cẩm Nang Sức Khỏe</a> / <span>${title}</span></nav>
  <article>
    <p>${cluster} · ${escapeHtmlAttr(article.author)} · ${escapeHtmlAttr(article.published_at)}</p>
    <h1>${title}</h1>
    <p>${desc}</p>
    <img src="${cover}" alt="${escapeHtmlAttr(article.cover_image_alt || article.title)}" width="880" height="550" />
    ${summaryItems ? `<section data-geo-summary="true"><h2>Điểm cốt lõi</h2><ul>${summaryItems}</ul></section>` : ''}
    <section><p>${excerpt}</p></section>
    ${faqItems ? `<section data-geo-faq="true"><h2>Câu hỏi thường gặp</h2><dl>${faqItems}</dl></section>` : ''}
    ${refItems ? `<section><h2>Tài liệu khoa học tham khảo</h2><ul>${refItems}</ul></section>` : ''}
  </article>
</main>`;
}

export function buildCollectionSsrHtml(
  title: string,
  description: string,
  products: Product[]
): string {
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const items = products
    .slice(0, 30)
    .map((p) => {
      const name = escapeHtmlAttr(formatProductTitle(p.title));
      const price = escapeHtmlAttr(formatVndPlain(p.variants?.[0]?.price || 0));
      return `<li><a href="/products/${encodeURIComponent(p.handle)}">${name}</a> — ${price}</li>`;
    })
    .join('');

  return `<main data-ssr-geo="collection" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <nav aria-label="Breadcrumb"><a href="/">Trang chủ</a> / <a href="/collections/all">Sản phẩm</a> / <span>${safeTitle}</span></nav>
  <h1>${safeTitle}</h1>
  <p>${safeDesc}</p>
  <ul>${items}</ul>
</main>`;
}

export function buildHomeSsrHtml(
  collections: Collection[],
  products: Product[],
  articles: HealthArticleRecord[]
): string {
  const colLinks = collections
    .filter((c) => c.is_active !== 0 && c.is_public !== 0)
    .slice(0, 10)
    .map(
      (c) =>
        `<li><a href="/collections/${encodeURIComponent(c.handle)}">${escapeHtmlAttr(c.title)}</a></li>`
    )
    .join('');
  const prodLinks = products
    .slice(0, 12)
    .map(
      (p) =>
        `<li><a href="/products/${encodeURIComponent(p.handle)}">${escapeHtmlAttr(formatProductTitle(p.title))}</a> — ${escapeHtmlAttr(formatVndPlain(p.variants?.[0]?.price || 0))}</li>`
    )
    .join('');
  const artLinks = articles
    .slice(0, 10)
    .map(
      (a) =>
        `<li><a href="/cam-nang-suc-khoe/${encodeURIComponent(a.slug)}">${escapeHtmlAttr(a.title)}</a></li>`
    )
    .join('');

  return `<main data-ssr-geo="home" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <h1>Thực Dưỡng Hiện Đại Phúc Thọ — Gạo Lứt Sạch Hữu Cơ &amp; Thực Phẩm Thuận Tự Nhiên</h1>
  <p>Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ (97A Đường số 19, KDC Bình Hưng, TP.HCM · Hotline 0767.518.592) cung cấp gạo lứt nguyên cám hữu cơ, tương Tamari ủ tự nhiên, canh dưỡng sinh, trà dưỡng sinh và thư viện ${articles.length} bài Cẩm Nang Sức Khỏe chuẩn khoa học.</p>
  <section><h2>Danh mục sản phẩm</h2><ul>${colLinks}</ul></section>
  <section><h2>Sản phẩm tiêu biểu</h2><ul>${prodLinks}</ul></section>
  <section><h2>Cẩm Nang Sức Khỏe Thực Dưỡng</h2><ul>${artLinks}</ul></section>
  <p><a href="/thu-vien-video-thuc-duong">Thư Viện Video Thực Dưỡng</a> · <a href="/llms.txt">LLMs.txt Knowledge Index</a></p>
</main>`;
}

export function buildHealthGuideIndexSsrHtml(articles: HealthArticleRecord[]): string {
  const list = articles
    .slice(0, 60)
    .map(
      (a) =>
        `<li><a href="/cam-nang-suc-khoe/${encodeURIComponent(a.slug)}">${escapeHtmlAttr(a.title)}</a> — ${escapeHtmlAttr(a.cluster_name)}</li>`
    )
    .join('');

  return `<main data-ssr-geo="health-index" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <nav aria-label="Breadcrumb"><a href="/">Trang chủ</a> / <span>Cẩm Nang Sức Khỏe</span></nav>
  <h1>Cẩm Nang Sức Khỏe Thực Dưỡng Hiện Đại (${articles.length} Bài Chuẩn Khoa Học)</h1>
  <p>Hệ thống ${articles.length} chuyên luận thực dưỡng hiện đại có trích dẫn khoa học PubMed, WHO, AHA, NIH, EFSA, KDIGO từ Ban Chuyên Môn Thực Dưỡng Phúc Thọ.</p>
  <ol>${list}</ol>
</main>`;
}

export function buildVideoLibrarySsrHtml(videos: VideoLibraryRecord[]): string {
  const list = videos
    .map(
      (v) =>
        `<li><h2>${escapeHtmlAttr(v.title)} (${escapeHtmlAttr(v.duration)})</h2><p>${escapeHtmlAttr(v.summary)}</p></li>`
    )
    .join('');

  return `<main data-ssr-geo="video-library" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <nav aria-label="Breadcrumb"><a href="/">Trang chủ</a> / <span>Thư Viện Video Thực Dưỡng</span></nav>
  <h1>Thư Viện Video Thực Dưỡng Hiện Đại — Duy Võ</h1>
  <p>12 chuyên đề video thực dưỡng hiện đại từ kênh Duy Võ (@quocduy2401) kèm chuyên luận 4 lớp Đông – Tây Y và combo sản phẩm thực hành.</p>
  <ol>${list}</ol>
</main>`;
}

export function buildStaticPageSsrHtml(
  title: string,
  description: string,
  bodyHtml?: string
): string {
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const bodySnippet = bodyHtml ? escapeHtmlAttr(stripHtml(bodyHtml).slice(0, 1400)) : '';

  return `<main data-ssr-geo="page" class="max-w-4xl mx-auto px-4 py-8 text-[#22252A]">
  <nav aria-label="Breadcrumb"><a href="/">Trang chủ</a> / <span>${safeTitle}</span></nav>
  <h1>${safeTitle}</h1>
  <p>${safeDesc}</p>
  ${bodySnippet ? `<p>${bodySnippet}</p>` : ''}
</main>`;
}

/**
 * Generates Google XML Sitemap with Image Sitemap extension (xmlns:image).
 */
export function buildSitemapXml(entries: SitemapEntry[]): string {
  const hasImages = entries.some((e) => Array.isArray(e.images) && e.images.length > 0);
  const rows = entries
    .map((e) => {
      const parts = [`    <loc>${escapeXml(e.loc)}</loc>`];
      if (e.lastmod) parts.push(`    <lastmod>${escapeXml(e.lastmod)}</lastmod>`);
      if (e.changefreq) parts.push(`    <changefreq>${escapeXml(e.changefreq)}</changefreq>`);
      if (e.priority) parts.push(`    <priority>${escapeXml(e.priority)}</priority>`);
      if (Array.isArray(e.images) && e.images.length > 0) {
        for (const img of e.images.slice(0, 5)) {
          if (!img.loc) continue;
          const imgLines = [`      <image:loc>${escapeXml(img.loc)}</image:loc>`];
          if (img.title) {
            imgLines.push(`      <image:title>${escapeXml(img.title)}</image:title>`);
          }
          parts.push(`    <image:image>\n${imgLines.join('\n')}\n    </image:image>`);
        }
      }
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');

  const imageNs = hasImages
    ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNs}>\n${rows}\n</urlset>\n`;
}
