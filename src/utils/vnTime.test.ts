import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatVnDateTimeShort,
  formatVnDateYmd,
  getVnHour,
  vnDayRangeUtc,
  vnSameTimeYesterdayUtc,
} from './vnTime';

describe('vnTime', () => {
  it('00:30 giờ VN ngày 13/12 thuộc ngày 13/12 (UTC 12/12 17:30)', () => {
    const utcMs = Date.parse('2026-12-12T17:30:00Z');
    assert.equal(formatVnDateYmd(utcMs), '2026-12-13');
    assert.equal(getVnHour(utcMs), 0);
    assert.equal(formatVnDateTimeShort(utcMs), '13/12 00:30');
    const range = vnDayRangeUtc(utcMs, 0);
    assert.equal(range.start, '2026-12-12 17:00:00');
    assert.equal(range.end, '2026-12-13 17:00:00');
  });

  it('23:59 giờ VN thuộc đúng ngày hiện tại (UTC 16:59)', () => {
    const utcMs = Date.parse('2026-12-13T16:59:00Z');
    assert.equal(formatVnDateYmd(utcMs), '2026-12-13');
    assert.equal(getVnHour(utcMs), 23);
    assert.equal(formatVnDateTimeShort(utcMs), '13/12 23:59');
    const range = vnDayRangeUtc(utcMs, 0);
    assert.equal(range.start, '2026-12-12 17:00:00');
    assert.equal(range.end, '2026-12-13 17:00:00');
  });

  it('vnSameTimeYesterdayUtc dịch đúng 24 giờ cho mốc so sánh hôm qua cùng giờ', () => {
    const utcMs = Date.parse('2026-12-13T05:15:00Z'); // 12:15 VN ngày 13/12
    const y = vnSameTimeYesterdayUtc(utcMs);
    assert.equal(y.start, '2026-12-11 17:00:00'); // 00:00 VN ngày 12/12
    assert.equal(y.end, '2026-12-12 05:15:00'); // 12:15 VN ngày 12/12
  });

  it('parse đúng chuỗi SQLite CURRENT_TIMESTAMP không có T/Z', () => {
    assert.equal(formatVnDateTimeShort('2026-12-12 14:48:00'), '12/12 21:48');
  });
});
