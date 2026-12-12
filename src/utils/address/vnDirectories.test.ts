// src/utils/address/vnDirectories.test.ts
/** Kiểm tra tích hợp: adapter + dữ liệu hành chính thật từ vn-local-divisions. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { vnCurrentDirectory } from './vnCurrentDirectory';
import { vnLegacyDirectory } from './vnLegacyDirectory';
import { normalizeShippingAddressInput } from './shippingAddress';

test('danh mục mới có 34 tỉnh/thành và không còn mã tỉnh Bình Dương (74)', () => {
  const provinces = vnCurrentDirectory.getProvinces();
  assert.equal(provinces.length, 34);
  assert.ok(vnCurrentDirectory.getProvince('79'));
  assert.equal(vnCurrentDirectory.getProvince('74'), undefined);
  const total = provinces.reduce((n, p) => n + vnCurrentDirectory.getWardsByProvince(p.code).length, 0);
  assert.equal(total, 3321);
});

test('mọi phường/xã mới đều thuộc đúng tỉnh của nó', () => {
  for (const p of vnCurrentDirectory.getProvinces()) {
    for (const w of vnCurrentDirectory.getWardsByProvince(p.code)) {
      assert.equal(w.provinceCode, p.code);
    }
  }
});

test('gợi ý địa chỉ mới từ địa chỉ cũ của cửa hàng (Xã Bình Hưng, Huyện Bình Chánh)', () => {
  const r = vnLegacyDirectory.convert({ provinceCode: '79', districtCode: '785', wardCode: '27619' });
  assert.equal(r.status, 'exact');
  assert.ok(r.suggested);
  assert.equal(r.suggested?.provinceCode, '79');
  assert.match(r.suggested?.name ?? '', /Bình Hưng/);
});

test('Bình Dương cũ được gợi ý sang TP. Hồ Chí Minh mới', () => {
  const district = vnLegacyDirectory.getDistricts('74')[0];
  assert.ok(district);
  const r = vnLegacyDirectory.convert({ provinceCode: '74', districtCode: district.code });
  assert.equal(r.province?.code, '79');
  assert.ok(r.candidates.length > 0);
});

test('gợi ý từ địa chỉ cũ luôn qua được kiểm tra địa chỉ phía server', () => {
  const r = vnLegacyDirectory.convert({ provinceCode: '79', districtCode: '760', wardCode: '26740' });
  assert.equal(r.suggested?.name, 'Phường Sài Gòn', 'Phường Bến Nghé cũ nay thuộc Phường Sài Gòn');
  const res = normalizeShippingAddressInput(
    {
      province_code: r.suggested!.provinceCode,
      ward_code: r.suggested!.code,
      street_address: '12 Lê Lợi',
      legacy_address: { text: 'Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', ward_code: '26740' },
    },
    vnCurrentDirectory,
    { recipientName: 'Khách', phone: '0908123456' }
  );
  assert.equal(res.ok, true);
});
