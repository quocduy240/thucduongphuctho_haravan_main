// src/utils/address/shippingAddress.ts
/**
 * Nghiệp vụ địa chỉ giao hàng — thuần TypeScript, không phụ thuộc runtime
 * (dùng chung cho worker.ts, server.ts và giao diện).
 *
 * Nguyên tắc:
 *  - Địa chỉ MỚI (Tỉnh + Phường/Xã 2 cấp) là bắt buộc và là căn cứ tính phí, giao hàng.
 *  - Địa chỉ CŨ là ghi chú tùy chọn, chỉ để in cho shipper đối chiếu.
 *  - Tên tỉnh/phường luôn lấy từ danh mục phía server, không tin tên client gửi lên.
 */
import type {
  AddressDirectory,
  AddressResult,
  AdminUnit,
  LegacyAddressNote,
  ShippingAddressInput,
  ShippingAddressV2,
  StoredShippingAddress,
} from './addressTypes';

export const LEGACY_NOTE_MAX_LENGTH = 300;
export const STREET_MIN_LENGTH = 3;
export const STREET_MAX_LENGTH = 250;

const CONTROL_CHARS = /[\u0000-\u001F\u007F]+/g;

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function cleanCode(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const code = String(value).trim();
  return /^\d{2,5}$/.test(code) ? code : undefined;
}

/**
 * Ghép câu địa chỉ cũ cho shipper.
 * - Có chọn từ danh sách: "Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh".
 * - Có ghi tay: dùng nguyên văn khách ghi.
 * - Có cả hai: "<từ danh sách> — khách ghi: <nguyên văn>".
 */
export function buildLegacyAddressText(parts: {
  ward?: AdminUnit | null;
  district?: AdminUnit | null;
  province?: AdminUnit | null;
  freeText?: string;
}): string {
  const picked = [parts.ward?.name, parts.district?.name, parts.province?.name]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(', ');
  const free = cleanText(parts.freeText, LEGACY_NOTE_MAX_LENGTH);
  if (picked && free && !free.toLowerCase().includes(picked.toLowerCase())) {
    return `${picked} — khách ghi: ${free}`.slice(0, LEGACY_NOTE_MAX_LENGTH);
  }
  return (free || picked).slice(0, LEGACY_NOTE_MAX_LENGTH);
}

function normalizeLegacyNote(raw: ShippingAddressInput['legacy_address']): LegacyAddressNote | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const text = cleanText(raw.text, LEGACY_NOTE_MAX_LENGTH);
  if (!text) return undefined;
  const note: LegacyAddressNote = { text };
  const provinceCode = cleanCode(raw.province_code);
  const districtCode = cleanCode(raw.district_code);
  const wardCode = cleanCode(raw.ward_code);
  if (provinceCode) note.province_code = provinceCode;
  if (districtCode) note.district_code = districtCode;
  if (wardCode) note.ward_code = wardCode;
  return note;
}

/**
 * Kiểm tra và chuẩn hóa địa chỉ giao hàng gửi lên khi tạo đơn.
 * Trả về lỗi tiếng Việt để hiển thị thẳng cho khách.
 */
export function normalizeShippingAddressInput(
  raw: ShippingAddressInput | null | undefined,
  directory: AddressDirectory,
  fallback: { recipientName: string; phone: string }
): AddressResult<ShippingAddressV2> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Vui lòng nhập địa chỉ giao hàng.' };
  }

  const provinceCode = cleanCode(raw.province_code);
  const province = provinceCode ? directory.getProvince(provinceCode) : undefined;
  if (!province) {
    return { ok: false, error: 'Vui lòng chọn Tỉnh/Thành phố (theo danh mục 34 tỉnh/thành mới).' };
  }

  const wardCode = cleanCode(raw.ward_code);
  const ward = wardCode ? directory.getWard(wardCode) : undefined;
  if (!ward) {
    return { ok: false, error: 'Vui lòng chọn Phường/Xã theo địa chỉ mới.' };
  }
  if (ward.provinceCode !== province.code) {
    return {
      ok: false,
      error: `${ward.name} không thuộc ${province.name}. Vui lòng chọn lại Phường/Xã.`,
    };
  }

  const street = cleanText(raw.street_address, STREET_MAX_LENGTH);
  if (street.length < STREET_MIN_LENGTH) {
    return { ok: false, error: 'Vui lòng nhập số nhà, tên đường, ấp/khu phố.' };
  }

  const value: ShippingAddressV2 = {
    address_version: 2,
    recipient_name: cleanText(raw.recipient_name, 120) || fallback.recipientName,
    phone: cleanText(raw.phone, 20) || fallback.phone,
    province_code: province.code,
    province_name: province.name,
    ward_code: ward.code,
    ward_name: ward.name,
    street_address: street,
  };

  const legacy = normalizeLegacyNote(raw.legacy_address);
  if (legacy) value.legacy_address = legacy;

  return { ok: true, value };
}

export interface FormattedShippingAddress {
  /** Địa chỉ dùng để giao: số nhà + phường/xã + tỉnh (đơn cũ có thêm quận/huyện). */
  primary: string;
  /** Câu in cho shipper, null nếu khách không ghi địa chỉ cũ. */
  legacyHint: string | null;
}

/** Hiển thị địa chỉ cho trang tra cứu đơn, danh sách đơn và phiếu giao A5. */
export function formatShippingAddress(
  addr: StoredShippingAddress | null | undefined
): FormattedShippingAddress {
  if (!addr) return { primary: '', legacyHint: null };
  const parts =
    addr.address_version === 2
      ? [addr.street_address, addr.ward_name, addr.province_name]
      : [addr.street_address, addr.ward_name, addr.district_name, addr.province_name];
  const primary = parts.filter((s) => typeof s === 'string' && s.trim()).join(', ');
  const legacyText = addr.legacy_address?.text?.trim();
  return {
    primary,
    legacyHint: legacyText ? `Địa chỉ cũ (khách quen dùng): ${legacyText}` : null,
  };
}

/** Một dòng đầy đủ để gửi kèm sang đơn vị vận chuyển/KiotViet trong trường ghi chú. */
export function formatShippingAddressForCarrier(addr: StoredShippingAddress | null | undefined): string {
  const { primary, legacyHint } = formatShippingAddress(addr);
  return legacyHint ? `${primary} (${legacyHint})` : primary;
}

const VN_ACCENTS = /[̀-ͯ]/g;

/** Chuẩn hóa để tìm kiếm không dấu: "Bến Nghé" ~ "ben nghe", "Hoà" ~ "Hòa". */
export function toSearchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(VN_ACCENTS, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lọc danh sách đơn vị hành chính theo từ khóa không dấu. */
export function filterUnits<T extends AdminUnit>(units: T[], query: string): T[] {
  const key = toSearchKey(query);
  if (!key) return units;
  return units.filter((u) => toSearchKey(u.name).includes(key));
}
