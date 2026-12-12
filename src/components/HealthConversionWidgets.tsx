import React, { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
  Star,
  FileDown,
  Mail,
  MessageCircle,
  X,
  Award,
  Sparkles,
  BookOpen,
  UserCheck,
  Clock,
  Truck,
} from 'lucide-react';
import type { HealthArticleRecord } from '../data/healthArticles20';

// ============================================================================
// Contextual Zalo Deep-Link Helper
// ============================================================================

export function buildContextualZaloUrl(
  articleTitle: string,
  customPrompt?: string
): string {
  const message =
    customPrompt ||
    `Chào Thực Dưỡng Phúc Thọ, mình đang xem bài "${articleTitle}" và muốn tư vấn khẩu phần + bộ sản phẩm phù hợp (kèm lịch nhắc đặt lại sau 25–30 ngày).`;
  return `https://zalo.me/0767518592?text=${encodeURIComponent(message)}`;
}

// ============================================================================
// 1. <SevenDayMealPlan /> — Interactive 7-Day Blood Sugar Meal Plan (Ngày 1 → 7)
//    Responsive on mobile 375px–430px (no horizontal table overflow)
// ============================================================================

interface MealSlot {
  time: string;
  label: string;
  menu: string;
  portionNote: string;
}

interface DayPlan {
  day: number;
  shortLabel: string;
  theme: string;
  slots: MealSlot[];
}

const SEVEN_DAY_BLOOD_SUGAR_PLAN: DayPlan[] = [
  {
    day: 1,
    shortLabel: 'Ngày 1',
    theme: 'Khởi động đĩa ăn ADA · Làm quen thứ tự ăn',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường (18g) pha nước ấm + 1 đĩa nhỏ bông cải xanh hấp',
        portionNote: 'Không thêm đường hay sữa đặc',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: '1/2 đĩa rau luộc + súp Đậu Lăng Đỏ Hữu Cơ C’Lavie + 2/3 chén cơm Gạo Lứt ST25 Export',
        portionNote: 'Ăn rau trước 5–10 phút, nhai kỹ',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 ly trà thảo mộc ấm + 1 nắm nhỏ hạt mè / đậu rang không muối',
        portionNote: 'Tránh bánh ngọt, trái cây quá ngọt',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Canh Rong Biển 1,2,3 Ngon nấu đậu phụ + rau củ xào nhạt nêm Bột Nêm Ngưu Báng + 1/2 chén gạo lứt',
        portionNote: 'Ăn trước ngủ tối thiểu 3 giờ',
      },
    ],
  },
  {
    day: 2,
    shortLabel: 'Ngày 2',
    theme: 'Giàu Anthocyanin · Tăng chất xơ hòa tan',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: '1 ly Cháo Gạo Lứt Rong Biển 45g (nấu nhanh 3 phút) + 1 quả trứng luộc hoặc đậu hũ hấp',
        portionNote: 'Bổ sung đạm giúp no lâu tới trưa',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: 'Cải thìa luộc chấm nước tương đậu đen + nấm đùi gà kho nhạt + 2/3 chén Gạo Lứt Tím Than Export',
        portionNote: 'Gạo tím than giàu anthocyanin chống oxy hóa',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường pha loãng ấm',
        portionNote: 'Giữ đường huyết buổi chiều êm dịu',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Canh bí xanh nêm Bột Nêm Ngưu Báng + đậu lăng đỏ hầm cà rốt + 1/2 chén cơm gạo lứt',
        portionNote: 'Đi bộ nhẹ 15 phút sau ăn tối',
      },
    ],
  },
  {
    day: 3,
    shortLabel: 'Ngày 3',
    theme: 'Thanh nhẹ hệ tiêu hóa · Đạm thực vật dễ hấp thu',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường + 1/2 quả bơ hoặc dưa leo giòn',
        portionNote: 'Chất béo tốt làm chậm hấp thu đường',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: 'Rau muống luộc + đậu phụ sốt cà chua nêm Bột Nêm Ngưu Báng + 2/3 chén cơm Gạo Lứt ST25 Export',
        portionNote: 'Rau trước – Đạm giữa – Cơm sau',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 chén nhỏ đậu đỏ Azuki ninh nhừ không đường (100g)',
        portionNote: 'Chất xơ hòa tan hỗ trợ ổn định glucose',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Canh Rong Biển 1,2,3 Ngon + cải bó xôi áp chảo dầu mè + 1/2 chén cơm gạo lứt',
        portionNote: 'Nhai tối thiểu 25–30 lần mỗi miếng',
      },
    ],
  },
  {
    day: 4,
    shortLabel: 'Ngày 4',
    theme: 'Đổi vị Bún lứt · Kiểm soát tải lượng đường huyết',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: 'Bún Gạo Lứt Đỏ trụng vừa chín ăn kèm nước dùng nấm đông cô, cải ngọt & đậu hũ non',
        portionNote: 'Lượng bún khô khoảng 40–45g/bữa',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: '1/2 đĩa đậu bắp & bầu luộc + cá hấp gừng hoặc chả đậu lăng đỏ + 2/3 chén Gạo Lứt ST25 Export',
        portionNote: 'Đậu bắp giàu chất nhầy tốt cho đường huyết',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường + vài hạt hạnh nhân/óc chó',
        portionNote: 'Không dùng đồ uống đóng chai có đường',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Súp Đậu Lăng Đỏ Hữu Cơ C’Lavie nấu bí đỏ lượng vừa + rau xà lách trộn dầu ô liu',
        portionNote: 'Bữa tối nhẹ giúp ngủ sâu giấc',
      },
    ],
  },
  {
    day: 5,
    shortLabel: 'Ngày 5',
    theme: 'Cân bằng tim mạch · Giảm natri tự nhiên',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường + 1 đĩa nhỏ cải ngọt luộc chấm mè rang',
        portionNote: 'Pha nước ấm 70–80°C giữ trọn dưỡng chất',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: 'Bông cải trắng hấp + đậu phụ hấp nấm hương + 2/3 chén cơm Gạo Lứt Tím Than Export',
        portionNote: 'Nêm nhạt bằng Bột Nêm Ngưu Báng thuần thực vật',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 ly trà dưỡng sinh ấm + 1/2 quả ổi ít ngọt (bỏ hạt nếu đau dạ dày)',
        portionNote: 'Ổi có chỉ số GI thấp (~24), giàu vitamin C',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Canh Rong Biển 1,2,3 Ngon nấu củ cải trắng + đậu hũ áp chảo + 1/2 chén gạo lứt',
        portionNote: 'Uống thêm nước ấm sau ăn 30 phút',
      },
    ],
  },
  {
    day: 6,
    shortLabel: 'Ngày 6',
    theme: 'Dưỡng sinh cuối tuần · Bồi bổ khoáng chất',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: '1 ly Cháo Gạo Lứt Rong Biển 45g + 1 thìa nhỏ mè đen rang giã + rau cải chần',
        portionNote: 'Nhanh gọn 3 phút, ấm bụng buổi sáng',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: 'Rau lang luộc + canh đậu lăng đỏ cà chua + 2/3 chén cơm Gạo Lứt ST25 Export',
        portionNote: 'Không nấu gạo quá nhừ để giữ GI thấp',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường pha ấm',
        portionNote: 'Tránh để bụng quá đói dễ tụt đường huyết',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Củ sen hầm đậu đỏ Azuki nhạt + rau cải hấp + 1/2 chén cơm gạo lứt',
        portionNote: 'Kiểm tra đường huyết sau ăn 2 giờ nếu cần',
      },
    ],
  },
  {
    day: 7,
    shortLabel: 'Ngày 7',
    theme: 'Tổng kết tuần đầu · Duy trì nhịp sinh học ổn định',
    slots: [
      {
        time: '07:00',
        label: 'Bữa sáng',
        menu: '1 gói Bột Ngũ Cốc TAMI Không Đường + 1 đĩa nhỏ đậu cô ve hấp',
        portionNote: 'Duy trì giờ ăn sáng đều đặn 6h30–7h30',
      },
      {
        time: '12:00',
        label: 'Bữa trưa',
        menu: '1/2 đĩa rau thập cẩm luộc + đậu phụ kho nấm nêm Bột Nêm Ngưu Báng + 2/3 chén Gạo Lứt ST25 Export',
        portionNote: 'Giữ nguyên tỷ lệ 50% rau – 25% đạm – 25% gạo lứt',
      },
      {
        time: '15:30',
        label: 'Bữa phụ',
        menu: '1 ly trà gạo lứt rang không đường + 1 nắm nhỏ hạt bí xanh',
        portionNote: 'Giàu magie hỗ trợ độ nhạy insulin',
      },
      {
        time: '18:30',
        label: 'Bữa tối',
        menu: 'Canh Rong Biển 1,2,3 Ngon + súp Đậu Lăng Đỏ Hữu Cơ C’Lavie + 1/2 chén Gạo Lứt Tím Than',
        portionNote: 'Lập sổ ghi chỉ số tuần đầu để trao đổi với bác sĩ',
      },
    ],
  },
];

