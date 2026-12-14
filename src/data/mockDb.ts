import type {
  Product,
  Collection,
  Promotion,
  Article,
  StaticPage,
  StoreSettings,
  Order,
  Lead,
  Customer,
  ProductReview,
  InventoryLog,
  AdminAuditLog,
  ProductCombo,
} from '../types/commerce';

function escapeXml(unsafe: string): string {
  return (unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a crisp, bespoke SVG product packaging illustration as a data URI
 * so all 14 products, banners, and hero slides render instantaneously with zero broken images.
 */
export function makeProductSvgDataUri(opts: {
  bgTop: string;
  bgBottom: string;
  accent: string;
  badge: string;
  brand: string;
  nameLine1: string;
  nameLine2: string;
  weightText: string;
  packStyle: 'pouch' | 'box' | 'jar' | 'cup';
}): string {
  const { bgTop, bgBottom, accent, badge, brand, nameLine1, nameLine2, weightText, packStyle } = opts;

  let containerShape = '';
  if (packStyle === 'pouch') {
    containerShape = `
      <path d="M135 90 Q240 76 345 90 L365 405 Q240 420 115 405 Z" fill="url(#packGrad)" stroke="${accent}" stroke-width="2.5"/>
      <path d="M138 112 L342 112" stroke="${accent}" stroke-width="1.5" stroke-dasharray="5,4" opacity="0.55"/>
      <rect x="155" y="138" width="170" height="196" rx="14" fill="#FFFFFF" opacity="0.96"/>
    `;
  } else if (packStyle === 'box') {
    containerShape = `
      <rect x="115" y="95" width="250" height="310" rx="12" fill="url(#packGrad)" stroke="${accent}" stroke-width="2.5"/>
      <path d="M115 130 L365 130" stroke="#FFFFFF" stroke-width="2" opacity="0.45"/>
      <rect x="135" y="148" width="210" height="195" rx="10" fill="#FFFFFF" opacity="0.96"/>
    `;
  } else if (packStyle === 'cup') {
    containerShape = `
      <path d="M120 140 L360 140 L330 395 Q240 410 150 395 Z" fill="url(#packGrad)" stroke="${accent}" stroke-width="2.5"/>
      <rect x="108" y="118" width="264" height="24" rx="8" fill="${accent}"/>
      <rect x="148" y="165" width="184" height="165" rx="12" fill="#FFFFFF" opacity="0.96"/>
    `;
  } else {
    containerShape = `
      <rect x="140" y="120" width="200" height="285" rx="28" fill="url(#packGrad)" stroke="${accent}" stroke-width="2.5"/>
      <rect x="162" y="92" width="156" height="32" rx="8" fill="${accent}"/>
      <rect x="158" y="155" width="164" height="185" rx="12" fill="#FFFFFF" opacity="0.96"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480">
    <defs>
      <linearGradient id="canvasBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FAFBF9"/>
        <stop offset="100%" stop-color="#F1F5EE"/>
      </linearGradient>
      <linearGradient id="packGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgTop}"/>
        <stop offset="100%" stop-color="${bgBottom}"/>
      </linearGradient>
    </defs>
    <rect width="480" height="480" fill="url(#canvasBg)"/>
    <ellipse cx="240" cy="415" rx="135" ry="18" fill="#000000" opacity="0.08"/>
    ${containerShape}
    <circle cx="240" cy="182" r="22" fill="${accent}" opacity="0.14"/>
    <path d="M230 186 Q240 165 254 176 Q244 194 230 186 Z" fill="#00A63F"/>
    <text x="240" y="220" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="13" font-weight="800" fill="#00A63F" letter-spacing="1.5">${escapeXml(brand)}</text>
    <text x="240" y="250" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="16" font-weight="800" fill="#1E3A5F">${escapeXml(nameLine1)}</text>
    <text x="240" y="274" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="14" font-weight="700" fill="#252A2B">${escapeXml(nameLine2)}</text>
    <rect x="172" y="292" width="136" height="26" rx="13" fill="${accent}"/>
    <text x="240" y="309" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">${escapeXml(badge)}</text>
    <text x="240" y="366" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">${escapeXml(weightText)}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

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

export const INITIAL_COLLECTIONS: Collection[] = [
  {
    id: 1,
    title: 'Gạo Sạch Hữu Cơ',
    handle: 'gao-sach-huu-co',
    description:
      'Tuyển chọn các dòng gạo lứt hữu cơ nguyên cám ST25 Export, gạo lứt nâu, gạo lứt tím than giàu dinh dưỡng, không dư lượng hóa chất.',
    banner_url: makeBannerSvgDataUri({
      bgLeft: '#14532D',
      bgRight: '#00A63F',
      kicker: 'DANH MỤC SẢN PHẨM',
      title: 'Gạo Sạch Hữu Cơ',
      subtitle: 'Hạt gạo lứt nguyên cám sạch lành, giữ trọn dưỡng chất tự nhiên',
      accentColor: '#BBF7D0',
    }),
    parent_id: null,
    sort_order: 1,
    is_featured_banner: 1,
  },
  {
    id: 2,
    title: 'Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ',
    handle: 'ngu-coc-dau-hat-sach-huu-co',
    description:
      'Bột ngũ cốc thực dưỡng TAMI, đậu hà lan hữu cơ Markal, đậu lăng đỏ hữu cơ C\'Lavie giàu đạm thực vật và chất xơ.',
    banner_url: makeBannerSvgDataUri({
      bgLeft: '#1E3A5F',
      bgRight: '#0F766E',
      kicker: 'DANH MỤC SẢN PHẨM',
      title: 'Ngũ Cốc - Đậu Hạt Sạch Hữu Cơ',
      subtitle: 'Nguồn đạm thực vật tinh khiết từ các loại đậu hạt hữu cơ chọn lọc',
      accentColor: '#99F6E4',
    }),
    parent_id: null,
    sort_order: 2,
    is_featured_banner: 0,
  },
  {
    id: 3,
    title: 'Bún Phở Mì Hủ Tíu Khô',
    handle: 'bun-pho-mi-hu-tiu-kho',
    description:
      'Các sản phẩm bún gạo lứt, phở lứt, mì rau củ và hủ tíu khô làm từ gạo lứt nguyên cám, không hàn the, không chất bảo quản.',
    banner_url: makeBannerSvgDataUri({
      bgLeft: '#3B2F2F',
      bgRight: '#008A34',
      kicker: 'DANH MỤC SẢN PHẨM',
      title: 'Bún Phở Mì Hủ Tíu Khô',
      subtitle: 'Sợi bún phở gạo lứt dai ngon tự nhiên, thanh đạm cho bữa ăn lành',
      accentColor: '#FDE68A',
    }),
    parent_id: null,
    sort_order: 3,
    is_featured_banner: 0,
  },
  {
    id: 4,
    title: 'Thực Phẩm Dinh Dưỡng Ăn Liền (Cháo, Súp, Bún ăn liền…)',
    handle: 'thuc-pham-dinh-duong-an-lien',
    description:
      'Tiện lợi, nhanh chóng nhưng vẫn giữ nguyên giá trị dưỡng sinh: Canh rong biển 1,2,3 Ngon, Cháo gạo lứt rong biển ăn liền.',
    banner_url: makeBannerSvgDataUri({
      bgLeft: '#1E3A5F',
      bgRight: '#00A63F',
      kicker: 'DANH MỤC SẢN PHẨM',
      title: 'Thực Phẩm Dinh Dưỡng Ăn Liền',
      subtitle: 'Cháo gạo lứt, canh rong biển, súp thực dưỡng tiện lợi mỗi ngày',
      accentColor: '#A7F3D0',
    }),
    parent_id: null,
    sort_order: 4,
    is_featured_banner: 0,
  },
  {
    id: 5,
    title: 'Gia Vị Tự Nhiên',
    handle: 'gia-vi-tu-nhien',
    description:
      'Bột nêm ngưu báng, tương tamari lâu năm, muối hầm thực dưỡng không bột ngọt hóa học, tôn vinh vị ngọt thanh từ rau củ.',
    banner_url: makeBannerSvgDataUri({
      bgLeft: '#4A2C11',
      bgRight: '#0F5132',
      kicker: 'DANH MỤC NỔI BẬT',
      title: 'Gia Vị Tự Nhiên',
      subtitle: 'Bột nêm Ngưu Báng & gia vị thực dưỡng thuần chay không hóa chất',
      accentColor: '#FDE68A',
    }),
    parent_id: null,
    sort_order: 5,
    is_featured_banner: 1,
  },
  {
    id: 6,
    title: 'Thức Uống Dưỡng Sinh',
    handle: 'thuc-uong-duong-sinh',
    description:
      'Canh dưỡng sinh hòa tan, bột sắn dây nguyên chất, trà gạo lứt dưỡng sinh hỗ trợ kiềm hóa cơ thể và thanh lọc tự nhiên.',
    banner_url: makeBannerSvgDataUri({
      bgLeft: '#064E3B',
      bgRight: '#1E3A5F',
      kicker: 'DANH MỤC NỔI BẬT',
      title: 'Thức Uống Dưỡng Sinh',
      subtitle: 'Canh dưỡng sinh hòa tan & bột sắn dây thanh nhiệt, cân bằng âm dương',
      accentColor: '#A7F3D0',
    }),
    parent_id: null,
    sort_order: 6,
    is_featured_banner: 1,
  },
];

const DEFAULT_BODY_HTML = (title: string, origin: string, weight: string, usage: string) => `
<div class="space-y-4 text-[#252A2B] leading-relaxed">
  <p><strong>${title}</strong> được tuyển chọn kỹ lưỡng tại <strong>Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ</strong> theo phương châm <em>"Ăn Lành - Hưởng Phúc - Sống Thọ"</em>.</p>
  <ul class="list-disc pl-5 space-y-2">
    <li><strong>Đặc tính:</strong> 100% nguyên liệu tự nhiên lành sạch, không chất bảo quản tổng hợp, không phẩm màu nhân tạo, giữ trọn dưỡng chất quý giá từ thiên nhiên.</li>
    <li><strong>Cách sử dụng:</strong> ${usage}</li>
    <li><strong>Bảo quản:</strong> Để nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp. Đóng kín miệng túi/hộp sau mỗi lần sử dụng.</li>
    <li><strong>Nguồn gốc:</strong> ${origin}</li>
    <li><strong>Hạn sử dụng:</strong> 12 - 24 tháng kể từ ngày sản xuất in trên bao bì.</li>
    <li><strong>Quy cách đóng gói:</strong> ${weight}</li>
  </ul>
</div>
`;

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)',
    handle: 'bot-ngu-coc-tami-khong-duong-900g',
    body_html: DEFAULT_BODY_HTML(
      'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)',
      'Việt Nam — Thương hiệu thực dưỡng TAMI',
      'Bịch lớn 900g gồm 50 gói nhỏ x 18g tiện lợi',
      'Hòa 1-2 gói với 120ml - 150ml nước ấm khoảng 70-80°C, khuấy đều và thưởng thức bữa sáng hoặc bữa phụ thực dưỡng.'
    ),
    vendor: 'TAMI',
    product_type: 'Ngũ Cốc Thực Dưỡng',
    tags: 'ngu-coc,tami,khong-duong,900gr',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    gift_description: 'Mua từ 2 bịch Bột Ngũ Cốc TAMI 900g tặng kèm 1 ly Cháo Gạo Lứt Rong Biển 45gr.',
    is_new: 1,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-01T08:00:00Z',
    updated_at: '2026-02-01T08:00:00Z',
    collection_handles: ['ngu-coc-dau-hat-sach-huu-co'],
    variants: [
      {
        id: 101,
        product_id: 1,
        title: '900G (50 gói x 18g)',
        sku: 'PT-TAMI-KD-900',
        price: 352000,
        compare_at_price: null,
        weight_grams: 900,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '900gr',
        inventory_quantity: 45,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1001,
        product_id: 1,
        variant_id: 101,
        src: makeProductSvgDataUri({
          bgTop: '#166534',
          bgBottom: '#14532D',
          accent: '#00A63F',
          badge: 'KHÔNG ĐƯỜNG',
          brand: 'TAMI MACROBIOTIC',
          nameLine1: 'BỘT NGŨ CỐC TAMI',
          nameLine2: '50 GÓI X 18G',
          weightText: 'KHỐI LƯỢNG TỊNH: 900G',
          packStyle: 'pouch',
        }),
        alt: 'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)',
        position: 1,
      },
    ],
  },
  {
    id: 2,
    title: 'Bột Sắn Dây 460gr',
    handle: 'bot-san-day-460gr',
    body_html: DEFAULT_BODY_HTML(
      'Bột Sắn Dây 460gr',
      'Việt Nam — Sắn dây ta lọc tinh khiết truyền thống',
      'Hũ/Túi 460gr',
      'Hòa tan 2 muỗng bột sắn dây với chút nước nguội, sau đó thêm nước sôi hoặc khuấy chín trên bếp tới khi bột trong lại.'
    ),
    vendor: 'Phúc Thọ',
    product_type: 'Thức Uống Dưỡng Sinh',
    tags: 'bot-san-day,duong-sinh,450gr',
    has_gift_promo: 0,
    is_new: 1,
    is_best_seller: 0,
    status: 'active',
    created_at: '2026-02-02T08:00:00Z',
    updated_at: '2026-02-02T08:00:00Z',
    collection_handles: ['thuc-uong-duong-sinh'],
    variants: [
      {
        id: 102,
        product_id: 2,
        title: '460gr',
        sku: 'PT-BSD-460',
        price: 135000,
        compare_at_price: null,
        weight_grams: 460,
        volume_ml: 500,
        option1_label: 'Khối lượng',
        option1_value: '450gr',
        inventory_quantity: 60,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1002,
        product_id: 2,
        variant_id: 102,
        src: makeProductSvgDataUri({
          bgTop: '#0F766E',
          bgBottom: '#115E59',
          accent: '#00A63F',
          badge: 'NGUYÊN CHẤT 100%',
          brand: 'THỰC DƯỠNG PHÚC THỌ',
          nameLine1: 'BỘT SẮN DÂY TA',
          nameLine2: 'LỌC TINH KHIẾT',
          weightText: 'KHỐI LƯỢNG: 460GR',
          packStyle: 'jar',
        }),
        alt: 'Bột Sắn Dây 460gr',
        position: 1,
      },
    ],
  },
  {
    id: 3,
    title: 'Bột Nêm Ngưu Báng 1kg',
    handle: 'bot-nem-nguu-bang-1kg',
    body_html: DEFAULT_BODY_HTML(
      'Bột Nêm Ngưu Báng 1kg',
      'Việt Nam — Chế biến từ củ Ngưu Báng tươi & rau củ tự nhiên',
      'Bịch tiết kiệm 1kg',
      'Dùng nêm nếm các món canh, súp, kho, xào thực dưỡng thay thế hạt nêm thông thường và bột ngọt hóa học.'
    ),
    vendor: 'Phúc Thọ',
    product_type: 'Gia Vị Tự Nhiên',
    tags: 'bot-nem,nguu-bang,gia-vi,1kg',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    gift_description: 'Mua từ 2 gói Bột Nêm Ngưu Báng 1kg được tặng 1 phần quà gia vị thực dưỡng.',
    is_new: 1,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-03T08:00:00Z',
    updated_at: '2026-02-03T08:00:00Z',
    collection_handles: ['gia-vi-tu-nhien'],
    variants: [
      {
        id: 103,
        product_id: 3,
        title: '1kg',
        sku: 'PT-BNNB-1KG',
        price: 198000,
        compare_at_price: null,
        weight_grams: 1000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '1kg',
        inventory_quantity: 38,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1003,
        product_id: 3,
        variant_id: 103,
        src: makeProductSvgDataUri({
          bgTop: '#92400E',
          bgBottom: '#78350F',
          accent: '#00A63F',
          badge: 'KHÔNG BỘT NGỌT',
          brand: 'GIA VỊ PHÚC THỌ',
          nameLine1: 'BỘT NÊM NGƯU BÁNG',
          nameLine2: 'THUẦN CHAY TỰ NHIÊN',
          weightText: 'GÓI TIẾT KIỆM: 1KG',
          packStyle: 'pouch',
        }),
        alt: 'Bột Nêm Ngưu Báng 1kg',
        position: 1,
      },
    ],
  },
  {
    id: 4,
    title: 'Bột Ngũ Cốc Tami Green 300gr',
    handle: 'bot-ngu-coc-tami-green-300gr',
    body_html: DEFAULT_BODY_HTML(
      'Bột Ngũ Cốc Tami Green 300gr',
      'Việt Nam — Thương hiệu thực dưỡng TAMI',
      'Hộp/Lon 300gr',
      'Pha 3 muỗng bột với 150ml nước ấm, khuấy đều. Bổ sung năng lượng xanh từ các loại hạt và tảo/trà xanh thực dưỡng.'
    ),
    vendor: 'TAMI',
    product_type: 'Ngũ Cốc Thực Dưỡng',
    tags: 'ngu-coc,tami-green,450gr',
    has_gift_promo: 0,
    is_new: 1,
    is_best_seller: 0,
    status: 'active',
    created_at: '2026-02-04T08:00:00Z',
    updated_at: '2026-02-04T08:00:00Z',
    collection_handles: ['ngu-coc-dau-hat-sach-huu-co'],
    variants: [
      {
        id: 104,
        product_id: 4,
        title: '300gr',
        sku: 'PT-TAMI-GR-300',
        price: 198000,
        compare_at_price: null,
        weight_grams: 300,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '450gr',
        inventory_quantity: 42,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1004,
        product_id: 4,
        variant_id: 104,
        src: makeProductSvgDataUri({
          bgTop: '#047857',
          bgBottom: '#065F46',
          accent: '#1E3A5F',
          badge: 'DƯỠNG SINH XANH',
          brand: 'TAMI GREEN',
          nameLine1: 'BỘT NGŨ CỐC',
          nameLine2: 'TAMI GREEN',
          weightText: 'KHỐI LƯỢNG: 300GR',
          packStyle: 'jar',
        }),
        alt: 'Bột Ngũ Cốc Tami Green 300gr',
        position: 1,
      },
    ],
  },
  {
    id: 5,
    title: 'Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/H)',
    handle: 'chiet-xuat-rau-cu-hon-hop-canh-duong-sinh-60-goi',
    body_html: DEFAULT_BODY_HTML(
      'Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/H)',
      'Đài Loan / Nhật Bản công thức ngưu báng - cà rốt - củ cải trắng - lá củ cải - nấm đông cô',
      'Hộp 60 gói hòa tan cao cấp',
      'Pha 1-2 gói với 150ml - 200ml nước ấm khoảng 80°C, uống trước bữa ăn 30 phút để hỗ trợ kiềm hóa và thanh lọc cơ thể.'
    ),
    vendor: 'Phúc Thọ',
    product_type: 'Thức Uống Dưỡng Sinh',
    tags: 'canh-duong-sinh,rau-cu,khuyen-mai,900gr',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    gift_description: 'Mua từ 2 hộp Canh Dưỡng Sinh 60 gói nhận ngay bộ quà tặng Gạo Lứt ST25 & Trà Thực Dưỡng.',
    is_new: 1,
    is_best_seller: 0,
    status: 'active',
    created_at: '2026-02-05T08:00:00Z',
    updated_at: '2026-02-05T08:00:00Z',
    collection_handles: ['thuc-uong-duong-sinh'],
    variants: [
      {
        id: 105,
        product_id: 5,
        title: 'Hộp 60 gói',
        sku: 'PT-CDS-60G',
        price: 2400000,
        compare_at_price: 2500000,
        weight_grams: 900,
        volume_ml: 1000,
        option1_label: 'Quy cách',
        option1_value: '900gr',
        inventory_quantity: 18,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1005,
        product_id: 5,
        variant_id: 105,
        src: makeProductSvgDataUri({
          bgTop: '#1E3A5F',
          bgBottom: '#0F172A',
          accent: '#F94C43',
          badge: 'CAO CẤP 60 GÓI',
          brand: 'CANH DƯỠNG SINH',
          nameLine1: 'CHIẾT XUẤT RAU CỦ',
          nameLine2: 'NGƯU BÁNG - NẤM ĐÔNG CÔ',
          weightText: 'HỘP 60 GÓI HÒA TAN',
          packStyle: 'box',
        }),
        alt: 'Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/H)',
        position: 1,
      },
    ],
  },
  {
    id: 6,
    title: 'GẠO LỨT NÂU NGUYÊN CÁM (2KG)',
    handle: 'gao-lut-nau-nguyen-cam-2kg',
    body_html: DEFAULT_BODY_HTML(
      'GẠO LỨT NÂU NGUYÊN CÁM (2KG)',
      'Đồng bằng sông Cửu Long — Canh tác hữu cơ tự nhiên',
      'Túi hút chân không 2kg',
      'Vo nhẹ 1 lần với nước sạch, ngâm 4-6 tiếng hoặc nấu trực tiếp bằng nồi áp suất/nồi cơm điện chế độ Brown Rice với tỉ lệ 1 gạo : 1.5 nước.'
    ),
    vendor: 'Phúc Thọ',
    product_type: 'Gạo Sạch Hữu Cơ',
    tags: 'gao-lut,nguyen-cam,huu-co,2kg',
    has_gift_promo: 0,
    is_new: 1,
    is_best_seller: 0,
    status: 'active',
    created_at: '2026-02-06T08:00:00Z',
    updated_at: '2026-02-06T08:00:00Z',
    collection_handles: ['gao-sach-huu-co', 'bun-pho-mi-hu-tiu-kho'],
    variants: [
      {
        id: 106,
        product_id: 6,
        title: 'Túi 2kg',
        sku: 'PT-GLN-2KG',
        price: 110000,
        compare_at_price: null,
        weight_grams: 2000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '2kg',
        inventory_quantity: 55,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1006,
        product_id: 6,
        variant_id: 106,
        src: makeProductSvgDataUri({
          bgTop: '#713F12',
          bgBottom: '#422006',
          accent: '#00A63F',
          badge: 'NGUYÊN CÁM 100%',
          brand: 'GẠO SẠCH PHÚC THỌ',
          nameLine1: 'GẠO LỨT NÂU',
          nameLine2: 'NGUYÊN CÁM HỮU CƠ',
          weightText: 'TÚI CHÂN KHÔNG: 2KG',
          packStyle: 'pouch',
        }),
        alt: 'GẠO LỨT NÂU NGUYÊN CÁM (2KG)',
        position: 1,
      },
    ],
  },
  {
    id: 7,
    title: 'Bột Nêm Ngưu Báng 450g',
    handle: 'bot-nem-nguu-bang-450g',
    body_html: DEFAULT_BODY_HTML(
      'Bột Nêm Ngưu Báng 450g',
      'Việt Nam — Chế biến từ củ Ngưu Báng tươi & nấm rau củ tự nhiên',
      'Gói tiêu chuẩn 450g',
      'Dùng làm gia vị nêm canh, súp, món kho và món xào thực dưỡng. Tạo vị ngọt thanh tự nhiên từ ngưu báng.'
    ),
    vendor: 'Phúc Thọ',
    product_type: 'Gia Vị Tự Nhiên',
    tags: 'bot-nem,nguu-bang,gia-vi,450gr',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-07T08:00:00Z',
    updated_at: '2026-02-07T08:00:00Z',
    collection_handles: ['gia-vi-tu-nhien'],
    variants: [
      {
        id: 107,
        product_id: 7,
        title: '450g',
        sku: 'PT-BNNB-450',
        price: 99000,
        compare_at_price: null,
        weight_grams: 450,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '450gr',
        inventory_quantity: 70,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1007,
        product_id: 7,
        variant_id: 107,
        src: makeProductSvgDataUri({
          bgTop: '#B45309',
          bgBottom: '#78350F',
          accent: '#00A63F',
          badge: 'GIA VỊ THỰC DƯỠNG',
          brand: 'GIA VỊ PHÚC THỌ',
          nameLine1: 'BỘT NÊM NGƯU BÁNG',
          nameLine2: 'VỊ NGỌT RAU CỦ',
          weightText: 'GÓI TIÊU CHUẨN: 450G',
          packStyle: 'pouch',
        }),
        alt: 'Bột Nêm Ngưu Báng 450g',
        position: 1,
      },
    ],
  },
  {
    id: 8,
    title: 'Bột Ngũ Cốc TAMI 900 G (18 G X 50 gói)',
    handle: 'bot-ngu-coc-tami-900g-50-goi',
    body_html: DEFAULT_BODY_HTML(
      'Bột Ngũ Cốc TAMI 900 G (18 G X 50 gói)',
      'Việt Nam — Thương hiệu thực dưỡng TAMI',
      'Bịch 900g (50 gói x 18g)',
      'Hòa 1-2 gói với 150ml nước sôi ấm, khuấy đều và dùng ngay. Hương vị thơm béo tự nhiên từ các loại đậu hạt nguyên cám.'
    ),
    vendor: 'TAMI',
    product_type: 'Ngũ Cốc Thực Dưỡng',
    tags: 'ngu-coc,tami,900gr',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    gift_description: 'Mua từ 2 bịch Bột Ngũ Cốc TAMI 900g tặng kèm 1 phần quà thực dưỡng Phúc Thọ.',
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-08T08:00:00Z',
    updated_at: '2026-02-08T08:00:00Z',
    collection_handles: ['ngu-coc-dau-hat-sach-huu-co'],
    variants: [
      {
        id: 108,
        product_id: 8,
        title: '900G (50 gói x 18g)',
        sku: 'PT-TAMI-900',
        price: 318000,
        compare_at_price: null,
        weight_grams: 900,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '900gr',
        inventory_quantity: 50,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1008,
        product_id: 8,
        variant_id: 108,
        src: makeProductSvgDataUri({
          bgTop: '#1E3A5F',
          bgBottom: '#172554',
          accent: '#00A63F',
          badge: 'TRUYỀN THỐNG',
          brand: 'TAMI MACROBIOTIC',
          nameLine1: 'BỘT NGŨ CỐC TAMI',
          nameLine2: '50 GÓI X 18G',
          weightText: 'KHỐI LƯỢNG TỊNH: 900G',
          packStyle: 'pouch',
        }),
        alt: 'Bột Ngũ Cốc TAMI 900 G (18 G X 50 gói)',
        position: 1,
      },
    ],
  },
  {
    id: 9,
    title: 'Canh rong biển 1,2,3 Ngon 55g',
    handle: 'canh-rong-bien-1-2-3-ngon-55g',
    body_html: DEFAULT_BODY_HTML(
      'Canh rong biển 1,2,3 Ngon 55g',
      'Việt Nam — Thương hiệu 1,2,3 Ngon',
      'Hộp/Gói 55g (nhiều viên canh sấy thăng hoa)',
      'Cho 1 viên canh rong biển vào chén, châm 150ml nước sôi, chờ 3 phút là có ngay chén canh rong biển đậu hũ thơm ngon bổ dưỡng.'
    ),
    vendor: '1,2,3 Ngon',
    product_type: 'Thực Phẩm Dinh Dưỡng Ăn Liền',
    tags: 'canh-rong-bien,an-lien,khuyen-mai,100gr',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-09T08:00:00Z',
    updated_at: '2026-02-09T08:00:00Z',
    collection_handles: ['thuc-pham-dinh-duong-an-lien'],
    variants: [
      {
        id: 109,
        product_id: 9,
        title: 'Gói 55g',
        sku: 'PT-CRB-55G',
        price: 46000,
        compare_at_price: 140000,
        weight_grams: 55,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '100gr',
        inventory_quantity: 85,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1009,
        product_id: 9,
        variant_id: 109,
        src: makeProductSvgDataUri({
          bgTop: '#065F46',
          bgBottom: '#022C22',
          accent: '#F94C43',
          badge: 'GIẢM SỐC -67%',
          brand: '1,2,3 NGON',
          nameLine1: 'CANH RONG BIỂN',
          nameLine2: 'SẤY THĂNG HOA',
          weightText: 'KHỐI LƯỢNG: 55G',
          packStyle: 'pouch',
        }),
        alt: 'Canh rong biển 1,2,3 Ngon 55g',
        position: 1,
      },
    ],
  },
  {
    id: 10,
    title: 'Cháo Gạo Lứt Rong Biển - Ly 45gr',
    handle: 'chao-gao-lut-rong-bien-ly-45gr',
    body_html: DEFAULT_BODY_HTML(
      'Cháo Gạo Lứt Rong Biển - Ly 45gr',
      'Việt Nam — Chế biến từ gạo lứt nguyên cám & rong biển tự nhiên',
      'Ly giấy tiện lợi 45gr',
      'Mở nắp ly, cho phôi cháo và gói gia vị rong biển vào, chế nước sôi đến vạch, đậy nắp chờ 3-4 phút và thưởng thức.'
    ),
    vendor: 'Phúc Thọ',
    product_type: 'Thực Phẩm Dinh Dưỡng Ăn Liền',
    tags: 'chao-gao-lut,rong-bien,an-lien,100gr',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-10T08:00:00Z',
    updated_at: '2026-02-10T08:00:00Z',
    collection_handles: ['thuc-pham-dinh-duong-an-lien', 'bun-pho-mi-hu-tiu-kho'],
    variants: [
      {
        id: 110,
        product_id: 10,
        title: 'Ly 45gr',
        sku: 'PT-CGL-45G',
        price: 15000,
        compare_at_price: null,
        weight_grams: 45,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '100gr',
        inventory_quantity: 120,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1010,
        product_id: 10,
        variant_id: 110,
        src: makeProductSvgDataUri({
          bgTop: '#15803D',
          bgBottom: '#14532D',
          accent: '#00A63F',
          badge: 'ĂN LIỀN 3 PHÚT',
          brand: 'THỰC DƯỠNG PHÚC THỌ',
          nameLine1: 'CHÁO GẠO LỨT',
          nameLine2: 'RONG BIỂN DƯỠNG SINH',
          weightText: 'LY TIỆN LỢI: 45GR',
          packStyle: 'cup',
        }),
        alt: 'Cháo Gạo Lứt Rong Biển - Ly 45gr',
        position: 1,
      },
    ],
  },
  {
    id: 11,
    title: 'ĐẬU HÀ LAN HỮU CƠ MARKAL (xanh & vàng) 500G',
    handle: 'dau-ha-lan-huu-co-markal-500g',
    body_html: DEFAULT_BODY_HTML(
      'ĐẬU HÀ LAN HỮU CƠ MARKAL (xanh & vàng) 500G',
      'Pháp — Thương hiệu hữu cơ châu Âu MARKAL (Chứng nhận AB Organic & EU Organic)',
      'Gói 500g',
      'Ngâm 2-3 giờ trước khi nấu súp, nấu sữa hạt, hầm cháo gạo lứt hoặc làm món nghiền thực dưỡng.'
    ),
    vendor: 'MARKAL',
    product_type: 'Đậu Hạt Hữu Cơ',
    tags: 'dau-ha-lan,markal,huu-co,500gr',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-11T08:00:00Z',
    updated_at: '2026-02-11T08:00:00Z',
    collection_handles: ['ngu-coc-dau-hat-sach-huu-co'],
    variants: [
      {
        id: 111,
        product_id: 11,
        title: 'Đậu Xanh 500G',
        sku: 'PT-MK-DHL-500X',
        price: 119000,
        compare_at_price: null,
        weight_grams: 500,
        volume_ml: 0,
        option1_label: 'Phân loại',
        option1_value: '500gr',
        inventory_quantity: 35,
        inventory_policy: 'deny',
        position: 1,
      },
      {
        id: 1112,
        product_id: 11,
        title: 'Đậu Vàng 500G',
        sku: 'PT-MK-DHL-500V',
        price: 119000,
        compare_at_price: null,
        weight_grams: 500,
        volume_ml: 0,
        option1_label: 'Phân loại',
        option1_value: '500gr',
        inventory_quantity: 28,
        inventory_policy: 'deny',
        position: 2,
      },
    ],
    images: [
      {
        id: 1011,
        product_id: 11,
        variant_id: 111,
        src: makeProductSvgDataUri({
          bgTop: '#3F6212',
          bgBottom: '#1A2E05',
          accent: '#00A63F',
          badge: 'EU ORGANIC',
          brand: 'MARKAL FRANCE',
          nameLine1: 'ĐẬU HÀ LAN HỮU CƠ',
          nameLine2: 'XANH & VÀNG',
          weightText: 'KHỐI LƯỢNG: 500G',
          packStyle: 'pouch',
        }),
        alt: 'ĐẬU HÀ LAN HỮU CƠ MARKAL (xanh & vàng) 500G',
        position: 1,
      },
    ],
  },
  {
    id: 12,
    title: "Đậu Lăng Đỏ Hữu Cơ C'Lavie 200g",
    handle: 'dau-lang-do-huu-co-clavie-200g',
    body_html: DEFAULT_BODY_HTML(
      "Đậu Lăng Đỏ Hữu Cơ C'Lavie 200g",
      "Nhập khẩu đạt chuẩn hữu cơ — Thương hiệu C'Lavie",
      'Túi 200g',
      'Rửa sạch, nấu chín nhanh trong 15-20 phút không cần ngâm lâu. Thích hợp nấu cháo thực dưỡng, súp đậu lăng hoặc nấu chung với gạo lứt.'
    ),
    vendor: "C'Lavie",
    product_type: 'Đậu Hạt Hữu Cơ',
    tags: 'dau-lang-do,clavie,huu-co,200gr',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-12T08:00:00Z',
    updated_at: '2026-02-12T08:00:00Z',
    collection_handles: ['ngu-coc-dau-hat-sach-huu-co'],
    variants: [
      {
        id: 112,
        product_id: 12,
        title: '200g',
        sku: 'PT-CLV-DLD-200',
        price: 46000,
        compare_at_price: null,
        weight_grams: 200,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '200gr',
        inventory_quantity: 64,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1012,
        product_id: 12,
        variant_id: 112,
        src: makeProductSvgDataUri({
          bgTop: '#9A3412',
          bgBottom: '#7C2D12',
          accent: '#00A63F',
          badge: 'ORGANIC RED LENTILS',
          brand: "C'LAVIE ORGANIC",
          nameLine1: 'ĐẬU LĂNG ĐỎ',
          nameLine2: 'HỮU CƠ THUẦN KHIẾT',
          weightText: 'KHỐI LƯỢNG: 200G',
          packStyle: 'pouch',
        }),
        alt: "Đậu Lăng Đỏ Hữu Cơ C'Lavie 200g",
        position: 1,
      },
    ],
  },
  {
    id: 13,
    title: 'Gạo Lứt ST25 Export - túi 2kg',
    handle: 'gao-lut-st25-export-tui-2kg',
    body_html: DEFAULT_BODY_HTML(
      'Gạo Lứt ST25 Export - túi 2kg',
      'Sóc Trăng, Việt Nam — Dòng gạo ST25 tiêu chuẩn xuất khẩu (Export Quality)',
      'Túi hút chân không 2kg',
      'Vo nhẹ 1 lần giữ lớp cám. Nấu với tỉ lệ 1 chén gạo : 1.3 - 1.5 chén nước. Hạt cơm chín mềm dẻo, thơm mùi lá dứa tự nhiên, cực kỳ dễ ăn cho cả người mới bắt đầu ăn thực dưỡng.'
    ),
    vendor: 'Phúc Thọ Export',
    product_type: 'Gạo Sạch Hữu Cơ',
    tags: 'gao-lut,st25,export,huu-co,2kg',
    has_gift_promo: 1,
    gift_min_quantity: 2,
    gift_description: 'Mua từ 2 túi Gạo Lứt ST25 Export 2kg được tặng kèm 1 gói muối hầm/trà thực dưỡng.',
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-13T08:00:00Z',
    updated_at: '2026-02-13T08:00:00Z',
    collection_handles: ['gao-sach-huu-co'],
    variants: [
      {
        id: 113,
        product_id: 13,
        title: 'Túi 2kg',
        sku: 'PT-ST25-EXP-2KG',
        price: 98000,
        compare_at_price: null,
        weight_grams: 2000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '2kg',
        inventory_quantity: 90,
        inventory_policy: 'deny',
        position: 1,
      },
      {
        id: 1132,
        product_id: 13,
        title: 'Combo 2 Túi (4kg)',
        sku: 'PT-ST25-EXP-4KG',
        price: 190000,
        compare_at_price: 196000,
        weight_grams: 4000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '2kg',
        inventory_quantity: 45,
        inventory_policy: 'deny',
        position: 2,
      },
    ],
    images: [
      {
        id: 1013,
        product_id: 13,
        variant_id: 113,
        src: makeProductSvgDataUri({
          bgTop: '#00A63F',
          bgBottom: '#065F46',
          accent: '#1E3A5F',
          badge: 'EXPORT QUALITY',
          brand: 'PHÚC THỌ EXPORT',
          nameLine1: 'GẠO LỨT ST25',
          nameLine2: 'MỀM DẺO THƠM LÁ DỨA',
          weightText: 'TÚI CHÂN KHÔNG: 2KG',
          packStyle: 'pouch',
        }),
        alt: 'Gạo Lứt ST25 Export - túi 2kg',
        position: 1,
      },
      {
        id: 10132,
        product_id: 13,
        variant_id: 113,
        src: makeProductSvgDataUri({
          bgTop: '#1E3A5F',
          bgBottom: '#0F172A',
          accent: '#00A63F',
          badge: 'GIÀU VITAMIN B & CHẤT XƠ',
          brand: 'ST25 NGUYÊN CÁM',
          nameLine1: 'HẠT NGỌC THỰC DƯỠNG',
          nameLine2: 'CHUẨN XUẤT KHẨU',
          weightText: 'ĐÓNG GÓI: 2000GR',
          packStyle: 'box',
        }),
        alt: 'Mặt sau bao bì Gạo Lứt ST25 Export - túi 2kg',
        position: 2,
      },
    ],
  },
  {
    id: 14,
    title: 'Gạo lứt tím than Export - 1kg',
    handle: 'gao-lut-tim-than-export-1kg',
    body_html: DEFAULT_BODY_HTML(
      'Gạo lứt tím than Export - 1kg',
      'Sóc Trăng, Việt Nam — Giàu hoạt chất chống oxy hóa Anthocyanin tự nhiên',
      'Túi hút chân không 1kg',
      'Vo nhanh 1 lần để không mất màu tím Anthocyanin quý giá. Nấu tỉ lệ 1 gạo : 1.3 nước. Cơm dẻo mềm, giàu canxi và chất chống oxy hóa.'
    ),
    vendor: 'Phúc Thọ Export',
    product_type: 'Gạo Sạch Hữu Cơ',
    tags: 'gao-lut,tim-than,export,huu-co,1kg',
    has_gift_promo: 0,
    is_new: 0,
    is_best_seller: 1,
    status: 'active',
    created_at: '2026-02-14T08:00:00Z',
    updated_at: '2026-02-14T08:00:00Z',
    collection_handles: ['gao-sach-huu-co'],
    variants: [
      {
        id: 114,
        product_id: 14,
        title: 'Túi 1kg',
        sku: 'PT-GLTT-1KG',
        price: 60000,
        compare_at_price: null,
        weight_grams: 1000,
        volume_ml: 0,
        option1_label: 'Khối lượng',
        option1_value: '1kg',
        inventory_quantity: 75,
        inventory_policy: 'deny',
        position: 1,
      },
    ],
    images: [
      {
        id: 1014,
        product_id: 14,
        variant_id: 114,
        src: makeProductSvgDataUri({
          bgTop: '#4C1D95',
          bgBottom: '#2E1065',
          accent: '#00A63F',
          badge: 'GIÀU ANTHOCYANIN',
          brand: 'PHÚC THỌ EXPORT',
          nameLine1: 'GẠO LỨT TÍM THAN',
          nameLine2: 'CHUẨN XUẤT KHẨU',
          weightText: 'TÚI CHÂN KHÔNG: 1KG',
          packStyle: 'pouch',
        }),
        alt: 'Gạo lứt tím than Export - 1kg',
        position: 1,
      },
    ],
  },
];

export const INITIAL_PROMOTIONS: Promotion[] = [
  {
    id: 1,
    name: 'Ưu Đãi Thực Dưỡng Phúc Thọ — Giảm 10% Đơn Từ 300K',
    code: 'PHUCTHO10',
    promo_type: 'PERCENT',
    min_order_amount: 300000,
    min_quantity: 1,
    discount_value: 10,
    gift_variant_id: null,
    starts_at: '2026-01-01T00:00:00Z',
    ends_at: '2027-12-31T23:59:59Z',
    usage_limit: 500,
    usage_count: 14,
    is_active: 1,
  },
  {
    id: 2,
    name: 'Ưu Đãi Khách Hàng Mới — Giảm 30,000₫ Đơn Từ 200K',
    code: 'ANLANH30K',
    promo_type: 'FIXED_AMOUNT',
    min_order_amount: 200000,
    min_quantity: 1,
    discount_value: 30000,
    gift_variant_id: null,
    starts_at: '2026-01-01T00:00:00Z',
    ends_at: '2027-12-31T23:59:59Z',
    usage_limit: 1000,
    usage_count: 42,
    is_active: 1,
  },
  {
    id: 3,
    name: 'Smart Bundle — Mua Kèm Combo Thực Đơn Giảm 8%',
    code: 'COMBO8',
    promo_type: 'PERCENT',
    min_order_amount: 150000,
    min_quantity: 2,
    discount_value: 8,
    gift_variant_id: null,
    starts_at: '2026-01-01T00:00:00Z',
    ends_at: '2027-12-31T23:59:59Z',
    usage_limit: null,
    usage_count: 19,
    is_active: 1,
  },
];

export const INITIAL_ARTICLES: Article[] = [
  {
    id: 1,
    blog_handle: 'cam-nang-suc-khoe',
    title: 'Thực đơn 7 ngày kiểm soát đường huyết & ăn kiêng đường an lành',
    handle: 'thuc-don-7-ngay-kiem-soat-duong-huyet-an-lanh',
    excerpt:
      'Gợi ý bữa sáng – trưa – tối với gạo lứt nguyên cám chỉ số GI thấp và bột ngũ cốc TAMI Không Đường giúp đường huyết ổn định, no lâu mà không mệt mỏi.',
    body_html: `
      <p>Với người cần kiểm soát đường huyết hoặc người lớn tuổi ăn kiêng đường, nguyên tắc cốt lõi không phải là nhịn ăn mà là <strong>chọn đúng tinh bột chậm</strong> và loại bỏ hoàn toàn đường tinh luyện khỏi bữa ăn hằng ngày.</p>
      <h4>1. Bữa sáng 3 phút không tăng đường huyết đột ngột</h4>
      <p>Pha 1 gói <strong>Bột Ngũ Cốc TAMI Không Đường</strong> (9 loại đậu hạt nảy mầm, 100% không thêm đường) cùng 180ml nước ấm. Enzyme từ hạt nảy mầm giúp cơ thể hấp thu nhẹ nhàng và duy trì năng lượng suốt buổi sáng.</p>
      <h4>2. Bữa trưa & tối với cơm Gạo Lứt ST25 hoặc Gạo Lứt Tím Than</h4>
      <p>Thay thế cơm gạo trắng bằng cơm gạo lứt nấu theo tỷ lệ 1 : 1.4 nước, nhai kỹ từng miếng kết hợp rau xanh hấp và một chút mè đen rang muối hồng. Lớp cám nguyên vẹn giúp làm chậm quá trình hấp thu glucose sau ăn.</p>
      <h4>3. Duy trì chu kỳ 21 ngày để cảm nhận thay đổi rõ rệt</h4>
      <p>Khi kiên trì áp dụng liên tục 21 ngày, cơ thể giảm cảm giác thèm ngọt, giấc ngủ sâu hơn và chỉ số đường huyết sau ăn ổn định hơn rõ rệt.</p>
    `,
    cover_image: makeBannerSvgDataUri({
      bgLeft: '#155136',
      bgRight: '#1F6E4A',
      kicker: 'CẨM NANG THỰC DƯỠNG',
      title: 'Thực Đơn 7 Ngày Ổn Định Đường Huyết',
      subtitle: 'Gạo lứt GI thấp & Ngũ cốc nảy mầm 100% không thêm đường',
      accentColor: '#A7F3D0',
    }),
    published_at: '2026-04-02T09:00:00Z',
    is_published: 1,
    author: 'Chuyên gia Thực Dưỡng Phúc Thọ',
    read_time: '5 phút đọc',
  },
  {
    id: 2,
    blog_handle: 'cam-nang-suc-khoe',
    title: 'Cách nấu Gạo Lứt ST25 mềm dẻo, giữ trọn lớp cám dinh dưỡng cho người mới bắt đầu',
    handle: 'cach-nau-gao-lut-st25-mem-deo-giu-tron-dinh-duong',
    excerpt:
      'Hướng dẫn chi tiết bí quyết vo gạo, tỉ lệ nước và thời gian ủ giúp nồi cơm gạo lứt ST25 Export dẻo thơm, dễ tiêu hóa và giàu dưỡng chất.',
    body_html: `
      <p>Gạo lứt ST25 Export là lựa chọn tuyệt vời cho những ai muốn chuyển sang chế độ ăn thực dưỡng hiện đại mà không sợ cơm khô cứng. Nhờ đặc tính hạt gạo dài, dẻo thơm hương lá dứa tự nhiên, chỉ cần áp dụng đúng tỉ lệ nước 1 : 1.4 là bạn đã có nồi cơm lứt tròn vị.</p>
      <h4>1. Không vo gạo quá kỹ</h4>
      <p>Chỉ nên xả nhẹ 1 lần nước để loại bỏ bụi cám bên ngoài, tuyệt đối không chà xát mạnh làm mất lớp màng cám chứa Vitamin nhóm B1, B3, B6 và khoáng chất.</p>
      <h4>2. Tỉ lệ nước chuẩn & mẹo tăng tính Dương</h4>
      <p>Đong 1 chén gạo với 1.4 chén nước sạch, thêm một nhúm nhỏ muối hồng Himalaya rồi bật chế độ Brown Rice trên nồi cơm điện. Khi cơm chín, ủ thêm 15 phút trước khi xới đều và ăn kèm mè đen rang.</p>
    `,
    cover_image: makeBannerSvgDataUri({
      bgLeft: '#065F46',
      bgRight: '#1F6E4A',
      kicker: 'CẨM NANG THỰC DƯỠNG',
      title: 'Bí Quyết Nấu Gạo Lứt ST25',
      subtitle: 'Mềm dẻo, thơm ngon và giữ trọn dưỡng chất lớp vỏ cám',
      accentColor: '#A7F3D0',
    }),
    published_at: '2026-03-10T09:00:00Z',
    is_published: 1,
    author: 'Thực Dưỡng Phúc Thọ',
    read_time: '4 phút đọc',
  },
  {
    id: 3,
    blog_handle: 'cam-nang-suc-khoe',
    title: 'Công dụng của Canh Dưỡng Sinh và củ Ngưu Báng trong chế độ ăn kiềm hóa cơ thể',
    handle: 'cong-dung-canh-duong-sinh-va-cu-nguu-bang',
    excerpt:
      'Tìm hiểu công thức 5 loại rau củ (Ngưu báng, cà rốt, củ cải trắng, lá củ cải, nấm đông cô) giúp cân bằng âm dương và bồi bổ sức khỏe tự nhiên.',
    body_html: `
      <p>Canh dưỡng sinh được tạo nên từ 5 nguyên liệu thực vật có tính kiềm cao: Củ ngưu báng, cà rốt, củ cải trắng, lá củ cải trắng và nấm đông cô. Sự kết hợp ngũ hành này hỗ trợ thanh lọc máu, tăng cường sức đề kháng và nuôi dưỡng tế bào lành mạnh.</p>
      <h4>Lợi ích khi dùng Bột Nêm Ngưu Báng và Canh Dưỡng Sinh Hòa Tan</h4>
      <p>Đối với người bận rộn, dòng Chiết xuất rau củ hỗn hợp (Canh dưỡng sinh hòa tan 60 gói/hộp) kết hợp Bột Nêm Ngưu Báng và Trà Lá Sen tại Phúc Thọ giúp tiết kiệm hàng giờ đun nấu mà vẫn giữ nguyên tinh chất tự nhiên.</p>
    `,
    cover_image: makeBannerSvgDataUri({
      bgLeft: '#1E3A5F',
      bgRight: '#0F766E',
      kicker: 'CẨM NANG THỰC DƯỠNG',
      title: 'Canh Dưỡng Sinh & Củ Ngưu Báng',
      subtitle: 'Cân bằng kiềm toan và thanh lọc cơ thể từ 5 loại rau củ quý',
      accentColor: '#99F6E4',
    }),
    published_at: '2026-03-18T09:00:00Z',
    is_published: 1,
    author: 'Thực Dưỡng Phúc Thọ',
    read_time: '5 phút đọc',
  },
  {
    id: 4,
    blog_handle: 'cam-nang-suc-khoe',
    title: 'Cách pha Bột Sắn Dây và Bột Ngũ Cốc TAMI đúng chuẩn dưỡng sinh mỗi sáng',
    handle: 'cach-pha-bot-san-day-va-bot-ngu-coc-tami',
    excerpt:
      'Bữa sáng thực dưỡng nhẹ bụng, giàu năng lượng chỉ trong 3 phút với Bột Ngũ Cốc TAMI Không Đường, Cháo Gạo Lứt Rong Biển và Bột Sắn Dây nguyên chất.',
    body_html: `
      <p>Bữa sáng đóng vai trò quan trọng trong việc khởi động hệ tiêu hóa. Một ly Bột Ngũ Cốc TAMI Không Đường hoặc 1 ly Cháo Gạo Lứt Rong Biển pha nóng trong 3 phút cung cấp nguồn năng lượng bền bỉ suốt buổi sáng mà không gây nặng bụng.</p>
      <h4>Khuấy chín Bột Sắn Dây phục hồi đường ruột</h4>
      <p>Vào buổi chiều khi cơ thể cần thanh nhiệt, khuấy chín 2 muỗng Bột Sắn Dây nguyên chất trên lửa nhỏ cho đến khi sánh trong rồi dùng ấm giúp làm dịu dạ dày và phục hồi thể lực rất hiệu quả.</p>
    `,
    cover_image: makeBannerSvgDataUri({
      bgLeft: '#3B2F2F',
      bgRight: '#1F6E4A',
      kicker: 'CẨM NANG THỰC DƯỠNG',
      title: 'Bữa Sáng Thực Dưỡng 3 Phút',
      subtitle: 'Kết hợp Bột Ngũ Cốc TAMI & Bột Sắn Dây nguyên chất',
      accentColor: '#FDE68A',
    }),
    published_at: '2026-03-25T09:00:00Z',
    is_published: 1,
    author: 'Thực Dưỡng Phúc Thọ',
    read_time: '3 phút đọc',
  },
  {
    id: 5,
    blog_handle: 'cam-nang-suc-khoe',
    title: 'Bếp sạch 5 Không: Thay thế gia vị công nghiệp bằng gia vị ủ tự nhiên',
    handle: 'bep-sach-5-khong-thay-the-gia-vi-cong-nghiep',
    excerpt:
      'Bắt đầu sống lành từ gian bếp gia đình với nước tương đậu đen ủ tự nhiên, bột nêm rau củ ngưu báng và dầu dừa ép lạnh không hóa chất.',
    body_html: `
      <p>Nhiều gia đình ăn nhiều rau củ nhưng vẫn cảm thấy khát nước, mệt mỏi sau bữa ăn do lượng bột ngọt công nghiệp, hương liệu và dầu tinh luyện ẩn trong gia vị hằng ngày.</p>
      <h4>3 món gia vị nên đổi đầu tiên trong gian bếp</h4>
      <p>Thay hạt nêm công nghiệp bằng <strong>Bột Nêm Ngưu Báng</strong> từ rau củ sấy, thay nước tương hóa học bằng <strong>Nước Tương Đậu Đen Hữu Cơ JoySpring</strong> ủ chượp tự nhiên, và ưu tiên <strong>Dầu Dừa Ép Lạnh</strong> khi chế biến để bảo vệ tim mạch cả nhà.</p>
    `,
    cover_image: makeBannerSvgDataUri({
      bgLeft: '#1B4332',
      bgRight: '#2D6A4F',
      kicker: 'CẨM NANG THỰC DƯỠNG',
      title: 'Gian Bếp Sạch Chuẩn 5 Không',
      subtitle: 'Gia vị lên men tự nhiên, không bột ngọt, không chất bảo quản',
      accentColor: '#D1FAE5',
    }),
    published_at: '2026-04-08T09:00:00Z',
    is_published: 1,
    author: 'Thực Dưỡng Phúc Thọ',
    read_time: '4 phút đọc',
  },
  {
    id: 6,
    blog_handle: 'cam-nang-suc-khoe',
    title: 'Đạm thực vật thuần chay từ đậu lăng đỏ, diêm mạch Quinoa & đậu Hà Lan hữu cơ',
    handle: 'dam-thuc-vat-thuan-chay-tu-dau-hat-huu-co',
    excerpt:
      'Cách phối hợp ngũ cốc nguyên cám cùng các loại đậu hạt hữu cơ để cung cấp đủ 9 axit amin thiết yếu cho người ăn chay và người cao tuổi.',
    body_html: `
      <p>Ăn thuần chay đúng cách hoàn toàn không lo thiếu đạm nếu bạn biết phối hợp hài hòa giữa nhóm ngũ cốc (gạo lứt, hạt kê) và nhóm đậu hạt giàu protein như <strong>Đậu Lăng Đỏ Hữu Cơ</strong>, <strong>Đậu Hà Lan Markal</strong> và <strong>Hạt Diêm Mạch Quinoa</strong>.</p>
      <h4>Bí quyết ngâm đậu giúp tiêu hóa nhẹ nhàng</h4>
      <p>Ngâm đậu trước khi nấu 4–6 giờ cùng một nhúm muối hồng rồi rửa sạch giúp phân giải axit phytic, làm hạt đậu mềm bùi nhanh hơn và tránh đầy hơi cho người lớn tuổi.</p>
    `,
    cover_image: makeBannerSvgDataUri({
      bgLeft: '#14532D',
      bgRight: '#1F6E4A',
      kicker: 'CẨM NANG THỰC DƯỠNG',
      title: 'Nguồn Đạm Thực Vật Tinh Khiết',
      subtitle: 'Đậu lăng đỏ, Quinoa & đậu Hà Lan hữu cơ cho bữa ăn thuần chay',
      accentColor: '#BBF7D0',
    }),
    published_at: '2026-04-12T09:00:00Z',
    is_published: 1,
    author: 'Thực Dưỡng Phúc Thọ',
    read_time: '4 phút đọc',
  },
];

export const INITIAL_PAGES: StaticPage[] = [
  {
    id: 1,
    title: 'Chính sách đổi trả',
    handle: 'chinh-sach-doi-tra',
    body_html: `
      <h3>1. Điều kiện đổi trả hàng tại Thực Dưỡng Phúc Thọ</h3>
      <p>Quý khách hàng được hỗ trợ đổi trả sản phẩm trong vòng <strong>07 ngày</strong> kể từ ngày nhận hàng trong các trường hợp sau:</p>
      <ul>
        <li>Sản phẩm bị lỗi bao bì, rách túi hút chân không hoặc hư hỏng do quá trình vận chuyển.</li>
        <li>Giao sai sản phẩm, sai khối lượng hoặc thiếu số lượng so với đơn đặt hàng.</li>
        <li>Sản phẩm còn nguyên tem nhãn, chưa qua sử dụng bảo quản sai quy cách.</li>
      </ul>
      <h3>2. Quy trình đổi trả nhanh chóng</h3>
      <p>Quý khách vui lòng liên hệ trực tiếp Hotline <strong>0767.518.592 - 0858.816.070</strong> để được cửa hàng xác nhận và gửi bù sản phẩm mới hoàn toàn miễn phí vận chuyển.</p>
    `,
    is_published: 1,
  },
  {
    id: 2,
    title: 'Chính sách bảo mật',
    handle: 'chinh-sach-bao-mat',
    body_html: `
      <h3>1. Mục đích thu thập thông tin cá nhân</h3>
      <p>HỘ KINH DOANH CỬA HÀNG PHÚC THỌ chỉ thu thập Họ tên, Số điện thoại, Email và Địa chỉ giao hàng nhằm phục vụ việc xác nhận đơn hàng, giao nhận hàng hóa và tư vấn chăm sóc khách hàng.</p>
      <h3>2. Cam kết bảo mật</h3>
      <p>Thông tin cá nhân của Quý khách được bảo mật tuyệt đối trên hệ thống quản lý đơn hàng của Phúc Thọ. Chúng tôi không bán thông tin cho bất kỳ ai; thông tin chỉ được chia sẻ với đơn vị vận chuyển để giao hàng và với các công cụ đo lường nêu tại mục 3 khi Quý khách đồng ý.</p>
      <h3>3. Cookie đo lường &amp; quyền từ chối</h3>
      <p>Ngoài cookie thiết yếu phục vụ giỏ hàng và phiên đăng nhập, website chỉ kích hoạt cookie đo lường ẩn danh (Google Analytics, Meta Pixel, TikTok Pixel, Microsoft Clarity — nếu được cửa hàng cấu hình) khi Quý khách bấm <strong>Đồng ý</strong> trên thông báo cookie. Quý khách có toàn quyền chọn <strong>Từ chối</strong> mà không ảnh hưởng đến việc xem sản phẩm hay đặt hàng.</p>
      <h3>Lưu giỏ hàng chưa hoàn tất</h3>
      <p>Khi Quý khách tự tích chọn "Lưu giỏ hàng để Phúc Thọ gọi hỗ trợ" ở trang thanh toán, chúng tôi lưu họ tên, số điện thoại, tỉnh/thành và danh sách sản phẩm trong giỏ để nhân viên liên hệ hỗ trợ đặt hàng. Thông tin này chỉ dùng cho mục đích trên, không chia sẻ cho bên thứ ba và tự xóa sau 30 ngày. Quý khách có thể bỏ tích bất cứ lúc nào để xóa ngay, hoặc gọi hotline để yêu cầu xóa.</p>
    `,
    is_published: 1,
  },
  {
    id: 3,
    title: 'Chính sách vận chuyển',
    handle: 'chinh-sach-van-chuyen',
    body_html: `
      <h3>1. Phạm vi và biểu phí giao hàng</h3>
      <ul>
        <li><strong>Nội thành TP. Hồ Chí Minh:</strong> Đồng giá 20,000₫/đơn hàng (Giao nhanh trong 24h - 48h).</li>
        <li><strong>Các tỉnh thành khác toàn quốc:</strong> Đồng giá 30,000₫/đơn hàng (Thời gian 2 - 4 ngày làm việc qua GHN, GHTK, Viettel Post).</li>
        <li><strong>Miễn phí vận chuyển (Freeship):</strong> Áp dụng cho tất cả đơn hàng có giá trị từ <strong>500,000₫</strong> trở lên.</li>
      </ul>
    `,
    is_published: 1,
  },
  {
    id: 4,
    title: 'Chính sách kiểm hàng',
    handle: 'chinh-sach-kiem-hang',
    body_html: `
      <h3>Quyền lợi đồng kiểm khi nhận hàng</h3>
      <p>Tất cả đơn hàng từ <strong>Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ</strong> đều cho phép Quý khách <strong>MỞ HỘP KIỂM TRA HÀNG</strong> cùng bưu tá trước khi thanh toán:</p>
      <ul>
        <li>Kiểm tra đúng tên sản phẩm, số lượng, quà tặng đi kèm và hạn sử dụng trên bao bì.</li>
        <li>Nếu phát hiện bất kỳ sai sót nào, Quý khách vui lòng gọi ngay Hotline <strong>0767.518.592 - 0858.816.070</strong> để được xử lý ngay lập tức.</li>
      </ul>
    `,
    is_published: 1,
  },
  {
    id: 5,
    title: 'Chính sách thanh toán',
    handle: 'chinh-sach-thanh-toan',
    body_html: `
      <h3>Các phương thức thanh toán linh hoạt</h3>
      <ol>
        <li><strong>Thanh toán tiền mặt khi nhận hàng (COD):</strong> Quý khách kiểm tra hàng rồi thanh toán trực tiếp cho nhân viên giao hàng.</li>
        <li><strong>Chuyển khoản ngân hàng qua mã VietQR (BIDV):</strong> Hệ thống tự động tạo mã VietQR chuẩn Napas chứa sẵn số tiền và mã đơn hàng <code>PT2026xxxx</code> giúp chuyển khoản chính xác trong 5 giây.</li>
      </ol>
      <div style="margin-top:12px;padding:12px 16px;border:1px solid #d1e7dd;border-radius:8px;background:#f8faf9;">
        <p><strong>Thông tin tài khoản chính thức:</strong></p>
        <ul>
          <li><strong>Ngân hàng:</strong> BIDV — Ngân hàng TMCP Đầu tư và Phát triển Việt Nam</li>
          <li><strong>Số tài khoản:</strong> <code>8610312888</code></li>
          <li><strong>Chủ tài khoản:</strong> HO KINH DOANH CUA HANG PHUC THO</li>
          <li><strong>Nội dung chuyển khoản:</strong> <code>PHUCTHO [Mã đơn hàng] [SĐT]</code></li>
        </ul>
      </div>
    `,
    is_published: 1,
  },
  {
    id: 6,
    title: 'Về chúng tôi',
    handle: 've-chung-toi',
    body_html: `
      <h3>CỬA HÀNG THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ</h3>
      <p><strong>Phương châm:</strong> ĂN LÀNH - HƯỞNG PHÚC - SỐNG THỌ</p>
      <p><strong>Đơn vị pháp lý:</strong> HỘ KINH DOANH CỬA HÀNG PHÚC THỌ — GPKD số 089185004882 cấp ngày 23/10/2025 tại Phòng Kinh Tế Thành phố Hồ Chí Minh.</p>
      <p><strong>Địa chỉ:</strong> Ấp 1, Xã Bình Hưng, TP Hồ Chí Minh</p>
      <p><strong>Hotline tư vấn miễn phí:</strong> 0767.518.592 - 0858.816.070</p>
      <p>Chúng tôi chuyên cung cấp các sản phẩm thực dưỡng - thảo dược - thức ăn - thức uống - gia vị sạch hữu cơ chất lượng uy tín với mong muốn mang đến cho Quý khách hàng sự an tâm khi được dùng các sản phẩm đảm bảo sức khỏe, chữa lành tự nhiên!</p>
    `,
    is_published: 1,
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 1,
    order_code: 'PT20260001',
    customer_id: 1,
    customer_name: 'Nguyễn Thị Minh Tâm',
    customer_phone: '0908123456',
    customer_email: 'minhtam.nguyen@example.com',
    shipping_address_json: JSON.stringify({
      recipient_name: 'Nguyễn Thị Minh Tâm',
      phone: '0908123456',
      province_code: '79',
      province_name: 'TP. Hồ Chí Minh',
      district_code: '785',
      district_name: 'Huyện Bình Chánh',
      ward_code: '27595',
      ward_name: 'Xã Bình Hưng',
      street_address: 'Số 128 Đường số 5, Ấp 1',
    }),
    subtotal_price: 548000,
    discount_amount: 0,
    shipping_fee: 0,
    total_price: 548000,
    payment_method: 'COD',
    financial_status: 'pending',
    fulfillment_status: 'shipping',
    shipping_carrier: 'GHN',
    tracking_code: 'GHN8829104PT',
    promo_code: null,
    customer_note: 'Giao giờ hành chính giúp mình nhé.',
    admin_note: 'Khách thân thiết tại Bình Hưng',
    created_at: '2026-04-28T10:15:00Z',
    items: [
      {
        id: 1,
        order_id: 1,
        product_id: 1,
        variant_id: 101,
        title_snapshot: 'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)',
        variant_title_snapshot: '900G (50 gói x 18g)',
        sku_snapshot: 'PT-TAMI-KD-900',
        unit_price: 352000,
        quantity: 1,
        is_gift: 0,
      },
      {
        id: 2,
        order_id: 1,
        product_id: 13,
        variant_id: 113,
        title_snapshot: 'Gạo Lứt ST25 Export - túi 2kg',
        variant_title_snapshot: 'Túi 2kg',
        sku_snapshot: 'PT-ST25-EXP-2KG',
        unit_price: 98000,
        quantity: 2,
        is_gift: 0,
      },
    ],
  },
];

export const INITIAL_LEADS: Lead[] = [
  {
    id: 1,
    lead_type: 'NEWSLETTER',
    full_name: null,
    email: 'khachhang.thucduong@example.com',
    phone: null,
    message: null,
    interests_json: JSON.stringify(['Giảm giá sản phẩm', 'Sản phẩm mới', 'Sản phẩm bán chạy']),
    created_at: '2026-04-25T14:20:00Z',
  },
  {
    id: 2,
    lead_type: 'CONTACT_MESSAGE',
    full_name: 'Trần Văn Hòa',
    email: 'tranvanhoa@example.com',
    phone: '0919888777',
    message: 'Tư vấn giúp tôi liệu trình dùng Canh dưỡng sinh 60 gói và Gạo lứt ST25 cho người lớn tuổi.',
    interests_json: null,
    created_at: '2026-04-27T09:40:00Z',
  },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 1,
    email: 'minhtam.nguyen@example.com',
    phone: '0908123456',
    full_name: 'Nguyễn Thị Minh Tâm',
    accepts_marketing: 1,
    orders_count: 1,
    total_spent: 548000,
    created_at: '2026-04-20T08:00:00Z',
  },
];

export const INITIAL_REVIEWS: ProductReview[] = [
  {
    id: 1,
    product_id: 13,
    product_title: 'Gạo Lứt ST25 Export - túi 2kg',
    product_handle: 'gao-lut-st25-export-tui-2kg',
    author_name: 'Cô Nguyễn Thị Lan',
    author_phone: '0903456789',
    rating: 5,
    title: 'Cơm mềm dẻo thơm mùi lá dứa',
    content: 'Gạo lứt ST25 nấu tỉ lệ 1:1.4 không cần ngâm lâu mà vẫn dẻo mềm, cả nhà lớn tuổi ăn rất hợp bụng.',
    review_type: 'REVIEW',
    is_verified_buyer: 1,
    is_approved: 1,
    is_pinned: 1,
    admin_reply: 'Thực Dưỡng Phúc Thọ cảm ơn cô Lan đã tin tưởng! Chúc gia đình cô luôn dồi dào sức khỏe.',
    replied_at: '2026-04-15T10:30:00Z',
    created_at: '2026-04-14T08:20:00Z',
  },
  {
    id: 2,
    product_id: 1,
    product_title: 'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)',
    product_handle: 'bot-ngu-coc-tami-khong-duong-900g',
    author_name: 'Anh Phạm Quốc Bảo',
    author_phone: '0918223344',
    rating: 5,
    title: 'Người tiểu đường uống mỗi sáng có bị tăng đường không?',
    content: 'Mình muốn mua cho ba bị tiểu đường tuýp 2 uống bữa sáng, loại TAMI không đường này có pha thêm đường hay sữa bột không shop?',
    review_type: 'QA',
    is_verified_buyer: 0,
    is_approved: 1,
    is_pinned: 0,
    admin_reply: 'Dạ chào anh Bảo, Bột Ngũ Cốc TAMI Không Đường làm 100% từ đậu hạt nảy mầm tự nhiên, hoàn toàn không thêm đường tinh luyện hay sữa bò, rất phù hợp cho người cần kiểm soát đường huyết ạ.',
    replied_at: '2026-04-19T14:00:00Z',
    created_at: '2026-04-19T09:10:00Z',
  },
];

export const INITIAL_INVENTORY_LOGS: InventoryLog[] = [
  {
    id: 1,
    variant_id: 113,
    sku: 'PT-ST25-EXP-2KG',
    product_title: 'Gạo Lứt ST25 Export - túi 2kg',
    variant_title: 'Túi 2kg',
    delta_quantity: 50,
    quantity_before: 40,
    quantity_after: 90,
    reason: 'PURCHASE_IN',
    reference_order_code: null,
    note: 'Nhập lô Gạo Lứt ST25 vụ mới từ Sóc Trăng',
    admin_email: 'cherry05tran@gmail.com',
    created_at: '2026-04-20T09:00:00Z',
  },
  {
    id: 2,
    variant_id: 101,
    sku: 'PT-TAMI-KD-900',
    product_title: 'Bột Ngũ Cốc TAMI Không Đường 900G (18 G X 50 gói)',
    variant_title: '900G (50 gói x 18g)',
    delta_quantity: -1,
    quantity_before: 46,
    quantity_after: 45,
    reason: 'ORDER_DEDUCT',
    reference_order_code: 'PT20260001',
    note: 'Trừ kho tự động khi tạo đơn hàng PT20260001',
    admin_email: null,
    created_at: '2026-04-28T10:15:00Z',
  },
];

export const INITIAL_AUDIT_LOGS: AdminAuditLog[] = [
  {
    id: 1,
    admin_email: 'duyweb5@gmail.com',
    admin_name: 'SuperAdmin',
    action: 'SETTINGS_UPDATE',
    entity_type: 'settings',
    entity_id: 'bank_config',
    payload_summary: 'Cấu hình tài khoản VietQR BIDV 8610312888 - HO KINH DOANH CUA HANG PHUC THO',
    created_at: '2026-04-28T08:00:00Z',
  },
];

export const INITIAL_PRODUCT_COMBOS: ProductCombo[] = [];

