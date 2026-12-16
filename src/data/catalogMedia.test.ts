import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProductSrcSet, getFallbackAssetPathForMediaKey } from './catalogMedia';

test('buildProductSrcSet builds 400w/800w/1000w srcSet for /media/products/*.webp paths', () => {
  const res = buildProductSrcSet('/media/products/gao-lut-st25-export-tui-2kg/01.webp');
  assert.equal(res.src, '/media/products/gao-lut-st25-export-tui-2kg/01-400.webp');
  assert.equal(
    res.srcSet,
    '/media/products/gao-lut-st25-export-tui-2kg/01-400.webp 400w, /media/products/gao-lut-st25-export-tui-2kg/01-800.webp 800w, /media/products/gao-lut-st25-export-tui-2kg/01.webp 1000w'
  );
});

test('buildProductSrcSet returns original src without srcSet for non-product or non-webp URLs', () => {
  const external = buildProductSrcSet('https://cdn.example.com/photo.jpg');
  assert.deepEqual(external, { src: 'https://cdn.example.com/photo.jpg' });

  const articleImg = buildProductSrcSet('/media/articles/batch2/bai-31-cover.webp');
  assert.deepEqual(articleImg, { src: '/media/articles/batch2/bai-31-cover.webp' });

  const svgFallback = buildProductSrcSet('/media/defaults/product-placeholder.svg');
  assert.deepEqual(svgFallback, { src: '/media/defaults/product-placeholder.svg' });

  const alreadyThumb = buildProductSrcSet('/media/products/test/01-400.webp');
  assert.deepEqual(alreadyThumb, { src: '/media/products/test/01-400.webp' });
});

test('getFallbackAssetPathForMediaKey returns optimized .webp paths for hero, blog, and product keys', () => {
  assert.equal(
    getFallbackAssetPathForMediaKey('homepage/hero-slide-01.webp'),
    '/src/assets/images/hero_macrobiotic_table_1796523879676.webp'
  );
  assert.equal(
    getFallbackAssetPathForMediaKey('articles/bai-05-cover.webp'),
    '/blog-assets/bai-05-cover.webp'
  );
  assert.equal(
    getFallbackAssetPathForMediaKey('products/gao-lut-st25/01.webp'),
    '/src/assets/images/hero_organic_brown_rice_1796523879187.webp'
  );
  assert.equal(getFallbackAssetPathForMediaKey('defaults/product-placeholder.svg'), null);
});
