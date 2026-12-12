// src/utils/address/vnCurrentDirectory.ts
/**
 * Adapter: danh mục hành chính hiện hành (34 tỉnh/thành, 2 cấp, từ 01/07/2025)
 * lấy từ gói `vn-local-divisions` (MIT, dữ liệu GSO, không phụ thuộc runtime nào).
 * Dùng được trong Cloudflare Worker, Node và trình duyệt.
 */
import { getProvinceByCode, getProvinces, getWardByCode, getWardsByProvinceCode } from 'vn-local-divisions/current';
import type { AddressDirectory, AdminUnit, CurrentWard } from './addressTypes';

let provinceCache: AdminUnit[] | null = null;

export const vnCurrentDirectory: AddressDirectory = {
  getProvinces(): AdminUnit[] {
    if (provinceCache) return provinceCache;
    const provinces: AdminUnit[] = getProvinces()
      .map((p) => ({ code: p.code, name: p.name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    provinceCache = provinces;
    return provinces;
  },
  getProvince(code: string): AdminUnit | undefined {
    const p = getProvinceByCode(code);
    return p ? { code: p.code, name: p.name } : undefined;
  },
  getWardsByProvince(provinceCode: string): CurrentWard[] {
    return getWardsByProvinceCode(provinceCode)
      .map((w) => ({ code: w.code, name: w.name, provinceCode: w.provinceCode }))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
  },
  getWard(code: string): CurrentWard | undefined {
    const w = getWardByCode(code);
    return w ? { code: w.code, name: w.name, provinceCode: w.provinceCode } : undefined;
  },
};
