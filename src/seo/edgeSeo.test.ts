import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArticleJsonLd,
  buildHomeJsonLd,
  buildProductJsonLd,
  buildSitemapXml,
  buildVideoLibraryJsonLd,
  escapeHtmlAttr,
  injectSeoIntoHtml,
  stripHtml,
  toIso8601Duration,
} from './edgeSeo';
import { buildLlmsFullTxt, buildLlmsTxt } from './geoLlms';
import { buildStorefrontSitemapEntries, isSeoInjectablePath, resolveStorefrontSeoRoute } from './routeSeo';
import { CATALOG_COLLECTIONS, CATALOG_PRODUCTS } from '../data/catalog';
import { HEALTH_ARTICLES_20 } from '../data/healthArticles20';
import { VIDEO_LIBRARY_12 } from '../data/videoLibrary12';
import { INITIAL_PAGES } from '../data/mockDb';
import type { Product } from '../types/commerce';

test('escapeHtmlAttr and stripHtml sanitize unsafe characters and tags', () => {
  assert.equal(
    escapeHtmlAttr(`Gạo "ST25" & <script>'1'</script>`),
    'Gạo &quot;ST25&quot; &amp; &lt;script&gt;&#39;1&#39;&lt;/script&gt;'
  );
  assert.equal(stripHtml('<p>Gạo&nbsp;<strong>lứt</strong></p><script>alert(1)</script>'), 'Gạo lứt');
});

test('injectSeoIntoHtml replaces SEO tags cleanly, injects hreflang/article/product OG tags, SSR HTML, and escapes </script>', () => {
  const baseHtml = `<!doctype html>
<html lang="vi">
  <head>
    <title>Old Title</title>
    <meta name="description" content="Old desc" />
    <meta name="robots" content="index, follow" />
    <meta property="og:title" content="Old OG" />
    <meta name="twitter:title" content="Old Twitter" />
    <link rel="canonical" href="https://old.example" />
    <link rel="alternate" hreflang="vi-VN" href="https://old.example" />
  </head>
  <body><div id="root"></div></body>
</html>`;

  const out = injectSeoIntoHtml(baseHtml, {
    title: 'Gạo Lứt ST25 "Hữu Cơ" | Thực Dưỡng Phúc Thọ',
    description: 'Gạo lứt nguyên cám sạch',
    canonicalUrl: 'https://thucduongphuctho.net/products/gao-lut-st25',
    ogType: 'product',
    ogImage: '/media/gao-lut.jpg',
    ogImageAlt: 'Gạo Lứt ST25 Hữu Cơ',
    productPriceVnd: 120000,
    productInStock: true,
    ssrBodyHtml: '<main data-ssr-geo="product"><h1>Gạo Lứt ST25</h1></main>',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'Gạo </script><script>alert(1)</script>',
      },
    ],
  });

  assert.equal((out.match(/<title>/gi) || []).length, 1);
  assert.equal((out.match(/rel="canonical"/gi) || []).length, 1);
  assert.equal((out.match(/hreflang="vi-VN"/gi) || []).length, 1);
  assert.match(out, /max-image-preview:large, max-snippet:-1, max-video-preview:-1/);
  assert.match(out, /<title>Gạo Lứt ST25 &quot;Hữu Cơ&quot; \| Thực Dưỡng Phúc Thọ<\/title>/);
  assert.match(out, /property="product:price:amount" content="120000"/);
  assert.match(out, /property="product:availability" content="in stock"/);
  assert.match(out, /id="phuctho-jsonld-edge-0"/);
  assert.match(out, /<div id="root"><main data-ssr-geo="product"><h1>Gạo Lứt ST25<\/h1><\/main><\/div>/);
  assert.ok(!out.includes('</script><script>alert(1)'), 'JSON-LD must escape </ to prevent script breakout');
  assert.ok(out.includes('<\\/script><script>alert(1)'));
});

test('injectSeoIntoHtml emits noindex, nofollow when requested', () => {
  const baseHtml = `<!doctype html><html><head><title>A</title><meta name="robots" content="index, follow" /></head><body><div id="root"></div></body></html>`;
  const out = injectSeoIntoHtml(baseHtml, {
    title: 'Admin',
    description: 'Private',
    canonicalUrl: 'https://thucduongphuctho.net/admin',
    noindex: true,
  });
  assert.match(out, /<meta name="robots" content="noindex, nofollow" \/>/);
});

