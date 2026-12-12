import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProductJsonLd,
  buildSitemapXml,
  escapeHtmlAttr,
  injectSeoIntoHtml,
  stripHtml,
} from './edgeSeo';
import type { Product } from '../types/commerce';

test('escapeHtmlAttr and stripHtml sanitize unsafe characters and tags', () => {
  assert.equal(escapeHtmlAttr(`Gạo "ST25" & <script>'1'</script>`), 'Gạo &quot;ST25&quot; &amp; &lt;script&gt;&#39;1&#39;&lt;/script&gt;');
  assert.equal(stripHtml('<p>Gạo&nbsp;<strong>lứt</strong></p><script>alert(1)</script>'), 'Gạo lứt');
});

test('injectSeoIntoHtml replaces existing SEO tags without duplication and escapes </script> in JSON-LD', () => {
  const baseHtml = `<!doctype html>
<html lang="vi">
  <head>
    <title>Old Title</title>
    <meta name="description" content="Old desc" />
    <meta name="robots" content="index, follow" />
    <meta property="og:title" content="Old OG" />
    <meta name="twitter:title" content="Old Twitter" />
    <link rel="canonical" href="https://old.example" />
  </head>
  <body><div id="root"></div></body>
</html>`;

  const out = injectSeoIntoHtml(baseHtml, {
    title: 'Gạo Lứt ST25 "Hữu Cơ" | Thực Dưỡng Phúc Thọ',
    description: 'Gạo lứt nguyên cám sạch',
    canonicalUrl: 'https://thucduongphuctho.net/products/gao-lut-st25',
    ogType: 'product',
    ogImage: '/media/gao-lut.jpg',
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
  assert.match(out, /<title>Gạo Lứt ST25 &quot;Hữu Cơ&quot; \| Thực Dưỡng Phúc Thọ<\/title>/);
  assert.match(out, /id="phuctho-jsonld-edge-0"/);
  assert.ok(!out.includes('</script><script>alert(1)'), 'JSON-LD must escape </ to prevent script breakout');
  assert.ok(out.includes('<\\/script><script>alert(1)'));
});

test('buildProductJsonLd emits valid Product Offer without fake aggregateRating', () => {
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

  const ld = buildProductJsonLd(sample);
  assert.equal(ld['@type'], 'Product');
  assert.equal((ld as Record<string, unknown>).aggregateRating, undefined);
  assert.equal((ld.offers as Record<string, unknown>).price, 120000);
});

test('buildSitemapXml generates valid XML urlset with escaped entries', () => {
  const xml = buildSitemapXml([
    { loc: 'https://thucduongphuctho.net/', changefreq: 'daily', priority: '1.0' },
    { loc: 'https://thucduongphuctho.net/products/gao-st25?a=1&b=2', changefreq: 'weekly', priority: '0.8' },
  ]);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.ok(xml.includes('gao-st25?a=1&amp;b=2'));
});
