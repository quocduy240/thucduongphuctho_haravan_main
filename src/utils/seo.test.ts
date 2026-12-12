import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('index.html organization JSON-LD is valid JSON and has no hardcoded aggregateRating', () => {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const match = html.match(
    /<script[^>]*id=["']phuctho-jsonld-org["'][^>]*>([\s\S]*?)<\/script>/i
  );
  assert.ok(match && match[1], 'Expected phuctho-jsonld-org JSON-LD script in index.html');
  const parsed = JSON.parse(match[1].trim()) as Record<string, unknown>;
  assert.equal(parsed['@type'], 'HealthFoodStore');
  assert.equal(
    'aggregateRating' in parsed,
    false,
    'Organization JSON-LD must not contain fabricated aggregateRating'
  );
});