test('buildProductJsonLd emits Offer for single-variant and AggregateOffer for multi-variant with shipping/return and no fake ratings', () => {
  const sample: Product = {
    id: 1,
    handle: 'gao-lut-st25',
    title: 'Gạo Lứt ST25 Hữu Cơ 2kg',
    vendor: 'Phúc Thọ',
    product_type: 'Gạo',
    body_html: '<p>Gạo lứt nguyên cám</p>',
    tags: '',
    status: 'active',
    is_new: 1,
    is_best_seller: 1,
    has_gift_promo: 0,
    gift_min_quantity: 2,
    gift_description: '',
    collection_handles: ['gao-sach-huu-co'],
    variants: [
      {
        id: 101,
        product_id: 1,
        title: 'Túi 2kg',
        sku: 'PT-ST25-2KG',
        price: 120000,
        compare_at_price: null,
        inventory_quantity: 15,
        weight_grams: 2000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '2kg',
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1,
        product_id: 1,
        variant_id: null,
        src: '/media/st25.webp',
        alt: 'Gạo ST25',
        position: 1,
      },
    ],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };

  const singleLd = buildProductJsonLd(sample, 'https://thucduongphuctho.net', 500000);
  assert.equal(singleLd['@type'], 'Product');
  assert.equal((singleLd as Record<string, unknown>).aggregateRating, undefined);
  const singleOffer = singleLd.offers as Record<string, unknown>;
  assert.equal(singleOffer['@type'], 'Offer');
  assert.equal(singleOffer.price, 120000);
  assert.ok(singleOffer.shippingDetails, 'Expected OfferShippingDetails');
  assert.ok(singleOffer.hasMerchantReturnPolicy, 'Expected MerchantReturnPolicy');

  const multiVariant: Product = {
    ...sample,
    variants: [
      ...sample.variants,
      {
        ...sample.variants[0],
        id: 102,
        title: 'Túi 5kg',
        sku: 'PT-ST25-5KG',
        price: 280000,
        weight_grams: 5000,
        option1_value: '5kg',
        position: 2,
      },
    ],
  };
  const multiLd = buildProductJsonLd(multiVariant, 'https://thucduongphuctho.net', 500000);
  const aggOffer = multiLd.offers as Record<string, unknown>;
  assert.equal(aggOffer['@type'], 'AggregateOffer');
  assert.equal(aggOffer.lowPrice, 120000);
  assert.equal(aggOffer.highPrice, 280000);
  assert.equal(aggOffer.offerCount, 2);
});

test('buildArticleJsonLd emits Article with citations, speakable, abstract, FAQPage and BreadcrumbList', () => {
  const sampleArticle = HEALTH_ARTICLES_20[0];
  const graph = buildArticleJsonLd(sampleArticle);
  assert.ok(graph.length >= 2);
  const article = graph[0] as Record<string, unknown>;
  assert.equal(article['@type'], 'Article');
  assert.ok(typeof article.abstract === 'string' && article.abstract.length > 0);
  assert.ok(Array.isArray(article.citation) && article.citation.length > 0);
  assert.ok(article.speakable, 'Expected SpeakableSpecification');
  assert.ok(graph.some((item) => item['@type'] === 'BreadcrumbList'));
  if (sampleArticle.faqs.length > 0) {
    assert.ok(graph.some((item) => item['@type'] === 'FAQPage'));
  }
});

test('toIso8601Duration and buildVideoLibraryJsonLd emit valid VideoObject + Clip chapters', () => {
  assert.equal(toIso8601Duration('45:19'), 'PT45M19S');
  assert.equal(toIso8601Duration('1:05:30'), 'PT1H5M30S');

  const graph = buildVideoLibraryJsonLd(VIDEO_LIBRARY_12);
  const collection = graph[0] as Record<string, unknown>;
  assert.equal(collection['@type'], 'CollectionPage');
  const mainEntity = collection.mainEntity as { itemListElement: Array<{ item: Record<string, unknown> }> };
  assert.equal(mainEntity.itemListElement.length, VIDEO_LIBRARY_12.length);
  const firstVideo = mainEntity.itemListElement[0].item;
  assert.equal(firstVideo['@type'], 'VideoObject');
  assert.match(String(firstVideo.duration), /^PT/);
  assert.ok(Array.isArray(firstVideo.hasPart) && firstVideo.hasPart.length > 0);
});

test('buildHomeJsonLd builds FAQPage with dynamic freeship threshold and ItemList', () => {
  const graph = buildHomeJsonLd(CATALOG_PRODUCTS.slice(0, 5), 'https://thucduongphuctho.net', 650000);
  const faq = graph.find((x) => x['@type'] === 'FAQPage') as { mainEntity: Array<{ acceptedAnswer: { text: string } }> };
  assert.ok(faq);
  assert.ok(faq.mainEntity.some((q) => q.acceptedAnswer.text.includes('650.000₫')));
  assert.ok(graph.some((x) => x['@type'] === 'ItemList'));
});

