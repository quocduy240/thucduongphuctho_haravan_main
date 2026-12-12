import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTrackingSettings } from './analytics';

test('validateTrackingSettings accepts valid GA4, Meta, TikTok, and Clarity IDs', () => {
  const res = validateTrackingSettings({
    ga4_id: 'G-AB12CD34EF',
    meta_pixel_id: '123456789012345',
    tiktok_pixel_id: 'C9A8B7C6D5E4F3',
    clarity_id: 'abc12345xy',
  });
  assert.equal(res.ok, true);
  assert.deepEqual(res.tracking, {
    ga4_id: 'G-AB12CD34EF',
    meta_pixel_id: '123456789012345',
    tiktok_pixel_id: 'C9A8B7C6D5E4F3',
    clarity_id: 'abc12345xy',
  });
});

test('validateTrackingSettings allows empty/cleared values', () => {
  const res = validateTrackingSettings({
    ga4_id: '   ',
    meta_pixel_id: '',
    tiktok_pixel_id: undefined,
    clarity_id: '',
  });
  assert.equal(res.ok, true);
  assert.deepEqual(res.tracking, {});
});

test('validateTrackingSettings rejects malformed IDs and injection strings', () => {
  assert.equal(validateTrackingSettings({ ga4_id: 'UA-12345-1' }).ok, false);
  assert.equal(validateTrackingSettings({ ga4_id: 'G-123"><script>' }).ok, false);
  assert.equal(validateTrackingSettings({ meta_pixel_id: '12345' }).ok, false);
  assert.equal(validateTrackingSettings({ tiktok_pixel_id: 'lowercase12345' }).ok, false);
  assert.equal(validateTrackingSettings({ clarity_id: 'UPPERCASE123' }).ok, false);
});
