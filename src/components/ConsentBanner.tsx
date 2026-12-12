import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  getAnalyticsConsent,
  setAnalyticsConsent,
  type ConsentChoice,
} from '../utils/analytics';

interface ConsentBannerProps {
  onConsentChange: (choice: ConsentChoice) => void;
  onOpenPrivacyPolicy: () => void;
}

export const ConsentBanner: React.FC<ConsentBannerProps> = ({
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

  return (
    <aside
      aria-label="Thông báo cookie đo lường"
      className="fixed bottom-[68px] sm:bottom-4 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-[460px] z-40 bg-white border border-[#1E4D3B]/30 shadow-xl p-3.5 sm:p-4 text-[#22252A]"
    >
      <div className="flex items-start gap-2.5">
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
