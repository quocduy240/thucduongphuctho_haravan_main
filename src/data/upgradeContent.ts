import type { Product } from '../types/haravan';
import { formatProductTitle, normalizeVietnamese } from '../utils/commerceRules';
import type { HealthNeedKey } from '../utils/commerceRules';

/**
 * Clean, text-free, watermark-free brand photography generated for Thực Dưỡng Phúc Thọ.
 * Stored as plain public string paths so server-side / worker builds never attempt ESM image imports.
 */
export const BRAND_IMAGES = {
  heroTable: '/src/assets/images/hero_macrobiotic_table_1796523879676.jpg',
  heroBrownRice: '/src/assets/images/hero_organic_brown_rice_1796523879187.jpg',
  categorySeasoning: '/src/assets/images/category_natural_seasoning_1796523880603.jpg',
  categoryHerbalDrink: '/src/assets/images/category_herbal_drink_1796523890801.jpg',
  aboutStore: '/src/assets/images/about_phuctho_store_1796523890772.jpg',
  blogMeal: '/src/assets/images/blog_macrobiotic_meal_1796523892100.jpg',
} as const;

export interface UpgradedHeroSlide {
  id: number;
  tag: string;
  headline: string;
  description: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  imageUrl: string;
  imageAlt: string;
}

export const UPGRADED_HERO_SLIDES: UpgradedHeroSlide[] = [
  {
    id: 1,
    tag: 'THỰC DƯỠNG HIỆN ĐẠI PHÚC THỌ',
    headline: 'Ăn Lành Từ Tự Nhiên – Nuôi Dưỡng Thân Tâm An Thọ',
    description:
      'Tuyển chọn gạo lứt sạch hữu cơ, gia vị ủ tự nhiên không hóa chất và thức uống dưỡng sinh giúp cân bằng sức khỏe bền vững mỗi ngày.',
    primaryCtaText: 'KHÁM PHÁ SẢN PHẨM',
    primaryCtaLink: '/collections/all',
    secondaryCtaText: 'TƯ VẤN CHỌN MÓN',
    secondaryCtaLink: '/collections/chon-theo-nhu-cau',
    imageUrl: BRAND_IMAGES.blogMeal,
    imageAlt: 'Mâm cơm thực dưỡng gạo lứt muối mè, canh rong biển củ sen và trà thảo mộc Phúc Thọ',
  },
  {
    id: 2,
    tag: 'GẠO LỨT NGUYÊN CÁM HỮU CƠ',
    headline: 'Gạo Lứt Sạch Hữu Cơ – Giữ Trọn Lớp Cám Vàng Dinh Dưỡng',
    description:
      'Gạo lứt ST25 Export, gạo lứt nâu Cỏ May, gạo lứt tím than canh tác an toàn không thuốc trừ sâu, hút chân không giữ nguyên dưỡng chất.',
    primaryCtaText: 'XEM CÁC LOẠI GẠO SẠCH',
    primaryCtaLink: '/collections/gao-sach-huu-co',
    secondaryCtaText: 'CÁCH NẤU CƠM LỨT DẺO',
    secondaryCtaLink: '/blogs/cam-nang-suc-khoe/cach-nau-gao-lut-st25-mem-deo-giu-tron-dinh-duong',
    imageUrl: BRAND_IMAGES.heroBrownRice,
    imageAlt: 'Hạt gạo lứt nâu nguyên cám hữu cơ trong mẹt tre và túi vải lanh mộc mạc',
  },
  {
    id: 3,
    tag: 'LIỆU TRÌNH KHỞI ĐẦU DỄ ÁP DỤNG',
    headline: 'Bộ Khởi Đầu Thực Dưỡng 7 Ngày Cho Người Mới',
    description:
      'Kết hợp gạo lứt mềm dẻo, bột nêm rau củ tự nhiên và trà dưỡng sinh thanh lọc — đồng hành nhẹ nhàng cùng thực đơn gợi ý từ Phúc Thọ.',
    primaryCtaText: 'XEM COMBO TIẾT KIỆM',
    primaryCtaLink: '/collections/combo-lieu-trinh',
    secondaryCtaText: 'LIÊN HỆ TƯ VẤN 1-1',
    secondaryCtaLink: '/lien-he',
    imageUrl: BRAND_IMAGES.categoryHerbalDrink,
    imageAlt: 'Trà gạo lứt đậu đen dưỡng sinh cùng hũ ngũ cốc nguyên cám trên bàn gỗ sáng',
  },
];

