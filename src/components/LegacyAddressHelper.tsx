// src/components/LegacyAddressHelper.tsx
/**
 * "Tôi quen dùng địa chỉ cũ" — dành cho khách (và shipper) vẫn nhớ địa chỉ trước
 * 01/07/2025 (còn cấp Quận/Huyện).
 *
 *  1. Khách chọn Tỉnh → Quận/Huyện → Phường/Xã CŨ, hoặc tự ghi theo cách mình nhớ.
 *  2. Hệ thống gợi ý Phường/Xã MỚI tương ứng (bảng quy đổi chính thức) và cho áp dụng 1 chạm.
 *  3. Địa chỉ cũ được lưu kèm đơn như ghi chú, in trên phiếu giao để shipper đối chiếu.
 *
 * Dữ liệu cũ (~440 KB) chỉ được tải khi khách mở phần này.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, History, MapPin } from 'lucide-react';
import type {
  AdminUnit,
  CurrentWard,
  LegacyAddressDirectory,
  LegacyAddressNote,
  LegacyConversion,
} from '../utils/address/addressTypes';
import { buildLegacyAddressText } from '../utils/address/shippingAddress';

interface LegacyAddressHelperProps {
  /** Phường/xã MỚI khách đang chọn ở form chính ('' nếu chưa chọn). */
  currentWardCode: string;
  /** Áp dụng gợi ý vào form địa chỉ mới. */
  onApplyNewAddress: (provinceCode: string, wardCode: string) => void;
  /** Ghi chú địa chỉ cũ để gửi kèm đơn (null = không có). */
  onNoteChange: (note: LegacyAddressNote | null) => void;
}

const MAX_CANDIDATES_SHOWN = 24;

const selectClass =
  'w-full h-10 px-2.5 text-xs font-medium border border-[var(--border-subtle)] bg-white focus:outline-none focus:border-[var(--color-primary)] disabled:bg-[#F7F5F0]';

