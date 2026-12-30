import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidHostname,
  parseAllowedHosts,
  isHttpsRequest,
  resolvePublicOriginContext,
  buildCrossAccountCorsHeaders,
  applyCrossAccountResponseHeaders,
} from './crossAccountRouting';

const DEFAULT_CANONICAL = 'https://thucduongphuctho.net';

describe('crossAccountRouting', () => {
  it('validates legitimate hostnames and rejects malformed inputs', () => {
    assert.equal(isValidHostname('thucduongphuctho.net'), true);
    assert.equal(isValidHostname('www.thucduongphuctho.net'), true);
    assert.equal(isValidHostname('localhost'), true);
    assert.equal(isValidHostname('127.0.0.1'), true);
    assert.equal(isValidHostname('evil.com/path'), false);
    assert.equal(isValidHostname('user@thucduongphuctho.net'), false);
    assert.equal(isValidHostname('..thucduongphuctho.net'), false);
    assert.equal(isValidHostname(''), false);
  });

  it('parses canonical host, www variant, and ALLOWED_PUBLIC_HOSTS into allowlist', () => {
    const allowed = parseAllowedHosts(
      {
        CANONICAL_ORIGIN: 'https://thucduongphuctho.net',
        ALLOWED_PUBLIC_HOSTS: 'shop.thucduongphuctho.net, https://cdn.thucduongphuctho.net/foo',
      },
      DEFAULT_CANONICAL
    );

    assert.equal(allowed.has('thucduongphuctho.net'), true);
    assert.equal(allowed.has('www.thucduongphuctho.net'), true);
    assert.equal(allowed.has('shop.thucduongphuctho.net'), true);
    assert.equal(allowed.has('cdn.thucduongphuctho.net'), true);
    assert.equal(allowed.has('attacker.example.com'), false);
  });

  it('resolves allowlisted X-Forwarded-Host from Account A proxied to Account B Worker', () => {
    const req = new Request('https://thucduongphuctho-commerce.account-b.workers.dev/api/storefront/home', {
      headers: {
        'X-Forwarded-Host': 'thucduongphuctho.net',
        'X-Forwarded-Proto': 'https',
      },
    });
    const ctx = resolvePublicOriginContext(
      req,
      {
        CANONICAL_ORIGIN: 'https://thucduongphuctho.net',
        ALLOWED_PUBLIC_HOSTS: 'thucduongphuctho.net,www.thucduongphuctho.net',
      },
      DEFAULT_CANONICAL
    );

    assert.equal(ctx.publicHost, 'thucduongphuctho.net');
    assert.equal(ctx.publicOrigin, 'https://thucduongphuctho.net');
    assert.equal(ctx.workerHost, 'thucduongphuctho-commerce.account-b.workers.dev');
    assert.equal(ctx.isCrossAccountProxy, true);
    assert.equal(ctx.isHttps, true);
    assert.equal(ctx.shouldRedirectToCanonical, false);
  });

  it('ignores spoofed/untrusted X-Forwarded-Host to prevent cache poisoning and open redirects', () => {
    const req = new Request('https://thucduongphuctho-commerce.account-b.workers.dev/products/gao-lut', {
      headers: {
        'X-Forwarded-Host': 'evil-phishing.example.com',
        'X-Original-Host': 'thucduongphuctho.net.attacker.io',
      },
    });
    const ctx = resolvePublicOriginContext(
      req,
      {
        CANONICAL_ORIGIN: 'https://thucduongphuctho.net',
        ALLOWED_PUBLIC_HOSTS: 'thucduongphuctho.net,www.thucduongphuctho.net',
        ENFORCE_CANONICAL_HOST: 'true',
      },
      DEFAULT_CANONICAL
    );

    assert.equal(ctx.publicHost, 'thucduongphuctho-commerce.account-b.workers.dev');
    assert.equal(ctx.isCrossAccountProxy, false);
    assert.equal(ctx.shouldRedirectToCanonical, false);
    assert.equal(ctx.redirectUrl, null);
  });

  it('detects HTTPS via X-Forwarded-Proto and CF-Visitor behind cross-account proxies', () => {
    const reqProto = new Request('http://thucduongphuctho-commerce.workers.dev/api/admin/auth/login', {
      headers: { 'X-Forwarded-Proto': 'https, http' },
    });
    assert.equal(isHttpsRequest(reqProto), true);

    const reqCfVisitor = new Request('http://thucduongphuctho-commerce.workers.dev/api/admin/auth/login', {
      headers: { 'CF-Visitor': '{"scheme":"https"}' },
    });
    assert.equal(isHttpsRequest(reqCfVisitor), true);

    const reqPlainHttp = new Request('http://127.0.0.1:3000/api/storefront/home');
    assert.equal(isHttpsRequest(reqPlainHttp), false);
  });

  it('redirects www to canonical host only when ENFORCE_CANONICAL_HOST is true on non-API GET routes', () => {
    const env = {
      CANONICAL_ORIGIN: 'https://thucduongphuctho.net',
      ALLOWED_PUBLIC_HOSTS: 'thucduongphuctho.net,www.thucduongphuctho.net',
      ENFORCE_CANONICAL_HOST: 'true',
    };

    const pageReq = new Request('https://www.thucduongphuctho.net/products/tra-gao-lut?ref=zalo');
    const pageCtx = resolvePublicOriginContext(pageReq, env, DEFAULT_CANONICAL);
    assert.equal(pageCtx.shouldRedirectToCanonical, true);
    assert.equal(pageCtx.redirectUrl, 'https://thucduongphuctho.net/products/tra-gao-lut?ref=zalo');

    const apiReq = new Request('https://www.thucduongphuctho.net/api/storefront/home');
    const apiCtx = resolvePublicOriginContext(apiReq, env, DEFAULT_CANONICAL);
    assert.equal(apiCtx.shouldRedirectToCanonical, false);
  });

  it('emits strict allowlisted CORS headers (never wildcard *) and merges Vary: Origin cleanly', () => {
    const env = {
      CANONICAL_ORIGIN: 'https://thucduongphuctho.net',
      ALLOWED_PUBLIC_HOSTS: 'thucduongphuctho.net,www.thucduongphuctho.net',
    };

    const allowedReq = new Request('https://thucduongphuctho-commerce.account-b.workers.dev/api/products', {
      headers: {
        Origin: 'https://thucduongphuctho.net',
        'X-Forwarded-Host': 'thucduongphuctho.net',
      },
    });
    const cors = buildCrossAccountCorsHeaders(allowedReq, env, DEFAULT_CANONICAL, {
      isPreflight: true,
    });
    assert.equal(cors['Access-Control-Allow-Origin'], 'https://thucduongphuctho.net');
    assert.equal(cors['Access-Control-Allow-Credentials'], 'true');
    assert.equal(cors.Vary, 'Origin');
    assert.ok(cors['Access-Control-Allow-Methods'].includes('POST'));

    const untrustedReq = new Request('https://thucduongphuctho-commerce.account-b.workers.dev/api/products', {
      headers: { Origin: 'https://evil.example.com' },
    });
    const blockedCors = buildCrossAccountCorsHeaders(untrustedReq, env, DEFAULT_CANONICAL);
    assert.deepEqual(blockedCors, {});

    const ctx = resolvePublicOriginContext(allowedReq, env, DEFAULT_CANONICAL);
    const baseResp = new Response('{"ok":true}', {
      headers: { Vary: 'Accept-Encoding', 'Content-Type': 'application/json' },
    });
    const wrapped = applyCrossAccountResponseHeaders(baseResp, allowedReq, env, DEFAULT_CANONICAL, ctx);
    assert.equal(wrapped.headers.get('Access-Control-Allow-Origin'), 'https://thucduongphuctho.net');
    assert.equal(wrapped.headers.get('Vary'), 'Accept-Encoding, Origin');
    assert.equal(wrapped.headers.get('X-Served-Host'), 'thucduongphuctho.net');
  });
});
