import type { StoreSettings } from '../types/commerce';

export function makeBannerSvgDataUri(opts: {
  bgLeft: string;
  bgRight: string;
  kicker: string;
  title: string;
  subtitle: string;
  accentColor: string;
}): string {
  const { bgLeft, bgRight, accentColor } = opts;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="1200" height="500">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgLeft}"/>
        <stop offset="100%" stop-color="${bgRight}"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="500" fill="url(#bg)"/>
    <circle cx="940" cy="250" r="240" fill="${accentColor}" opacity="0.16"/>
    <circle cx="1050" cy="130" r="135" fill="#FFFFFF" opacity="0.08"/>
    <circle cx="220" cy="420" r="190" fill="${accentColor}" opacity="0.07"/>
    <path d="M740 410 Q890 200 1110 280 Q960 450 740 410 Z" fill="#00A63F" opacity="0.24"/>
    <g transform="translate(800, 95)">
      <rect x="0" y="30" width="145" height="245" rx="18" fill="#FFFFFF" opacity="0.94"/>
      <rect x="18" y="55" width="109" height="130" rx="10" fill="#E8F5E9"/>
      <circle cx="72" cy="85" r="14" fill="#00A63F" opacity="0.2"/>
      <text x="72" y="120" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="14" font-weight="800" fill="#00A63F">PHÚC THỌ</text>
      <text x="72" y="144" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="12" font-weight="700" fill="#1E3A5F">THỰC DƯỠNG</text>
      <rect x="128" y="65" width="150" height="225" rx="18" fill="#1E3A5F" opacity="0.96"/>
      <rect x="146" y="90" width="114" height="125" rx="10" fill="#FFFFFF"/>
      <text x="203" y="142" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="14" font-weight="800" fill="#00A63F">ST25 HỮU CƠ</text>
      <text x="203" y="166" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="11" font-weight="700" fill="#1E3A5F">NGUYÊN CÁM</text>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_STORE_SETTINGS: StoreSettings = {
  brand_name: 'PHÚC THỌ',
  legal_entity: 'HỘ KINH DOANH CỬA HÀNG PHÚC THỌ',
  business_license:
    'GPKD số 089185004882 cấp ngày 23/10/2025 tại Phòng Kinh Tế Thành phố Hồ Chí Minh',
  address: 'Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh',
  hotlines: '0767.518.592 - 0858.816.070',
  primary_phone: '0767518592',
  secondary_phone: '0858816070',
  email: 'thucduonghiendaiphuctho@gmail.com',
  topbar_text: 'Liên hệ mua hàng : 0767.518.592 - 0858.816.070 Tư vấn miễn phí - nhiệt tình',
  slogan: 'Ăn Lành · Hưởng Phúc · Sống Thọ',
  copyright_text: 'Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.',
  zalo_url: 'https://zalo.me/0767518592',
  messenger_url: 'https://m.me/thucduongphuctho',
  freeship_threshold: 500000,
  order_ops: {
    call_confirm_scope: 'cod',
    max_call_attempts: 3,
    abandoned_cart_minutes: 60,
    abandoned_cart_retention_days: 30,
  },
  hero_source: 'code',
  bank_config: {
    bank_id: 'BIDV',
    bank_bin: '970418',
    bank_name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)',
    account_no: '8610312888',
    account_name: 'HO KINH DOANH CUA HANG PHUC THO',
    branch: 'Chi nhánh TP. Hồ Chí Minh',
  },
  hero_slides: [
    {
      id: 1,
      title: 'Thực dưỡng PHÚC THỌ - Ăn Lành, Hưởng Phúc, Sống Thọ',
      subtitle:
        'Chuyên cung cấp gạo lứt ST25 hữu cơ, ngũ cốc thực dưỡng, gia vị tự nhiên & canh dưỡng sinh chính hãng.',
      cta_text: 'KHÁM PHÁ NGAY',
      cta_link: '/collections/gao-sach-huu-co',
      badge_text: 'CỬA HÀNG THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ',
      image_url: makeBannerSvgDataUri({
        bgLeft: '#0B3B24',
        bgRight: '#00A63F',
        kicker: 'ĂN LÀNH - HƯỞNG PHÚC - SỐNG THỌ',
        title: 'Thực dưỡng PHÚC THỌ',
        subtitle: 'Thực phẩm hữu cơ tự nhiên - An tâm sức khỏe - Chữa lành tự nhiên',
        accentColor: '#A7F3D0',
      }),
    },
    {
      id: 2,
      title: 'Gạo Sạch Hữu Cơ & Ngũ Cốc Nguyên Cám Tuyển Chọn',
      subtitle:
        'Gạo lứt ST25 Export, gạo lứt tím than, bột ngũ cốc TAMI không đường giàu dưỡng chất cho mọi gia đình.',
      cta_text: 'XEM GẠO HỮU CƠ',
      cta_link: '/collections/gao-sach-huu-co',
      badge_text: '100% TỰ NHIÊN & LÀNH SẠCH',
      image_url: makeBannerSvgDataUri({
        bgLeft: '#1E3A5F',
        bgRight: '#0F5132',
        kicker: 'GẠO SẠCH HỮU CƠ & NGŨ CỐC',
        title: 'Tinh Hoa Hạt Ngọc Thực Dưỡng',
        subtitle: 'Giữ trọn lớp cám giàu vitamin nhóm B, chất xơ & khoáng chất quý',
        accentColor: '#86EFAC',
      }),
    },
    {
      id: 3,
      title: 'Combo Liệu Trình Thực Dưỡng 7–21 Ngày — Tiết Kiệm 8%',
      subtitle:
        'Tặng kèm Trà Lá Sen từ đơn 350.000₫ và miễn phí giao hàng toàn quốc từ 500.000₫.',
      cta_text: 'XEM COMBO LIỆU TRÌNH',
      cta_link: '/collections/combo-lieu-trinh',
      badge_text: 'ĂN LÀNH · HƯỞNG PHÚC · SỐNG THỌ',
      image_url: makeBannerSvgDataUri({
        bgLeft: '#155136',
        bgRight: '#1F6E4A',
        kicker: 'COMBO LIỆU TRÌNH THỰC DƯỠNG',
        title: 'Nuôi Dưỡng Thân Tâm Bền Vững',
        subtitle: 'Phối hợp chuẩn thể trạng: Gạo lứt ST25, Bột ngũ cốc TAMI & Gia vị sạch 5 Không',
        accentColor: '#A7F3D0',
      }),
    },
  ],
  about_heading: 'Về chúng tôi',
  about_paragraphs: [
    'Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ',
    'Với phương châm: Ăn Lành · Hưởng Phúc · Sống Thọ.',
    'Chúng tôi chuyên cung cấp các sản phẩm thực dưỡng, thảo dược, thức ăn, thức uống và gia vị sạch hữu cơ chất lượng uy tín — mang đến cho Quý khách hàng sự an tâm khi sử dụng sản phẩm bảo vệ sức khỏe và chữa lành tự nhiên.',
    'Phúc Thọ luôn tri ân sự tin tưởng và đồng hành của Quý khách trên hành trình sống khỏe mỗi ngày.',
  ],
  about_image_url: makeBannerSvgDataUri({
    bgLeft: '#1B4332',
    bgRight: '#2D6A4F',
    kicker: 'PHÚC THỌ MACROBIOTIC STORE',
    title: 'Không Gian Thực Dưỡng Phúc Thọ',
    subtitle: 'Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh',
    accentColor: '#A7F3D0',
  }),
};
