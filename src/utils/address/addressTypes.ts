// src/utils/address/addressTypes.ts
/**
 * Kiểu dữ liệu địa chỉ giao hàng theo mô hình hành chính 2 cấp (Tỉnh → Phường/Xã)
 * áp dụng từ 01/07/2025, kèm ghi chú "địa chỉ cũ" (3 cấp) để shipper vẫn hiểu
 * khi khách quen dùng địa chỉ trước sáp nhập.
 *
 * File này không import dữ liệu hành chính: các lớp nghiệp vụ chỉ phụ thuộc vào
 * các interface dưới đây, còn dữ liệu thật được cắm vào qua adapter.
 */

export interface AdminUnit {
  code: string;
  name: string;
}

export interface CurrentWard extends AdminUnit {
  provinceCode: string;
}

/** Danh mục hành chính hiện hành (34 tỉnh/thành, 3.321 phường/xã/đặc khu). */
export interface AddressDirectory {
  getProvinces(): AdminUnit[];
  getProvince(code: string): AdminUnit | undefined;
  getWardsByProvince(provinceCode: string): CurrentWard[];
  getWard(code: string): CurrentWard | undefined;
}

export type LegacyConversionStatus =
  | 'exact' // phường/xã cũ nằm trọn trong 1 phường/xã mới
  | 'divided' // phường/xã cũ bị chia cho nhiều phường/xã mới
  | 'district_only' // chỉ biết quận/huyện cũ
  | 'province_only' // chỉ biết tỉnh cũ
  | 'not_found';

export interface LegacyConversion {
  status: LegacyConversionStatus;
  province: AdminUnit | null;
  /** Gợi ý mặc định (phần chứa phần lớn diện tích phường/xã cũ). */
  suggested: CurrentWard | null;
  /** Mọi phường/xã mới có thể khớp; rỗng khi không xác định được. */
  candidates: CurrentWard[];
}

/** Danh mục hành chính cũ (63 tỉnh, 3 cấp) + bảng quy đổi cũ → mới. */
export interface LegacyAddressDirectory {
  getProvinces(): AdminUnit[];
  getDistricts(provinceCode: string): AdminUnit[];
  getWards(districtCode: string): AdminUnit[];
  convert(input: { provinceCode?: string; districtCode?: string; wardCode?: string }): LegacyConversion;
}

/** Ghi chú địa chỉ cũ lưu kèm đơn để in cho shipper. Không dùng để tính phí hay định tuyến. */
export interface LegacyAddressNote {
  /** Câu hiển thị cho shipper, ví dụ "Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh". */
  text: string;
  province_code?: string;
  district_code?: string;
  ward_code?: string;
}

/** Địa chỉ giao hàng chuẩn (phiên bản 2) lưu trong orders.shipping_address_json. */
export interface ShippingAddressV2 {
  address_version: 2;
  recipient_name: string;
  phone: string;
  province_code: string;
  province_name: string;
  ward_code: string;
  ward_name: string;
  street_address: string;
  legacy_address?: LegacyAddressNote;
}

/** Hình dạng thô gửi lên từ trình duyệt (chưa tin cậy). */
export interface ShippingAddressInput {
  recipient_name?: unknown;
  phone?: unknown;
  province_code?: unknown;
  ward_code?: unknown;
  street_address?: unknown;
  legacy_address?: {
    text?: unknown;
    province_code?: unknown;
    district_code?: unknown;
    ward_code?: unknown;
  } | null;
}

/** Địa chỉ đã lưu ở đơn cũ (trước nâng cấp) vẫn có cấp quận/huyện. */
export interface StoredShippingAddress {
  address_version?: number;
  recipient_name?: string;
  phone?: string;
  province_name?: string;
  district_name?: string;
  ward_name?: string;
  street_address?: string;
  legacy_address?: LegacyAddressNote;
}

export type AddressResult<T> = { ok: true; value: T } | { ok: false; error: string };
