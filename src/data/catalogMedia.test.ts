import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProductSrcSet } from './catalogMedia';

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