export interface HealthNeedSolution {
  key: HealthNeedKey;
  title: string;
  subtitle: string;
  highlights: string;
  href: string;
}

export const HEALTH_NEED_SOLUTIONS: HealthNeedSolution[] = [
  {
    key: 'nguoi-moi',
    title: 'Người Mới Bắt Đầu',
    subtitle: 'Dễ ăn, dẻo thơm, không bị khô cứng khi mới chuyển sang thực dưỡng.',
    highlights: 'Gạo lứt ST25 · Cháo lứt rong biển · Ngũ cốc TAMI',
    href: '/collections/chon-theo-nhu-cau?need=nguoi-moi',
  },
  {
    key: 'duong-huyet-tim-mach',
    title: 'Kiểm Soát Đường Huyết & Tim Mạch',
    subtitle: 'Giàu chất xơ hòa tan, chỉ số đường huyết thấp, ổn định năng lượng.',
    highlights: 'Gạo lứt nâu nguyên cám · Gạo tím than · Ngũ cốc không đường',
    href: '/collections/chon-theo-nhu-cau?need=duong-huyet-tim-mach',
  },
  {
    key: 'thanh-loc-duong-sinh',
    title: 'Thanh Lọc & Dưỡng Sinh Hằng Ngày',
    subtitle: 'Kiềm hóa nhẹ nhàng, thanh nhiệt đường ruột và nuôi dưỡng giấc ngủ sâu.',
    highlights: 'Canh dưỡng sinh · Bột sắn dây ta · Trà gạo lứt đậu đen',
    href: '/collections/chon-theo-nhu-cau?need=thanh-loc-duong-sinh',
  },
  {
    key: 'gia-vi-tu-nhien',
    title: 'Gia Vị Ướp Ủ Tự Nhiên',
    subtitle: 'Thay thế hoàn toàn bột ngọt hóa học bằng vị ngọt thanh từ rau củ & tương ủ.',
    highlights: 'Tương Tamari · Bột nêm ngưu báng · Muối hầm thực dưỡng',
    href: '/collections/gia-vi-tu-nhien',
  },
];

