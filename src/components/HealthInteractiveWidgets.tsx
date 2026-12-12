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
    default:
      return null;
  }
};
