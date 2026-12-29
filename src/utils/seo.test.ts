import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('index.html organization & website JSON-LD, canonical, hreflang, and llms.txt link are valid', () => {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  const orgMatch = html.match(
    /<script[^>]*id=["']phuctho-jsonld-org["'][^>]*>([\s\S]*?)<\/script>/i
  );
  assert.ok(orgMatch && orgMatch[1], 'Expected phuctho-jsonld-org JSON-LD script in index.html');
  const parsedOrg = JSON.parse(orgMatch[1].trim()) as Record<string, unknown>;
  assert.equal(parsedOrg['@type'], 'HealthFoodStore');
  assert.equal(parsedOrg['@id'], 'https://thucduongphuctho.net/#organization');
  assert.equal(
    'aggregateRating' in parsedOrg,
    false,
    'Organization JSON-LD must not contain fabricated aggregateRating'
  );

  const webMatch = html.match(
    /<script[^>]*id=["']phuctho-jsonld-website["'][^>]*>([\s\S]*?)<\/script>/i
  );
  assert.ok(webMatch && webMatch[1], 'Expected phuctho-jsonld-website JSON-LD script in index.html');
  const parsedWeb = JSON.parse(webMatch[1].trim()) as Record<string, unknown>;
  assert.equal(parsedWeb['@type'], 'WebSite');
  assert.ok(parsedWeb.potentialAction, 'Expected WebSite SearchAction');

  assert.match(html, /rel="canonical" href="https:\/\/thucduongphuctho\.net\/"/);
  assert.match(html, /hreflang="vi-VN"/);
  assert.match(html, /href="https:\/\/thucduongphuctho\.net\/llms\.txt"/);
  assert.match(html, /max-image-preview:large/);
});

test('public/robots.txt explicitly welcomes major Search and Generative AI crawlers and blocks private routes', () => {
  const robotsPath = path.resolve(process.cwd(), 'public/robots.txt');
  const robots = fs.readFileSync(robotsPath, 'utf8');

  for (const bot of ['Googlebot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot']) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `Expected robots.txt directive for ${bot}`);
  }
  assert.ok(robots.includes('Disallow: /admin'));
  assert.ok(robots.includes('Disallow: /api/'));
  assert.ok(robots.includes('Sitemap: https://thucduongphuctho.net/sitemap.xml'));
  assert.ok(robots.includes('https://thucduongphuctho.net/llms.txt'));
});
