import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LEGACY_PRODUCT_REDIRECTS, resolveLegacyProductRedirect } from './legacyRedirects';

describe('resolveLegacyProductRedirect', () => {
  it('redirects /products/1071825815 to /products/canh-rong-bien-1-2-3-ngon-55g', () => {
    assert.equal(LEGACY_PRODUCT_REDIRECTS['1071825815'], 'canh-rong-bien-1-2-3-ngon-55g');
    assert.equal(
      resolveLegacyProductRedirect('/products/1071825815'),
      '/products/canh-rong-bien-1-2-3-ngon-55g'
    );
  });

  it('preserves query strings including UTM parameters', () => {
    assert.equal(
      resolveLegacyProductRedirect('/products/1071825815', '?utm_source=fb&utm_medium=cpc'),
      '/products/canh-rong-bien-1-2-3-ngon-55g?utm_source=fb&utm_medium=cpc'
    );
  });

  it('handles trailing slash cleanly', () => {
    assert.equal(
      resolveLegacyProductRedirect('/products/1071825815/'),
      '/products/canh-rong-bien-1-2-3-ngon-55g'
    );
  });

  it('returns null for canonical or non-matching routes', () => {
    assert.equal(resolveLegacyProductRedirect('/products/canh-rong-bien-1-2-3-ngon-55g'), null);
    assert.equal(resolveLegacyProductRedirect('/collections/all'), null);
    assert.equal(resolveLegacyProductRedirect('/products/1071825815/extra'), null);
  });
});