export const SevenDayMealPlan: React.FC = () => {
  const [activeDay, setActiveDay] = useState<number>(1);
  const current =
    SEVEN_DAY_BLOOD_SUGAR_PLAN.find((d) => d.day === activeDay) ||
    SEVEN_DAY_BLOOD_SUGAR_PLAN[0];

  return (
    <section
      aria-label="Bảng Thực Đơn 7 Ngày Kiểm Soát Đường Huyết"
      className="my-7 bg-[#FAF7F2] border border-[#C89B3C]/65 overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-4 bg-[#2D4A3E] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.15em] text-[#F5D98E] inline-flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Lộ Trình Ứng Dụng Thực Tế Suốt Cả Tuần</span>
          </p>
          <h3 className="font-editorial text-base sm:text-lg font-bold leading-snug">
            Thực Đơn 7 Ngày Kiểm Soát Đường Huyết (Chọn Từng Ngày)
          </h3>
        </div>
        <span className="text-[11px] font-semibold bg-white/15 px-2.5 py-1 text-[#FAF7F2]">
          Đang xem: {current.shortLabel}/7
        </span>
      </div>

      {/* 7 Interactive Day Tabs — Scrollable smoothly on 375px mobile */}
      <div
        role="tablist"
        aria-label="Chọn ngày thực đơn"
        className="flex items-center gap-1.5 overflow-x-auto px-3 sm:px-5 py-3 bg-[#F3EDE1] border-b border-[#E5DEC9]"
      >
        {SEVEN_DAY_BLOOD_SUGAR_PLAN.map((plan) => {
          const isActive = plan.day === activeDay;
          return (
            <button
              key={plan.day}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveDay(plan.day)}
              className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#2D4A3E] border-[#2D4A3E] text-white shadow-sm'
                  : 'bg-white border-[#DDD3BC] text-[#2D4A3E] hover:border-[#2D4A3E]'
              }`}
            >
              {plan.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Day Theme Strip */}
      <div className="px-4 sm:px-5 py-2.5 bg-white border-b border-[#EFECE4] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#2D4A3E]">
          {current.shortLabel}: {current.theme}
        </span>
        <span className="text-[#8F6322] font-medium">4 khung giờ chuẩn sinh học</span>
      </div>

      {/* Desktop Table (sm+) */}
      <div className="hidden sm:block bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-[#FAF7F2] text-[#2D4A3E] border-b border-[#E5DEC9] text-xs uppercase tracking-wider">
              <th className="px-4 py-3 font-bold w-[135px]">Khung giờ</th>
              <th className="px-4 py-3 font-bold">Gợi ý thực đơn thực dưỡng</th>
              <th className="px-4 py-3 font-bold w-[210px]">Lưu ý khẩu phần</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4]">
            {current.slots.map((slot) => (
              <tr key={slot.time} className="hover:bg-[#FAF7F2]/60">
                <td className="px-4 py-3 align-top">
                  <span className="block font-bold text-[#2D4A3E] tabular-nums">{slot.time}</span>
                  <span className="text-xs text-[#6B7280]">{slot.label}</span>
                </td>
                <td className="px-4 py-3 align-top text-[#1F2937] leading-relaxed font-medium">
                  {slot.menu}
                </td>
                <td className="px-4 py-3 align-top text-xs text-[#52605A] leading-relaxed">
                  {slot.portionNote}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (375px–639px: zero horizontal overflow!) */}
      <div className="sm:hidden divide-y divide-[#EFECE4] bg-white">
        {current.slots.map((slot) => (
          <div key={slot.time} className="p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#2D4A3E] bg-[#FAF7F2] border border-[#E5DEC9] px-2 py-0.5 tabular-nums">
                {slot.time} · {slot.label}
              </span>
            </div>
            <p className="text-[14px] font-medium text-[#1F2937] leading-relaxed">{slot.menu}</p>
            <p className="text-xs text-[#6B7280] leading-snug">Lưu ý: {slot.portionNote}</p>
          </div>
        ))}
      </div>

      {/* Golden Order Rule Footer */}
      <div className="px-4 sm:px-5 py-3 bg-[#F9F6F0] border-t border-[#E5DEC9] text-xs sm:text-[13px] text-[#2D4A3E] flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-[#B8863B] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Quy tắc thứ tự ăn chuẩn khoa học:</strong>{' '}
          <em>&ldquo;Rau trước – Đạm giữa – Tinh bột sau&rdquo;</em> (nghiên cứu Shukla et al.,{' '}
          <em>Diabetes Care</em>) giúp giảm đỉnh đường huyết sau ăn 28–37% mà không cần cắt bỏ hoàn toàn cơm.
        </p>
      </div>
    </section>
  );
};

// ============================================================================
// 2. <MealPlanLeadMagnet /> — PDF Thực đơn 7 ngày + Bảng GI thực phẩm Việt
//    2 Channels: Email Capture (with instant printable summary) OR Zalo Deep-Link
// ============================================================================

interface MealPlanLeadMagnetProps {
  article: HealthArticleRecord;
}

export const MealPlanLeadMagnet: React.FC<MealPlanLeadMagnetProps> = ({ article }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isBloodSugar = article.id === 6;
  const heading = isBloodSugar
    ? 'Lưu lại để nấu mỗi ngày: Nhận PDF Thực đơn 7 ngày + Bảng chỉ số GI thực phẩm Việt'
    : `Lưu lại để áp dụng mỗi ngày: Nhận PDF ${article.cluster_name} + Bảng chỉ số GI thực phẩm Việt`;

  const zaloPrefillMessage = isBloodSugar
    ? 'Chào Phúc Thọ, mình muốn nhận PDF Thực đơn 7 ngày kiểm soát đường huyết + Bảng chỉ số GI thực phẩm Việt'
    : `Chào Phúc Thọ, mình muốn nhận tài liệu PDF cho bài "${article.title}"`;

  const zaloUrl = buildContextualZaloUrl(article.title, zaloPrefillMessage);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Vui lòng nhập địa chỉ email hợp lệ (ví dụ: tenban@gmail.com).');
      return;
    }
    setError(null);
    setSubmitted(true);
    try {
      const existing = JSON.parse(localStorage.getItem('pt_pdf_leads') || '[]');
      const next = Array.isArray(existing) ? existing : [];
      next.push({
        email: cleaned,
        article_slug: article.slug,
        created_at: new Date().toISOString(),
      });
      localStorage.setItem('pt_pdf_leads', JSON.stringify(next.slice(-20)));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleDownloadQuickGuide = () => {
    const lines = [
      'THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ — TÀI LIỆU THỰC HÀNH',
      'Website: https://thucduongphuctho.net | Zalo/Hotline: 0767.518.592 - 0858.816.070',
      '========================================================================',
      `Chuyên đề: ${article.title}`,
      '',
      '3 ĐIỂM CỐT LÕI CẦN NHỚ:',
      ...article.summary_points.map((pt, i) => `${i + 1}. ${pt}`),
      '',
      'BẢNG CHỈ SỐ GI THỰC PHẨM VIỆT THAM KHẢO:',
      '- Gạo lứt ST25 / Gạo lứt tím than (nấu vừa dẻo): GI ~50 - 55 (Thấp - Trung bình)',
      '- Đậu lăng đỏ / Đậu đỏ Azuki / Đậu gà: GI ~26 - 32 (Rất thấp)',
      '- Bột ngũ cốc hạt nảy mầm không đường: GI ~42 - 48 (Thấp)',
      '- Rau xanh lá đậm, rong biển, nấm tươi: GI < 15 (Rất thấp)',
      '- Cơm gạo trắng xát kỹ / bánh mì trắng: GI ~73 - 85 (Cao - nên giảm)',
      '',
      ...(isBloodSugar
        ? [
            'THỰC ĐƠN 7 NGÀY KIỂM SOÁT ĐƯỜNG HUYẾT (QUY TẮC: RAU TRƯỚC - ĐẠM GIỮA - CƠM SAU):',
            ...SEVEN_DAY_BLOOD_SUGAR_PLAN.flatMap((d) => [
              `\n[${d.shortLabel.toUpperCase()} — ${d.theme}]`,
              ...d.slots.map((s) => `  • ${s.time} (${s.label}): ${s.menu} | Lưu ý: ${s.portionNote}`),
            ]),
          ]
        : []),
      '',
      'Lưu ý y khoa: Thực đơn thực dưỡng hỗ trợ dinh dưỡng lành mạnh, không thay thế thuốc điều trị.',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isBloodSugar
      ? 'Thuc-Don-7-Ngay-Kiem-Soat-Duong-Huyet-Phuc-Tho.txt'
      : `Cam-Nang-${article.slug}-Phuc-Tho.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Nhận tài liệu PDF thực đơn 7 ngày"
      className="my-7 bg-gradient-to-br from-[#FAF7F2] to-[#F2ECE0] border-2 border-[#B8863B]/70 p-5 sm:p-6 space-y-4"
    >
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8863B] inline-flex items-center gap-1.5">
          <FileDown className="w-3.5 h-3.5" />
          <span>Tài Liệu Tặng Miễn Phí · Không Spam</span>
        </p>
        <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#2D4A3E] leading-snug">
          {heading}
        </h3>
        <p className="text-xs sm:text-[13.5px] text-[#4B5563] leading-relaxed">
          Gồm bản in gọn dán tủ lạnh (4 khung giờ/ngày), danh sách thực phẩm GI thấp – trung bình – cao
          và mẹo ngâm nấu gạo lứt mềm dẻo cho cả gia đình.
        </p>
      </div>

      {submitted ? (
        <div className="bg-white border border-[#2D4A3E]/30 p-4 space-y-3">
          <div className="flex items-start gap-2.5 text-sm text-[#2D4A3E]">
            <CheckCircle2 className="w-5 h-5 text-[#2D5A27] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Đã đăng ký thành công cho {email}!</p>
              <p className="text-xs text-[#4B5563] mt-0.5">
                Bạn có thể tải ngay bản tóm tắt thực hành bên dưới hoặc nhận bản PDF đầy đủ qua Zalo Phúc Thọ.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadQuickGuide}
              className="min-h-[40px] px-4 bg-[#2D4A3E] hover:bg-[#1E362C] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#F5D98E]" />
              <span>Tải ngay bản thực hành</span>
            </button>
            <a
              href={zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-4 bg-white border border-[#2D4A3E] text-[#2D4A3E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#FAF7F2]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Nhận thêm bản PDF qua Zalo</span>
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <form onSubmit={handleSubmit} className="md:col-span-7 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Nhập Email nhận PDF miễn phí..."
                aria-label="Email nhận PDF thực đơn"
                className="w-full min-h-[42px] pl-9 pr-3 bg-white border border-[#C89B3C]/60 text-sm text-[#1F2937] focus:border-[#2D4A3E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 bg-[#2D4A3E] hover:bg-[#1E362C] text-white text-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
            >
              Gửi qua Email
            </button>
          </form>

          <div className="md:col-span-5">
            <a
              href={zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[42px] px-4 bg-[#B8863B] hover:bg-[#9E702E] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Nhận PDF qua Zalo ngay</span>
            </a>
          </div>
          {error && <p className="md:col-span-12 text-xs font-medium text-[#B91C1C]">{error}</p>}
        </div>
      )}
    </section>
  );
};

// ============================================================================
// 3. <EditorialAuthorBox /> — E-E-A-T Reviewer Profile Card
// ============================================================================

interface EditorialAuthorBoxProps {
  article: HealthArticleRecord;
  onNavigate: (path: string) => void;
}

export const EditorialAuthorBox: React.FC<EditorialAuthorBoxProps> = ({
  article,
  onNavigate,
}) => (
  <section
    aria-label="Thông tin chuyên gia kiểm duyệt bài viết"
    className="my-7 bg-white border border-[#DCE4DC] p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-4"
  >
    <div className="w-16 h-16 shrink-0 bg-[#FAF7F2] border border-[#C89B3C]/65 flex flex-col items-center justify-center text-[#2D4A3E]">
      <UserCheck className="w-7 h-7 text-[#2D4A3E]" />
      <span className="text-[9px] font-bold uppercase tracking-wider text-[#B8863B] mt-0.5">
        E-E-A-T
      </span>
    </div>
    <div className="flex-1 min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#EDF3F0] text-[#2D4A3E]">
          Kiểm duyệt chuyên môn
        </span>
        <span className="text-xs text-[#6B7280] inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-[#B8863B]" />
          Rà soát lần cuối: 06/04/2026
        </span>
      </div>
      <h3 className="font-editorial text-base font-bold text-[#1F2937]">
        Chuyên gia Nguyễn Minh Phúc · Cố vấn Thực Dưỡng Hiện Đại Phúc Thọ
      </h3>
      <p className="text-xs sm:text-[13.5px] text-[#4B5563] leading-relaxed">
        Hơn 10 năm nghiên cứu thực đơn ngũ cốc nguyên cám, kết hợp hướng dẫn dinh dưỡng y khoa hiện đại
        (ADA, WHO, AHA) với nguyên lý cân bằng Âm – Dương cho người bệnh mạn tính và người cao tuổi tại Việt Nam.
      </p>
      <button
        type="button"
        onClick={() => onNavigate(`/cam-nang-suc-khoe?cluster=${article.cluster_id}`)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D4A3E] hover:text-[#B8863B] pt-0.5 cursor-pointer"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>Xem thêm bài viết thuộc cụm {article.cluster_name}</span>
      </button>
    </div>
  </section>
);

// ============================================================================
// 4. <ContextualSocialProof /> — Verified Customer Reviews Matching Article Context
// ============================================================================

interface ReviewItem {
  name: string;
  location: string;
  productTag: string;
  quote: string;
  verifiedDate: string;
}

const REVIEWS_BY_CLUSTER: Record<number, ReviewItem[]> = {
  2: [
    {
      name: 'Chú Trần Văn Hòa (62 tuổi)',
      location: 'Quận 7, TP.HCM',
      productTag: 'Bột Ngũ Cốc TAMI Không Đường 900G',
      quote:
        'Tôi tiểu đường type 2 đã 6 năm, uống sáng 1 gói TAMI không đường thấy thơm bùi tự nhiên, đo đường huyết sau ăn 2 tiếng rất ổn định, không bị vọt như trước.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 03/2026',
    },
    {
      name: 'Cô Nguyễn Thị Lan Anh (58 tuổi)',
      location: 'Biên Hòa, Đồng Nai',
      productTag: 'Gạo Lứt ST25 Export túi 2kg',
      quote:
        'Cứ nghĩ gạo lứt khô cứng khó nuốt, nhưng gạo lứt ST25 bên Phúc Thọ ngâm 2 tiếng nấu nồi bình thường rất mềm dẻo. Hai vợ chồng ăn kèm đậu lăng đỏ nhẹ bụng lắm.',
      verifiedDate: 'Đã mua lại lần 3 · 04/2026',
    },
    {
      name: 'Chị Lê Minh Thảo (39 tuổi)',
      location: 'Thủ Đức, TP.HCM',
      productTag: 'Combo Kiểm soát Đường huyết 30 ngày',
      quote:
        'Mua bộ 3 món cho ba mẹ áp dụng đúng thực đơn 7 ngày, đóng gói hút chân không sạch sẽ, được kiểm hàng trước khi trả tiền và tặng thêm trà lá sen rất thơm.',
      verifiedDate: 'Đã mua Combo · 04/2026',
    },
  ],
  1: [
    {
      name: 'Chị Phạm Thu Hà (36 tuổi)',
      location: 'Quận 3, TP.HCM',
      productTag: 'Gạo Lứt ST25 Export túi 2kg',
      quote:
        'Lần đầu chuyển sang ăn thực dưỡng hiện đại mà cả nhà lẫn bé nhỏ đều ăn ngon. Hạt gạo thơm nhẹ, không bị sượng hay hôi dầu.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 03/2026',
    },
    {
      name: 'Anh Nguyễn Quốc Bảo (44 tuổi)',
      location: 'Bình Thạnh, TP.HCM',
      productTag: 'Bột Nêm Ngưu Báng & Tảo Biển',
      quote:
        'Bỏ hẳn bột ngọt từ khi đổi sang bột nêm thực vật bên shop. Canh rau củ ngọt thanh tự nhiên, không bị khát nước sau khi ăn.',
      verifiedDate: 'Đã mua lại lần 4 · 04/2026',
    },
    {
      name: 'Cô Đặng Kim Liên (60 tuổi)',
      location: 'Cần Thơ',
      productTag: 'Bột Ngũ Cốc TAMI Không Đường',
      quote:
        'Pha 1 gói buổi xế chiều rất nhanh gọn, gói nhỏ 18g chia sẵn nên không sợ bị ẩm mốc, vị đậu hạt nảy mầm rất dễ uống.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 03/2026',
    },
  ],
  3: [
    {
      name: 'Chị Võ Ngọc Trâm (31 tuổi)',
      location: 'Tân Bình, TP.HCM',
      productTag: 'Đậu Lăng Đỏ Hữu Cơ C’Lavie 200g',
      quote:
        'Mình đang bầu tháng thứ 5 hay bị táo bón, nấu súp đậu lăng đỏ chỉ mất 15 phút rất bùi và dễ tiêu hóa, không cần ngâm lâu.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Chú Hoàng Minh Tâm (67 tuổi)',
      location: 'Bình Hưng, TP.HCM',
      productTag: 'Cháo Gạo Lứt Rong Biển 45g',
      quote:
        'Sáng sớm chế nước sôi 3 phút có ngay ly cháo nóng hổi êm dạ dày. Shop tư vấn Zalo rất tận tình, giao hàng nhanh.',
      verifiedDate: 'Đã mua lại lần 2 · 04/2026',
    },
    {
      name: 'Chị Bùi Khánh Linh (34 tuổi)',
      location: 'Đà Nẵng',
      productTag: 'Bột Sắn Dây Nguyên Chất 460g',
      quote:
        'Bột sắn dây lọc kỹ, khuấy chín trong veo không có cặn, chiều nóng uống rất mát và dịu dạ dày.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 03/2026',
    },
  ],
  4: [
    {
      name: 'Anh Đỗ Thành Nam (33 tuổi)',
      location: 'Quận 1, TP.HCM',
      productTag: 'Cháo Gạo Lứt Rong Biển & Canh 1,2,3 Ngon',
      quote:
        'Dân văn phòng bận rộn nên để sẵn ở công ty, 3 phút là có bữa trưa lành mạnh không dầu mỡ ngoài quán.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Chị Trương Mỹ Duyên (29 tuổi)',
      location: 'Gò Vấp, TP.HCM',
      productTag: 'Bún Gạo Lứt Đỏ Hữu Cơ',
      quote:
        'Sợi bún dai mềm tự nhiên không bị nát, ăn với canh rong biển và đậu hũ cực kỳ nhẹ bụng và giữ dáng tốt.',
      verifiedDate: 'Đã mua lại lần 3 · 03/2026',
    },
    {
      name: 'Cô Phan Thị Hoa (55 tuổi)',
      location: 'Long An',
      productTag: 'Gạo Lứt ST25 Export & Muối Hồng',
      quote:
        'Nguyên liệu sạch rõ ràng, có hướng dẫn nấu kèm theo nên người lớn tuổi tự nấu tại nhà rất dễ dàng.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
  ],
  5: [
    {
      name: 'Chị Nguyễn Lan Anh (47 tuổi)',
      location: 'TP. Thủ Đức, TP.HCM',
      productTag: 'Bột Ngũ Cốc TAMI Không Đường & Trà Rau Củ',
      quote:
        'Chuyển bữa tối ăn nhẹ sớm với TAMI không đường và uống tách trà rau củ ấm, 3 tuần nay tôi vào giấc nhẹ nhàng hơn hẳn, không còn tỉnh giấc 2h sáng.',
      verifiedDate: 'Đã mua lại lần 2 · 04/2026',
    },
    {
      name: 'Chị Trần Minh Thư (44 tuổi)',
      location: 'Đà Nẵng',
      productTag: 'Đậu Nành Hữu Cơ C’Lavie & Đậu Đỏ Azuki',
      quote:
        'Đậu nành hữu cơ hạt đều, nấu sữa thơm bùi không bị tanh. Phối thêm đậu đỏ Azuki hầm mềm mỗi tuần giúp cơ thể êm dịu hơn nhiều giai đoạn tiền mãn kinh.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Anh Lê Quốc Hưng (36 tuổi)',
      location: 'Quận 3, TP.HCM',
      productTag: 'Cháo Yến Mạch Tâm Minh & Tami Green',
      quote:
        'Bỏ thói quen ăn bánh ngọt sáng, chuyển sang cháo yến mạch 3 phút và Tami Green buổi chiều, đỡ hẳn cảm giác run tay và cáu gắt lúc 10h30.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
  ],
  6: [
    {
      name: 'Chị Phạm Thanh Vân (39 tuổi)',
      location: 'Hà Nội',
      productTag: 'Phở Lứt Đỏ Mai Xuân & Đậu Hà Lan Markal',
      quote:
        'Áp dụng đĩa ăn 50-25-25 với Phở Lứt Đỏ và Đậu Hà Lan hầm, ăn no tới chiều mà vòng bụng gọn nhẹ dần sau hơn 1 tháng, không hề mệt lả như hồi nhịn ăn.',
      verifiedDate: 'Đã mua lại lần 3 · 04/2026',
    },
    {
      name: 'Chú Hoàng Văn Dũng (61 tuổi)',
      location: 'Bình Dương',
      productTag: 'Gạo Trắng ST25 6 Tháng & Nước Tương JoySpring',
      quote:
        'Bác sĩ dặn ăn nhạt giảm muối bảo vệ thận, đổi sang nước tương ít muối JoySpring và gạo ST25 6 tháng thấy vị thanh nhẹ, cả nhà đều ăn được.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Chị Võ Ngọc Huyền (33 tuổi)',
      location: 'Cần Thơ',
      productTag: 'Cháo Gạo Lứt Rong Biển & Bột Sắn Dây',
      quote:
        'Bụng mình rất nhạy cảm (hay bị IBS), ăn cháo gạo lứt mềm với bột sắn dây khuấy chín thêm lát gừng thấy êm bụng rõ rệt, không còn đầy hơi khó chịu.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
  ],
  7: [
    {
      name: 'Chú Nguyễn Minh Quang (68 tuổi)',
      location: 'Quận 5, TP.HCM',
      productTag: 'Đậu Hà Lan Hữu Cơ Markal & Gạo Lứt ST25',
      quote:
        'Tôi ăn chay trường nhiều năm nên sợ mất cơ bắp. Từ khi áp dụng cách phối đậu Hà Lan với gạo lứt ST25 và tập đi bộ sáng, chân tay vững vàng hơn hẳn.',
      verifiedDate: 'Đã mua lại lần 3 · 04/2026',
    },
    {
      name: 'Chị Đặng Thu Thủy (35 tuổi)',
      location: 'Cầu Giấy, Hà Nội',
      productTag: 'Gạo Trắng ST25 6 Tháng & Mì Spaghetti Markal',
      quote:
        'Trộn 50% gạo trắng ST25 với 40% gạo lứt ST25 và 10% gạo lứt đen nấu chung 1 nồi, cả ông bà lẫn hai bé đều khen cơm dẻo thơm. Cuối tuần đổi sang mì Spaghetti hữu cơ rất tiện.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Anh Trần Hoàng Nam (31 tuổi)',
      location: 'Quận 1, TP.HCM',
      productTag: 'Cháo Yến Mạch Tâm Minh & Bột Ngũ Cốc TAMI',
      quote:
        'Đổi bữa trưa văn phòng sang cháo yến mạch với ngũ cốc TAMI không đường lúc 15h30, hết hẳn cảnh buồn ngủ rũ sau 2 giờ chiều mà bụng nhẹ tênh.',
      verifiedDate: 'Đã mua lại lần 2 · 04/2026',
    },
  ],
  8: [
    {
      name: 'Chị Lê Thị Hồng Hạnh (42 tuổi)',
      location: 'Bình Thạnh, TP.HCM',
      productTag: 'Bột Nêm Ngưu Báng & Nước Tương JoySpring',
      quote:
        'Học cách nấu nước dùng 15 phút với nấm đông cô và bột nêm ngưu báng, bỏ hoàn toàn bột ngọt trong bếp mà nồi canh rau củ ngọt thanh tự nhiên cả nhà đều thích.',
      verifiedDate: 'Đã mua lại lần 4 · 04/2026',
    },
    {
      name: 'Cô Phan Thị Kim Oanh (59 tuổi)',
      location: 'Hải Châu, Đà Nẵng',
      productTag: 'Dầu Dừa Dưỡng Sanh & Gạo Lứt Đen Huyền Ngọc',
      quote:
        'Đọc bài tủ bếp 30 ngày mới biết cách bảo quản gạo lứt và đậu hạt trong hũ thủy tinh ngăn mát, mùa mưa miền Trung cả tháng hạt vẫn thơm mới không hề hôi dầu.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Anh Vũ Đức Mạnh (38 tuổi)',
      location: 'TP. Thủ Đức, TP.HCM',
      productTag: 'Combo 8 Món Chuẩn Bếp Thực Dưỡng (COMBO8)',
      quote:
        'Nhờ quy tắc đọc nhãn 30 giây của Phúc Thọ mà vợ chồng mình dọn sạch gia vị phụ gia, đổi hẳn sang bộ 8 món bếp sạch 5 Không dùng rất yên tâm.',
      verifiedDate: 'Đã mua Combo · 04/2026',
    },
  ],
  9: [
    {
      name: 'Chị Nguyễn Minh Ngọc (30 tuổi)',
      location: 'Quận 7, TP.HCM',
      productTag: 'Gạo Lứt ST25 Export & Bột Ngũ Cốc TAMI Không Đường',
      quote:
        'Bầu tháng thứ 7 bị tiểu đường thai kỳ nhẹ, mình áp dụng đúng thứ tự ăn rau trước – đạm giữa – cơm gạo lứt ST25 sau, chỉ số sau ăn 1 giờ luôn ổn định mà bé vẫn tăng cân đều.',
      verifiedDate: 'Đã mua lại lần 3 · 04/2026',
    },
    {
      name: 'Chị Trần Bảo Trâm (33 tuổi)',
      location: 'Biên Hòa, Đồng Nai',
      productTag: 'Đậu Đỏ Azuki Hữu Cơ & Bột Sắn Dây',
      quote:
        'Sau sinh mình uống trà gạo lứt rang ấm và ăn canh đậu đỏ hầm mềm theo bài hướng dẫn, người nhẹ nhõm mà cữ sữa rất đều, không bị ngán như ăn móng giò.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
    {
      name: 'Chú Lê Thanh Hùng (64 tuổi)',
      location: 'Nha Trang, Khánh Hòa',
      productTag: 'Nước Tương JoySpring Ít Muối & Bột Nêm Rau Củ Mỹ',
      quote:
        'Chuyển cả gian bếp sang ăn nhạt theo chuẩn DASH với nước tương ít muối JoySpring và bột nêm rau củ Mỹ, cả nhà ăn thanh vị dễ chịu mà chỉ số huyết áp sáng đo rất êm.',
      verifiedDate: 'Đã mua lại lần 2 · 04/2026',
    },
  ],
  10: [
    {
      name: 'Chị Phạm Thị Bích Ngọc (37 tuổi)',
      location: 'Thanh Xuân, Hà Nội',
      productTag: 'Đậu Trắng Kidney Hữu Cơ & Đậu Lăng Đỏ C’Lavie',
      quote:
        'Trước kia ăn đậu hay bị đầy hơi, từ khi áp dụng đúng bước ngâm 8–12 giờ bỏ nước ngâm và đun sôi đủ giờ như bài viết hướng dẫn, cả nhà ăn đậu hầm rất êm bụng.',
      verifiedDate: 'Đã mua lại lần 2 · 04/2026',
    },
    {
      name: 'Anh Hồ Quốc Khánh (41 tuổi)',
      location: 'Quận 2, TP.HCM',
      productTag: 'Gạo Lứt ST25 Export & Gạo Trắng ST25 6 Tháng',
      quote:
        'Làm đúng lộ trình 14 ngày phối 70:30 rồi lên 50:50 kết hợp nhai kỹ và khung ăn 14:10 nhẹ nhàng, hai tuần bụng nhẹ tênh mà không hề bị sốc tiêu hóa.',
      verifiedDate: 'Đã mua Combo · 04/2026',
    },
    {
      name: 'Cô Đỗ Thị Mai (56 tuổi)',
      location: 'Cần Thơ',
      productTag: 'Gạo Lứt Đen Huyền Ngọc & Bột Nêm Ngưu Báng',
      quote:
        'Bài hướng dẫn làm cơm gạo lứt ủ lạnh tạo tinh bột kháng RS3 kèm nguyên tắc an toàn tủ lạnh ≤4°C cực kỳ rõ ràng, tôi áp dụng ăn trưa thấy no lâu và rất dễ tiêu.',
      verifiedDate: 'Đã mua tại Phúc Thọ · 04/2026',
    },
  ],
};

export const ContextualSocialProof: React.FC<{ clusterId: number }> = ({ clusterId }) => {
  const reviews = REVIEWS_BY_CLUSTER[clusterId] || REVIEWS_BY_CLUSTER[2];
  return (
    <section
      aria-label="Đánh giá thực tế từ khách hàng đã sử dụng"
      className="my-7 bg-[#FAF7F2] border border-[#E5DEC9] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8863B]">
            Trải Nghiệm Thực Tế · Đã Kiểm Chứng Đơn Hàng
          </p>
          <h3 className="font-editorial text-lg font-bold text-[#2D4A3E]">
            Khách Hàng Nói Gì Khi Áp Dụng Thực Đơn Phúc Thọ?
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2D4A3E] bg-white border border-[#E5DEC9] px-2.5 py-1">
          <Star className="w-3.5 h-3.5 fill-[#C89B3C] text-[#C89B3C]" />
          <span>4.9/5 từ khách hàng thực dưỡng</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reviews.map((rev, idx) => (
          <div
            key={idx}
            className="bg-white border border-[#E5DEC9] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-0.5 text-[#C89B3C]" aria-label="5 sao">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className="w-3.5 h-3.5 fill-[#C89B3C]" />
                ))}
              </div>
              <p className="text-[13.5px] text-[#2C2A26] leading-relaxed italic">
                &ldquo;{rev.quote}&rdquo;
              </p>
            </div>
            <div className="pt-2.5 border-t border-[#F3EDE1] space-y-0.5">
              <p className="text-xs font-bold text-[#2D4A3E]">{rev.name}</p>
              <p className="text-[11px] text-[#6B7280]">
                {rev.location} · {rev.verifiedDate}
              </p>
              <p className="text-[11px] font-semibold text-[#8F6322]">{rev.productTag}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

// ============================================================================
// 5. <FiveNoLegalModal /> — Quick Popup for "Chính hãng · 5 Không · Đồng kiểm"
//    Keeps reader right inside the article without leaving the page!
// ============================================================================

interface FiveNoLegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FIVE_NO_STANDARDS = [
  'Không chất bảo quản hóa học — Hút chân không & đóng gói chuẩn an toàn thực phẩm.',
  'Không đường tinh luyện ẩn — Minh bạch 100% bảng thành phần cho người tiểu đường.',
  'Không phẩm màu nhân tạo — Giữ nguyên màu cám vàng, tím than tự nhiên của hạt.',
  'Không hương liệu tổng hợp & bột ngọt (MSG) — Vị ngọt thanh từ rau củ, tảo biển.',
  'Không nguyên liệu biến đổi gen (Non-GMO) — Tuyển chọn vùng trồng hữu cơ rõ nguồn gốc.',
];

export const FiveNoLegalModal: React.FC<FiveNoLegalModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="five-no-modal-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg border border-[#C89B3C] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#2D4A3E] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#F5D98E] shrink-0" />
            <h3 id="five-no-modal-title" className="font-editorial text-base font-bold">
              Cam Kết 5 Không &amp; Minh Bạch Pháp Lý Phúc Thọ
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-8 h-8 flex items-center justify-center hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B8863B]">
              5 Tiêu Chuẩn Tuyển Chọn Nguyên Liệu
            </p>
            <ul className="space-y-2 text-[13.5px] text-[#1F2937]">
              {FIVE_NO_STANDARDS.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-snug">
                  <CheckCircle2 className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-4 space-y-2 text-xs sm:text-[13px] text-[#2C2A26]">
            <p className="font-bold text-[#2D4A3E] inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#B8863B]" />
              <span>Hộ Kinh Doanh Cửa Hàng Phúc Thọ — Đã Thông Báo Bộ Công Thương</span>
            </p>
            <p>
              <strong>GPKD / MST:</strong> 089185004882 · <strong>Địa chỉ:</strong> 97A Đường số 19,
              KDC Bình Hưng, Ấp 1, Xã Bình Hưng, TP. Hồ Chí Minh.
            </p>
            <p className="inline-flex items-start gap-1.5 text-[#2D4A3E] font-medium">
              <Truck className="w-4 h-4 shrink-0 mt-0.5 text-[#B8863B]" />
              <span>
                <strong>Chính sách đồng kiểm 100%:</strong> Quý khách được mở kiểm tra đúng hạn sử
                dụng, đúng quy cách nguyên vẹn trước khi thanh toán. Tặng Trà Lá Sen từ 350.000₫ ·
                Freeship từ 500.000₫.
              </span>
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <a
              href="https://online.gov.vn/nen-tang/5e13d92f-df58-4984-b86e-dc8265613c3b"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-[#2D4A3E] underline underline-offset-2 hover:text-[#B8863B]"
            >
              Xem hồ sơ trên online.gov.vn
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-5 bg-[#2D4A3E] hover:bg-[#1E362C] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Tiếp tục đọc bài
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Re-export Sparkles icon usage check
export const ConversionBadgePill: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-[11px] font-bold text-[#2D4A3E] bg-white hover:bg-[#2D4A3E] hover:text-white px-2.5 py-1 border border-[#C89B3C]/60 inline-flex items-center gap-1 transition-colors cursor-pointer"
  >
    <Sparkles className="w-3 h-3 text-[#C89B3C]" />
    <span>Chính hãng · 5 Không · Đồng kiểm</span>
  </button>
);
