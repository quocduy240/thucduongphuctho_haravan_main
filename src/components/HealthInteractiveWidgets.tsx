import React, { useState } from 'react';
import {
  CheckSquare,
  Square,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Clock,
  ShieldAlert,
  Utensils,
  HeartPulse,
  Flame,
} from 'lucide-react';

export interface HealthInteractiveWidgetProps {
  type: string;
  title?: string;
}

const Shell: React.FC<{
  badge: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ badge, title, subtitle, children }) => (
  <section className="my-7 bg-[#FAFBF9] border border-[#C89B3C]/65 shadow-xs overflow-hidden">
    <div className="bg-[#2D5A27] text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
      <div className="space-y-0.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5D98E] inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{badge}</span>
        </p>
        <h3 className="font-editorial text-base sm:text-lg font-bold leading-snug">{title}</h3>
      </div>
      {subtitle && (
        <span className="text-[11px] font-semibold bg-white/15 px-2.5 py-1 text-[#F9F6F0]">
          {subtitle}
        </span>
      )}
    </div>
    <div className="p-4 sm:p-5 space-y-4">{children}</div>
  </section>
);

// 1. Bài 21: Checklist vệ sinh giấc ngủ & bữa tối
const ChecklistSleepWidget: React.FC<{ title: string }> = ({ title }) => {
  const steps = [
    {
      time: '18h00 – 19h00',
      label: 'Kết thúc bữa tối nhẹ (gạo lứt nấu mềm hoặc cháo ngũ cốc + rau củ hấp), tránh ăn quá no sau 20h30.',
    },
    {
      time: 'Sau 19h30',
      label: 'Ngưng hoàn toàn trà đặc, cà phê, ca cao và đồ uống chứa đường tinh luyện.',
    },
    {
      time: '20h00 – 20h30',
      label: 'Nếu đói nhẹ, dùng 1 gói ngũ cốc nảy mầm không đường hoặc 1 tách nhỏ trà rau củ ấm không caffeine.',
    },
    {
      time: '21h30 – 22h00',
      label: 'Hạ ánh sáng xanh từ điện thoại/màn hình, giữ phòng ngủ mát và tối để melatonin tiết ra đúng nhịp.',
    },
  ];
  const [checked, setChecked] = useState<number[]>([0]);
  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  const pct = Math.round((checked.length / steps.length) * 100);

  return (
    <Shell
      badge="Công Cụ Thực Hành · 30 Giây"
      title={title}
      subtitle={`Hoàn thành ${checked.length}/${steps.length} bước (${pct}%)`}
    >
      <div className="w-full h-2 bg-[#E5DEC9] overflow-hidden">
        <div
          className="h-full bg-[#2D5A27] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="space-y-2">
        {steps.map((s, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]/60'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <div className="text-[13.5px] leading-relaxed">
                <span className="font-bold text-[#2D5A27] mr-1.5 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {s.time}:
                </span>
                <span className="text-[#1F2937]">{s.label}</span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="bg-[#F9F6F0] border border-[#E5DEC9] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#374151]">
        {checked.length >= 3 ? (
          <span className="text-[#2D5A27] font-semibold">
            Rất tốt! Nhịp bữa tối của bạn đã tương thích với khung tiết melatonin tự nhiên giúp "Vị hòa, Thần an".
          </span>
        ) : (
          <span>
            Gợi ý: Hãy tích chọn các bước bạn sẽ áp dụng tối nay. Duy trì đều đặn 7–14 ngày giúp cơ thể tái lập nhịp sinh học êm dịu.
          </span>
        )}
      </div>
    </Shell>
  );
};

// 2. Bài 22: Bảng tự kiểm tra tụt đường huyết phản ứng
const SelfCheckStressGlucoseWidget: React.FC<{ title: string }> = ({ title }) => {
  const signs = [
    'Hay cảm thấy bồn chồn, cáu gắt hoặc run nhẹ tay vào lúc 10h30 sáng hoặc 15h30 chiều.',
    'Phải uống thêm cà phê sữa, trà ngọt hoặc ăn bánh kẹo mới có thể tiếp tục làm việc.',
    'Thường xuyên tỉnh táo đột ngột hoặc đói cồn cào lúc 2–3 giờ sáng.',
    'Cảm thấy đầu óc "sương mù", buồn ngủ nặng ngay sau bữa ăn nhiều cơm trắng hoặc bún phở trắng.',
  ];
  const [selected, setSelected] = useState<number[]>([]);
  const toggle = (idx: number) =>
    setSelected((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));

  return (
    <Shell
      badge="Tự Kiểm Tra Nhanh · Đường Huyết & Cortisol"
      title={title}
      subtitle={`Đã chọn ${selected.length}/4 dấu hiệu`}
    >
      <div className="space-y-2">
        {signs.map((text, idx) => {
          const active = selected.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#FFFBEB] border-[#D97706]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13.5px] text-[#1F2937] leading-relaxed">{text}</span>
            </button>
          );
        })}
      </div>
      <div
        className={`p-3.5 border text-xs sm:text-[13.5px] leading-relaxed ${
          selected.length >= 2
            ? 'bg-[#FFFBEB] border-[#D97706] text-[#78350F]'
            : 'bg-[#EEF5EC] border-[#2D5A27]/35 text-[#1F2937]'
        }`}
      >
        {selected.length >= 2 ? (
          <p>
            <strong>Gợi ý hành động ({selected.length}/4 dấu hiệu):</strong> Đường huyết sau ăn của bạn có thể đang dao động mạnh, kích thích trục HPA tiết cortisol. Hãy ưu tiên đổi bữa sáng sang cháo yến mạch nguyên bản giàu beta-glucan (40–60g) và dùng ngũ cốc không đường cho bữa phụ 15h30.
          </p>
        ) : (
          <p>
            <strong>Mức ổn định ({selected.length}/4 dấu hiệu):</strong> Hãy duy trì thói quen ăn sáng đủ chất xơ hòa tan và tránh uống cà phê lúc bụng rỗng để giữ năng lượng thần kinh ổn định cả ngày.
          </p>
        )}
      </div>
    </Shell>
  );
};

// 3. Bài 23: Chọn thể tuyến giáp (Suy giáp vs Cường giáp)
const ThyroidSelectorWidget: React.FC<{ title: string }> = ({ title }) => {
  const [mode, setMode] = useState<'hypo' | 'hyper'>('hypo');

  const data =
    mode === 'hypo'
      ? {
          heading: 'Thể Suy Giáp (Hashimoto / Thiếu Giáp · Thiên về Tỳ Thận Dương Hư)',
          allow: [
            'Rau họ cải (bông cải xanh, cải bắp, củ cải) khi đã LUỘC, HẤP hoặc NẤU CHÍN KỸ.',
            'Gạo lứt ST25, đậu lăng đỏ, yến mạch giàu Selen và kẽm tự nhiên (ăn cách thuốc Levothyroxine tối thiểu 30–60 phút).',
            'Canh rong biển pha loãng liều nhẹ 1–2 lần/tuần (nếu bác sĩ không cấm I-ốt).',
          ],
          avoid: [
            'Tảo bẹ Kombu/Kelp đậm đặc hoặc viên bổ sung I-ốt liều cao (nguy cơ hiệu ứng Wolff–Chaikoff).',
            'Uống thuốc Levothyroxine cùng lúc với đậu nành, sữa canxi, viên sắt hoặc bữa ăn nhiều xơ.',
          ],
        }
      : {
          heading: 'Thể Cường Giáp (Graves / Nhân Độc · Thiên về Âm Hư Hỏa Vượng)',
          allow: [
            'Ngũ cốc nguyên cám (Gạo lứt ST25), đậu lăng đỏ, đậu Hà Lan giúp bù đạm và năng lượng tiêu hao nhanh.',
            'Đa dạng rau củ nấu chín thanh mát, canh hầm nhạt, giữ đủ nước ấm.',
            'Thực phẩm giàu canxi và vitamin D tự nhiên hỗ trợ bảo vệ mật độ xương.',
          ],
          avoid: [
            'TUYỆT ĐỐI tránh rong biển, tảo bẹ Kombu/Wakame, muối bổ sung I-ốt và thực phẩm chức năng giàu I-ốt.',
            'Cà phê đậm, trà đặc, rượu bia và đồ ăn cay nóng làm tăng hồi hộp, đánh trống ngực.',
          ],
        };

  return (
    <Shell badge="Phân Tầng An Toàn · Tuyến Giáp" title={title}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode('hypo')}
          className={`px-3 py-2.5 text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
            mode === 'hypo'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
          }`}
        >
          Thể Suy Giáp (Hashimoto)
        </button>
        <button
          type="button"
          onClick={() => setMode('hyper')}
          className={`px-3 py-2.5 text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
            mode === 'hyper'
              ? 'bg-[#9A3412] text-white border-[#9A3412]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#9A3412]'
          }`}
        >
          Thể Cường Giáp (Graves)
        </button>
      </div>

      <p className="font-editorial text-sm sm:text-base font-bold text-[#2D5A27]">{data.heading}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-[#EEF5EC] border border-[#2D5A27]/30 p-3.5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2D5A27] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Nên Ưu Tiên Trong Khẩu Phần</span>
          </p>
          <ul className="space-y-1.5 text-[13px] text-[#1F2937]">
            {data.allow.map((item, i) => (
              <li key={i} className="leading-relaxed">• {item}</li>
            ))}
          </ul>
        </div>
        <div className="bg-[#FEF2F2] border border-[#DC2626]/35 p-3.5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] inline-flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            <span>Cần Tránh / Thận Trọng</span>
          </p>
          <ul className="space-y-1.5 text-[13px] text-[#1F2937]">
            {data.avoid.map((item, i) => (
              <li key={i} className="leading-relaxed">• {item}</li>
            ))}
          </ul>
        </div>
      </div>
    </Shell>
  );
};

// 4. Bài 24: Lộ trình 12 tuần tiền mãn kinh
const Perimenopause12WWidget: React.FC<{ title: string }> = ({ title }) => {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const phases = [
    {
      label: 'Tuần 1 – 4',
      name: 'Làm Quen & Chuẩn Hóa Tiêu Hóa',
      focus: '1 ly sữa Đậu Nành Hữu Cơ nấu sôi kỹ (không đường) mỗi sáng cách thuốc tuyến giáp nếu có.',
      note: 'Ngâm đậu 8–10 giờ, đãi vỏ để giảm đầy hơi và giúp hệ vi sinh đường ruột làm quen với daidzein/genistein.',
      support: 'Kết hợp 1–2 bữa đậu đỏ Azuki hầm mềm mỗi tuần để dưỡng huyết, ổn định giấc ngủ.',
    },
    {
      label: 'Tuần 5 – 8',
      name: 'Ổn Định Nhịp Sinh Học & Xương Khớp',
      focus: 'Duy trì đều 1–2 khẩu phần đậu hạt nguyên bản/ngày (~25–50 mg isoflavone tự nhiên).',
      note: 'Bổ sung thêm rau lá xanh, mè rang và vận động chịu trọng lực nhẹ 30 phút/ngày giúp hỗ trợ mật độ xương.',
      support: 'Bữa phụ xế chiều dùng 1 gói Bột Ngũ Cốc TAMI (không chứa đạm đậu nành) để tránh đường tinh luyện.',
    },
    {
      label: 'Tuần 9 – 12+',
      name: 'Đạt Ngưỡng Hiệu Quả Lâm Sàng',
      focus: 'Theo phân tích gộp lâm sàng, cần trung bình 12–14 tuần để thấy sự dịu lại rõ hơn của cơn bốc hỏa.',
      note: 'Ghi chép nhật ký tần suất bốc hỏa, chất lượng giấc ngủ và tái khám Phụ khoa/Nội tiết định kỳ.',
      support: 'Ưu tiên thực phẩm nguyên bản lâu dài thay vì tự ý mua viên uống chiết xuất isoflavone liều cao.',
    },
  ];
  const current = phases[phase];

  return (
    <Shell badge="Lộ Trình 12 Tuần · Tiền Mãn Kinh" title={title}>
      <div className="grid grid-cols-3 gap-2">
        {phases.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setPhase(idx as 0 | 1 | 2)}
            className={`px-2.5 py-2 text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
              phase === idx
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2.5 text-[13.5px] text-[#1F2937]">
        <h4 className="font-editorial text-base font-bold text-[#2D5A27]">
          {current.label}: {current.name}
        </h4>
        <p><strong>Trọng tâm bữa ăn:</strong> {current.focus}</p>
        <p><strong>Kỹ thuật sơ chế / theo dõi:</strong> {current.note}</p>
        <p className="text-[#4B5563] bg-[#F9F6F0] px-3 py-2 border-l-2 border-[#C89B3C]">
          <strong>Gợi ý thực dưỡng:</strong> {current.support}
        </p>
      </div>
    </Shell>
  );
};

// 5. Bài 25: Bảng ghép đôi sắt thực vật & khung giờ tránh trà đặc
const IronPairingGuideWidget: React.FC<{ title: string }> = ({ title }) => {
  const [tab, setTab] = useState<'boost' | 'avoid'>('boost');
  return (
    <Shell badge="Hướng Dẫn Sinh Khả Dụng · Sắt Không-Heme" title={title}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('boost')}
          className={`px-3 py-2 text-xs sm:text-sm font-bold border cursor-pointer ${
            tab === 'boost'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Ghép Đôi Tăng Hấp Thu (Fe³⁺ → Fe²⁺)
        </button>
        <button
          type="button"
          onClick={() => setTab('avoid')}
          className={`px-3 py-2 text-xs sm:text-sm font-bold border cursor-pointer ${
            tab === 'avoid'
              ? 'bg-[#B45309] text-white border-[#B45309]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Khung Giờ Tránh Ức Chế Sắt
        </button>
      </div>

      {tab === 'boost' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
          <div className="bg-white border border-[#DCE4DC] p-3 space-y-1">
            <p className="font-bold text-[#2D5A27]">1. Ngâm & Nảy Mầm Đậu</p>
            <p className="text-[#374151]">Ngâm đậu đỏ Azuki 6–8 giờ, đậu lăng đỏ 30–60 phút rồi đổ bỏ nước ngâm giúp giảm đáng kể axit phytic.</p>
          </div>
          <div className="bg-white border border-[#DCE4DC] p-3 space-y-1">
            <p className="font-bold text-[#2D5A27]">2. Ghép Vitamin C Tại Bữa</p>
            <p className="text-[#374151]">Vắt vài giọt chanh tươi lên canh đậu lăng, hoặc ăn kèm ớt chuông, bông cải xanh hấp để khử Fe³⁺ thành Fe²⁺.</p>
          </div>
          <div className="bg-white border border-[#DCE4DC] p-3 space-y-1">
            <p className="font-bold text-[#2D5A27]">3. Phối Nếp Cẩm Ôn Ấm</p>
            <p className="text-[#374151]">Nấu Nếp Cẩm Nguyên Cám trộn Gạo Lứt ST25 tỷ lệ 1:3, thêm vài lát gừng ấm hỗ trợ tuần hoàn tứ chi.</p>
          </div>
        </div>
      ) : (
        <div className="bg-[#FFFBEB] border border-[#D97706]/50 p-3.5 space-y-2 text-[13.5px] text-[#78350F]">
          <p className="font-bold inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Quy Tắc Khoảng Cách Tối Thiểu 1–2 Giờ Sau Bữa Ăn Giàu Sắt</span>
          </p>
          <ul className="space-y-1.5 text-[#1F2937] text-[13px]">
            <li>• <strong>Trà đen / Trà xanh đặc:</strong> Có thể ức chế 79–94% hấp thu sắt không-heme nếu uống sát bữa ăn — hãy dời sang 9h30 sáng hoặc 15h00 chiều.</li>
            <li>• <strong>Cà phê & Ca cao:</strong> Giảm hấp thu tới 60–71% — nên dùng cách bữa chính ít nhất 1–2 giờ.</li>
            <li>• <strong>Canxi liều cao / Sữa đặc:</strong> Tránh uống viên canxi cùng bữa đậu lăng đỏ/nếp cẩm.</li>
          </ul>
        </div>
      )}
    </Shell>
  );
};

// 6. Bài 26: Công cụ phân bổ nhanh Đĩa ăn 50-25-25
const Plate502525Widget: React.FC<{ title: string }> = ({ title }) => {
  const [profile, setProfile] = useState<'light' | 'standard' | 'active'>('standard');
  const plans = {
    light: {
      label: 'Nữ văn phòng / Vận động nhẹ',
      veg: '200–250 g rau củ hấp/luộc (1/2 đĩa)',
      carb: '45–50 g Phở/Bún Lứt Đỏ khô hoặc 2/3 chén cơm lứt (1/4 đĩa)',
      protein: '35–40 g Đậu Hà Lan khô nấu chín hoặc 120 g đậu hũ (1/4 đĩa)',
      tip: 'Ăn rau xanh trước 5 phút để tạo lớp xơ đệm, giúp kích hoạt GLP-1/PYY no bền 3–4 giờ.',
    },
    standard: {
      label: 'Tiêu chuẩn người trưởng thành',
      veg: '250–300 g rau củ đa màu sắc (1/2 đĩa)',
      carb: '55–60 g Phở/Bún Lứt Đỏ khô hoặc 1 chén vừa cơm lứt (1/4 đĩa)',
      protein: '45–50 g Đậu Hà Lan Hữu Cơ hầm mềm hoặc đậu lăng đỏ (1/4 đĩa)',
      tip: 'Kết hợp 1 gói Bột Ngũ Cốc TAMI Không Đường lúc 15h30 nếu thấy đói để tránh ăn vặt đồ ngọt.',
    },
    active: {
      label: 'Nam giới / Tập luyện đều đặn',
      veg: '300–350 g rau củ tươi hấp chín (1/2 đĩa)',
      carb: '70–80 g Phở/Bún Lứt Đỏ khô hoặc 1,2 chén cơm lứt (1/4 đĩa)',
      protein: '55–65 g Đậu Hà Lan Hữu Cơ + hạt bí/đậu hũ bảo toàn khối cơ (1/4 đĩa)',
      tip: 'Giữ đủ đạm thực vật và tập kháng lực nhẹ 3 buổi/tuần giúp giảm mỡ nội tạng mà không mất cơ.',
    },
  };
  const current = plans[profile];

  return (
    <Shell badge="Công Cụ Khẩu Phần · Mỡ Nội Tạng" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(Object.keys(plans) as Array<'light' | 'standard' | 'active'>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setProfile(key)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              profile === key
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {plans[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#EEF5EC] border border-[#2D5A27]/40 p-3.5 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D5A27]">50% Rau Củ Xanh</p>
          <p className="text-[13px] font-semibold text-[#111827]">{current.veg}</p>
        </div>
        <div className="bg-[#F9F6F0] border border-[#C89B3C]/60 p-3.5 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A7221]">25% Tinh Bột Lứt</p>
          <p className="text-[13px] font-semibold text-[#111827]">{current.carb}</p>
        </div>
        <div className="bg-white border border-[#DCE4DC] p-3.5 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D5A27]">25% Đạm Thực Vật</p>
          <p className="text-[13px] font-semibold text-[#111827]">{current.protein}</p>
        </div>
      </div>

      <p className="text-xs sm:text-[13px] text-[#374151] bg-white border border-[#E5DEC9] px-3.5 py-2.5 flex items-start gap-2">
        <Utensils className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
        <span><strong>Mẹo thực hành:</strong> {current.tip}</span>
      </p>
    </Shell>
  );
};

// 7. Bài 27: Phân tầng dinh dưỡng thận
const KidneyTierCheckerWidget: React.FC<{ title: string }> = ({ title }) => {
  const [tier, setTier] = useState<'prevent' | 'ckd12' | 'ckd35'>('prevent');
  const tiers = {
    prevent: {
      title: 'Nhóm 1: Thận Khỏe / Phòng Ngừa Sỏi Canxi Oxalat',
      sodium: '< 2.000 mg Natri/ngày (< 5 g muối/ngày)',
      carb: 'Phối hợp linh hoạt Gạo Lứt & Gạo Trắng ST25',
      rule: 'Uống đủ 6–8 cốc nước/ngày, giữ đủ Canxi trong bữa ăn để gắn oxalat tại ruột, hạn chế rau bina & đậu phộng quá mức.',
      alert: false,
    },
    ckd12: {
      title: 'Nhóm 2: Bệnh Thận Mạn Giai Đoạn Sớm (CKD 1–2)',
      sodium: 'Nghiêm ngặt < 2.000 mg Natri/ngày · Bỏ thực phẩm siêu chế biến',
      carb: 'Gạo Trắng ST25 phối hợp một phần ngũ cốc theo kết quả xét nghiệm',
      rule: 'Tăng tỷ trọng đạm thực vật sạch (đậu ngâm xả kỹ) ở mức vừa phải, theo dõi huyết áp, eGFR và albumin niệu định kỳ.',
      alert: false,
    },
    ckd35: {
      title: 'Nhóm 3: Suy Thận Mạn Giai Đoạn 3–5 (Cần Bác Sĩ Theo Dõi Sát)',
      sodium: 'Kiểm soát chặt Natri · TUYỆT ĐỐI tránh muối thay thế chứa Kali (KCl)',
      carb: 'Ưu tiên Gạo Trắng ST25 (thấp Kali & Phốt pho hơn gạo lứt nguyên cám)',
      rule: 'Giới hạn tổng đạm ≤ 0,8 g/kg/ngày (nếu chưa lọc máu). Phải tính toán chặt Kali, Phốt pho và lượng dịch theo phác đồ bác sĩ Thận học.',
      alert: true,
    },
  };
  const current = tiers[tier];

  return (
    <Shell badge="Phân Tầng KDIGO 2024 · An Toàn Thận" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setTier('prevent')}
          className={`px-3 py-2 text-xs font-bold border cursor-pointer ${
            tier === 'prevent'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Ngừa Sỏi Thận / Thận Khỏe
        </button>
        <button
          type="button"
          onClick={() => setTier('ckd12')}
          className={`px-3 py-2 text-xs font-bold border cursor-pointer ${
            tier === 'ckd12'
              ? 'bg-[#9A7221] text-white border-[#9A7221]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          CKD Giai Đoạn 1–2
        </button>
        <button
          type="button"
          onClick={() => setTier('ckd35')}
          className={`px-3 py-2 text-xs font-bold border cursor-pointer ${
            tier === 'ckd35'
              ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          CKD Giai Đoạn 3–5
        </button>
      </div>

      <div
        className={`p-4 border space-y-2 text-[13.5px] ${
          current.alert
            ? 'bg-[#FEF2F2] border-[#DC2626]/50 text-[#7F1D1D]'
            : 'bg-white border-[#E5DEC9] text-[#1F2937]'
        }`}
      >
        <p className="font-editorial text-base font-bold flex items-center gap-2">
          {current.alert ? (
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
          ) : (
            <HeartPulse className="w-4 h-4 text-[#2D5A27] shrink-0" />
          )}
          <span>{current.title}</span>
        </p>
        <p><strong>Ngưỡng Natri:</strong> {current.sodium}</p>
        <p><strong>Nhóm tinh bột phù hợp:</strong> {current.carb}</p>
        <p><strong>Nguyên tắc trọng tâm:</strong> {current.rule}</p>
      </div>
    </Shell>
  );
};

// 8. Bài 28: Thực đơn ấm Phế giao mùa 3 bữa
const SeasonalImmunityMenuWidget: React.FC<{ title: string }> = ({ title }) => {
  const [meal, setMeal] = useState<0 | 1 | 2>(0);
  const meals = [
    {
      slot: 'Bữa Sáng (07h00)',
      dish: 'Cháo Yến Mạch Hữu Cơ Markal nấu mặn với nấm đông cô cắt nhỏ & 1 muỗng Bột Nêm Ngưu Báng',
      mechanism: 'Cung cấp β-(1,3/1,4)-glucan hòa tan nuôi lợi khuẩn ruột + hơi ấm kiện Tỳ buổi sáng.',
      tip: 'Hôm bận rộn có thể thay bằng 1 gói Cháo Yến Mạch Tâm Minh pha nước sôi 3 phút.',
    },
    {
      slot: 'Giữa Buổi / Bữa Trưa (10h00 & 12h00)',
      dish: '1 tách Canh Dưỡng Sinh Hòa Tan pha ấm (nấm đông cô, củ cải trắng, cà rốt, ngưu báng) + cơm gạo lứt rau hấp',
      mechanism: 'Lentinan β-(1,3/1,6)-glucan từ nấm đông cô hỗ trợ tương tác thụ thể Dectin-1 và sIgA niêm mạc.',
      tip: 'Uống từng ngụm ấm nóng để làm dịu cổ họng khi gió lạnh chuyển mùa.',
    },
    {
      slot: 'Bữa Tối Nhẹ (18h30)',
      dish: 'Canh củ cải trắng – cà rốt – nấm đông cô nêm Bột Nêm Ngưu Báng + 1/2 chén cơm mềm',
      mechanism: 'Giảm gánh nặng tiêu hóa buổi tối, hỗ trợ giữ ấm Phế khí và giấc ngủ sâu để miễn dịch phục hồi.',
      tip: 'Giữ ấm cổ, gan bàn chân và hạn chế đồ uống lạnh có đá.',
    },
  ];
  const current = meals[meal];

  return (
    <Shell badge="Thực Đơn Ấm Phế · Bồi Thổ Sinh Kim" title={title}>
      <div className="grid grid-cols-3 gap-2">
        {meals.map((m, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setMeal(idx as 0 | 1 | 2)}
            className={`px-2.5 py-2 text-xs font-bold border cursor-pointer ${
              meal === idx
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC]'
            }`}
          >
            {m.slot.split(' (')[0]}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="text-xs font-bold uppercase tracking-wider text-[#9A7221]">{current.slot}</p>
        <p className="font-editorial text-base font-bold text-[#2D5A27]">{current.dish}</p>
        <p><strong>Cơ chế khoa học:</strong> {current.mechanism}</p>
        <p className="text-[#4B5563] bg-[#F9F6F0] px-3 py-2 border-l-2 border-[#2D5A27]">
          <strong>Mẹo gian bếp:</strong> {current.tip}
        </p>
      </div>
    </Shell>
  );
};

// 9. Bài 29: Ma trận chất xơ 2 pha cho người IBS
const IbsTwoPhaseMatrixWidget: React.FC<{ title: string }> = ({ title }) => {
  const [phase, setPhase] = useState<'flare' | 'stable'>('flare');

  return (
    <Shell badge="Ma Trận Monash Low-FODMAP · 2 Pha IBS" title={title}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setPhase('flare')}
          className={`px-3 py-2 text-xs sm:text-sm font-bold border cursor-pointer ${
            phase === 'flare'
              ? 'bg-[#B45309] text-white border-[#B45309]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Pha 1: Đang Bùng Phát (2–4 Tuần)
        </button>
        <button
          type="button"
          onClick={() => setPhase('stable')}
          className={`px-3 py-2 text-xs sm:text-sm font-bold border cursor-pointer ${
            phase === 'stable'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Pha 2: Ổn Định & Tái Giới Thiệu
        </button>
      </div>

      {phase === 'flare' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div className="bg-[#EEF5EC] border border-[#2D5A27]/35 p-3.5 space-y-1.5">
            <p className="font-bold text-[#2D5A27]">Ưu Tiên Êm Ruột (Low-FODMAP)</p>
            <p>• Cháo Gạo Lứt Rong Biển hạt mềm mịn, Bún/Phở Lứt Đỏ sợi mềm.</p>
            <p>• Bột Sắn Dây khuấy chín trong với 1–2 lát gừng ấm (không uống sống lạnh).</p>
            <p>• Yến mạch nấu nhừ giàu chất xơ hòa tan dịu niêm mạc.</p>
          </div>
          <div className="bg-[#FFFBEB] border border-[#D97706]/45 p-3.5 space-y-1.5">
            <p className="font-bold text-[#B45309]">Tạm Giảm Để Tránh Sinh Khí</p>
            <p>• Đậu hạt nguyên vỏ giàu GOS (đậu nành, đậu đỏ, đậu gà chưa xử lý).</p>
            <p>• Cơm gạo lứt khô cứng chưa ngâm, cám thô không hòa tan.</p>
            <p>• Hành tây, tỏi tươi, đồ uống lạnh có đá, cà phê đậm.</p>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE4DC] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
          <p className="font-bold text-[#2D5A27]">Nguyên Tắc Tái Giới Thiệu Chậm (Chuẩn NIH/NIDDK)</p>
          <p>• Chỉ tăng thêm <strong>2–3 g chất xơ/ngày</strong> và thử <strong>mỗi lần 1 món mới</strong> trong 48 giờ để nhận diện ngưỡng dung nạp riêng.</p>
          <p>• Bắt đầu bằng 1–2 thìa canh Đậu Lăng Đỏ tách vỏ đã ngâm kỹ và nấu nhừ trước khi quay lại các loại đậu nguyên vỏ.</p>
          <p>• Duy trì ăn chậm, nhai kỹ và giảm căng thẳng quanh giờ ăn (trục Não – Ruột).</p>
        </div>
      )}
    </Shell>
  );
};

// 10. Bài 30: Checklist giảm 50% AGEs đường hóa da
const AntiAgesChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const habits = [
    'Chuyển ít nhất 70% bữa ăn trong tuần từ chiên/nướng nhiệt cao sang hấp, luộc, nấu canh hoặc hầm.',
    'Thay trà sữa, nước ngọt công nghiệp bằng Trà Rau Củ ấm hoặc nước lọc không đường.',
    'Ăn rau xanh trước khi ăn tinh bột để làm phẳng đỉnh đường huyết và insulin sau bữa.',
    'Thay 1 bữa cơm trắng/ngày bằng Gạo Lứt Đen Huyền Ngọc giữ nguyên nước ngâm sạch giàu Anthocyanin.',
  ];
  const [checked, setChecked] = useState<number[]>([0, 1]);
  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  const score = checked.length * 25;

  return (
    <Shell
      badge="Checklist Gian Bếp · Chống Đường Hóa AGEs"
      title={title}
      subtitle={`Điểm bảo vệ Collagen: ${score}/100`}
    >
      <div className="space-y-2">
        {habits.map((h, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13.5px] text-[#1F2937] leading-relaxed">{h}</span>
            </button>
          );
        })}
      </div>
      <div className="bg-[#F9F6F0] border border-[#E5DEC9] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#374151] flex items-start gap-2">
        <Flame className="w-4 h-4 text-[#C89B3C] shrink-0 mt-0.5" />
        <span>
          {checked.length >= 3
            ? 'Tuyệt vời! Duy trì 8–12 tuần những thói quen nấu ẩm + Low-GL này giúp giảm mạnh cả AGEs nội sinh lẫn ngoại sinh.'
            : 'Mẹo nhỏ: Chỉ cần chuyển 1 món chiên/nướng sang hấp luộc và cắt 1 ly đồ ngọt mỗi ngày đã giảm đáng kể gánh nặng đường hóa collagen.'}
        </span>
      </div>
    </Shell>
  );
};

// 11. Bài 31: Công cụ ước tính nhu cầu đạm hàng ngày cho người cao tuổi & vận động
const ProteinCalculatorSeniorsWidget: React.FC<{ title: string }> = ({ title }) => {
  const [weight, setWeight] = useState<number>(60);
  const [goal, setGoal] = useState<'senior' | 'active' | 'ckd'>('senior');

  const config = {
    senior: {
      label: '> 65 tuổi khỏe mạnh (ESPEN)',
      minFactor: 1.0,
      maxFactor: 1.2,
      note: 'Chia đều ~25–30g đạm mỗi bữa chính để đạt ngưỡng ~2,5–3g leucine kích hoạt tổng hợp cơ bắp (mTOR).',
      warning: false,
    },
    active: {
      label: 'Tập luyện / Phục hồi khối cơ',
      minFactor: 1.2,
      maxFactor: 1.5,
      note: 'Phối hợp ngũ cốc nguyên cám (giàu Methionine) + đậu hạt (giàu Lysine) cùng tập kháng lực nhẹ 2–3 buổi/tuần.',
      warning: false,
    },
    ckd: {
      label: 'Suy thận CKD 3–5 (chưa lọc máu)',
      minFactor: 0.6,
      maxFactor: 0.8,
      note: 'NGUYÊN TẮC AN TOÀN: Không tự tăng đạm theo ngưỡng người khỏe. Phải tính chính xác tổng đạm, Kali và Phốt pho theo phác đồ bác sĩ Thận học.',
      warning: true,
    },
  }[goal];

  const minG = Math.round(weight * config.minFactor);
  const maxG = Math.round(weight * config.maxFactor);
  const perMealMin = Math.round(minG / 3);
  const perMealMax = Math.round(maxG / 3);

  return (
    <Shell
      badge="Công Cụ ESPEN · Khối Cơ & Đạm Thực Vật"
      title={title}
      subtitle={`${minG}–${maxG}g đạm / ngày`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="senior-weight-range" className="text-xs sm:text-sm font-bold text-[#1F2937]">
            Cân nặng hiện tại: <span className="text-[#2D5A27] text-base tabular-nums">{weight} kg</span>
          </label>
          <span className="text-[11px] text-[#5C646D]">Kéo thanh chọn 40–90 kg</span>
        </div>
        <input
          id="senior-weight-range"
          type="range"
          min={40}
          max={90}
          step={1}
          value={weight}
          onChange={(e) => setWeight(Number(e.target.value))}
          className="w-full accent-[#2D5A27] cursor-pointer"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(['senior', 'active', 'ckd'] as const).map((key) => {
            const labels = {
              senior: '> 65 tuổi (1,0–1,2 g/kg)',
              active: 'Vận động / Phục hồi (1,2–1,5 g/kg)',
              ckd: 'Bệnh thận CKD 3–5 (≤ 0,8 g/kg)',
            };
            const isSelected = goal === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setGoal(key)}
                className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  isSelected
                    ? key === 'ckd'
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                      : 'bg-[#2D5A27] text-white border-[#2D5A27]'
                    : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
                }`}
              >
                {labels[key]}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-[#EEF5EC] border border-[#2D5A27]/35 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D5A27]">Tổng Đạm Tham Khảo / Ngày</p>
            <p className="text-xl font-bold text-[#111827] mt-0.5 tabular-nums">{minG} – {maxG} g</p>
            <p className="text-xs text-[#4B5563] mt-1">{config.label}</p>
          </div>
          <div className="bg-[#F9F6F0] border border-[#C89B3C]/60 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A7221]">Phân Bổ Mỗi Bữa Chính (3 Bữa)</p>
            <p className="text-xl font-bold text-[#111827] mt-0.5 tabular-nums">~{perMealMin} – {perMealMax} g / bữa</p>
            <p className="text-xs text-[#4B5563] mt-1">Ghép Đậu Hà Lan / Đậu Nành + Gạo Lứt ST25</p>
          </div>
        </div>

        <div
          className={`p-3.5 border text-xs sm:text-[13px] leading-relaxed flex items-start gap-2 ${
            config.warning
              ? 'bg-[#FEF2F2] border-[#DC2626]/50 text-[#7F1D1D]'
              : 'bg-white border-[#E5DEC9] text-[#374151]'
          }`}
        >
          {config.warning ? (
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
          )}
          <span>{config.note}</span>
        </div>
      </div>
    </Shell>
  );
};

// 12. Bài 32: Lịch giữ năng lượng văn phòng 3 khung giờ (Chống Food Coma)
const OfficeEnergyScheduleWidget: React.FC<{ title: string }> = ({ title }) => {
  const [slot, setSlot] = useState<'lunch' | 'afternoon' | 'overtime'>('lunch');
  const slots = {
    lunch: {
      label: '12h00 · Bữa Trưa Văn Phòng',
      trap: 'Cơm trắng đầy hộp + đồ chiên ngập dầu + trà sữa ngọt → Đường huyết vọt cao rồi tụt sâu, buồn ngủ rũ lúc 13h30–14h30.',
      solution: '1 ly Cháo Gạo Lứt Rong Biển hoặc Phở Lứt Đỏ trụng nóng + rau luộc ăn trước + đậu hũ/trứng để phẳng đỉnh glucose.',
      tip: 'Đi bộ nhẹ 8–10 phút quanh hành lang văn phòng sau bữa trưa giúp cơ bắp hấp thu glucose tự nhiên.',
    },
    afternoon: {
      label: '15h30 · Bữa Xế Tỉnh Táo',
      trap: 'Cà phê sữa đặc hoặc bánh ngọt công nghiệp → Kích thích cortisol ngắn hạn, gây bồn chồn và khó ngủ vào buổi tối.',
      solution: '1 gói Bột Ngũ Cốc TAMI Không Đường hoặc Bột Ngũ Cốc Tami Green pha nước ấm 70–80°C (mất 60 giây tại pantry).',
      tip: 'Uống kèm 200ml nước lọc ấm để giảm mệt mỏi do ngồi máy lạnh khô kéo dài.',
    },
    overtime: {
      label: '18h30+ · Tăng Ca / Họp Muộn',
      trap: 'Bỏ bữa tới 21h rồi ăn mì gói chiên hoặc đồ ăn nhanh nhiều dầu mỡ → Trào ngược dạ dày, nặng bụng khó ngủ.',
      solution: '1 gói Cháo Yến Mạch Tâm Minh hoặc 1 tách Canh Dưỡng Sinh Hòa Tan pha nước sôi 3 phút giúp ấm Tỳ Vị, nhẹ đầu óc.',
      tip: 'Giữ ngăn kéo bàn làm việc sẵn 3–5 gói cháo/ngũ cốc sạch để không bao giờ bị đói đột ngột.',
    },
  };
  const current = slots[slot];

  return (
    <Shell badge="Lịch Năng Lượng 3 Phút · Chống Food Coma" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(Object.keys(slots) as Array<'lunch' | 'afternoon' | 'overtime'>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSlot(key)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              slot === key
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {slots[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
        <div className="bg-[#FEF2F2] border border-[#DC2626]/35 p-3.5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">Bẫy Gây Buồn Ngủ (Tránh)</p>
          <p className="text-[#1F2937] leading-relaxed">{current.trap}</p>
        </div>
        <div className="bg-[#EEF5EC] border border-[#2D5A27]/35 p-3.5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2D5A27]">Giải Pháp Sạch 3 Phút (Chọn)</p>
          <p className="text-[#1F2937] leading-relaxed">{current.solution}</p>
        </div>
      </div>

      <p className="text-xs sm:text-[13px] text-[#374151] bg-[#F9F6F0] border border-[#E5DEC9] px-3.5 py-2.5 flex items-start gap-2">
        <Clock className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
        <span><strong>Mẹo tỉnh táo bền vững:</strong> {current.tip}</span>
      </p>
    </Shell>
  );
};

// 13. Bài 33: Thực đơn xoay vòng 5 ngày bún phở mì sạch cho gia đình
const FamilyNoodle5DaysWidget: React.FC<{ title: string }> = ({ title }) => {
  const [dayIdx, setDayIdx] = useState<number>(0);
  const days = [
    {
      day: 'Thứ 2',
      dish: 'Phở Lứt Đỏ Nước Dùng Nấm Đông Cô – Ngưu Báng',
      cook: 'Trụng Phở Lứt Đỏ Mai Xuân 3–4 phút, xả nhanh nước nguội cho sợi tơi dai.',
      benefit: 'Đổi vị đầu tuần thanh nhẹ, giữ nguyên cám lứt giàu xơ và vitamin nhóm B.',
    },
    {
      day: 'Thứ 3',
      dish: 'Bún Gạo Lứt Đỏ Xào Rau Củ & Đậu Hũ Non',
      cook: 'Ngâm Bún Gạo Lứt Đỏ nước ấm 5 phút, xào nhanh lửa vừa với cải ngọt, cà rốt và Bột Nêm Ngưu Báng.',
      benefit: 'Cả trẻ nhỏ lẫn người lớn tuổi đều dễ ăn, không hàn the hay chất tẩy trắng.',
    },
    {
      day: 'Thứ 4',
      dish: 'Mì Spaghetti Hữu Cơ Markal Sốt Cà Chua – Đậu Lăng Đỏ',
      cook: 'Luộc mì chuẩn al dente (vừa chín tới còn độ dai nhẹ, thường 8–9 phút) thay vì luộc quá nhũn.',
      benefit: 'Cấu trúc mạng gluten–tinh bột khi nấu al dente giúp giữ chỉ số GI thấp (~45–50) so với bánh mì trắng.',
    },
    {
      day: 'Thứ 5',
      dish: 'Bánh Kếp Bột Mì Nguyên Cám Le Centenarie Kẹp Rau & Hạt',
      cook: 'Pha Bột Mì Nguyên Cám với nước/sữa hạt, áp chảo ít dầu dừa dưỡng sinh lửa nhỏ 2 phút mỗi mặt.',
      benefit: 'Bữa sáng hoặc bữa xế lành mạnh thay thế bánh ngọt tinh luyện cho bé đi học.',
    },
    {
      day: 'Thứ 6',
      dish: 'Phở Lứt Đỏ Trộn Dầu Mè – Rau Luộc & Nước Tương Nhạt',
      cook: 'Trụng sợi phở lứt, trộn nhẹ nước tương ít muối, rau củ hấp giòn và mè rang thơm.',
      benefit: 'Chống ngán cuối tuần, nhẹ dạ dày và đủ chất xơ cho bữa tối gia đình.',
    },
  ];
  const current = days[dayIdx];

  return (
    <Shell badge="Xoay Vòng 5 Ngày · Món Sợi Sạch Cho Cả Nhà" title={title}>
      <div className="grid grid-cols-5 gap-1.5">
        {days.map((d, i) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setDayIdx(i)}
            className={`px-2 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              dayIdx === i
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {d.day}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="font-editorial text-base font-bold text-[#2D5A27]">{current.day}: {current.dish}</p>
        <p><strong>Kỹ thuật nấu giữ sợi ngon & GI thấp:</strong> {current.cook}</p>
        <p className="bg-[#F9F6F0] px-3 py-2 border-l-2 border-[#C89B3C] text-[#374151]">
          <strong>Lợi ích dinh dưỡng:</strong> {current.benefit}
        </p>
      </div>
    </Shell>
  );
};

// 14. Bài 34: Chọn tỷ lệ phối trộn Gạo ST25 theo đối tượng gia đình
const RiceRatioSelectorWidget: React.FC<{ title: string }> = ({ title }) => {
  const [group, setGroup] = useState<'kids' | 'family' | 'glucose'>('family');
  const ratios = {
    kids: {
      label: 'Trẻ < 2 tuổi / Người sau ốm',
      white: 80,
      brown: 20,
      black: 0,
      water: 'Tỷ lệ nước 1 gạo : 1,3 – 1,5 nước (nấu mềm dẻo hoặc cháo)',
      note: 'Ưu tiên Gạo Trắng ST25 6 Tháng dễ tiêu hóa, phối 20% Gạo Lứt ST25 ngâm trước 2 giờ để tập làm quen nhẹ nhàng.',
    },
    family: {
      label: 'Gia đình 3 thế hệ / Người lớn tuổi',
      white: 50,
      brown: 40,
      black: 10,
      water: 'Tỷ lệ nước 1 gạo : 1,4 nước (ngâm gạo lứt riêng 2–3 giờ trước khi trộn nấu chung)',
      note: 'Công thức vàng "50–40–10": Cơm vẫn dẻo thơm như cơm trắng nhưng tăng rõ chất xơ, vitamin nhóm B và Anthocyanin.',
    },
    glucose: {
      label: 'Kiểm soát đường huyết / Giảm mỡ',
      white: 20,
      brown: 60,
      black: 20,
      water: 'Tỷ lệ nước 1 gạo : 1,5 nước (nấu chín dẻo vừa, không nấu nát quá nhừ)',
      note: 'Tối ưu chỉ số GI/GL và chất chống oxy hóa; có thể tăng lên 100% Gạo Lứt ST25 + Đen khi hệ tiêu hóa đã quen.',
    },
  }[group];

  return (
    <Shell badge="Bộ Phối Tỷ Lệ · 1 Nồi Cơm Cho Cả Nhà" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {([
          ['kids', 'Trẻ nhỏ / Sau ốm'],
          ['family', 'Gia đình 3 thế hệ'],
          ['glucose', 'Kiểm soát đường huyết'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setGroup(key)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              group === key
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Visual Ratio Bar */}
      <div className="space-y-2">
        <div className="w-full h-4 flex overflow-hidden border border-[#DCE4DC]">
          {ratios.white > 0 && (
            <div style={{ width: `${ratios.white}%` }} className="bg-[#F3EDE1] h-full" title={`Gạo Trắng ST25: ${ratios.white}%`} />
          )}
          {ratios.brown > 0 && (
            <div style={{ width: `${ratios.brown}%` }} className="bg-[#C89B3C] h-full" title={`Gạo Lứt ST25: ${ratios.brown}%`} />
          )}
          {ratios.black > 0 && (
            <div style={{ width: `${ratios.black}%` }} className="bg-[#2D5A27] h-full" title={`Gạo Lứt Đen/Tím Than: ${ratios.black}%`} />
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-[#F9F6F0] border border-[#E5DEC9] p-2">
            <span className="block font-bold text-[#1F2937] tabular-nums">{ratios.white}%</span>
            <span className="text-[11px] text-[#5C646D]">Gạo Trắng ST25</span>
          </div>
          <div className="bg-[#FFFBEB] border border-[#C89B3C]/60 p-2">
            <span className="block font-bold text-[#9A7221] tabular-nums">{ratios.brown}%</span>
            <span className="text-[11px] text-[#5C646D]">Gạo Lứt ST25</span>
          </div>
          <div className="bg-[#EEF5EC] border border-[#2D5A27]/40 p-2">
            <span className="block font-bold text-[#2D5A27] tabular-nums">{ratios.black}%</span>
            <span className="text-[11px] text-[#5C646D]">Gạo Lứt Đen/Tím</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5DEC9] p-3.5 text-xs sm:text-[13.5px] space-y-1.5 text-[#1F2937]">
        <p><strong>Định lượng nước nấu:</strong> {ratios.water}</p>
        <p className="text-[#4B5563]"><strong>Lưu ý tiêu hóa:</strong> {ratios.note}</p>
      </div>
    </Shell>
  );
};

// 15. Bài 35: Lộ trình 3 giai đoạn phục hồi sau ốm / hậu phẫu
const Recovery3StagesWidget: React.FC<{ title: string }> = ({ title }) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const stages = [
    {
      label: 'Giai đoạn 1 · Lỏng Ấm',
      when: '1–3 ngày đầu mới ăn lại (khi bác sĩ cho phép đường miệng)',
      menu: 'Nước gạo lứt rang ấm, Canh Dưỡng Sinh Hòa Tan pha loãng ấm, Bột Sắn Dây khuấy chín trong.',
      rule: 'Chia 5–6 bữa rất nhỏ/ngày, uống từng ngụm ấm, tránh hoàn toàn chất xơ thô và đồ dầu mỡ.',
    },
    {
      label: 'Giai đoạn 2 · Sệt Mịn',
      when: 'Ngày 4–7 khi bụng đã êm, không buồn nôn hay đầy chướng',
      menu: 'Cháo Yến Mạch nấu nhừ mịn, Cháo Gạo Lứt Rong Biển hạt mềm, súp Đậu Lăng Đỏ tách vỏ xay mịn nêm Bột Nêm Ngưu Báng.',
      rule: 'Bổ sung dần đạm thực vật dễ tiêu và muối khoáng tự nhiên; vẫn tránh thực phẩm chiên rán, cay nóng.',
    },
    {
      label: 'Giai đoạn 3 · Mềm Đặc',
      when: 'Tuần thứ 2 trở đi khi sức ăn phục hồi rõ',
      menu: 'Cơm trộn 70% Gạo Trắng ST25 + 30% Gạo Lứt ST25 nấu mềm, rau củ hấp chín kỹ, sữa ngũ cốc hạt nảy mầm ấm.',
      rule: 'Tăng dần khẩu phần năng lượng và đạm từng bước; vận động nhẹ tại nhà để sớm hồi phục khối cơ.',
    },
  ];
  const current = stages[stage];

  return (
    <Shell badge="Phục Hồi Tỳ Vị · An Toàn 3 Giai Đoạn" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {stages.map((s, i) => (
          <button
            key={s.label}
            type="button"
            onClick={() => setStage(i as 0 | 1 | 2)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              stage === i
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="text-xs font-bold uppercase tracking-wider text-[#9A7221]">{current.when}</p>
        <p><strong>Thực đơn gợi ý:</strong> {current.menu}</p>
        <p><strong>Nguyên tắc an toàn:</strong> {current.rule}</p>
      </div>
      <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#DC2626]/40 px-3.5 py-2.5 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <span>
          <strong>Cảnh báo Hội chứng nuôi ăn lại (Refeeding Syndrome):</strong> Người sụt cân nhanh hoặc nhịn ăn &gt; 5 ngày cần tăng năng lượng thật chậm theo chỉ định bác sĩ điều trị, không ép tẩm bổ ồ ạt.
        </span>
      </p>
    </Shell>
  );
};

// 16. Bài 36: Máy quét kiểm tra nhãn thực phẩm 30 giây (Chuẩn FDA & 5 Không)
const LabelScanner30sWidget: React.FC<{ title: string }> = ({ title }) => {
  const checks = [
    {
      step: 'Giây 0–8 · Thứ tự 3 thành phần đầu tiên',
      detail: 'Thành phần xếp theo khối lượng giảm dần. Nếu Đường, Siro ngô (HFCS) hoặc Dầu cọ/bột tinh luyện nằm trong top 3 → Đặt lại lên kệ.',
    },
    {
      step: 'Giây 8–16 · Quy tắc ≤ 2% & Phụ gia ẩn',
      detail: 'Kiểm tra cuối danh sách xem có bột ngọt (E621), chất điều vị (E627/E631), phẩm màu nhân tạo hay chất bảo quản tổng hợp không.',
    },
    {
      step: 'Giây 16–24 · Quy tắc 5% – 20% Giá trị hàng ngày (%DV)',
      detail: 'Chọn thực phẩm có Đường thêm, Natri, Chất béo bão hòa ≤ 5% DV (thấp) và Chất xơ ≥ 20% DV (cao).',
    },
    {
      step: 'Giây 24–30 · Đọc đường ẩn & Chất béo chuyển hóa (Trans Fat)',
      detail: 'Cảnh giác "dầu thực vật hydro hóa một phần" (Partially Hydrogenated Oil) và các tên khác của đường (Maltodextrin, Dextrose, Sucrose).',
    },
  ];
  const [checked, setChecked] = useState<number[]>([0]);
  const toggle = (i: number) =>
    setChecked((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  return (
    <Shell
      badge="Checklist 30 Giây · Chuẩn Đọc Nhãn FDA & 5 Không"
      title={title}
      subtitle={`Đã nắm ${checked.length}/${checks.length} quy tắc`}
    >
      <div className="space-y-2">
        {checks.map((c, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <div className="text-[13.5px] leading-relaxed">
                <p className="font-bold text-[#2D5A27]">{c.step}</p>
                <p className="text-[#374151] text-[13px] mt-0.5">{c.detail}</p>
              </div>
            </button>
          );
        })}
      </div>
      <div className="bg-[#F9F6F0] border border-[#E5DEC9] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#374151]">
        {checked.length === 4 ? (
          <span className="text-[#2D5A27] font-semibold">
            Chuẩn chuyên gia đi chợ! Áp dụng đều 4 bước giúp loại bỏ tới 80% thực phẩm siêu chế biến (UPF) khỏi gian bếp gia đình.
          </span>
        ) : (
          <span>
            Mẹo nhanh: Danh sách thành phần càng ngắn, càng quen tên nguyên liệu tự nhiên (gạo lứt, đậu hạt, rau củ, muối biển) thì thực phẩm càng gần chuẩn 5 Không.
          </span>
        )}
      </div>
    </Shell>
  );
};

// 17. Bài 37: Bộ chọn Dưỡng sinh 4 Mùa (Đông Y – Sinh Lý Hiện Đại)
const FourSeasonsSelectorWidget: React.FC<{ title: string }> = ({ title }) => {
  const [season, setSeason] = useState<'spring' | 'summer' | 'autumn' | 'winter'>('spring');
  const seasons = {
    spring: {
      label: 'Mùa Xuân',
      organ: 'Dưỡng Can (Gan) · Sơ tiết nhẹ nhàng',
      physiology: 'Chuyển mùa ẩm, cơ thể tăng chuyển hóa → Ưu tiên rau lá xanh tươi, đậu hạt nảy mầm, giảm vị chua gắt và đồ chiên nhiều dầu.',
      foods: 'Gạo Lứt ST25, Đậu Lăng Đỏ, Bột Ngũ Cốc TAMI mầm đậu, rau cải non hấp.',
    },
    summer: {
      label: 'Mùa Hạ / Nắng Nóng',
      organ: 'Dưỡng Tâm & Kiện Tỳ · Thanh nhiệt không hại Vị',
      physiology: 'Mất nước & điện giải qua mồ hôi → Bù nước ấm/mát dịu, tránh lạm dụng nước đá lạnh gây co mạch tiêu hóa.',
      foods: 'Bột Sắn Dây khuấy chín dịu mát, Đậu Đỏ Azuki nấu nhạt, Canh Rong Biển thanh mát.',
    },
    autumn: {
      label: 'Mùa Thu / Hanh Khô',
      organ: 'Dưỡng Phế (Phổi) · Nhuận táo giữ ẩm niêm mạc',
      physiology: 'Độ ẩm giảm dễ khô họng, kích ứng hô hấp → Tăng thực phẩm giàu chất nhầy tự nhiên, β-glucan và canh hầm ấm.',
      foods: 'Cháo Yến Mạch Markal, Củ Sen – Củ Cải Trắng hầm nấm đông cô, Bột Nêm Ngưu Báng.',
    },
    winter: {
      label: 'Mùa Đông / Mưa Lạnh',
      organ: 'Dưỡng Thận · Ôn bổ giữ ấm dương khí',
      physiology: 'Cơ thể cần giữ thân nhiệt và bảo vệ mạch máu khi trời lạnh → Ưu tiên món hầm ấm, gia vị ôn hòa (gừng), ngủ sớm dậy trễ hơn chút.',
      foods: 'Gạo Lứt Đen Huyền Ngọc, Nếp Cẩm Nguyên Cám nấu đậu đỏ, Trà Gạo Lứt Rang ấm nóng.',
    },
  };
  const current = seasons[season];

  return (
    <Shell badge="Dưỡng Sinh Thuận Tự Nhiên · 4 Mùa Việt Nam" title={title}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(seasons) as Array<'spring' | 'summer' | 'autumn' | 'winter'>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSeason(key)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              season === key
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {seasons[key].label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="font-editorial text-base font-bold text-[#2D5A27]">{current.organ}</p>
        <p><strong>Sinh lý theo mùa:</strong> {current.physiology}</p>
        <p className="bg-[#EEF5EC] px-3 py-2 border-l-2 border-[#2D5A27]">
          <strong>Nguyên liệu Phúc Thọ khuyên dùng:</strong> {current.foods}
        </p>
      </div>
    </Shell>
  );
};

// 18. Bài 38: Hướng dẫn Nhiệt độ Nấu ăn Bảo vệ Dưỡng chất & Giảm AGEs
const CookingTempGuideWidget: React.FC<{ title: string }> = ({ title }) => {
  const [method, setMethod] = useState<'steam' | 'simmer' | 'saute' | 'fry'>('steam');
  const methods = {
    steam: {
      label: 'Hấp (~100°C)',
      risk: 'Rất thấp AGEs & 0 Acrylamide',
      retention: 'Giữ tối ưu 80–90% vitamin C, sulforaphane (rau họ cải) và polyphenol tan trong nước.',
      advice: 'Ưu tiên số 1 cho rau xanh, bông cải, củ quả và đậu phụ mỗi ngày.',
      danger: false,
    },
    simmer: {
      label: 'Luộc / Hầm (85–100°C)',
      risk: 'Thấp AGEs (nấu ẩm ức chế phản ứng Maillard)',
      retention: 'Đậu hạt chín mềm dễ tiêu, giải phóng lycopene/beta-carotene; giữ lại nước luộc/canh để không mất khoáng chất.',
      advice: 'Lý tưởng cho đậu đỏ Azuki, đậu lăng đỏ, canh củ quả nêm Bột Nêm Ngưu Báng.',
      danger: false,
    },
    saute: {
      label: 'Áp chảo / Xào nước (110–140°C)',
      risk: 'Trung bình – thấp nếu dùng kỹ thuật xào ẩm',
      retention: 'Thêm 2–3 thìa nước dùng rau củ khi chảo nóng giúp hạn chế dầu bốc khói, giữ màu rau tươi giòn.',
      advice: 'Dùng lượng nhỏ Dầu Dừa Dưỡng Sanh ép thủ công ở lửa vừa, không đun dầu đến mức bốc khói xanh.',
      danger: false,
    },
    fry: {
      label: 'Chiên ngập dầu / Nướng cháy (>160°C)',
      risk: 'Cao AGEs, Acrylamide (tinh bột cháy vàng đậm) & Aldehyde oxy hóa dầu',
      retention: 'Phá hủy phần lớn vitamin nhạy nhiệt và làm tăng gánh nặng viêm, đường hóa mạch máu/da.',
      advice: 'Hạn chế tối đa; tuyệt đối không tái sử dụng dầu chiên đi chiên lại nhiều lần.',
      danger: true,
    },
  };
  const current = methods[method];

  return (
    <Shell badge="Nhiệt Độ Bếp Lành · Bảo Toàn Polyphenol & Chống AGEs" title={title}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(methods) as Array<'steam' | 'simmer' | 'saute' | 'fry'>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setMethod(key)}
            className={`px-2.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              method === key
                ? key === 'fry'
                  ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                  : 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {methods[key].label}
          </button>
        ))}
      </div>
      <div
        className={`p-4 border space-y-2 text-[13.5px] ${
          current.danger
            ? 'bg-[#FEF2F2] border-[#DC2626]/45 text-[#7F1D1D]'
            : 'bg-white border-[#E5DEC9] text-[#1F2937]'
        }`}
      >
        <p className="font-bold flex items-center gap-1.5">
          <Flame className={`w-4 h-4 shrink-0 ${current.danger ? 'text-[#DC2626]' : 'text-[#C89B3C]'}`} />
          <span>Mức độ tạo AGEs / Acrylamide: {current.risk}</span>
        </p>
        <p><strong>Tác động dưỡng chất:</strong> {current.retention}</p>
        <p><strong>Thực hành bếp Phúc Thọ:</strong> {current.advice}</p>
      </div>
    </Shell>
  );
};

// 19. Bài 39: Công thức Nước dùng Umami Thực vật 15 phút (Có chế độ Không Tảo Biển)
const UmamiBroth15mWidget: React.FC<{ title: string }> = ({ title }) => {
  const [thyroidSafe, setThyroidSafe] = useState<boolean>(false);

  return (
    <Shell
      badge="Nước Dùng Umami 15 Phút · Không Bột Ngọt"
      title={title}
      subtitle="Nồi 1,5 Lít · Cộng hưởng Umami ~8x"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F9F6F0] border border-[#E5DEC9] p-3">
        <span className="text-xs sm:text-[13px] font-bold text-[#1F2937]">
          Chế độ nguyên liệu:
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setThyroidSafe(false)}
            className={`px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              !thyroidSafe
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC]'
            }`}
          >
            Chuẩn Thực Dưỡng (Có Tảo Biển)
          </button>
          <button
            type="button"
            onClick={() => setThyroidSafe(true)}
            className={`px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              thyroidSafe
                ? 'bg-[#9A3412] text-white border-[#9A3412]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC]'
            }`}
          >
            Không Tảo Biển (An toàn Cường giáp)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
        <div className="bg-white border border-[#DCE4DC] p-3 space-y-1">
          <p className="font-bold text-[#2D5A27]">1. Nguồn Glutamate Tự Nhiên</p>
          <p className="text-[#374151]">
            {thyroidSafe
              ? '100 g cà rốt + 100 g củ cải trắng + 1 quả cà chua chín (hoặc ngưu báng tươi) — giàu glutamate tự nhiên không chứa i-ốt cao.'
              : '1 miếng nhỏ rong biển/tảo biển sạch + 100 g củ cải trắng + 100 g cà rốt cắt khúc.'}
          </p>
        </div>
        <div className="bg-white border border-[#DCE4DC] p-3 space-y-1">
          <p className="font-bold text-[#2D5A27]">2. Nguồn Guanylate Cộng Hưởng</p>
          <p className="text-[#374151]">
            5–6 tai nấm đông cô khô (ngâm nước ấm 15 phút, giữ lại phần nước ngâm trong sạch) giúp nhân cảm nhận vị ngọt Umami lên gấp nhiều lần.
          </p>
        </div>
        <div className="bg-white border border-[#DCE4DC] p-3 space-y-1">
          <p className="font-bold text-[#2D5A27]">3. Nêm Chuẩn Trong 15 Phút</p>
          <p className="text-[#374151]">
            Đun sôi lăn tăn 15 phút với 1,5L nước, nêm 1–1,5 thìa cà phê Bột Nêm Ngưu Báng (bản không tảo biển nếu cường giáp) và vài giọt Nước Tương Thực Dưỡng.
          </p>
        </div>
      </div>
    </Shell>
  );
};

// 20. Bài 40: Checklist Tủ Bếp Thực Dưỡng 30 Ngày Chống Nấm Mốc Aflatoxin
const Pantry30dChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const rules = [
    'Áp dụng quy tắc FIFO (Mua trước – Dùng trước) và chỉ trữ gạo lứt/đậu hạt vừa đủ ăn trong 30–45 ngày.',
    'Chiết gạo lứt, đậu hạt vào hũ thủy tinh nắp gioăng silicone kín khí ngay sau khi mở túi hút chân không.',
    'Đặt tủ đồ khô cách xa bếp lửa (tránh nhiệt) và chậu rửa (giữ độ ẩm tương đối < 70% RH).',
    'Bảo quản gạo lứt đã mở túi, mè rang và các loại hạt giàu dầu trong ngăn mát tủ lạnh (< 10°C) để chống ôi dầu và nấm mốc.',
    'Loại bỏ ngay hạt có mùi hôi dầu, đốm mốc xanh/đen hoặc vón cục — không rửa sơ rồi nấu lại vì Aflatoxin bền nhiệt tới > 260°C.',
  ];
  const [checked, setChecked] = useState<number[]>([0, 1]);
  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  const pct = Math.round((checked.length / rules.length) * 100);

  return (
    <Shell
      badge="Checklist An Toàn Thực Phẩm · Phòng Ngừa Aflatoxin"
      title={title}
      subtitle={`Đạt chuẩn tủ bếp: ${checked.length}/${rules.length} (${pct}%)`}
    >
      <div className="w-full h-2 bg-[#E5DEC9] overflow-hidden">
        <div className="h-full bg-[#2D5A27] transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <div className="space-y-2">
        {rules.map((r, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13.5px] text-[#1F2937] leading-relaxed">{r}</span>
            </button>
          );
        })}
      </div>
      <div className="bg-[#F9F6F0] border border-[#E5DEC9] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#374151]">
        {checked.length >= 4 ? (
          <span className="text-[#2D5A27] font-semibold">
            Rất an toàn! Tủ bếp của bạn đã đáp ứng tiêu chuẩn bảo vệ gan và giữ trọn chất béo tốt trong gạo lứt, đậu hạt dưới khí hậu nóng ẩm Việt Nam.
          </span>
        ) : (
          <span>
            Mẹo bảo quản khí hậu nóng ẩm: Ghi ngày mở túi lên nắp hũ thủy tinh và ưu tiên cất gạo lứt/hạt giàu dầu vào ngăn mát tủ lạnh ngay sau khi bóc.
          </span>
        )}
      </div>
    </Shell>
  );
};

// 21. Bài 41: Bảng theo dõi 3 tam cá nguyệt & mục tiêu đường huyết GDM (ADA 2026)
const GdmTrimesterTrackerWidget: React.FC<{ title: string }> = ({ title }) => {
  const [trimester, setTrimester] = useState<0 | 1 | 2>(0);
  const trimesters = [
    {
      label: 'Tam cá nguyệt 1 (Tuần 1–13)',
      kcal: '+0 kcal/ngày (ưu tiên mật độ vi chất thay vì ăn gấp đôi)',
      focus: 'Folate tự nhiên 600 mcg DFE/ngày (đậu lăng đỏ, đậu đỏ Azuki, rau lá xanh đậm) giúp hỗ trợ ống thần kinh thai nhi; chia 5–6 bữa nhỏ dịu dạ dày khi ốm nghén.',
      carbNote: 'Giữ tối thiểu ≥ 175 g tinh bột lành/ngày (gạo lứt ST25 nấu mềm, cháo yến mạch) để tránh sinh thể ceton.',
    },
    {
      label: 'Tam cá nguyệt 2 (Tuần 14–27)',
      kcal: '+340 kcal/ngày · Bắt đầu tầm soát GDM (tuần 24–28)',
      focus: 'Tăng cường sắt + vitamin C, canxi và đạm hoàn chỉnh (cá nhỏ, trứng, đậu phụ, đậu hạt nảy mầm); áp dụng quy tắc ăn rau trước – đạm giữa – cơm sau.',
      carbNote: 'Phối 50–70% gạo lứt ST25/gạo tím than cùng 1/2 đĩa rau xanh và 1/4 đĩa đạm giúp đường huyết sau ăn êm dịu.',
    },
    {
      label: 'Tam cá nguyệt 3 (Tuần 28–40)',
      kcal: '+452 kcal/ngày · Tăng nhu cầu đạm & chất xơ chống táo bón',
      focus: 'Tăng DHA/omega-3, kẽm, chất xơ hòa tan (yến mạch, đậu lăng đỏ) và uống đủ 2–2,5 lít nước ấm; ăn tối trước khi ngủ ≥ 2,5 giờ để hạn chế trào ngược.',
      carbNote: 'Duy trì 3 bữa chính + 2 bữa phụ (ngũ cốc TAMI không đường, hạt rang không muối) giúp ổn định đường huyết cả đêm.',
    },
  ];
  const current = trimesters[trimester];

  return (
    <Shell badge="Thai Kỳ An Toàn · Chuẩn ADA 2026" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {trimesters.map((t, i) => (
          <button
            key={t.label}
            type="button"
            onClick={() => setTrimester(i as 0 | 1 | 2)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              trimester === i
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="text-xs font-bold uppercase tracking-wider text-[#9A7221]">{current.kcal}</p>
        <p><strong>Trọng tâm dinh dưỡng:</strong> {current.focus}</p>
        <p><strong>Nguyên tắc tinh bột & đường huyết:</strong> {current.carbNote}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center bg-[#EEF5EC] border border-[#2D5A27]/30 p-3 text-xs">
        <div>
          <span className="block text-[#4B5563]">Đói (ADA 2026)</span>
          <strong className="text-[#2D5A27] text-sm">&lt; 95 mg/dL</strong>
        </div>
        <div>
          <span className="block text-[#4B5563]">Sau ăn 1 giờ</span>
          <strong className="text-[#2D5A27] text-sm">&lt; 140 mg/dL</strong>
        </div>
        <div>
          <span className="block text-[#4B5563]">Sau ăn 2 giờ</span>
          <strong className="text-[#2D5A27] text-sm">&lt; 120 mg/dL</strong>
        </div>
      </div>
      <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#DC2626]/40 px-3.5 py-2.5 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <span>
          <strong>Tuyệt đối không áp dụng Thực dưỡng số 7 (chỉ ăn gạo lứt muối mè)</strong> trong thai kỳ; không tự cắt tinh bột dưới 175 g/ngày và luôn theo dõi chỉ số với bác sĩ sản khoa.
        </span>
      </p>
    </Shell>
  );
};

// 22. Bài 42: Checklist 4 trụ cột gọi sữa sau sinh & dấu hiệu cảnh báo viêm tuyến vú
const PostpartumLactationChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const pillars = [
    'Cung – cầu (quan trọng nhất): Cho bé bú đúng khớp ngậm hoặc hút sữa đều 8–10 cữ/24 giờ để duy trì xung Prolactin và Oxytocin.',
    'Bù đủ 2,5–3 lít chất lỏng ấm/ngày: Uống 1 ly nước ấm, canh rau củ hoặc nước gạo lứt rang loãng trước mỗi cữ bú 15–20 phút.',
    'Đủ 3 nhóm chất (+450–500 kcal/ngày): Tinh bột nguyên cám dễ tiêu (gạo lứt ST25/yến mạch), đạm đa dạng (đậu đỏ Azuki, đậu lăng, cá/trứng/đậu hũ) và rau củ chín ấm.',
    'Nghỉ ngơi xen kẽ & giải tỏa căng thẳng: Ngủ tranh thủ cùng giấc bé, giảm stress để tránh cortisol cao ức chế phản xạ xuống sữa.',
  ];
  const [checked, setChecked] = useState<number[]>([0, 1]);
  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));

  return (
    <Shell
      badge="Hậu Sản Khỏe Mạnh · Chuẩn ABM & WHO"
      title={title}
      subtitle={`Đang duy trì ${checked.length}/${pillars.length} trụ cột`}
    >
      <div className="space-y-2">
        {pillars.map((item, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13.5px] text-[#1F2937] leading-relaxed">{item}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#DC2626]/40 px-3.5 py-2.5 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <span>
          <strong>Cờ đỏ cần khám bác sĩ ngay:</strong> Ngực căng cứng đỏ nóng kèm <strong>sốt ≥ 38,5°C</strong> hoặc rét run là dấu hiệu viêm tuyến vú (Mastitis), không tự ý đắp lá hay nặn mạnh.
        </span>
      </p>
    </Shell>
  );
};

// 23. Bài 43: Hướng dẫn tỷ lệ gạo & chất xơ an toàn theo độ tuổi trẻ nhỏ
const PediatricFiberGuideWidget: React.FC<{ title: string }> = ({ title }) => {
  const [ageGroup, setAgeGroup] = useState<'1_3' | '4_6' | '7_10'>('1_3');
  const data = {
    '1_3': {
      label: 'Trẻ 1 – 3 tuổi',
      fiber: '10 – 14 g chất xơ/ngày (theo EFSA / Age + 5)',
      ratio: '80% Gạo Trắng ST25 + 20% Gạo Lứt ST25 (hoặc cháo yến mạch / súp đậu lăng đỏ tách vỏ ninh nhừ)',
      fatRule: 'Bổ sung đủ chất béo tốt (30–40% năng lượng: dầu mè, dầu ô-liu, bơ, trứng, cá béo) giúp phát triển não bộ và hấp thu vitamin A, D, E, K.',
      caution: 'KHÔNG cho ăn 100% gạo lứt thô vì nhanh no giả, thiếu năng lượng tăng trưởng và dư phytate cản hấp thu sắt – kẽm.',
    },
    '4_6': {
      label: 'Trẻ 4 – 6 tuổi',
      fiber: '14 – 16 g chất xơ/ngày',
      ratio: '70% Gạo Trắng ST25 + 30% Gạo Lứt ST25 mềm dẻo; đổi bữa với Bún Gạo Lứt hoặc Mì Spaghetti hữu cơ',
      fatRule: 'Duy trì đủ đạm đa dạng, chất béo lành mạnh và 1–2 cữ trái cây tươi + đậu hạt đã ngâm nấu thật mềm.',
      caution: 'Nêm cực nhạt (tổng muối < 2–3 g/ngày), hạn chế hoàn toàn bột ngọt, đường tinh luyện và bánh kẹo siêu chế biến.',
    },
    '7_10': {
      label: 'Trẻ 7 – 10 tuổi',
      fiber: '16 – 18 g chất xơ/ngày',
      ratio: '50% Gạo Trắng ST25 + 50% Gạo Lứt ST25 (có thể thêm 5–10% gạo lứt đen giàu anthocyanin cho mắt)',
      fatRule: 'Bữa sáng đủ tinh bột chậm + đạm giúp tập trung học tập suốt buổi, tránh đường huyết tụt lúc 10 giờ.',
      caution: 'Luôn ngâm đậu hạt và gạo lứt đủ giờ trước khi nấu để giảm acid phytic, bảo toàn sắt và kẽm cho giai đoạn phát triển.',
    },
  };
  const current = data[ageGroup];

  return (
    <Shell badge="Ăn Dặm & Nhi Khoa · Chuẩn WHO / EFSA" title={title}>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(data) as Array<'1_3' | '4_6' | '7_10'>).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setAgeGroup(k)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              ageGroup === k
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {data[k].label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p><strong>Ngưỡng chất xơ khuyến nghị:</strong> <span className="text-[#2D5A27] font-bold">{current.fiber}</span></p>
        <p><strong>Tỷ lệ cơm/cháo gợi ý:</strong> {current.ratio}</p>
        <p><strong>Chất béo & vi chất thiết yếu:</strong> {current.fatRule}</p>
        <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#DC2626]/35 px-3 py-2">
          <strong>Lưu ý an toàn:</strong> {current.caution}
        </p>
      </div>
    </Shell>
  );
};

// 24. Bài 44: Checklist Bảo vệ Mắt & Trí Não cho Học sinh – Dân Văn phòng
const EyeBrainScreenChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const habits = [
    'Áp dụng quy tắc 20-20-20: Cứ mỗi 20 phút nhìn màn hình, nhìn ra xa 20 feet (~6 mét) trong ít nhất 20 giây để thả lỏng cơ thể mi.',
    'Tận dụng ánh sáng tự nhiên & khoảng cách đọc 35–40 cm; tăng hoạt động ngoài trời giúp giảm nguy cơ tiến triển cận thị ở trẻ.',
    'Phối bộ đôi Anthocyanin (Gạo Lứt Đen Huyền Ngọc / Tím Than) + Lutein–Zeaxanthin (rau lá xanh đậm, trứng) kèm 1 thìa chất béo tốt để tăng hấp thu carotenoid.',
    'Bữa sáng tinh bột chậm (cháo yến mạch, ngũ cốc TAMI không đường) + đạm giúp cung cấp glucose ổn định cho não bộ, tránh buồn ngủ lúc 10h.',
  ];
  const [checked, setChecked] = useState<number[]>([0, 2]);
  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));

  return (
    <Shell
      badge="Mắt Khỏe & Tập Trung · AREDS2 & 20-20-20"
      title={title}
      subtitle={`Hoàn thành ${checked.length}/${habits.length} thói quen`}
    >
      <div className="space-y-2">
        {habits.map((h, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13.5px] text-[#1F2937] leading-relaxed">{h}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#4B5563] bg-[#F9F6F0] border border-[#E5DEC9] px-3.5 py-2">
        Lưu ý: Dinh dưỡng hỗ trợ bảo vệ điểm vàng và sức bền thị giác, không thay thế việc đo khám khúc xạ định kỳ 6 tháng/lần tại bệnh viện mắt.
      </p>
    </Shell>
  );
};

// 25. Bài 45: Bộ kiểm tra Hoán đổi Natri ẩn & Tỷ lệ Kali chuẩn DASH
const DashSodiumPotassiumAuditWidget: React.FC<{ title: string }> = ({ title }) => {
  const [swapped, setSwapped] = useState<number[]>([0, 1]);
  const swaps = [
    {
      oldItem: 'Nước tương thường (~7.000 mg Na / 100 ml)',
      newItem: 'Nước Tương Thực Dưỡng Ít Muối JoySpring (chấm nhẹ 1 thìa cà phê)',
      saving: 'Giảm ~40–50% lượng Natri mỗi bữa chấm',
    },
    {
      oldItem: 'Hạt nêm công nghiệp (~20.000 mg Na / 100 g + MSG)',
      newItem: 'Bột Nêm Rau Củ Hữu Cơ Mỹ / Bột Nêm Ngưu Báng + nấm đông cô',
      saving: 'Tạo vị ngọt Umami tự nhiên mà giảm mạnh muối tinh',
    },
    {
      oldItem: 'Muối mè rắc mặn & đồ muối chua đóng hộp',
      newItem: 'Mè rang giã nhạt (tỷ lệ 15–20 mè : 1 muối hồng) + rau hấp',
      saving: 'Giữ trọn canxi – chất béo tốt, kiểm soát tổng Na < 2.000 mg/ngày',
    },
    {
      oldItem: 'Tinh bột trắng + thiếu đậu hạt giàu Kali',
      newItem: 'Đậu Trắng Kidney (~1.300 mg K / 100 g khô) + Gạo Lứt ST25',
      saving: 'Tăng Kali – Magie tự nhiên giúp cân bằng tỷ lệ Na/K theo chuẩn DASH',
    },
  ];
  const toggle = (idx: number) =>
    setSwapped((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));

  return (
    <Shell
      badge="Chuẩn Huyết Áp DASH · WHO < 5g Muối/Ngày"
      title={title}
      subtitle={`Đã hoán đổi ${swapped.length}/${swaps.length} điểm trong bếp`}
    >
      <div className="space-y-2">
        {swaps.map((s, idx) => {
          const active = swapped.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <div className="text-[13px] space-y-0.5">
                <p className="text-[#6B7280] line-through">{s.oldItem}</p>
                <p className="font-bold text-[#2D5A27]">→ {s.newItem}</p>
                <p className="text-xs text-[#4B5563]">{s.saving}</p>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#DC2626]/40 px-3.5 py-2.5 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <span>
          <strong>Cảnh báo Bệnh Thận Mạn (CKD G3–G5) & thuốc giữ Kali:</strong> Người suy thận hoặc đang dùng thuốc ức chế men chuyển/lợi tiểu giữ Kali <strong>không tự tăng thực phẩm giàu Kali</strong> (như Đậu Trắng Kidney) khi chưa có chỉ định bác sĩ.
        </span>
      </p>
    </Shell>
  );
};

// 26. Bài 46: Bảng tra cứu thời gian Ngâm & Đun sôi 5 loại đậu chuẩn an toàn FDA
const LegumeSoakBoilGuideWidget: React.FC<{ title: string }> = ({ title }) => {
  const [selected, setSelected] = useState<number>(0);
  const legumes = [
    {
      name: 'Đậu Trắng Kidney',
      soak: '8 – 12 giờ (thay nước 1–2 lần, bỏ hoàn toàn nước ngâm)',
      boil: 'Đun sôi bùng 100°C tối thiểu 30 phút (chuẩn FDA), sau đó hạ lửa ninh mềm',
      tip: 'Cảnh báo FDA: Tuyệt đối KHÔNG nấu trực tiếp bằng nồi nấu chậm (slow cooker < 85°C) vì làm tăng độc tính lectin PHA gấp nhiều lần.',
      danger: true,
    },
    {
      name: 'Đậu Đỏ Azuki',
      soak: '6 – 8 giờ (có thể ủ nảy mầm nhẹ 12–24 giờ sau ngâm)',
      boil: 'Đun sôi 100°C trong 10–15 phút, ninh nhỏ lửa 35–45 phút đến khi mềm bở',
      tip: 'Đổ bỏ nước ngâm và nước luộc sôi đầu 5 phút giúp giảm đáng kể đường oligosaccharide gây đầy hơi.',
      danger: false,
    },
    {
      name: 'Đậu Nành Hữu Cơ',
      soak: '8 – 10 giờ (nhiệt độ mát; trời nóng nên ngâm trong ngăn mát tủ lạnh)',
      boil: 'Đun sôi kỹ 100°C ít nhất 15–20 phút sau khi bùng bọt để bất hoạt chất ức chế trypsin',
      tip: 'Sữa đậu nành sôi giả ở ~80°C vẫn còn saponin/trypsin inhibitor — luôn đun sôi thật thêm 10–15 phút ở lửa vừa.',
      danger: false,
    },
    {
      name: 'Đậu Lăng Đỏ tách vỏ',
      soak: 'Không bắt buộc (vo sạch hoặc ngâm nhanh 20–30 phút)',
      boil: 'Nấu sôi nhẹ 12 – 18 phút là chín mềm mịn',
      tip: 'Do đã tách vỏ nên hàm lượng phytate và oligosaccharide thấp nhất, rất dịu bụng cho người mới ăn thực dưỡng và trẻ nhỏ.',
      danger: false,
    },
    {
      name: 'Đậu Hà Lan tách vỏ',
      soak: '2 – 4 giờ (hoặc vo sạch nấu trực tiếp nếu dùng nồi áp suất)',
      boil: 'Ninh 25 – 35 phút (12 phút với nồi áp suất)',
      tip: 'Thêm 1 lát gừng tươi hoặc 1 miếng nhỏ phổ tai khi ninh giúp hương vị ngọt thanh và dễ tiêu hơn.',
      danger: false,
    },
  ];
  const current = legumes[selected];

  return (
    <Shell badge="Khoa Học Ngâm Ủ Đậu · Chuẩn An Toàn FDA" title={title}>
      <div className="flex flex-wrap gap-2">
        {legumes.map((l, idx) => (
          <button
            key={l.name}
            type="button"
            onClick={() => setSelected(idx)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              selected === idx
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {l.name}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p><strong>Thời gian ngâm:</strong> {current.soak}</p>
        <p><strong>Nhiệt độ & thời gian nấu:</strong> <span className="font-semibold text-[#2D5A27]">{current.boil}</span></p>
        <p
          className={`text-xs px-3 py-2 border ${
            current.danger
              ? 'bg-[#FEF2F2] border-[#DC2626]/40 text-[#7F1D1D]'
              : 'bg-[#EEF5EC] border-[#2D5A27]/30 text-[#1F2937]'
          }`}
        >
          <strong>Mẹo tiêu hóa & an toàn:</strong> {current.tip}
        </p>
      </div>
    </Shell>
  );
};

// 27. Bài 47: Checklist 4 bước Tạo Tinh Bột Kháng RS3 An Toàn Tránh Bacillus cereus
const Rs3FoodSafetyChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const steps = [
    'Bước 1 · Làm nguội nhanh (Quy tắc 2 giờ / 1 giờ): Dàn cơm lứt ra khay nông ngay sau khi nấu, cất tủ lạnh trong vòng ≤ 2 giờ (hoặc ≤ 1 giờ nếu nhiệt độ phòng > 32°C).',
    'Bước 2 · Ủ lạnh chuẩn ≤ 4°C trong 12–24 giờ: Đậy kín hộp thủy tinh sạch trong ngăn mát ≤ 4°C để chuỗi amylose tái kết tinh tạo tinh bột kháng RS3.',
    'Bước 3 · Hâm nóng đúng 1 lần duy nhất đạt ≥ 74°C: Hấp cách thủy hoặc quay nóng đều hơi bốc nghi ngút; tuyệt đối không hâm đi hâm lại nhiều lần.',
    'Bước 4 · Dùng hết trong 24–48 giờ: Bỏ ngay nếu cơm có mùi lạ, nhớt bề mặt hoặc từng để ngoài nhiệt độ phòng quá lâu (độc tố cereulide bền nhiệt không bị hủy khi đun lại).',
  ];
  const [checked, setChecked] = useState<number[]>([0, 1]);
  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  const pct = Math.round((checked.length / steps.length) * 100);

  return (
    <Shell
      badge="An Toàn Vi Sinh RS3 · Chuẩn FDA & USDA"
      title={title}
      subtitle={`Tuân thủ an toàn: ${checked.length}/${steps.length} (${pct}%)`}
    >
      <div className="w-full h-2 bg-[#E5DEC9] overflow-hidden">
        <div className="h-full bg-[#2D5A27] transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <div className="space-y-2">
        {steps.map((s, idx) => {
          const active = checked.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-3 border transition-colors flex items-start gap-3 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13.5px] text-[#1F2937] leading-relaxed">{s}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#DC2626]/40 px-3.5 py-2 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <span>
          <strong>Lưu ý vùng nhiệt nguy hiểm (4°C – 60°C):</strong> Độc tố gây nôn <em>cereulide</em> của <em>Bacillus cereus</em> không bị phá hủy bởi nhiệt độ nấu thông thường — kiểm soát thời gian làm nguội nhanh là chìa khóa số 1.
        </span>
      </p>
    </Shell>
  );
};

// 28. Bài 48: Bộ theo dõi 7 ngày Thực hành Nhai Kỹ 25–30 lần & Chánh Niệm Bữa Ăn
const MindfulChewing7DayWidget: React.FC<{ title: string }> = ({ title }) => {
  const [daysDone, setDaysDone] = useState<number[]>([1]);
  const [habits, setHabits] = useState<number[]>([0]);
  const dailyHabits = [
    'Tắt điện thoại / TV trong 20 phút ăn cơm để não nhận đủ tín hiệu no (CCK, GLP-1, PYY).',
    'Đặt đũa xuống giữa mỗi miếng ăn và nhai chậm 25–30 lần cho đến khi cơm gạo lứt chuyển vị ngọt nhẹ.',
    'Không chan canh ngập cơm hoặc uống nhiều nước giữa bữa để tránh nuốt vội chưa nghiền nhỏ hạt.',
  ];
  const toggleDay = (d: number) =>
    setDaysDone((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  const toggleHabit = (idx: number) =>
    setHabits((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));

  return (
    <Shell
      badge="Thực Hành Nhai Kỹ · Kích Hoạt Hormone No Tự Nhiên"
      title={title}
      subtitle={`Đã hoàn thành ${daysDone.length}/7 ngày`}
    >
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#5C646D]">
          1. Đánh dấu tiến độ 7 ngày liên tiếp:
        </p>
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((day) => {
            const active = daysDone.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                    : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
                }`}
              >
                N{day}
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#5C646D]">
          2. 3 quy tắc vàng trong mỗi bữa hôm nay:
        </p>
        {dailyHabits.map((h, idx) => {
          const active = habits.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleHabit(idx)}
              className={`w-full text-left p-2.5 border transition-colors flex items-start gap-2.5 cursor-pointer ${
                active
                  ? 'bg-[#EEF5EC] border-[#2D5A27]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#2D5A27]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#2D5A27] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13px] text-[#1F2937]">{h}</span>
            </button>
          );
        })}
      </div>
    </Shell>
  );
};

// 29. Bài 49: Sàng lọc 6 Chống chỉ định Nhịn ăn Gián đoạn & Khung eTRE 14:10
const IntermittentFastingSafetyScreenWidget: React.FC<{ title: string }> = ({ title }) => {
  const contraindications = [
    'Phụ nữ đang mang thai hoặc cho con bú.',
    'Trẻ em, thanh thiếu niên dưới 18 tuổi đang giai đoạn phát triển.',
    'Người tiểu đường đang tiêm Insulin hoặc uống thuốc hạ đường huyết nhóm Sulfonylurea (nguy cơ tụt đường huyết cấp).',
    'Người có tiền sử rối loạn ăn uống (biếng ăn tâm thần, ăn vô độ) hoặc thể trạng gầy yếu (BMI < 18,5).',
    'Người cao tuổi đang có dấu hiệu suy mòn, mất cơ (Sarcopenia) hoặc mới hồi phục sau bệnh nặng.',
    'Người đang loét dạ dày tiến triển nặng hoặc mắc bệnh mạn tính phải dùng thuốc đúng giờ kèm bữa ăn.',
  ];
  const [flagged, setFlagged] = useState<number[]>([]);
  const toggle = (idx: number) =>
    setFlagged((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  const hasRisk = flagged.length > 0;

  return (
    <Shell
      badge="Sàng Lọc An Toàn Y Khoa · Khung eTRE 14:10"
      title={title}
      subtitle={hasRisk ? 'Không nên áp dụng nhịn ăn gián đoạn' : 'Đủ điều kiện tham khảo eTRE 14:10'}
    >
      <p className="text-xs font-semibold text-[#374151]">
        Tick chọn nếu bạn thuộc bất kỳ nhóm đối tượng nào dưới đây:
      </p>
      <div className="space-y-1.5">
        {contraindications.map((item, idx) => {
          const active = flagged.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full text-left p-2.5 border transition-colors flex items-start gap-2.5 cursor-pointer ${
                active
                  ? 'bg-[#FEF2F2] border-[#DC2626]'
                  : 'bg-white border-[#DCE4DC] hover:border-[#9A3412]'
              }`}
            >
              {active ? (
                <CheckSquare className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
              )}
              <span className="text-[13px] text-[#1F2937]">{item}</span>
            </button>
          );
        })}
      </div>

      {hasRisk ? (
        <div className="bg-[#FEF2F2] border border-[#DC2626]/50 p-3.5 text-xs sm:text-[13px] text-[#7F1D1D] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
          <span>
            <strong>Khuyến nghị DỪNG:</strong> Bạn thuộc nhóm chống chỉ định nhịn ăn gián đoạn. Hãy duy trì đủ 3 bữa chính ấm áp, đều giờ mỗi ngày và trao đổi trực tiếp với bác sĩ điều trị trước khi thay đổi nhịp ăn.
          </span>
        </div>
      ) : (
        <div className="bg-[#EEF5EC] border border-[#2D5A27]/35 p-3.5 text-xs sm:text-[13px] text-[#1F2937] space-y-1">
          <p className="font-bold text-[#2D5A27]">
            Gợi ý khung ăn sớm dịu nhẹ eTRE 14:10 (Ăn 08:00 – 18:00 · Nghỉ tiêu hóa 18:00 – 08:00):
          </p>
          <p>
            <strong>Mở bữa lúc 08:00 theo 3 bước êm bụng:</strong> (1) 1 ly nước ấm / trà thảo mộc không đường → (2) 1 chén canh hoặc rau củ + đạm nhẹ (đậu lăng, đậu phụ, ngũ cốc TAMI không đường) → (3) Tinh bột nguyên cám chậm (gạo lứt ST25 / yến mạch), tránh đồ ngọt tinh luyện gây sốc đường huyết.
          </p>
        </div>
      )}
    </Shell>
  );
};

// 30. Bài 50: Lộ trình 14 ngày Chuyển sang Bếp Thực Dưỡng Hiện Đại Không Sốc Tiêu Hóa
const Starter14DayRoadmapWidget: React.FC<{ title: string }> = ({ title }) => {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const phases = [
    {
      label: 'Ngày 1 – 4 · Làm Quen Nhẹ',
      rice: '70% Gạo Trắng ST25 + 30% Gạo Lứt ST25 (ngâm gạo lứt trước 2–4 giờ)',
      fiber: 'Tăng dần +5 g chất xơ/tuần · Uống đủ 1,5 – 2,0 lít nước ấm/ngày',
      swap: 'Thay hạt nêm công nghiệp bằng Bột Nêm Ngưu Báng & Nước Tương Thực Dưỡng; chưa ăn đậu hạt nguyên vỏ nhiều ngay.',
    },
    {
      label: 'Ngày 5 – 9 · Nâng Tỷ Lệ 50:50',
      rice: '50% Gạo Trắng ST25 + 50% Gạo Lứt ST25 mềm dẻo',
      fiber: 'Bổ sung 2–3 bữa/tuần Đậu Lăng Đỏ tách vỏ hoặc Đậu Đỏ Azuki ngâm kỹ; áp dụng nhai chậm 25–30 lần',
      swap: 'Thay bữa sáng bánh ngọt bằng Cháo Yến Mạch 3 phút hoặc 1 gói Bột Ngũ Cốc TAMI Không Đường + rau củ hấp.',
    },
    {
      label: 'Ngày 10 – 14 · Ổn Định Bếp Lành',
      rice: '70% Gạo Lứt ST25 + 20% Gạo Trắng ST25 + 10% Gạo Lứt Đen Huyền Ngọc',
      fiber: 'Đạt ổn định 25–30 g chất xơ tự nhiên/ngày · Hệ vi sinh đường ruột êm ái, không đầy hơi',
      swap: 'Duy trì tủ bếp 5 món khởi đầu + quy tắc bảo quản hũ thủy tinh ngăn mát; linh hoạt 80% thực dưỡng sạch – 20% hài hòa cuộc sống.',
    },
  ];
  const current = phases[phase];

  return (
    <Shell badge="Lộ Trình 14 Ngày · Không Sốc Tiêu Hóa" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {phases.map((p, idx) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setPhase(idx as 0 | 1 | 2)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              phase === idx
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p><strong>Tỷ lệ nồi cơm ST25:</strong> <span className="font-bold text-[#2D5A27]">{current.rice}</span></p>
        <p><strong>Chất xơ & nước ấm:</strong> {current.fiber}</p>
        <p><strong>Hoán đổi bếp sạch:</strong> {current.swap}</p>
      </div>
      <p className="text-xs text-[#2D5A27] bg-[#EEF5EC] border border-[#2D5A27]/30 px-3.5 py-2">
        <strong>Bộ 5 món khởi đầu khuyên dùng:</strong> Gạo Lứt ST25 Export · Gạo Trắng ST25 6 Tháng · Đậu Lăng Đỏ Hữu Cơ · Bột Nêm Ngưu Báng · Bột Ngũ Cốc TAMI Không Đường.
      </p>
    </Shell>
  );
};

// ============================================================================
// GÓI 4 (BÀI 51–60) INTERACTIVE WIDGETS
// ============================================================================

// 31. Bài 51: Bảng kiểm tra thói quen PCOS chuẩn Guideline 2023
const PcosLifestyleChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const items = [
    'Thay trà sữa / bánh trắng bằng tinh bột chậm GI thấp (Yến mạch Markal, Gạo lứt ST25, TAMI Không Đường).',
    'Nạp ≥25 g chất xơ/ngày từ rau lá xanh, đậu hạt và ngũ cốc nguyên cám (ăn rau trước khi ăn cơm).',
    'Duy trì 2–3 bữa/tuần thực phẩm từ Đậu Nành Hữu Cơ không đường giàu isoflavone tự nhiên.',
    'Vận động 150–300 phút/tuần aerobic kết hợp ít nhất 2 buổi/tuần tập kháng lực tăng độ nhạy insulin cơ.',
    'Ngủ đủ giấc trước 23h và KHÔNG cắt calo cực đoan hay tự ý bỏ thuốc bác sĩ Sản – Nội tiết kê đơn.',
  ];
  const [checked, setChecked] = useState<boolean[]>([true, true, false, false, false]);
  const done = checked.filter(Boolean).length;

  return (
    <Shell badge="Guideline PCOS Quốc Tế 2023" title={title}>
      <div className="space-y-2">
        {items.map((text, idx) => (
          <label
            key={text}
            className="flex items-start gap-2.5 bg-white border border-[#E5DEC9] px-3.5 py-2.5 cursor-pointer hover:border-[#2D5A27] transition-colors"
          >
            <input
              type="checkbox"
              checked={checked[idx]}
              onChange={() =>
                setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
              }
              className="mt-0.5 accent-[#2D5A27]"
            />
            <span className="text-[13.5px] text-[#1F2937] leading-snug">{text}</span>
          </label>
        ))}
      </div>
      <div className="bg-[#EEF5EC] border border-[#2D5A27]/30 px-3.5 py-2.5 text-xs text-[#2D5A27] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Mức đạt chuẩn PCOS 2023:</strong> {done} / {items.length} trụ cột lối sống.
        </span>
        <span className="font-semibold">
          {done >= 4
            ? 'Nền tảng ổn định insulin rất tốt — duy trì tái khám OGTT & mỡ máu định kỳ.'
            : 'Hãy ưu tiên thêm bữa phụ không đường và 2 buổi tập kháng lực mỗi tuần.'}
        </span>
      </div>
    </Shell>
  );
};

// 32. Bài 52: Checklist sức khỏe Tim mạch – Tuyến tiền liệt nam giới 40+
const Mens40PlusProstateCardioChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const [ageBand, setAgeBand] = useState<'40-54' | '55-69' | '70+'>('40-54');
  const [familyRisk, setFamilyRisk] = useState(false);

  const guidance =
    ageBand === '40-54'
      ? familyRisk
        ? 'Có tiền sử gia đình (cha/anh em ruột): nên trao đổi sớm với bác sĩ Tiết niệu về kế hoạch theo dõi PSA từ tuổi 45–50.'
        : 'Tập trung kiểm soát huyết áp, LDL-C, vòng eo và xây dựng thói quen ăn 90 g ngũ cốc nguyên hạt + cà chua chín + đậu nành + hạt bí.'
      : ageBand === '55-69'
        ? 'Nhóm tuổi khuyến nghị USPSTF nên thảo luận cá thể hóa với bác sĩ về lợi ích – rủi ro của xét nghiệm tầm soát PSA.'
        : 'Không tầm soát PSA đại trà theo khuyến nghị chung; chỉ xét nghiệm và theo dõi khi có triệu chứng đường tiểu dưới (IPSS) hoặc chỉ định bác sĩ.';

  return (
    <Shell badge="Tim Mạch & Tuyến Tiền Liệt Nam 40+" title={title}>
      <div className="flex flex-wrap gap-2">
        {(['40-54', '55-69', '70+'] as const).map((band) => (
          <button
            key={band}
            type="button"
            onClick={() => setAgeBand(band)}
            className={`px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              ageBand === band
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            Độ tuổi {band}
          </button>
        ))}
        <label className="inline-flex items-center gap-2 px-3 py-2 text-xs bg-white border border-[#E5DEC9] cursor-pointer">
          <input
            type="checkbox"
            checked={familyRisk}
            onChange={(e) => setFamilyRisk(e.target.checked)}
            className="accent-[#2D5A27]"
          />
          <span>Có cha/anh em ruột từng mắc bệnh tuyến tiền liệt</span>
        </label>
      </div>
      <div className="bg-white border border-[#E5DEC9] p-3.5 space-y-2 text-[13.5px] text-[#1F2937]">
        <p><strong>Khuyến nghị tầm soát (USPSTF):</strong> {guidance}</p>
        <p className="text-xs text-[#374151]">
          <strong>Bộ 4 thực phẩm chuẩn mỗi tuần:</strong> Cà chua nấu chín kèm dầu thực vật (lycopene) · 10 g hạt bí ngô / Bột TAMI (kẽm) · Đậu Nành Hữu Cơ không đường (không làm giảm testosterone) · 90 g/ngày ngũ cốc nguyên hạt (Gạo Lứt Đen Huyền Ngọc / ST25).
        </p>
      </div>
    </Shell>
  );
};

// 33. Bài 53: Bảng chọn thực phẩm kháng viêm thực vật & giới hạn SFA ≤10% WHO
const AntiInflammatoryJointGuideWidget: React.FC<{ title: string }> = ({ title }) => {
  const [group, setGroup] = useState<'polyphenol' | 'fats' | 'warm'>('polyphenol');
  const data = {
    polyphenol: {
      heading: 'Nhóm Polyphenol & Tinh Bột Chậm (Plants for Joints)',
      pick: 'Gạo Lứt Đen Huyền Ngọc giàu anthocyanin, yến mạch nguyên cám, đậu lăng đỏ, bông cải xanh và rau lá xanh đậm.',
      avoid: 'Đường tinh luyện, bánh kẹo ngọt, nước ngọt có ga và cơm trắng khẩu phần quá lớn dễ kích hoạt CRP & IL-6.',
      tip: 'Giảm 1 kg cân nặng giúp giảm ~3–4 kg lực tải trực tiếp lên ổ khớp gối mỗi bước đi.',
    },
    fats: {
      heading: 'Nhóm Chất Béo Chuẩn WHO 2023 (SFA ≤10% năng lượng)',
      pick: 'Dầu mè, dầu ô liu ép lạnh, hạt óc chó/hạt lanh giàu omega-3 ALA; dùng Dầu Dừa Ép Lạnh lượng nhỏ (1–2 thìa cà phê/bữa) để áp chảo hoặc tạo hương thơm.',
      avoid: 'Mỡ động vật chiên đi chiên lại, đồ chiên ngập dầu nhiệt cao và chất béo chuyển hóa công nghiệp.',
      tip: 'Với người có LDL-C cao, ưu tiên dầu thực vật không bão hòa là chủ lực và giữ tổng chất béo bão hòa dưới 10% calo ngày.',
    },
    warm: {
      heading: 'Nhóm Gia Vị Ấm & Thức Uống Giao Mùa (Ôn Thông Kinh Lạc)',
      pick: 'Gừng tươi, nghệ tươi, tiêu đen nhẹ, Trà Rau Củ Túi Lọc và Canh Dưỡng Sinh uống ấm.',
      avoid: 'Rượu bia, nước đá lạnh và thực phẩm đông y trôi nổi không nhãn mác dễ trộn corticoid.',
      tip: 'Khẩu phần kháng viêm đồng hành cùng vận động nhẹ — tuyệt đối KHÔNG tự bỏ thuốc DMARDs/sinh học của bác sĩ.',
    },
  }[group];

  return (
    <Shell badge="Kháng Viêm Thực Vật · Chuẩn WHO" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {[
          { key: 'polyphenol' as const, label: '1. Polyphenol & Ngũ cốc' },
          { key: 'fats' as const, label: '2. Chất béo ≤10% WHO' },
          { key: 'warm' as const, label: '3. Gia vị & Đồ uống ấm' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setGroup(tab.key)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              group === tab.key
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="font-bold text-[#2D5A27]">{data.heading}</p>
        <p><strong className="text-[#2D5A27]">Ưu tiên:</strong> {data.pick}</p>
        <p><strong className="text-[#991B1B]">Hạn chế:</strong> {data.avoid}</p>
        <p className="text-xs bg-[#FAF7F2] border border-[#E5DEC9] px-3 py-2 text-[#4B5563]">
          <strong>Ghi nhớ thực hành:</strong> {data.tip}
        </p>
      </div>
    </Shell>
  );
};

// 34. Bài 54: Nhật ký tác nhân đau đầu 4 tuần & Bảng dấu hiệu đỏ SNNOOP10
const MigraineDiaryRedflagsWidget: React.FC<{ title: string }> = ({ title }) => {
  const triggers = [
    'Bỏ bữa sáng / để bụng đói quá 4–5 giờ',
    'Uống thiếu nước (<1,5 L/ngày)',
    'Thiếu ngủ hoặc lệch giờ ngủ cuối tuần',
    'Thức ăn siêu chế biến nhiều muối/nitrat/rượu vang',
    'Căng thẳng kéo dài / thay đổi caffeine đột ngột',
  ];
  const [selected, setSelected] = useState<boolean[]>([true, false, false, false, false]);
  const [showRedFlags, setShowRedFlags] = useState(true);

  return (
    <Shell badge="Nhật Ký Migraine & SNNOOP10" title={title}>
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#374151] uppercase tracking-wider">
          Tích chọn yếu tố bạn thường gặp trước cơn đau đầu:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {triggers.map((item, idx) => (
            <label
              key={item}
              className="flex items-start gap-2 bg-white border border-[#E5DEC9] px-3 py-2 text-xs text-[#1F2937] cursor-pointer hover:border-[#2D5A27]"
            >
              <input
                type="checkbox"
                checked={selected[idx]}
                onChange={() =>
                  setSelected((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                }
                className="mt-0.5 accent-[#2D5A27]"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-xs text-[#2D5A27] font-semibold">
          Đã đánh dấu {selected.filter(Boolean).length} tác nhân cần ưu tiên ổn định trong 4 tuần tới.
        </span>
        <button
          type="button"
          onClick={() => setShowRedFlags((v) => !v)}
          className="px-3 py-1.5 text-xs font-bold border border-[#B91C1C] text-[#991B1B] bg-[#FEF2F2] cursor-pointer"
        >
          {showRedFlags ? 'Ẩn dấu hiệu đỏ SNNOOP10' : 'Xem dấu hiệu đỏ SNNOOP10'}
        </button>
      </div>
      {showRedFlags && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-xs text-[#7F1D1D] space-y-1">
          <p className="font-bold uppercase tracking-wider">
            Cấp cứu Thần kinh ngay nếu có bất kỳ dấu hiệu SNNOOP10 nào:
          </p>
          <p>• Đau đầu "sét đánh" đạt cực đại trong &lt;1 phút · Sốt kèm cứng cổ · Yếu liệt tay chân, nói khó, nhìn đôi.</p>
          <p>• Đau đầu kiểu mới sau tuổi 50 · Đau sau chấn thương đầu · Đau khi mang thai/hậu sản hoặc có bệnh ác tính/suy miễn dịch.</p>
        </div>
      )}
    </Shell>
  );
};

// 35. Bài 55: Checklist 4 trụ cột nuôi nang tóc & Cảnh báo Biotin FDA
const HairNailNutritionChecklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const pillars = [
    {
      label: 'Đủ Đạm sạch mỗi bữa (tạo Keratin)',
      detail: 'Đậu Đỏ Azuki, Đậu Lăng Đỏ, Bột Ngũ Cốc TAMI — không ăn kiêng ép cân chỉ ăn rau luộc.',
    },
    {
      label: 'Dự trữ Sắt (Ferritin) + Vitamin C',
      detail: 'Nếp Cẩm Nguyên Cám + đậu đỏ kèm trái cây giàu Vitamin C; tách trà đặc xa bữa ăn 1–2 giờ.',
    },
    {
      label: 'Kẽm tự nhiên từ hạt',
      detail: 'Hạt bí ngô, ngũ cốc nảy mầm — tránh tự uống viên kẽm >40 mg/ngày kéo dài.',
    },
    {
      label: 'An toàn Biotin theo FDA (30 mcg sinh lý)',
      detail: 'KHÔNG lạm dụng viên biotin 20–100 mg; báo bác sĩ và ngưng biotin trước khi xét nghiệm Troponin tim mạch hoặc tuyến giáp (TSH/FT4).',
    },
  ];
  const [checked, setChecked] = useState<boolean[]>([true, false, false, true]);

  return (
    <Shell badge="Nuôi Nang Tóc & Cảnh Báo FDA Biotin" title={title}>
      <div className="space-y-2">
        {pillars.map((p, idx) => (
          <label
            key={p.label}
            className="flex items-start gap-2.5 bg-white border border-[#E5DEC9] px-3.5 py-2.5 cursor-pointer hover:border-[#2D5A27]"
          >
            <input
              type="checkbox"
              checked={checked[idx]}
              onChange={() =>
                setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
              }
              className="mt-1 accent-[#2D5A27]"
            />
            <span className="text-xs sm:text-[13.5px] text-[#1F2937]">
              <strong className="text-[#2D5A27]">{p.label}:</strong> {p.detail}
            </span>
          </label>
        ))}
      </div>
      <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2">
        <strong>Nhịp phục hồi sinh học:</strong> Sau khi đủ đạm – sắt – kẽm và ổn định stress, rụng tóc Telogen Effluvium thường giảm sau 2–3 tháng và tóc con mọc rõ sau 4–6 tháng.
      </p>
    </Shell>
  );
};

// 36. Bài 56: Checklist Vali Thực dưỡng 3 phút & Mẹo gọi món sạch khi đi công tác
const TravelMacrobioticPacklistWidget: React.FC<{ title: string }> = ({ title }) => {
  const packItems = [
    '3–5 ly Cháo Gạo Lứt Rong Biển (45g) — khô gọn, mang lên hành lý xách tay dễ dàng.',
    '2–3 gói Cháo Yến Mạch Tâm Minh (50g) cho bữa sáng giàu chất xơ hòa tan tại khách sạn.',
    '5–7 gói lẻ Bột Ngũ Cốc TAMI Không Đường (18g) chống đói giờ họp / chờ sân bay.',
    'Bình nước cá nhân — duy trì đủ 1,5–2,0 lít nước sạch đóng chai mỗi ngày di chuyển.',
    'Quy tắc nhà hàng: gọi 1 đĩa rau luộc/hấp ăn trước, chọn món hấp/luộc, giảm 1/2 nước chấm.',
  ];
  const [packed, setPacked] = useState<boolean[]>([true, true, true, false, false]);
  const count = packed.filter(Boolean).length;

  return (
    <Shell badge="Vali Thực Dưỡng 3 Phút · Không Táo Bón" title={title}>
      <div className="space-y-2">
        {packItems.map((item, idx) => (
          <label
            key={item}
            className="flex items-start gap-2.5 bg-white border border-[#E5DEC9] px-3.5 py-2.5 cursor-pointer hover:border-[#2D5A27]"
          >
            <input
              type="checkbox"
              checked={packed[idx]}
              onChange={() =>
                setPacked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
              }
              className="mt-0.5 accent-[#2D5A27]"
            />
            <span className="text-[13.5px] text-[#1F2937]">{item}</span>
          </label>
        ))}
      </div>
      <p className="text-xs font-semibold text-[#2D5A27] bg-[#EEF5EC] border border-[#2D5A27]/30 px-3.5 py-2">
        Đã sẵn sàng {count} / {packItems.length} hạng mục cho chuyến công tác / du lịch êm bụng!
      </p>
    </Shell>
  );
};

// 37. Bài 57: Thực đơn tương tác Reset nhẹ bụng 3 ngày sau Lễ Tết
const PostHoliday3DayResetWidget: React.FC<{ title: string }> = ({ title }) => {
  const [day, setDay] = useState<0 | 1 | 2>(0);
  const plan = [
    {
      label: 'Ngày 1 · Giải Tải Tỳ Vị',
      morning: '1 ly Bột Sắn Dây nấu chín trong suốt (ấm, không đường) hoặc cháo gạo lứt loãng.',
      main: 'Rau củ hấp (củ cải trắng, cà rốt, bông cải xanh) + 1/2 bát cơm Gạo Lứt ST25 nhai kỹ.',
      drink: '2 tách Canh Dưỡng Sinh Hòa Tan uống ấm vào sáng sớm và giữa chiều.',
    },
    {
      label: 'Ngày 2 · Khôi Phục Chất Xơ',
      morning: '1 bát Cháo Yến Mạch Tâm Minh ấm nóng giàu beta-glucan.',
      main: 'Phở Lứt Đỏ nấu nước dùng rau củ nấm đông cô thanh ngọt, nhiều rau xanh ăn trước.',
      drink: 'Nước lọc ấm rải đều + Trà Rau Củ Túi Lọc không đường.',
    },
    {
      label: 'Ngày 3 · Trở Về Nhịp Cân Bằng',
      morning: '1 ly Bột Ngũ Cốc TAMI Không Đường pha ấm.',
      main: 'Cơm Gạo Lứt ST25 + Đậu Lăng Đỏ hầm mềm + rau lá xanh luộc (áp dụng thứ tự Rau → Đạm → Cơm).',
      drink: 'Đủ 1,5–2,0 L nước/ngày + đi bộ nhẹ 20 phút sau ăn.',
    },
  ][day];

  return (
    <Shell badge="Reset 3 Ngày Sau Lễ Tết · Không Nhịn Đói" title={title}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {['Ngày 1 · Giải tải', 'Ngày 2 · Khôi phục xơ', 'Ngày 3 · Cân bằng'].map((lbl, idx) => (
          <button
            key={lbl}
            type="button"
            onClick={() => setDay(idx as 0 | 1 | 2)}
            className={`px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              day === idx
                ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
                : 'bg-white text-[#1F2937] border-[#DCE4DC] hover:border-[#2D5A27]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>
      <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
        <p className="font-bold text-[#2D5A27]">{plan.label}</p>
        <p><strong>Bữa sáng nhẹ bụng:</strong> {plan.morning}</p>
        <p><strong>Bữa trưa &amp; tối thanh đạm:</strong> {plan.main}</p>
        <p><strong>Thức uống &amp; vận động:</strong> {plan.drink}</p>
      </div>
    </Shell>
  );
};

// 38. Bài 58: Công cụ ước tính nhu cầu nước chuẩn EFSA/IOM & Thang màu nước tiểu
const HydrationUrineColorGuideWidget: React.FC<{ title: string }> = ({ title }) => {
  const [sex, setSex] = useState<'female' | 'male'>('female');
  const [urine, setUrine] = useState<'clear' | 'straw' | 'dark'>('straw');

  const efsa = sex === 'female' ? '2,0 lít/ngày' : '2,5 lít/ngày';
  const iom = sex === 'female' ? '2,7 lít/ngày' : '3,7 lít/ngày';
  const drinksTarget = sex === 'female' ? '1,6 – 2,0 lít' : '2,0 – 2,5 lít';

  const urineAdvice = {
    clear: {
      badge: 'Trong vắt liên tục',
      note: 'Có thể bạn đang uống hơi dư hoặc uống dồn quá nhanh. Giảm tốc độ uống, tránh ép uống 3–4+ L gây loãng natri máu.',
      tone: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]',
    },
    straw: {
      badge: 'Vàng rơm nhạt · Đạt chuẩn',
      note: 'Mức hydrat hóa lý tưởng! Duy trì uống từng ngụm nhỏ nước ấm hoặc Trà Rau Củ không caffeine rải đều cả ngày.',
      tone: 'bg-[#EEF5EC] border-[#2D5A27]/30 text-[#2D5A27]',
    },
    dark: {
      badge: 'Vàng đậm / Sẫm màu · Đang thiếu nước',
      note: 'Bổ sung dần từng ngụm 150–200 ml nước ấm hoặc canh thanh; rất cần thiết khi ăn gạo lứt giàu chất xơ để ngừa táo bón.',
      tone: 'bg-[#FEF3C7] border-[#F59E0B]/50 text-[#92400E]',
    },
  }[urine];

  return (
    <Shell badge="Chuẩn EFSA / IOM & Thang Màu Nước Tiểu" title={title}>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSex('female')}
          className={`px-3.5 py-2 text-xs font-bold border cursor-pointer ${
            sex === 'female'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Nữ trưởng thành
        </button>
        <button
          type="button"
          onClick={() => setSex('male')}
          className={`px-3.5 py-2 text-xs font-bold border cursor-pointer ${
            sex === 'male'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Nam trưởng thành
        </button>
      </div>
      <div className="bg-white border border-[#E5DEC9] p-3.5 text-xs sm:text-[13.5px] text-[#1F2937] space-y-1.5">
        <p><strong>Tổng lượng nước chuẩn EFSA:</strong> {efsa} · <strong>Chuẩn IOM:</strong> {iom} (gồm ~20–30% từ canh, cháo, rau củ).</p>
        <p><strong>Phần đồ uống trực tiếp (nước ấm, Trà Rau Củ):</strong> khoảng <strong className="text-[#2D5A27]">{drinksTarget}/ngày</strong>.</p>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#374151]">Kiểm tra nhanh theo màu nước tiểu:</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'clear' as const, label: 'Trong vắt', swatch: 'bg-[#F8FAFC]' },
            { key: 'straw' as const, label: 'Vàng rơm nhạt', swatch: 'bg-[#FEF9C3]' },
            { key: 'dark' as const, label: 'Vàng đậm/sẫm', swatch: 'bg-[#D97706]' },
          ].map((u) => (
            <button
              key={u.key}
              type="button"
              onClick={() => setUrine(u.key)}
              className={`p-2 text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer ${
                urine === u.key
                  ? 'border-[#2D5A27] ring-1 ring-[#2D5A27] bg-white'
                  : 'border-[#E5DEC9] bg-white'
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border border-black/15 shrink-0 ${u.swatch}`} />
              <span>{u.label}</span>
            </button>
          ))}
        </div>
        <div className={`border px-3.5 py-2.5 text-xs ${urineAdvice.tone}`}>
          <strong>{urineAdvice.badge}:</strong> {urineAdvice.note}
        </div>
      </div>
    </Shell>
  );
};

// 39. Bài 59: Sơ đồ đối chiếu Cơ chế Gan Pha I – Pha II sinh lý vs. Bẫy Detox cực đoan
const LiverDetoxMythVsScienceWidget: React.FC<{ title: string }> = ({ title }) => {
  const [view, setView] = useState<'science' | 'myths'>('science');

  return (
    <Shell badge="Giải Ảo Detox · Sinh Hóa Gan Pha I–II" title={title}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setView('science')}
          className={`px-3 py-2 text-xs font-bold border cursor-pointer ${
            view === 'science'
              ? 'bg-[#2D5A27] text-white border-[#2D5A27]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Gan Pha I – Pha II Sinh Lý (Khoa học)
        </button>
        <button
          type="button"
          onClick={() => setView('myths')}
          className={`px-3 py-2 text-xs font-bold border cursor-pointer ${
            view === 'myths'
              ? 'bg-[#991B1B] text-white border-[#991B1B]'
              : 'bg-white text-[#1F2937] border-[#DCE4DC]'
          }`}
        >
          Bẫy Detox Cực Đoan &amp; Thụt Tháo
        </button>
      </div>
      {view === 'science' ? (
        <div className="bg-white border border-[#E5DEC9] p-4 space-y-2 text-[13.5px] text-[#1F2937]">
          <p><strong className="text-[#2D5A27]">Pha I (CYP450):</strong> Gan biến đổi hợp chất tan trong dầu thành dạng trung gian; cần polyphenol từ rau họ cải (bông cải xanh, cải bắp) &amp; Canh Dưỡng Sinh.</p>
          <p><strong className="text-[#2D5A27]">Pha II (Liên hợp thải trừ):</strong> Gắn glutathione, glycine, cysteine để thải qua mật &amp; thận — bắt buộc cần đủ đạm sạch từ Đậu Hà Lan Markal, đậu lăng, ngũ cốc.</p>
          <p><strong className="text-[#2D5A27]">Đầu ra đại tràng:</strong> Chất xơ tự nhiên ≥25 g/ngày (Tami Green, gạo lứt, rau củ) gắn axit mật và đào thải đều đặn an toàn.</p>
        </div>
      ) : (
        <div className="bg-[#FEF2F2] border border-[#FECACA] p-4 space-y-2 text-[13.5px] text-[#7F1D1D]">
          <p><strong>Thụt tháo cà phê (CẤM TUYỆT ĐỐI):</strong> Y văn PMC7145153 ghi nhận ca viêm đại trực tràng xuất huyết cấp, bỏng niêm mạc, thủng ruột và nhiễm trùng huyết.</p>
          <p><strong>Nhịn ăn chỉ uống nước ép / chanh ớt 7 ngày:</strong> Không có RCT chứng minh thải độc (Klein &amp; Kiat 2015); gây thiếu axit amin cho Gan Pha II, mất nước và tụt đường huyết.</p>
          <p><strong>Trà xổ detox không kiểm định:</strong> Nguy cơ tổn thương gan do thảo dược (DILI) và rối loạn điện giải.</p>
        </div>
      )}
    </Shell>
  );
};

// 40. Bài 60: Bảng tự kiểm tra 7 Hiểu lầm Thực dưỡng — Ăn lành khoa học hay cực đoan?
const ModernMacrobiotics7MythsQuizWidget: React.FC<{ title: string }> = ({ title }) => {
  const myths = [
    {
      q: '1. Gạo lứt muối mè có thể chữa khỏi ung thư mà không cần phẫu thuật/hóa trị?',
      fact: 'SAI — PMC6220645 & AICR khẳng định không có bằng chứng thực dưỡng chữa khỏi ung thư; thực dưỡng chỉ hỗ trợ dự phòng và đồng hành cùng bác sĩ.',
    },
    {
      q: '2. Đã ăn thực dưỡng là bắt buộc ăn 100% gạo lứt khô cứng quanh năm?',
      fact: 'SAI — Có thể phối linh hoạt Gạo Trắng ST25 + Gạo Lứt ST25, cháo yến mạch, bún phở lứt tùy lứa tuổi và dạ dày.',
    },
    {
      q: '3. Thực dưỡng cấm tuyệt đối trái cây, trứng và cá sạch?',
      fact: 'SAI — Thực dưỡng Hiện đại mang tính plant-forward linh hoạt (70–80% thực vật nguyên bản), không giáo điều cực đoan.',
    },
    {
      q: '4. Nêm thật nhiều tương tamari và muối mè mặn mới "dương hóa" cơ thể?',
      fact: 'SAI — Ăn mặn làm tăng huyết áp và hại thận; luôn giữ Natri <2.000 mg/ngày theo chuẩn WHO.',
    },
    {
      q: '5. Trẻ sơ sinh và trẻ nhỏ ăn thực dưỡng hà khắc càng sớm càng khỏe?',
      fact: 'SAI — PubMed 2801586 cảnh báo nguy cơ thiếu B12, sắt, vitamin D, canxi và suy dinh dưỡng nặng ở trẻ nhỏ.',
    },
    {
      q: '6. Sụt cân nhanh, rụng tóc, mất kinh khi ăn kiêng là "phản ứng thải độc tốt"?',
      fact: 'SAI — Đó là dấu hiệu báo động suy dinh dưỡng và thiếu hụt năng lượng/vi chất, cần điều chỉnh và đi khám ngay.',
    },
    {
      q: '7. Thực dưỡng rất tốn thời gian, người đi làm bận rộn không theo nổi?',
      fact: 'SAI — Cháo sấy thăng hoa, ngũ cốc nảy mầm gói lẻ và bột nêm rau củ sạch giúp chuẩn bị bữa lành trong 3–15 phút.',
    },
  ];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <Shell badge="Tuyên Ngôn Thực Dưỡng Hiện Đại · 60 Bài" title={title}>
      <div className="space-y-2">
        {myths.map((m, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={m.q} className="bg-white border border-[#E5DEC9]">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs sm:text-[13.5px] font-bold text-[#1F2937] hover:text-[#2D5A27] cursor-pointer"
              >
                <span>{m.q}</span>
                <span className="text-[11px] font-bold text-[#9A7221] shrink-0">
                  {isOpen ? 'Thu gọn' : 'Giải mã'}
                </span>
              </button>
              {isOpen && (
                <div className="px-3.5 pb-3 pt-1 text-xs sm:text-[13px] text-[#2D5A27] bg-[#F9FBF8] border-t border-[#EEF2EB]">
                  {m.fact}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

export const HealthInteractiveWidget: React.FC<HealthInteractiveWidgetProps> = ({
  type,
  title,
}) => {
  const cleanType = type.trim().toLowerCase();
  const displayTitle = title?.trim() || 'Công Cụ Thực Hành Thực Dưỡng Khoa Học';

  switch (cleanType) {
    case 'checklist_sleep':
      return <ChecklistSleepWidget title={displayTitle} />;
    case 'self_check_stress_glucose':
      return <SelfCheckStressGlucoseWidget title={displayTitle} />;
    case 'thyroid_selector':
      return <ThyroidSelectorWidget title={displayTitle} />;
    case 'perimenopause_12w':
      return <Perimenopause12WWidget title={displayTitle} />;
    case 'iron_pairing_guide':
      return <IronPairingGuideWidget title={displayTitle} />;
    case 'plate_50_25_25':
      return <Plate502525Widget title={displayTitle} />;
    case 'kidney_tier_checker':
      return <KidneyTierCheckerWidget title={displayTitle} />;
    case 'seasonal_immunity_menu':
      return <SeasonalImmunityMenuWidget title={displayTitle} />;
    case 'ibs_two_phase_matrix':
      return <IbsTwoPhaseMatrixWidget title={displayTitle} />;
    case 'anti_ages_checklist':
      return <AntiAgesChecklistWidget title={displayTitle} />;
    case 'protein_calculator_seniors':
      return <ProteinCalculatorSeniorsWidget title={displayTitle} />;
    case 'office_energy_schedule':
      return <OfficeEnergyScheduleWidget title={displayTitle} />;
    case 'family_noodle_5days':
      return <FamilyNoodle5DaysWidget title={displayTitle} />;
    case 'rice_ratio_selector':
      return <RiceRatioSelectorWidget title={displayTitle} />;
    case 'recovery_3stages':
      return <Recovery3StagesWidget title={displayTitle} />;
    case 'label_scanner_30s':
      return <LabelScanner30sWidget title={displayTitle} />;
    case 'four_seasons_selector':
      return <FourSeasonsSelectorWidget title={displayTitle} />;
    case 'cooking_temp_guide':
      return <CookingTempGuideWidget title={displayTitle} />;
    case 'umami_broth_15m':
      return <UmamiBroth15mWidget title={displayTitle} />;
    case 'pantry_30d_checklist':
      return <Pantry30dChecklistWidget title={displayTitle} />;
    case 'gdm_trimester_tracker':
      return <GdmTrimesterTrackerWidget title={displayTitle} />;
    case 'postpartum_lactation_checklist':
      return <PostpartumLactationChecklistWidget title={displayTitle} />;
    case 'pediatric_fiber_guide':
      return <PediatricFiberGuideWidget title={displayTitle} />;
    case 'eye_brain_screen_checklist':
      return <EyeBrainScreenChecklistWidget title={displayTitle} />;
    case 'dash_sodium_potassium_audit':
      return <DashSodiumPotassiumAuditWidget title={displayTitle} />;
    case 'legume_soak_boil_guide':
      return <LegumeSoakBoilGuideWidget title={displayTitle} />;
    case 'rs3_food_safety_checklist':
      return <Rs3FoodSafetyChecklistWidget title={displayTitle} />;
    case 'mindful_chewing_7day':
      return <MindfulChewing7DayWidget title={displayTitle} />;
    case 'intermittent_fasting_safety_screen':
      return <IntermittentFastingSafetyScreenWidget title={displayTitle} />;
    case 'starter_14day_roadmap':
      return <Starter14DayRoadmapWidget title={displayTitle} />;
    case 'pcos_lifestyle_checklist':
      return <PcosLifestyleChecklistWidget title={displayTitle} />;
    case 'mens_40plus_prostate_cardio_checklist':
      return <Mens40PlusProstateCardioChecklistWidget title={displayTitle} />;
    case 'anti_inflammatory_joint_guide':
      return <AntiInflammatoryJointGuideWidget title={displayTitle} />;
    case 'migraine_diary_redflags':
      return <MigraineDiaryRedflagsWidget title={displayTitle} />;
    case 'hair_nail_nutrition_checklist':
      return <HairNailNutritionChecklistWidget title={displayTitle} />;
    case 'travel_macrobiotic_packlist':
      return <TravelMacrobioticPacklistWidget title={displayTitle} />;
    case 'post_holiday_3day_reset':
      return <PostHoliday3DayResetWidget title={displayTitle} />;
    case 'hydration_urine_color_guide':
      return <HydrationUrineColorGuideWidget title={displayTitle} />;
    case 'liver_detox_myth_vs_science':
      return <LiverDetoxMythVsScienceWidget title={displayTitle} />;
    case 'modern_macrobiotics_7myths_quiz':
      return <ModernMacrobiotics7MythsQuizWidget title={displayTitle} />;
    default:
      return null;
  }
};