export const LegacyAddressHelper: React.FC<LegacyAddressHelperProps> = ({
  currentWardCode,
  onApplyNewAddress,
  onNoteChange,
}) => {
  const [open, setOpen] = useState(false);
  const [directory, setDirectory] = useState<LegacyAddressDirectory | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [freeText, setFreeText] = useState('');

  useEffect(() => {
    if (!open || directory) return;
    let alive = true;
    import('../utils/address/vnLegacyDirectory')
      .then((m) => {
        if (alive) setDirectory(m.vnLegacyDirectory);
      })
      .catch(() => {
        if (alive) setLoadError('Không tải được danh mục địa chỉ cũ. Bạn vẫn có thể tự ghi địa chỉ cũ bên dưới.');
      });
    return () => {
      alive = false;
    };
  }, [open, directory]);

  const provinces = useMemo<AdminUnit[]>(() => directory?.getProvinces() ?? [], [directory]);
  const districts = useMemo<AdminUnit[]>(
    () => (directory && provinceCode ? directory.getDistricts(provinceCode) : []),
    [directory, provinceCode]
  );
  const wards = useMemo<AdminUnit[]>(
    () => (directory && districtCode ? directory.getWards(districtCode) : []),
    [directory, districtCode]
  );

  const province = provinces.find((p) => p.code === provinceCode) ?? null;
  const district = districts.find((d) => d.code === districtCode) ?? null;
  const ward = wards.find((w) => w.code === wardCode) ?? null;

  const conversion = useMemo<LegacyConversion | null>(() => {
    if (!directory || !provinceCode) return null;
    return directory.convert({ provinceCode, districtCode, wardCode });
  }, [directory, provinceCode, districtCode, wardCode]);

  // Đồng bộ ghi chú địa chỉ cũ lên form cha mỗi khi khách chọn/ghi.
  useEffect(() => {
    const text = buildLegacyAddressText({ ward, district, province, freeText });
    if (!text) {
      onNoteChange(null);
      return;
    }
    onNoteChange({
      text,
      ...(province ? { province_code: province.code } : {}),
      ...(district ? { district_code: district.code } : {}),
      ...(ward ? { ward_code: ward.code } : {}),
    });
    // onNoteChange do cha truyền vào, chỉ chạy lại khi lựa chọn thay đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ward?.code, district?.code, province?.code, freeText]);

  // Khách chưa chọn phường/xã mới → tự điền gợi ý chắc chắn (khớp trọn hoặc phần lớn).
  useEffect(() => {
    if (!conversion?.suggested || currentWardCode) return;
    if (conversion.status === 'exact' || conversion.status === 'divided') {
      onApplyNewAddress(conversion.suggested.provinceCode, conversion.suggested.code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversion?.suggested?.code, conversion?.status]);

  const applyWard = (w: CurrentWard) => onApplyNewAddress(w.provinceCode, w.code);

  return (
    <div className="border border-dashed border-[#D8D2C4] bg-[#FBFAF6]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="legacy-address-panel"
        className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left"
      >
        <span className="flex items-start gap-2">
          <History className="w-4 h-4 mt-0.5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
          <span>
            <span className="block text-xs font-semibold text-[#22252A]">
              Bạn quen dùng địa chỉ cũ (trước 01/07/2025)?
            </span>
            <span className="block text-[11px] text-[#6B6457]">
              Chọn địa chỉ cũ để được gợi ý phường/xã mới. Địa chỉ cũ sẽ in kèm cho shipper dễ tìm.
            </span>
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#6B6457] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div id="legacy-address-panel" className="px-3.5 pb-4 space-y-3">
          {loadError && <p className="text-[11px] text-[#9A3412]">{loadError}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="legacy-province" className="block text-[11px] font-semibold text-[#22252A] mb-1">
                Tỉnh/Thành cũ
              </label>
              <select
                id="legacy-province"
                value={provinceCode}
                disabled={!directory}
                onChange={(e) => {
                  setProvinceCode(e.target.value);
                  setDistrictCode('');
                  setWardCode('');
                }}
                className={selectClass}
              >
                <option value="">{directory ? '— Chọn tỉnh cũ —' : 'Đang tải…'}</option>
                {provinces.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="legacy-district" className="block text-[11px] font-semibold text-[#22252A] mb-1">
                Quận/Huyện cũ
              </label>
              <select
                id="legacy-district"
                value={districtCode}
                disabled={!provinceCode}
                onChange={(e) => {
                  setDistrictCode(e.target.value);
                  setWardCode('');
                }}
                className={selectClass}
              >
                <option value="">— Chọn quận/huyện —</option>
                {districts.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="legacy-ward" className="block text-[11px] font-semibold text-[#22252A] mb-1">
                Phường/Xã cũ
              </label>
              <select
                id="legacy-ward"
                value={wardCode}
                disabled={!districtCode}
                onChange={(e) => setWardCode(e.target.value)}
                className={selectClass}
              >
                <option value="">— Chọn phường/xã —</option>
                {wards.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {conversion && <ConversionSuggestion conversion={conversion} currentWardCode={currentWardCode} onApply={applyWard} />}

          <div>
            <label htmlFor="legacy-free-text" className="block text-[11px] font-semibold text-[#22252A] mb-1">
              Hoặc ghi địa chỉ cũ theo cách bạn nhớ (tùy chọn)
            </label>
            <input
              id="legacy-free-text"
              type="text"
              maxLength={300}
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Ví dụ: Phường Bến Nghé, Quận 1 — gần chợ Bến Thành"
              className="w-full h-10 px-3 text-sm border border-[var(--border-subtle)] bg-white focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <p className="text-[11px] text-[#6B6457] leading-relaxed">
            Đơn hàng vẫn giao theo <strong>địa chỉ mới</strong> ở trên. Địa chỉ cũ chỉ in kèm trên phiếu giao để
            shipper đối chiếu khi cần.
          </p>
        </div>
      )}
    </div>
  );
};

const ConversionSuggestion: React.FC<{
  conversion: LegacyConversion;
  currentWardCode: string;
  onApply: (ward: CurrentWard) => void;
}> = ({ conversion, currentWardCode, onApply }) => {
  const { status, suggested, candidates, province } = conversion;

  if (status === 'not_found') {
    return (
      <p className="text-[11px] text-[#9A3412]">
        Chưa tìm thấy địa chỉ mới tương ứng. Bạn hãy chọn phường/xã mới ở trên và ghi địa chỉ cũ bên dưới.
      </p>
    );
  }

  if (status === 'province_only') {
    return (
      <p className="text-[11px] text-[#22252A]">
        Tỉnh cũ này nay thuộc <strong>{province?.name}</strong>. Chọn thêm quận/huyện và phường/xã cũ để được gợi ý
        chính xác.
      </p>
    );
  }

  const shown = candidates.slice(0, MAX_CANDIDATES_SHOWN);
  const heading =
    status === 'exact'
      ? 'Địa chỉ cũ này nay thuộc:'
      : status === 'divided'
        ? `Phường/xã cũ này đã được chia cho ${candidates.length} phường/xã mới. Gợi ý (phần lớn diện tích):`
        : 'Quận/huyện cũ này nay gồm các phường/xã mới sau. Chọn thêm phường/xã cũ để được gợi ý chính xác, hoặc chọn trực tiếp:';

  return (
    <div className="bg-white border border-[var(--border-subtle)] p-3 space-y-2" aria-live="polite">
      <p className="text-[11px] text-[#22252A]">{heading}</p>
      {suggested && status !== 'district_only' && (
        <WardChoice ward={suggested} provinceName={province?.name} active={currentWardCode === suggested.code} primary onApply={onApply} />
      )}
      {(status === 'divided' || status === 'district_only') && (
        <div className="flex flex-wrap gap-1.5">
          {shown
            .filter((w) => status === 'district_only' || w.code !== suggested?.code)
            .map((w) => (
              <WardChoice key={w.code} ward={w} active={currentWardCode === w.code} onApply={onApply} />
            ))}
          {candidates.length > shown.length && (
            <span className="text-[11px] text-[#6B6457] self-center">
              … và {candidates.length - shown.length} phường/xã khác (dùng ô tìm phường/xã mới ở trên)
            </span>
          )}
        </div>
      )}
      {status === 'divided' && (
        <p className="text-[11px] text-[#6B6457]">
          Không chắc phần nào? Cứ giữ gợi ý — shipper sẽ đối chiếu thêm địa chỉ cũ bạn đã chọn.
        </p>
      )}
    </div>
  );
};

const WardChoice: React.FC<{
  ward: CurrentWard;
  provinceName?: string;
  active: boolean;
  primary?: boolean;
  onApply: (ward: CurrentWard) => void;
}> = ({ ward, provinceName, active, primary, onApply }) => (
  <button
    type="button"
    onClick={() => onApply(ward)}
    aria-pressed={active}
    className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs transition-colors ${
      active
        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
        : 'border-[var(--border-subtle)] bg-white text-[#22252A] hover:border-[var(--color-primary)]'
    } ${primary ? 'font-semibold' : ''}`}
  >
    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
    {ward.name}
    {provinceName ? `, ${provinceName}` : ''}
    <span className={`ml-1 text-[10px] ${active ? 'text-white/80' : 'text-[var(--color-primary)]'}`}>
      {active ? 'Đang dùng' : 'Dùng địa chỉ này'}
    </span>
  </button>
);
