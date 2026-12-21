import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWeakEtag, isEtagMatch, SECURITY_HEADERS, HTML_SECURITY_HEADERS } from './httpCache';

test('computeWeakEtag produces deterministic weak ETag format that changes on content change', () => {
  const a1 = computeWeakEtag('{"products":54}');
  const a2 = computeWeakEtag('{"products":54}');
  const b = computeWeakEtag('{"products":55}');

  assert.equal(a1, a2);
  assert.notEqual(a1, b);
  assert.match(a1, /^W\/"[0-9a-f]+-[0-9a-f]{8}"$/);
});

test('isEtagMatch supports weak, strong, comma-separated lists, and wildcard', () => {
  const etag = computeWeakEtag('phuc-tho-home-payload');
  const strongEquivalent = etag.slice(2);

  assert.equal(isEtagMatch(etag, etag), true);
  assert.equal(isEtagMatch(strongEquivalent, etag), true);
  assert.equal(isEtagMatch(`"other", ${etag}, "third"`, etag), true);
  assert.equal(isEtagMatch('*', etag), true);
  assert.equal(isEtagMatch('"different-tag"', etag), false);
  assert.equal(isEtagMatch(null, etag), false);
  assert.equal(isEtagMatch('', etag), false);
});

test('security headers include nosniff, referrer-policy, and framing protection for HTML', () => {
  assert.equal(SECURITY_HEADERS['X-Content-Type-Options'], 'nosniff');
  assert.equal(SECURITY_HEADERS['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(HTML_SECURITY_HEADERS['X-Frame-Options'], 'SAMEORIGIN');
});
