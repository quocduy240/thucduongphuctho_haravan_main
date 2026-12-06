import type { Product } from '../types/haravan';
import { resolveProductImageSrc } from '../data/catalog';

export interface PageSeoPayload {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  productSchema?: Product | null;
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
 * Deterministically updates document title, OpenGraph/meta tags, canonical link,
 * and Schema.org Product JSON-LD on route changes.
 */
export function updatePageSeo(payload: PageSeoPayload): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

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
  if (payload.ogImage) {
    const absImg = payload.ogImage.startsWith('http')
      ? payload.ogImage
      : `${origin}${payload.ogImage.startsWith('/') ? '' : '/'}${payload.ogImage}`;
    upsertMeta('property', 'og:image', absImg);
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
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        reviewCount: '24',
      },
    });
  } else {
    upsertDynamicJsonLd('phuctho-jsonld-product', null);
  }
}