test('buildSitemapXml generates valid Image Sitemap XML with escaped URLs and image tags', () => {
  const xml = buildSitemapXml([
    {
      loc: 'https://thucduongphuctho.net/',
      changefreq: 'daily',
      priority: '1.0',
      images: [{ loc: 'https://thucduongphuctho.net/blog-assets/bai-01-cover.webp', title: 'Ảnh bìa & Thực dưỡng' }],
    },
    { loc: 'https://thucduongphuctho.net/products/gao-st25?a=1&b=2', changefreq: 'weekly', priority: '0.8' },
  ]);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.ok(xml.includes('<image:loc>https://thucduongphuctho.net/blog-assets/bai-01-cover.webp</image:loc>'));
  assert.ok(xml.includes('<image:title>Ảnh bìa &amp; Thực dưỡng</image:title>'));
  assert.ok(xml.includes('gao-st25?a=1&amp;b=2'));
});

test('buildLlmsTxt and buildLlmsFullTxt output compliant GEO Markdown knowledge indexes', () => {
  const ctx = {
    products: CATALOG_PRODUCTS,
    collections: CATALOG_COLLECTIONS,
    articles: HEALTH_ARTICLES_20,
    videos: VIDEO_LIBRARY_12,
    pages: INITIAL_PAGES,
    freeshipThreshold: 500000,
  };
  const concise = buildLlmsTxt(ctx);
  assert.match(concise, /^# Thực Dưỡng Hiện Đại Phúc Thọ/);
  assert.ok(concise.includes('https://thucduongphuctho.net/llms-full.txt'));
  assert.ok(concise.includes('0767.518.592'));

  const full = buildLlmsFullTxt(ctx);
  assert.match(full, /^# Thực Dưỡng Hiện Đại Phúc Thọ/);
  assert.ok(full.includes('# CHI TIẾT DANH MỤC SẢN PHẨM'));
  assert.ok(full.includes('# CHI TIẾT CẨM NANG SỨC KHỎE THỰC DƯỠNG'));
  assert.ok(full.includes('# CHI TIẾT THƯ VIỆN VIDEO THỰC DƯỠNG'));
  assert.ok(full.includes('https://thucduongphuctho.net/products/'));
  assert.ok(full.includes('https://thucduongphuctho.net/cam-nang-suc-khoe/'));
  assert.ok(full.includes('https://www.youtube.com/watch?v='));
});

test('resolveStorefrontSeoRoute resolves home, product, article, video library, admin noindex, and 404 routes', () => {
  const seoData = {
    collections: CATALOG_COLLECTIONS,
    products: CATALOG_PRODUCTS,
    pages: INITIAL_PAGES,
    articles: HEALTH_ARTICLES_20,
    videos: VIDEO_LIBRARY_12,
    freeshipThreshold: 500000,
  };

  assert.equal(isSeoInjectablePath('/'), true);
  assert.equal(isSeoInjectablePath('/thu-vien-video-thuc-duong'), true);
  assert.equal(isSeoInjectablePath('/api/storefront/home'), false);

  const home = resolveStorefrontSeoRoute('/', seoData);
  assert.equal(home?.status, 200);
  assert.ok(home?.payload.ssrBodyHtml?.includes('data-ssr-geo="home"'));

  const firstProd = CATALOG_PRODUCTS.find((p) => p.status === 'active')!;
  const prod = resolveStorefrontSeoRoute(`/products/${firstProd.handle}`, seoData);
  assert.equal(prod?.status, 200);
  assert.equal(prod?.payload.ogType, 'product');
  assert.ok(prod?.payload.ssrBodyHtml?.includes('data-ssr-geo="product"'));

  const firstArt = HEALTH_ARTICLES_20[0];
  const art = resolveStorefrontSeoRoute(`/cam-nang-suc-khoe/${firstArt.slug}`, seoData);
  assert.equal(art?.status, 200);
  assert.equal(art?.payload.ogType, 'article');
  assert.ok(art?.payload.ssrBodyHtml?.includes('data-ssr-geo="article"'));

  const videos = resolveStorefrontSeoRoute('/thu-vien-video-thuc-duong', seoData);
  assert.equal(videos?.status, 200);
  assert.ok(videos?.payload.ssrBodyHtml?.includes('data-ssr-geo="video-library"'));

  const admin = resolveStorefrontSeoRoute('/admin', seoData);
  assert.equal(admin?.status, 200);
  assert.equal(admin?.payload.noindex, true);

  const missingProd = resolveStorefrontSeoRoute('/products/khong-ton-tai-xyz', seoData);
  assert.equal(missingProd?.status, 404);
  assert.equal(missingProd?.payload.noindex, true);

  const sitemapEntries = buildStorefrontSitemapEntries(seoData);
  assert.ok(sitemapEntries.length >= CATALOG_PRODUCTS.filter((p) => p.status === 'active').length + HEALTH_ARTICLES_20.length);
});