export interface CoreCategoryCard {
  handle: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

export const CORE_CATEGORY_CARDS: CoreCategoryCard[] = [
  {
    handle: 'gao-sach-huu-co',
    title: 'Gạo Sạch Hữu Cơ',
    description: 'Nguyên cám, không thuốc trừ sâu, hút chân không giữ trọn vitamin nhóm B.',
    imageUrl: BRAND_IMAGES.heroBrownRice,
    imageAlt: 'Gạo lứt sạch hữu cơ nguyên cám tại Thực Dưỡng Phúc Thọ',
  },
  {
    handle: 'gia-vi-tu-nhien',
    title: 'Gia Vị Tự Nhiên',
    description: 'Ủ lên men truyền thống, không bột ngọt, giữ vị ngọt thanh tự nhiên của rau củ.',
    imageUrl: BRAND_IMAGES.categorySeasoning,
    imageAlt: 'Gia vị thực dưỡng tự nhiên: tương Tamari, muối biển, nấm đông cô và ngưu báng',
  },
  {
    handle: 'thuc-uong-duong-sinh',
    title: 'Thức Uống Dưỡng Sinh',
    description: 'Canh dưỡng sinh hòa tan, bột sắn dây ta & trà thảo mộc thanh lọc nhẹ nhàng.',
    imageUrl: BRAND_IMAGES.categoryHerbalDrink,
    imageAlt: 'Thức uống dưỡng sinh trà gạo lứt đậu đen và ngũ cốc nguyên hạt',
  },
];

export interface CustomerTestimonial {
  id: number;
  name: string;
  location: string;
  rating: number;
  quote: string;
  purchasedProduct: string;
  productHandle: string;
}

export const CUSTOMER_TESTIMONIALS: CustomerTestimonial[] = [
  {
    id: 1,
    name: 'Cô Minh Nguyệt',
    location: 'Quận 7, TP.HCM',
    rating: 5,
    quote:
      'Gạo lứt nâu nguyên cám ở Phúc Thọ hạt đều, ngâm 4 tiếng nấu nồi cơm điện rất mềm dẻo, thơm mùi cám mới chứ không bị hôi dầu. Gia đình mình ăn đều đặn hơn 6 tháng nay thấy nhẹ bụng hẳn.',
    purchasedProduct: 'Gạo Lứt Nâu Nguyên Cám (2kg)',
    productHandle: 'gao-lut-nau-nguyen-cam-2kg',
  },
  {
    id: 2,
    name: 'Anh Hoàng Tuấn',
    location: 'Thủ Đức, TP.HCM',
    rating: 5,
    quote:
      'Mình mua bột ngũ cốc TAMI không đường và bột nêm ngưu báng cho ba mẹ lớn tuổi. Shop tư vấn rất tận tâm, đóng gói cẩn thận giao nhanh trong ngày, hạn sử dụng mới tinh.',
    purchasedProduct: 'Bột Ngũ Cốc TAMI Không Đường 900g',
    productHandle: 'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
  },
  {
    id: 3,
    name: 'Chị Thảo Vy',
    location: 'Biên Hòa, Đồng Nai',
    rating: 5,
    quote:
      'Lần đầu tập ăn thực dưỡng được chị chủ hướng dẫn rất kỹ cách kết hợp gạo lứt ST25 với canh rong biển và muối mè. Món nào cũng thanh đạm, dễ nấu cho cả nhà có trẻ nhỏ.',
    purchasedProduct: 'Gạo Lứt ST25 Export - Túi 2kg',
    productHandle: 'gao-lut-st25-export-tui-2kg',
  },
];

export interface CertBadgeItem {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  details: string;
}

export const STORE_CERTIFICATES: CertBadgeItem[] = [
  {
    id: 'gpkd',
    title: 'Giấy Phép Kinh Doanh Hợp Pháp',
    subtitle: 'Phòng Kinh Tế TP. Hồ Chí Minh',
    code: 'Số 089185004882 · Cấp ngày 23/10/2025',
    details:
      'HỘ KINH DOANH CỬA HÀNG PHÚC THỌ hoạt động minh bạch, xuất hóa đơn và cam kết nguồn gốc xuất xứ rõ ràng cho từng lô thực phẩm thực dưỡng.',
  },
  {
    id: 'vsattp',
    title: 'Cam Kết An Toàn Thực Phẩm & Non-GMO',
    subtitle: 'Tiêu chuẩn tuyển chọn đầu vào nghiêm ngặt',
    code: '100% Không chất bảo quản · Không biến đổi gen',
    details:
      'Mọi dòng gạo lứt, đậu hạt, tương ủ và thức uống tại Phúc Thọ đều có chứng từ công bố sản phẩm, kiểm nghiệm đạt chuẩn VSATTP, BRC hoặc hữu cơ EU/USDA tùy nhà sản xuất.',
  },
];

export function resolveBlogCoverImage(handle: string, index: number): string {
  const norm = normalizeVietnamese(handle);
  if (norm.includes('gao-lut') || norm.includes('st25')) return BRAND_IMAGES.heroBrownRice;
  if (norm.includes('canh-duong-sinh') || norm.includes('nguu-bang')) return BRAND_IMAGES.blogMeal;
  if (norm.includes('san-day') || norm.includes('ngu-coc') || norm.includes('tami')) {
    return BRAND_IMAGES.categoryHerbalDrink;
  }
  const cycle = [
    BRAND_IMAGES.heroBrownRice,
    BRAND_IMAGES.blogMeal,
    BRAND_IMAGES.categoryHerbalDrink,
    BRAND_IMAGES.categorySeasoning,
  ];
  return cycle[index % cycle.length];
}

export interface ProductMacrobioticTabs {
  benefitsLead: string;
  benefitsBullets: string[];
  cookingTitle: string;
  cookingSteps: string[];
  originBullets: { label: string; value: string }[];
  storageNote: string;
  faqItems: { q: string; a: string }[];
}

/**
 * Deterministic 4-tab content generator with corrected Vietnamese orthography.
 * Provides bespoke polished copy for Gạo Lứt Nâu Nguyên Cám Cỏ May (PT-030-1)
 * and tailored category-accurate guidance for every product in the 54-item catalog.
 */
export function buildProductMacrobioticTabs(product: Product): ProductMacrobioticTabs {
  const cleanTitle = formatProductTitle(product.title);
  const norm = normalizeVietnamese(
    `${product.title} ${product.handle} ${product.product_type} ${product.collection_handles.join(' ')}`
  );
  const variantText = product.variants[0]?.title || 'Tiêu chuẩn';

  // Exact polished copy for Gạo Lứt Nâu Nguyên Cám (PT-030-1 / Cỏ May / 2kg)
  if (norm.includes('gao lut nau')) {
    return {
      benefitsLead: `${cleanTitle} giữ trọn lớp cám màu nâu tự nhiên giàu chất xơ, vitamin nhóm B và khoáng chất vi lượng, không qua bước đánh bóng công nghiệp.`,
      benefitsBullets: [
        'Hạt gạo màu nâu tự nhiên còn nguyên mầm và lớp cám quý, tạo độ bùi béo đặc trưng khi nhai kỹ.',
        'Hỗ trợ ổn định đường huyết sau ăn nhờ chỉ số đường huyết thấp (Low GI), phù hợp cho người ăn thực dưỡng và người cần kiểm soát cân nặng.',
        'Cung cấp chất xơ hòa tan tự nhiên giúp nuôi dưỡng hệ vi sinh đường ruột và giảm cảm giác nặng bụng.',
        'Đóng gói hút chân không 2kg giúp hạt gạo luôn tươi mới, không mối mọt và giữ nguyên hương cám thơm tự nhiên.',
      ],
      cookingTitle: 'Hướng dẫn ngâm & nấu cơm Gạo Lứt Nâu dẻo ngon chuẩn thực dưỡng',
      cookingSteps: [
        'Vo nhẹ 1 lần với nước sạch để loại bỏ bụi cám bề mặt, tuyệt đối không chà xát mạnh làm mất lớp cám màu nâu giàu vitamin B1.',
        'Ngâm gạo trong nước sạch khoảng 4 – 6 tiếng (hoặc ngâm nước ấm 40°C trong 2 tiếng) để hạt gạo nở đều và dễ tiêu hóa hơn.',
        'Đong tỉ lệ 1 chén gạo : 1,5 – 1,8 chén nước (tùy khẩu vị dẻo mềm); thêm 1 nhúm nhỏ muối biển hầm giúp hạt cơm đậm vị dương.',
        'Nấu bằng nồi áp suất (khoảng 25 phút) hoặc nồi cơm điện chế độ Brown Rice / Gạo lứt.',
        'Sau khi nồi chuyển sang chế độ giữ ấm, ủ thêm 15 phút rồi mở nắp xới tơi và thưởng thức cùng muối mè hoặc tương Tamari.',
      ],
      originBullets: [
        { label: 'Thương hiệu / Nhà cung cấp', value: product.vendor || 'Cỏ May / Thực Dưỡng Phúc Thọ' },
        { label: 'Vùng nguyên liệu', value: 'Đồng bằng sông Cửu Long — Canh tác kiểm soát dư lượng an toàn' },
        { label: 'Tiêu chuẩn chất lượng', value: 'Đạt tiêu chuẩn an toàn thực phẩm quốc tế BRC, không biến đổi gen (Non-GMO), không chứa Gluten (Gluten-free)' },
        { label: 'Quy cách đóng gói', value: `${variantText} — Hút chân không bảo quản tự nhiên` },
        { label: 'Hạn sử dụng', value: '12 tháng kể từ ngày sản xuất in trên bao bì' },
      ],
      storageNote:
        'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp. Sau khi mở túi hút chân không, nên cho gạo vào hũ thủy tinh hoặc thùng đậy kín nắp và sử dụng ngon nhất trong 30 – 45 ngày.',
      faqItems: [
        {
          q: 'Người mới ăn thực dưỡng có dễ ăn Gạo Lứt Nâu Nguyên Cám không?',
          a: 'Rất dễ làm quen nếu bạn ngâm gạo đủ 4 – 6 tiếng trước khi nấu và nấu với tỉ lệ 1 gạo : 1,6 nước. Khi mới bắt đầu, bạn cũng có thể trộn 50% gạo lứt nâu với 50% gạo lứt ST25 trong tuần đầu tiên.',
        },
        {
          q: 'Gạo có chất bảo quản hay chất chống mối mọt không?',
          a: 'Hoàn toàn không. Gạo được đóng gói hút chân không ngay sau khi xay xát lứt để bảo quản hoàn toàn tự nhiên, an toàn cho cả trẻ nhỏ và người lớn tuổi.',
        },
      ],
    };
  }

  // Rice & Grains
  if (
    norm.includes('gao') ||
    product.collection_handles.includes('gao-sach-huu-co')
  ) {
    return {
      benefitsLead: `${cleanTitle} được tuyển chọn từ vùng lúa canh tác sạch, giữ trọn lớp cám nguyên bản giàu chất xơ, vitamin nhóm B và vi khoáng tự nhiên.`,
      benefitsBullets: [
        'Hạt gạo nguyên cám không tẩy trắng, không đánh bóng, không chất tạo mùi nhân tạo.',
        'Giúp no lâu, ổn định năng lượng bền bỉ và hỗ trợ kiểm soát đường huyết lành mạnh.',
        'Phù hợp cho bữa cơm thực dưỡng hằng ngày của người lớn tuổi, người ăn chay và gia đình sống xanh.',
        'Hút chân không tiêu chuẩn giúp giữ trọn độ tươi mới từ vùng trồng tới gian bếp.',
      ],
      cookingTitle: 'Hướng dẫn vo, ngâm & nấu gạo lứt mềm dẻo',
      cookingSteps: [
        'Xả nhẹ 1 lần với nước sạch, không vo kỹ nhiều nước để giữ trọn lớp màng cám dinh dưỡng.',
        'Với dòng gạo lứt mềm (ST25) chỉ cần ngâm 30 phút; với gạo lứt đỏ/tím than nên ngâm 2 – 4 tiếng.',
        'Đong nước theo tỉ lệ 1 chén gạo : 1,3 – 1,5 chén nước sạch (có thể thêm 1 chút muối hầm thực dưỡng).',
        'Chọn chế độ nấu Brown Rice / Gạo lứt trên nồi cơm điện hoặc dùng nồi áp suất.',
        'Ủ cơm thêm 15 phút sau khi chín để hạt cơm ráo mặt, dẻo thơm và ngọt hậu tự nhiên.',
      ],
      originBullets: [
        { label: 'Thương hiệu', value: product.vendor || 'Thực Dưỡng Phúc Thọ' },
        { label: 'Xuất xứ', value: 'Việt Nam — Tuyển chọn từ vùng canh tác an toàn & hữu cơ' },
        { label: 'Tiêu chuẩn', value: 'Không thuốc trừ sâu dư lượng · Không biến đổi gen (Non-GMO) · Không chất bảo quản' },
        { label: 'Quy cách', value: variantText },
      ],
      storageNote:
        'Bảo quản nơi khô thoáng, tránh ẩm mốc. Đậy kín miệng túi hoặc đựng trong hũ thủy tinh sau khi mở bao bì.',
      faqItems: [
        {
          q: 'Có cần ngâm gạo qua đêm trước khi nấu không?',
          a: 'Không cần ngâm quá lâu dễ làm gạo bị chua. Chỉ cần ngâm 30 phút đến 4 tiếng tùy loại gạo là hạt cơm đã mềm dẻo.',
        },
        {
          q: 'Nên ăn kèm món gì để bữa cơm thực dưỡng tròn vị?',
          a: 'Bạn có thể dùng kèm muối mè đen, tương Tamari ủ lâu năm, canh rong biển hoặc các món rau củ hấp/kho từ bột nêm ngưu báng.',
        },
      ],
    };
  }

  // Seasonings
  if (
    norm.includes('gia vi') ||
    norm.includes('bot nem') ||
    norm.includes('tamari') ||
    norm.includes('tuong') ||
    norm.includes('muoi') ||
    product.collection_handles.includes('gia-vi-tu-nhien')
  ) {
    return {
      benefitsLead: `${cleanTitle} là giải pháp gia vị thuần tự nhiên giúp món ăn dậy vị ngọt thanh từ rau củ và lên men truyền thống mà không cần bột ngọt hay chất điều vị tổng hợp.`,
      benefitsBullets: [
        '100% chiết xuất từ nguyên liệu tự nhiên (rau củ, nấm, muối biển hoặc đậu nành lên men lâu năm).',
        'Không bột ngọt (MSG), không siêu bột ngọt E621/E627/E631, không phẩm màu và không hương liệu nhân tạo.',
        'An toàn cho hệ tiêu hóa, thận và phù hợp cho cả trẻ nhỏ, người ăn chay trường và người theo thực dưỡng.',
        'Giúp món canh, kho, xào và nước chấm đạt vị quân bình âm dương tự nhiên.',
      ],
      cookingTitle: 'Hướng dẫn nêm nếm chuẩn vị thực dưỡng',
      cookingSteps: [
        'Dùng nêm trực tiếp cho các món canh, súp, cháo gạo lứt, món kho hoặc món xào hằng ngày.',
        'Với bột nêm rau củ/ngưu báng: dùng khoảng 1 – 2 muỗng cà phê cho 1 lít nước dùng, nêm vào giai đoạn cuối để giữ trọn hương thơm.',
        'Với tương Tamari/Miso: hạn chế đun sôi quá lâu ở lửa lớn nhằm bảo toàn enzyme lợi khuẩn lên men tự nhiên.',
        'Kết hợp hài hòa cùng dầu mè nguyên chất hoặc gừng tươi để tăng tính dương cho món ăn.',
        'Đậy kín nắp ngay sau khi sử dụng để gia vị luôn khô ráo, không vón cục.',
      ],
      originBullets: [
        { label: 'Thương hiệu', value: product.vendor || 'Thực Dưỡng Phúc Thọ' },
        { label: 'Thành phần đặc trưng', value: 'Nguyên liệu thực vật tự nhiên, không hóa chất tổng hợp' },
        { label: 'Tiêu chuẩn an toàn', value: 'Đạt chuẩn VSATTP · Thuần chay (Vegan) · Không biến đổi gen' },
        { label: 'Quy cách đóng gói', value: variantText },
      ],
      storageNote:
        'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp và độ ẩm cao. Không dùng muỗng ướt múc sản phẩm.',
      faqItems: [
        {
          q: 'Sản phẩm có dùng được cho người ăn chay trường và bé ăn dặm không?',
          a: 'Có. Sản phẩm hoàn toàn thuần thực vật, không chứa bột ngọt hay chất bảo quản nên rất lành tính cho cả gia đình.',
        },
        {
          q: 'Tại sao bột nêm tự nhiên có thể hơi vón nhẹ khi gặp ẩm?',
          a: 'Vì sản phẩm không sử dụng chất chống đông vón hóa học. Chỉ cần đậy kín nắp sau mỗi lần dùng và để nơi khô ráo là gia vị luôn tơi thơm.',
        },
      ],
    };
  }

  // Beverages / Herbal drinks / Canh dưỡng sinh / Sắn dây
  if (
    norm.includes('tra') ||
    norm.includes('canh duong sinh') ||
    norm.includes('san day') ||
    product.collection_handles.includes('thuc-uong-duong-sinh')
  ) {
    return {
      benefitsLead: `${cleanTitle} hỗ trợ thanh lọc, kiềm hóa cơ thể nhẹ nhàng và bổ sung năng lượng thực vật thuần khiết mỗi ngày.`,
      benefitsBullets: [
        'Nguyên liệu thảo mộc & nông sản sạch chọn lọc, không đường tinh luyện, không hương liệu hóa học.',
        'Hỗ trợ làm dịu đường tiêu hóa, thanh nhiệt và cân bằng trạng thái cơ thể sau ngày làm việc căng thẳng.',
        'Pha chế nhanh chóng chỉ trong 2 – 5 phút, tiện lợi mang theo khi đi làm hoặc du lịch.',
        'Thích hợp dùng hằng ngày thay thế nước ngọt công nghiệp và đồ uống nhiều đường.',
      ],
      cookingTitle: 'Hướng dẫn pha chế chuẩn vị dưỡng sinh',
      cookingSteps: [
        'Chuẩn bị nước sôi sạch (80°C – 95°C) cùng ly gốm sứ hoặc bình giữ nhiệt thủy tinh.',
        'Cho lượng sản phẩm theo đúng hướng dẫn trên bao bì vào ly (1 gói hòa tan hoặc 1 – 2 muỗng nguyên liệu).',
        'Rót khoảng 150ml – 200ml nước nóng, khuấy đều hoặc hãm 5 – 10 phút cho tinh chất hòa tan hoàn toàn.',
        'Với bột sắn dây: hòa tan trước với chút nước nguội rồi khuấy chín trên bếp lửa nhỏ tới khi bột trong mịn.',
        'Thưởng thức khi còn ấm vào buổi sáng hoặc trước bữa ăn 20 – 30 phút để hấp thu tốt nhất.',
      ],
      originBullets: [
        { label: 'Thương hiệu', value: product.vendor || 'Thực Dưỡng Phúc Thọ' },
        { label: 'Tiêu chuẩn chất lượng', value: 'Kiểm định VSATTP · Không phẩm màu · Không chất bảo quản' },
        { label: 'Quy cách', value: variantText },
        { label: 'Hạn sử dụng', value: '12 – 24 tháng kể từ ngày sản xuất in trên bao bì' },
      ],
      storageNote:
        'Bảo quản nơi khô ráo, tránh ánh nắng trực tiếp. Đóng kín nắp hộp hoặc túi zip sau mỗi lần mở.',
      faqItems: [
        {
          q: 'Nên uống vào thời điểm nào trong ngày là tốt nhất?',
          a: 'Nên dùng ấm vào buổi sáng sớm hoặc giữa buổi chiều, cách bữa ăn chính khoảng 20 – 30 phút để cơ thể hấp thu nhẹ nhàng nhất.',
        },
        {
          q: 'Người lớn tuổi và người hạn chế đường có dùng được không?',
          a: 'Rất phù hợp. Các dòng thức uống dưỡng sinh tại Phúc Thọ ưu tiên vị nguyên bản tự nhiên, không thêm đường tinh luyện.',
        },
      ],
    };
  }

  // Default: Grains, cereals, noodles, instant healthy food
  return {
    benefitsLead: `${cleanTitle} được tuyển chọn kỹ lưỡng tại Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ, giữ trọn nguồn đạm thực vật, chất xơ và năng lượng tự nhiên cho bữa ăn hằng ngày.`,
    benefitsBullets: [
      '100% nguyên liệu tự nhiên thuần lành, không chất bảo quản tổng hợp, không phẩm màu và không phụ gia độc hại.',
      'Cung cấp năng lượng bền bỉ, dễ tiêu hóa, phù hợp cho bữa sáng nhanh gọn hoặc bữa chính thanh đạm.',
      'Kiểm soát nghiêm ngặt quy trình đóng gói, giữ trọn hương vị nguyên bản từ nông sản sạch.',
      'Phù hợp cho người theo chế độ thực dưỡng hiện đại, người ăn chay, người bận rộn và trẻ nhỏ.',
    ],
    cookingTitle: 'Hướng dẫn chế biến nhanh gọn, trọn vị',
    cookingSteps: [
      'Đọc kỹ định lượng khẩu phần in trên bao bì (thường 1 gói nhỏ hoặc 50g – 100g cho 1 người dùng).',
      'Với ngũ cốc/cháo/canh ăn liền: chế 150ml – 200ml nước nóng 80°C – 100°C, khuấy đều và đậy nắp 3 – 4 phút.',
      'Với bún/phở/mì khô gạo lứt: ngâm nước lạnh 5 – 10 phút rồi trụng nước sôi 3 – 5 phút, vớt xả nước lạnh để sợi dai ngon.',
      'Với đậu hạt hữu cơ: rửa sạch, ngâm 2 – 4 giờ trước khi nấu cháo, nấu súp hoặc làm sữa hạt.',
      'Kết hợp thêm rau củ tươi và gia vị tự nhiên Phúc Thọ để tạo nên bữa ăn quân bình dưỡng chất.',
    ],
    originBullets: [
      { label: 'Thương hiệu', value: product.vendor || 'Thực Dưỡng Phúc Thọ' },
      { label: 'Phân nhóm sản phẩm', value: product.product_type || 'Thực phẩm thực dưỡng tự nhiên' },
      { label: 'Tiêu chuẩn', value: 'An toàn vệ sinh thực phẩm · Không biến đổi gen (Non-GMO) · Không chất bảo quản' },
      { label: 'Quy cách', value: variantText },
    ],
    storageNote:
      'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp. Đóng kín bao bì sau mỗi lần sử dụng.',
    faqItems: [
      {
        q: 'Sản phẩm có dễ chuẩn bị cho người bận rộn đi làm không?',
        a: 'Rất tiện lợi! Chỉ mất vài phút chế biến là bạn đã có ngay bữa ăn thực dưỡng ấm bụng, lành mạnh mà không cần nêm nếm cầu kỳ.',
      },
      {
        q: 'Cửa hàng có giao hàng nhanh và cho kiểm tra hàng trước khi thanh toán không?',
        a: 'Có. Phúc Thọ giao nhanh 24 – 48h nội thành TP.HCM, 2 – 4 ngày toàn quốc, miễn phí vận chuyển đơn từ 500.000₫ và luôn hỗ trợ đồng kiểm khi nhận hàng.',
      },
    ],
  };
}
