import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  getAnalyticsConsent,
  setAnalyticsConsent,
  type ConsentChoice,
} from '../utils/analytics';

interface ConsentBannerProps {
  currentPath?: string;
  onConsentChange: (choice: ConsentChoice) => void;
  onOpenPrivacyPolicy: () => void;
}

export const ConsentBanner: React.FC<ConsentBannerProps> = ({
  currentPath = '/',
  onConsentChange,
  onOpenPrivacyPolicy,
}) => {
  const [choice, setChoice] = useState<ConsentChoice | null>(() => getAnalyticsConsent());

  if (choice !== null) return null;

  const handleSelect = (next: ConsentChoice) => {
    setAnalyticsConsent(next);
    setChoice(next);
    onConsentChange(next);
  };

  const isStickyActionRoute =
    currentPath.startsWith('/products/') || currentPath === '/checkout';
  const mobileBottomClass = isStickyActionRoute ? 'bottom-[72px]' : 'bottom-[64px]';

  return (
    <aside
      aria-label="Thông báo cookie đo lường"
      className={`fixed ${mobileBottomClass} md:bottom-4 left-0 right-0 md:left-4 md:right-auto md:max-w-[460px] z-40 bg-white border-t md:border border-[#1E4D3B]/30 shadow-xl px-3 py-2 md:p-4 max-h-[64px] md:max-h-none text-[#22252A]`}
    >
      {/* Mobile compact horizontal bar (<= 2 lines, max 64px height) */}
      <div className="flex md:hidden items-center justify-between gap-2.5 h-full">
        <p className="text-[13px] leading-snug text-[#374151] line-clamp-2 flex-1 min-w-0">
          Phúc Thọ dùng cookie để đo lường.{' '}
          <button
            type="button"
            onClick={onOpenPrivacyPolicy}
            className="underline font-semibold text-[#1E4D3B] hover:text-[#C85A32] cursor-pointer"
          >
            Chính sách
          </button>
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('granted')}
            className="h-9 px-3 bg-[#1E4D3B] hover:bg-[#163A2C] text-white text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Đồng ý
          </button>
          <button
            type="button"
            onClick={() => handleSelect('denied')}
            className="h-9 px-3 bg-[#FAF8F4] hover:bg-[#EFECE4] border border-[#D1D5DB] text-[#374151] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Từ chối
          </button>
        </div>
      </div>

      {/* Desktop bottom-left card */}
      <div className="hidden md:flex items-start gap-2.5">
        <ShieldCheck className="w-5 h-5 text-[#1E4D3B] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-2.5 flex-1">
          <p className="text-[13px] leading-relaxed text-[#374151]">
            Thực Dưỡng Phúc Thọ dùng cookie đo lường ẩn danh để cải thiện tốc độ và gợi ý sản phẩm
            phù hợp hơn.{' '}
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="underline font-semibold text-[#1E4D3B] hover:text-[#C85A32] cursor-pointer"
            >
              Chính sách bảo mật
            </button>
            .
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelect('granted')}
              className="min-h-[44px] px-4 py-2 bg-[#1E4D3B] hover:bg-[#163A2C] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Đồng ý
            </button>
            <button
              type="button"
              onClick={() => handleSelect('denied')}
              className="min-h-[44px] px-4 py-2 bg-[#FAF8F4] hover:bg-[#EFECE4] border border-[#D1D5DB] text-[#374151] text-xs font-semibold transition-colors cursor-pointer"
            >
              Từ chối
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
