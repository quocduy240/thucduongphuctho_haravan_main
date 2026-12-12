import type { Product } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import { resolveProductImageSrc } from '../data/catalogMedia';

export interface PageSeoPayload {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  productSchema?: Product | null;
  articleSchema?: HealthArticleRecord | null;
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

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertDynamicJsonLd(id: string, data: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(id);
  if (!data) {
    if (existing) existing.remove();
    return;
  }
  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

/**
 * Deterministically updates document title, OpenGraph/Twitter meta tags, canonical link,
 * and Schema.org Product / Article / FAQPage JSON-LD on route changes.
 */
export function updatePageSeo(payload: PageSeoPayload): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  // Clear edge-injected JSON-LD scripts before client hydration writes fresh structured data
  document
    .querySelectorAll('script[id^="phuctho-jsonld-edge-"]')
    .forEach((node) => node.remove());

  document.title = payload.title;
  const origin = window.location.origin;
  const cleanPath = payload.canonicalPath.startsWith('/')
    ? payload.canonicalPath
    : `/${payload.canonicalPath}`;
  const fullUrl = `${origin}${cleanPath}`;

  upsertMeta('name', 'description', payload.description);
  upsertMeta('property', 'og:title', payload.title);
  upsertMeta('property', 'og:description', payload.description);
  upsertMeta('property', 'og:type', payload.ogType || 'website');
  upsertMeta('property', 'og:url', fullUrl);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', payload.title);
  upsertMeta('name', 'twitter:description', payload.description);
  if (payload.ogImage) {
    const absImg = payload.ogImage.startsWith('http')
      ? payload.ogImage
      : `${origin}${payload.ogImage.startsWith('/') ? '' : '/'}${payload.ogImage}`;
    upsertMeta('property', 'og:image', absImg);
    upsertMeta('name', 'twitter:image', absImg);
  }
  upsertCanonical(fullUrl);

  if (payload.productSchema) {
    const p = payload.productSchema;
    const primaryVariant = p.variants[0];
    const imageSrc = resolveProductImageSrc(p.images[0]);
    const absImg = imageSrc.startsWith('http')
      ? imageSrc
      : `${origin}${imageSrc.startsWith('/') ? '' : '/'}${imageSrc}`;
    const inStock = (primaryVariant?.inventory_quantity ?? 1) > 0;

    upsertDynamicJsonLd('phuctho-jsonld-product', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.title,
      image: [absImg],
      description: payload.description,
      sku: primaryVariant?.sku || `PT-${p.id}`,
      brand: {
        '@type': 'Brand',
        name: p.vendor || 'Thực Dưỡng Phúc Thọ',
      },
      offers: {
        '@type': 'Offer',
        url: fullUrl,
        priceCurrency: 'VND',
        price: primaryVariant?.price || 0,
        availability: inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        seller: {
          '@type': 'Organization',
          name: 'Thực Dưỡng Hiện Đại Phúc Thọ',
        },
      },
    });
  } else {
    upsertDynamicJsonLd('phuctho-jsonld-product', null);
  }

  if (payload.articleSchema) {
    const art = payload.articleSchema;
    const coverSrc = art.cover_image_url;
    const absCover = coverSrc.startsWith('http')
      ? coverSrc
      : `${origin}${coverSrc.startsWith('/') ? '' : '/'}${coverSrc}`;

    upsertDynamicJsonLd('phuctho-jsonld-article', {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: art.title,
      description: art.meta_description,
      image: [absCover],
      datePublished: art.published_at,
      dateModified: art.published_at,
      keywords: art.primary_keyword,
      articleSection: art.cluster_name,
      inLanguage: 'vi-VN',
      author: {
        '@type': 'Organization',
        name: 'Ban Chuyên Môn Thực Dưỡng Phúc Thọ',
        url: origin,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ',
        url: origin,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': fullUrl,
      },
    });

    if (Array.isArray(art.faqs) && art.faqs.length > 0) {
      upsertDynamicJsonLd('phuctho-jsonld-faq', {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: art.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    } else {
      upsertDynamicJsonLd('phuctho-jsonld-faq', null);
    }
  } else {
    upsertDynamicJsonLd('phuctho-jsonld-article', null);
    upsertDynamicJsonLd('phuctho-jsonld-faq', null);
  }
}
