import type { Product } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  type BreadcrumbItem,
} from '../seo/edgeSeo';

export interface PageSeoPayload {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  ogImageAlt?: string;
  noindex?: boolean;
  freeshipThreshold?: number;
  breadcrumbs?: BreadcrumbItem[];
  productSchema?: Product | null;
  articleSchema?: HealthArticleRecord | null;
  extraJsonLd?: Array<Record<string, unknown>>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  if (typeof document === 'undefined') return;
  const el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function upsertLink(rel: string, href: string, extraAttr?: [string, string]): void {
  if (typeof document === 'undefined') return;
  const selector = extraAttr
    ? `link[rel="${rel}"][${extraAttr[0]}="${extraAttr[1]}"]`
    : `link[rel="${rel}"]`;
  let link = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (extraAttr) link.setAttribute(extraAttr[0], extraAttr[1]);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function replaceDynamicJsonLdScripts(items: Array<Record<string, unknown>>): void {
  if (typeof document === 'undefined') return;
  document
    .querySelectorAll(
      'script[id^="phuctho-jsonld-edge-"], script[id^="phuctho-jsonld-dyn-"], script[id="phuctho-jsonld-product"], script[id="phuctho-jsonld-article"], script[id="phuctho-jsonld-faq"]'
    )
    .forEach((node) => node.remove());

  items.forEach((data, idx) => {
    const script = document.createElement('script');
    script.id = `phuctho-jsonld-dyn-${idx}`;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  });
}

/**
 * Deterministically updates document title, OpenGraph/Twitter meta tags, robots,
 * canonical + hreflang links, and Schema.org JSON-LD graph on SPA route changes.
 */
export function updatePageSeo(payload: PageSeoPayload): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  document.title = payload.title;
  const origin = window.location.origin;
  const cleanPath = payload.canonicalPath.startsWith('/')
    ? payload.canonicalPath
    : `/${payload.canonicalPath}`;
  const fullUrl = `${origin}${cleanPath}`;
  const ogType = payload.ogType || 'website';

  upsertMeta('name', 'description', payload.description);
  upsertMeta(
    'name',
    'robots',
    payload.noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
  upsertMeta('property', 'og:title', payload.title);
  upsertMeta('property', 'og:description', payload.description);
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:url', fullUrl);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', payload.title);
  upsertMeta('name', 'twitter:description', payload.description);

  if (payload.ogImage) {
    const absImg = payload.ogImage.startsWith('http')
      ? payload.ogImage
      : `${origin}${payload.ogImage.startsWith('/') ? '' : '/'}${payload.ogImage}`;
    upsertMeta('property', 'og:image', absImg);
    upsertMeta('property', 'og:image:alt', payload.ogImageAlt || payload.title);
    upsertMeta('name', 'twitter:image', absImg);
  }

  upsertLink('canonical', fullUrl);
  upsertLink('alternate', fullUrl, ['hreflang', 'vi-VN']);
  upsertLink('alternate', fullUrl, ['hreflang', 'x-default']);

  const jsonLdList: Array<Record<string, unknown>> = [];

  if (payload.productSchema) {
    const p = payload.productSchema;
    const v0 = p.variants?.[0];
    if (v0?.price) {
      upsertMeta('property', 'product:price:amount', String(Math.round(v0.price)));
      upsertMeta('property', 'product:price:currency', 'VND');
      upsertMeta(
        'property',
        'product:availability',
        (v0.inventory_quantity ?? 1) > 0 ? 'in stock' : 'out of stock'
      );
    }
    jsonLdList.push(buildProductJsonLd(p, origin, payload.freeshipThreshold));
    if (!payload.breadcrumbs) {
      jsonLdList.push(
        buildBreadcrumbJsonLd(
          [
            { name: 'Trang chủ', path: '/' },
            { name: 'Sản phẩm', path: '/collections/all' },
            { name: p.title, path: `/products/${encodeURIComponent(p.handle)}` },
          ],
          origin
        )
      );
    }
  } else {
    removeMeta('property', 'product:price:amount');
    removeMeta('property', 'product:price:currency');
    removeMeta('property', 'product:availability');
  }

  if (payload.articleSchema) {
    const art = payload.articleSchema;
    if (art.published_at) {
      upsertMeta('property', 'article:published_time', art.published_at);
      upsertMeta('property', 'article:modified_time', art.published_at);
    }
    if (art.cluster_name) {
      upsertMeta('property', 'article:section', art.cluster_name);
    }
    jsonLdList.push(...buildArticleJsonLd(art, origin));
  } else {
    removeMeta('property', 'article:published_time');
    removeMeta('property', 'article:modified_time');
    removeMeta('property', 'article:section');
  }

  if (payload.breadcrumbs && payload.breadcrumbs.length > 0 && !payload.articleSchema) {
    jsonLdList.push(buildBreadcrumbJsonLd(payload.breadcrumbs, origin));
  }

  if (Array.isArray(payload.extraJsonLd) && payload.extraJsonLd.length > 0) {
    jsonLdList.push(...payload.extraJsonLd);
  }

  replaceDynamicJsonLdScripts(jsonLdList);
}
