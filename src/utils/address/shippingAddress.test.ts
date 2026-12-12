// src/utils/address/shippingAddress.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressDirectory, CurrentWard } from './addressTypes';
import {
  buildLegacyAddressText,
  filterUnits,
  formatShippingAddress,
  formatShippingAddressForCarrier,
  normalizeShippingAddressInput,
  toSearchKey,
} from './shippingAddress';

// Danh mục giả lập: chỉ cần đủ để kiểm tra luật nghiệp vụ, không phụ thuộc dữ liệu thật.
const PROVINCES = [
  { code: '79', name: 'Thành phố Hồ Chí Minh' },
  { code: '01', name: 'Thành phố Hà Nội' },
];
const WARDS: CurrentWard[] = [
  { code: '26734', name: 'Phường Sài Gòn', provinceCode: '79' },
  { code: '27595', name: 'Xã Bình Hưng', provinceCode: '79' },
  { code: '00070', name: 'Phường Hoàn Kiếm', provinceCode: '01' },
];
const fakeDirectory: AddressDirectory = {
  getProvinces: () => PROVINCES,
  getProvince: (code) => PROVINCES.find((p) => p.code === code),
  getWardsByProvince: (code) => WARDS.filter((w) => w.provinceCode === code),
  getWard: (code) => WARDS.find((w) => w.code === code),
};
const fallback = { recipientName: 'Nguyễn Văn An', phone: '0908123456' };

test('chuẩn hóa địa chỉ mới hợp lệ và lấy tên từ danh mục, không tin tên client', () => {
  const res = normalizeShippingAddressInput(
    {
      province_code: '79',
      ward_code: '26734',
      street_address: '  12   Lê Lợi  ',
      // tên giả mạo từ client phải bị bỏ qua
      ...({ ward_name: 'Phường Giả' } as object),
    },
    fakeDirectory,
    fallback
  );
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.value.address_version, 2);
  assert.equal(res.value.ward_name, 'Phường Sài Gòn');
  assert.equal(res.value.province_name, 'Thành phố Hồ Chí Minh');
  assert.equal(res.value.street_address, '12 Lê Lợi');
  assert.equal(res.value.recipient_name, 'Nguyễn Văn An');
  assert.equal(res.value.legacy_address, undefined);
});

test('từ chối phường/xã không thuộc tỉnh đã chọn', () => {
  const res = normalizeShippingAddressInput(
    { province_code: '79', ward_code: '00070', street_address: '12 Lê Lợi' },
    fakeDirectory,
    fallback
  );
  assert.equal(res.ok, false);
  if (res.ok) return;
  assert.match(res.error, /không thuộc/);
});

test('từ chối mã tỉnh cũ không còn trong danh mục mới (ví dụ Bình Dương 74)', () => {
  const res = normalizeShippingAddressInput(
    { province_code: '74', ward_code: '26734', street_address: '12 Lê Lợi' },
    fakeDirectory,
    fallback
  );
  assert.equal(res.ok, false);
});

test('bắt buộc số nhà, tên đường', () => {
  const res = normalizeShippingAddressInput(
    { province_code: '79', ward_code: '26734', street_address: ' ' },
    fakeDirectory,
    fallback
  );
  assert.equal(res.ok, false);
});

test('giữ ghi chú địa chỉ cũ, làm sạch ký tự điều khiển và mã không hợp lệ', () => {
  const res = normalizeShippingAddressInput(
    {
      province_code: '79',
      ward_code: '26734',
      street_address: '12 Lê Lợi',
      legacy_address: {
        text: 'Phường Bến Nghé,\n Quận 1, TP. Hồ Chí Minh',
        province_code: '79',
        district_code: '760',
        ward_code: 'DROP TABLE',
      },
    },
    fakeDirectory,
    fallback
  );
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(res.value.legacy_address, {
    text: 'Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    province_code: '79',
    district_code: '760',
  });
});

test('bỏ ghi chú địa chỉ cũ rỗng', () => {
  const res = normalizeShippingAddressInput(
    { province_code: '79', ward_code: '26734', street_address: '12 Lê Lợi', legacy_address: { text: '   ' } },
    fakeDirectory,
    fallback
  );
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.value.legacy_address, undefined);
});

test('ghép câu địa chỉ cũ từ danh sách, ghi tay, hoặc cả hai', () => {
  const ward = { code: '26734', name: 'Phường Bến Nghé' };
  const district = { code: '760', name: 'Quận 1' };
  const province = { code: '79', name: 'Thành phố Hồ Chí Minh' };
  assert.equal(
    buildLegacyAddressText({ ward, district, province }),
    'Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh'
  );
  assert.equal(buildLegacyAddressText({ freeText: 'P. Bến Nghé, Q1' }), 'P. Bến Nghé, Q1');
  assert.equal(
    buildLegacyAddressText({ ward, district, province, freeText: 'gần chợ Bến Thành' }),
    'Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh — khách ghi: gần chợ Bến Thành'
  );
  assert.equal(buildLegacyAddressText({}), '');
});

test('hiển thị địa chỉ mới kèm dòng địa chỉ cũ cho shipper', () => {
  const formatted = formatShippingAddress({
    address_version: 2,
    street_address: '12 Lê Lợi',
    ward_name: 'Phường Sài Gòn',
    province_name: 'Thành phố Hồ Chí Minh',
    legacy_address: { text: 'Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh' },
  });
  assert.equal(formatted.primary, '12 Lê Lợi, Phường Sài Gòn, Thành phố Hồ Chí Minh');
  assert.equal(formatted.legacyHint, 'Địa chỉ cũ (khách quen dùng): Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh');
  assert.equal(
    formatShippingAddressForCarrier({
      address_version: 2,
      street_address: '12 Lê Lợi',
      ward_name: 'Phường Sài Gòn',
      province_name: 'Thành phố Hồ Chí Minh',
      legacy_address: { text: 'Phường Bến Nghé, Quận 1' },
    }),
    '12 Lê Lợi, Phường Sài Gòn, Thành phố Hồ Chí Minh (Địa chỉ cũ (khách quen dùng): Phường Bến Nghé, Quận 1)'
  );
});

test('đơn cũ (trước nâng cấp) vẫn hiển thị đủ quận/huyện', () => {
  const formatted = formatShippingAddress({
    street_address: 'Số 128 Đường số 5',
    ward_name: 'Xã Bình Hưng',
    district_name: 'Huyện Bình Chánh',
    province_name: 'TP. Hồ Chí Minh',
  });
  assert.equal(formatted.primary, 'Số 128 Đường số 5, Xã Bình Hưng, Huyện Bình Chánh, TP. Hồ Chí Minh');
  assert.equal(formatted.legacyHint, null);
});

test('tìm kiếm không dấu', () => {
  assert.equal(toSearchKey('Phường Bến Nghé'), 'phuong ben nghe');
  assert.equal(toSearchKey('Hoà Bình'), toSearchKey('Hòa Bình'));
  assert.equal(toSearchKey('Đà Nẵng'), 'da nang');
  assert.deepEqual(
    filterUnits(WARDS, 'binh hung').map((w) => w.code),
    ['27595']
  );
  assert.equal(filterUnits(WARDS, '').length, WARDS.length);
});
