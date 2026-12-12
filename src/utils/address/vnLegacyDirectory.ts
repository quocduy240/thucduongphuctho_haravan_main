// src/utils/address/vnLegacyDirectory.ts
/**
 * Adapter: danh mục hành chính CŨ (63 tỉnh, 3 cấp, trước 01/07/2025) và bảng quy đổi
 * cũ → mới từ gói `vn-local-divisions`.
 *
 * Gói dữ liệu này khá lớn (~440 KB chưa nén), nên giao diện chỉ tải bằng
 * `import()` khi khách bấm "Tôi quen dùng địa chỉ cũ".
 */
import { toCurrent } from 'vn-local-divisions/convert';
import { getDistrictsByProvinceCode, getProvinces, getWardsByDistrictCode } from 'vn-local-divisions/legacy';
import type { AdminUnit, CurrentWard, LegacyAddressDirectory, LegacyConversion } from './addressTypes';

const byName = (a: AdminUnit, b: AdminUnit) => a.name.localeCompare(b.name, 'vi', { numeric: true });

export const vnLegacyDirectory: LegacyAddressDirectory = {
  getProvinces(): AdminUnit[] {
    return getProvinces().map((p) => ({ code: p.code, name: p.name })).sort(byName);
  },
  getDistricts(provinceCode: string): AdminUnit[] {
    return getDistrictsByProvinceCode(provinceCode)
      .filter((d) => !d.retired)
      .map((d) => ({ code: d.code, name: d.name }))
      .sort(byName);
  },
  getWards(districtCode: string): AdminUnit[] {
    return getWardsByDistrictCode(districtCode)
      .filter((w) => !w.retired)
      .map((w) => ({ code: w.code, name: w.name }))
      .sort(byName);
  },
  convert(input): LegacyConversion {
    const r = toCurrent({
      provinceCode: input.provinceCode || null,
      districtCode: input.districtCode || null,
      wardCode: input.wardCode || null,
    });
    const toWard = (w: { code: string; name: string; provinceCode: string }): CurrentWard => ({
      code: w.code,
      name: w.name,
      provinceCode: w.provinceCode,
    });
    const candidates = r.candidates.map(toWard);
    const suggested = r.ward ? toWard(r.ward) : null;
    if (suggested && !candidates.some((c) => c.code === suggested.code)) {
      candidates.unshift(suggested);
    }
    return {
      status: r.status,
      province: r.province ? { code: r.province.code, name: r.province.name } : null,
      suggested,
      candidates,
    };
  },
};
