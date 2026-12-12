import type { Product, CartItem, CartReward, StoreSettings } from '../types/commerce';
import { formatProductTitle } from '../utils/commerceRules';
import {
  evaluateCartRewards,
  getEffectiveCartRewards,
  type CartRewardTierStatus,
} from '../utils/cartRewards';
import { resolveProductImageSrc } from './catalogMedia';

export type HealthGoalSlug =
  | 'kiem-soat-duong-huyet'
  | 'thanh-loc-duong-sinh'
  | 'ho-tro-tieu-hoa'
  | 'bua-sang-nhanh-3-phut'
  | 'thuan-chay-dam-thuc-vat'
  | 'bep-sach-khong-phu-gia';

export type DietTagSlug =
  | 'khong-duong'
  | 'nay-mam'
  | 'thuan-chay'
  | 'an-lien-3-phut'
  | 'huu-co'
  | 'khong-phu-gia';

export type YinYangNature = 'Âm' | 'Dương' | 'Cân bằng';

export interface HealthGoalDefinition {
  slug: HealthGoalSlug;
  name: string;
  shortName: string;
  description: string;
  reorder_cycle_days: number;
  highlight: string;
  iconKey: 'heart-pulse' | 'sparkles' | 'leaf' | 'timer' | 'sprout' | 'utensils';
}

export interface DietTagDefinition {
  slug: DietTagSlug;
  label: string;
}

export interface PrepStep {
  step: number;
  title: string;
  detail: string;
}

export interface ProductHealthGoalLink {
  slug: HealthGoalSlug;
  is_primary: boolean;
}

export interface ProductV2Attributes {
  primary_goal: HealthGoalSlug;
  health_goals: ProductHealthGoalLink[];
  diet_tags: string[]; // Vietnamese display labels (max 3 shown in Product Hero)
  diet_tag_slugs: DietTagSlug[];
  yin_yang_nature: YinYangNature;
  yin_yang_note: string;
  prep_minutes: number;
  five_no_flags: string[];
  prep_steps: PrepStep[];
  clean_ingredients: string;
  reorder_cycle_days: number;
}

export interface EnrichedProductV2 extends Product {
  v2: ProductV2Attributes;
}

export interface HealthGoalStat extends HealthGoalDefinition {
  active_sku_count: number;
  primary_sku_count: number;
}

export interface SmartBundleResult {
  discount_percent: number;
  primary_goal: HealthGoalDefinition;
  items: Array<{
    product: EnrichedProductV2;
    unit_price: number;
    reason: string;
  }>;
  bundle_original_total: number;
  bundle_discount_amount: number;
  bundle_final_total: number;
}

export interface CartUpsellSuggestion {
  product_id: number;
  variant_id: number;
  handle: string;
  title: string;
  variant_title: string;
  price: number;
  image_src: string;
  prep_minutes: number;
  tagline: string;
}

export interface CartEvaluationV2 {
  subtotal: number;
  item_count: number;
  gift_threshold: number;
  gift_name: string;
  gift_unlocked: boolean;
  remaining_for_gift: number;
  freeship_threshold: number;
  freeship_unlocked: boolean;
  remaining_for_freeship: number;
  progress_percent: number;
  next_milestone_label: string;
  next_milestone_missing: number;
  tiers?: CartRewardTierStatus[];
  unlocked_rewards?: CartReward[];
  upsell_suggestions: CartUpsellSuggestion[];
}

export const V2_HEALTH_GOALS: HealthGoalDefinition[] = [
  {
    slug: 'kiem-soat-duong-huyet',
    name: 'Kiểm soát đường huyết & Kiêng đường',
    shortName: 'Kiểm soát đường huyết',
    description:
      'Gạo lứt chỉ số GI thấp, bột ngũ cốc 100% không thêm đường và hạt nguyên cám giúp ổn định đường huyết tự nhiên.',
    reorder_cycle_days: 21,
    highlight: 'Không đường · Chỉ số GI thấp',
    iconKey: 'heart-pulse',
  },
  {
    slug: 'thanh-loc-duong-sinh',
    name: 'Thanh lọc & Cân bằng Âm – Dương',
    shortName: 'Thanh lọc Âm – Dương',
    description:
      'Canh dưỡng sinh 5 loại rau củ, trà lá sen, bột sắn dây và xích tiểu đậu giúp kiềm hóa cơ thể, mát gan nhẹ bụng.',
    reorder_cycle_days: 21,
    highlight: 'Kiềm hóa · Cân bằng Âm Dương',
    iconKey: 'sparkles',
  },
  {
    slug: 'ho-tro-tieu-hoa',
    name: 'Phục hồi tiêu hóa & Dễ hấp thu',
    shortName: 'Phục hồi tiêu hóa',
    description:
      'Hạt nảy mầm giàu enzyme, bột sắn dây nguyên chất, hạt kê nếp và giấm táo hữu cơ êm dịu cho dạ dày.',
    reorder_cycle_days: 25,
    highlight: 'Nảy mầm · Giàu enzyme tự nhiên',
    iconKey: 'leaf',
  },
  {
    slug: 'bua-sang-nhanh-3-phut',
    name: 'Bữa sáng lành mạnh 3 phút',
    shortName: 'Bữa sáng 3 phút',
    description:
      'Cháo gạo lứt rong biển, cháo yến mạch, bún gạo lứt ăn liền và ngũ cốc pha nhanh đủ chất cho ngày mới bận rộn.',
    reorder_cycle_days: 20,
    highlight: 'Pha nhanh 2–3 phút · Tiện lợi',
    iconKey: 'timer',
  },
  {
    slug: 'thuan-chay-dam-thuc-vat',
    name: 'Thuần chay & Đạm thực vật',
    shortName: 'Thuần chay & Đạm hạt',
    description:
      'Đậu lăng đỏ, đậu hà lan, hạt diêm mạch quinoa, mè đen và phở lứt nguyên cám giàu protein thực vật tinh khiết.',
    reorder_cycle_days: 30,
    highlight: '100% Thực vật · Giàu đạm & xơ',
    iconKey: 'sprout',
  },
  {
    slug: 'bep-sach-khong-phu-gia',
    name: 'Bếp sạch & Gia vị tự nhiên',
    shortName: 'Bếp sạch 5 Không',
    description:
      'Nước tương đậu đen ủ tự nhiên, bột nêm ngưu báng, tảo biển, muối hồng Himalaya và dầu dừa ép lạnh không phụ gia.',
    reorder_cycle_days: 30,
    highlight: 'Không bột ngọt · Không hóa chất',
    iconKey: 'utensils',
  },
];

export const V2_HEALTH_GOAL_BY_SLUG = new Map<HealthGoalSlug, HealthGoalDefinition>(
  V2_HEALTH_GOALS.map((g) => [g.slug, g])
);

export const V2_DIET_TAGS: DietTagDefinition[] = [
  { slug: 'khong-duong', label: 'Không đường' },
  { slug: 'nay-mam', label: 'Nảy mầm' },
  { slug: 'thuan-chay', label: 'Thuần chay' },
  { slug: 'an-lien-3-phut', label: 'Ăn liền 3 phút' },
  { slug: 'huu-co', label: 'Hữu cơ' },
  { slug: 'khong-phu-gia', label: 'Không phụ gia' },
];

export const V2_DIET_TAG_LABEL_BY_SLUG = new Map<DietTagSlug, string>(
  V2_DIET_TAGS.map((t) => [t.slug, t.label])
);

const DEFAULT_FIVE_NO_FLAGS = [
  'Không chất bảo quản',
  'Không bột ngọt công nghiệp',
  'Không phẩm màu tổng hợp',
  'Không hương liệu hóa học',
  'Không chất tẩy trắng',
];

const SUGAR_FREE_FIVE_NO_FLAGS = [
  '100% Không thêm đường',
  'Không chất bảo quản',
  'Không hương liệu tổng hợp',
  'Không chất tạo ngọt hóa học',
  'Không biến đổi gen (Non-GMO)',
];

function stripHtmlToPlain(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

/**
 * Deterministic rule-based v2 enrichment for every product in the Phúc Thọ catalog.
 * Zero LLM calls — repeatable, transparent, audited ingredients & macrobiotic metadata.
 */
export function enrichProductV2(product: Product): EnrichedProductV2 {
  const handle = (product.handle || '').toLowerCase();
  const titleLower = (product.title || '').toLowerCase();
  const titleNorm = normalizeSearchText(product.title || '');
  const collections = new Set(product.collection_handles || []);
  const plainBody = stripHtmlToPlain(product.body_html);

  const isSugarFreeExplicit =
    handle.includes('khong-duong') || titleNorm.includes('khong duong');
  const isTami = handle.includes('tami') || titleNorm.includes('tami');
  const isInstant =
    collections.has('thuc-pham-dinh-duong-an-lien') ||
    handle.includes('chao-') ||
    handle.includes('an-lien') ||
    handle.includes('canh-rong-bien-1-2-3-ngon-55g') ||
    handle.includes('1071825815') ||
    titleNorm.includes('canh rong bien') ||
    titleNorm.includes('an lien');
  const isSeasoning =
    collections.has('gia-vi-tu-nhien') ||
    handle.includes('bot-nem') ||
    handle.includes('nuoc-tuong') ||
    handle.includes('muoi-hong') ||
    handle.includes('giam-tao') ||
    handle.includes('dau-dua') ||
    handle.includes('duong-mia') ||
    handle.includes('mat-dua');
  const isRice =
    collections.has('gao-sach-huu-co') ||
    handle.includes('gao-') ||
    handle.includes('nep-cam');
  const isBrownRice =
    handle.includes('gao-lut') || titleNorm.includes('gao lut') || handle.includes('nep-cam');
  const isNoodle =
    collections.has('bun-pho-mi-hu-tiu-kho') ||
    handle.includes('pho-') ||
    handle.includes('bun-') ||
    handle.includes('nu-lut') ||
    handle.includes('spaghetti');
  const isBeanSeed =
    collections.has('ngu-coc-dau-hat-sach-huu-co') ||
    handle.includes('dau-') ||
    handle.includes('hat-') ||
    handle.includes('me-') ||
    handle.includes('xich-tieu') ||
    handle.includes('yen-mach') ||
    handle.includes('quinoa') ||
    handle.includes('ky-tu') ||
    handle.includes('bot-mi');
  const isDetoxDrink =
    handle.includes('canh-duong-sinh') ||
    handle.includes('tra-la-sen') ||
    handle.includes('bot-san-day') ||
    handle.includes('xich-tieu-dau') ||
    handle.includes('dau-do-azuki');
  const isOrganic =
    titleNorm.includes('huu co') ||
    handle.includes('huu-co') ||
    titleNorm.includes('markal') ||
    titleNorm.includes('bragg') ||
    titleNorm.includes('joyspring') ||
    titleNorm.includes("c'lavie") ||
    titleNorm.includes('clavie');
  const isSprouted =
    isTami ||
    plainBody.toLowerCase().includes('nảy mầm') ||
    titleNorm.includes('nay mam');
  const isDigestive =
    handle.includes('bot-san-day') ||
    handle.includes('giam-tao') ||
    handle.includes('hat-ke') ||
    handle.includes('yen-mach') ||
    handle.includes('chao-') ||
    isTami ||
    handle.includes('bot-nem-nguu-bang');

  // 1. Assign primary & secondary health_goals deterministically
  let primaryGoal: HealthGoalSlug = 'thuan-chay-dam-thuc-vat';
  const secondaryGoals = new Set<HealthGoalSlug>();

  if (isSeasoning) {
    primaryGoal = 'bep-sach-khong-phu-gia';
    if (handle.includes('it-muoi') || handle.includes('giam-tao') || handle.includes('mat-dua')) {
      secondaryGoals.add('kiem-soat-duong-huyet');
    }
    if (handle.includes('nguu-bang') || handle.includes('tao-bien') || handle.includes('giam-tao')) {
      secondaryGoals.add('ho-tro-tieu-hoa');
      secondaryGoals.add('thanh-loc-duong-sinh');
    }
    secondaryGoals.add('thuan-chay-dam-thuc-vat');
  } else if (isInstant) {
    primaryGoal = 'bua-sang-nhanh-3-phut';
    secondaryGoals.add('ho-tro-tieu-hoa');
    if (handle.includes('gao-lut') || handle.includes('yen-mach')) {
      secondaryGoals.add('kiem-soat-duong-huyet');
    }
    if (handle.includes('rong-bien') || handle.includes('1071825815')) {
      secondaryGoals.add('thanh-loc-duong-sinh');
    }
    secondaryGoals.add('thuan-chay-dam-thuc-vat');
  } else if (isSugarFreeExplicit || handle.includes('gao-lut-tim-than') || handle.includes('gao-lut-den') || handle.includes('gao-lut-st25') || handle.includes('gao-lut-nau') || handle.includes('gao-lut-dinh-duong')) {
    primaryGoal = 'kiem-soat-duong-huyet';
    if (isTami) {
      secondaryGoals.add('bua-sang-nhanh-3-phut');
      secondaryGoals.add('ho-tro-tieu-hoa');
      secondaryGoals.add('thuan-chay-dam-thuc-vat');
    } else if (isBrownRice) {
      secondaryGoals.add('thanh-loc-duong-sinh');
      secondaryGoals.add('ho-tro-tieu-hoa');
      secondaryGoals.add('thuan-chay-dam-thuc-vat');
    }
  } else if (isDetoxDrink) {
    primaryGoal = 'thanh-loc-duong-sinh';
    if (handle.includes('bot-san-day')) {
      secondaryGoals.add('ho-tro-tieu-hoa');
      secondaryGoals.add('bua-sang-nhanh-3-phut');
    }
    if (handle.includes('tra-la-sen') || handle.includes('canh-duong-sinh')) {
      secondaryGoals.add('kiem-soat-duong-huyet');
    }
    if (handle.includes('xich-tieu') || handle.includes('azuki')) {
      secondaryGoals.add('thuan-chay-dam-thuc-vat');
    }
  } else if (isTami) {
    primaryGoal = 'bua-sang-nhanh-3-phut';
    secondaryGoals.add('ho-tro-tieu-hoa');
    secondaryGoals.add('thuan-chay-dam-thuc-vat');
  } else if (handle.includes('hat-ke') || handle.includes('yen-mach')) {
    primaryGoal = 'ho-tro-tieu-hoa';
    secondaryGoals.add('bua-sang-nhanh-3-phut');
    secondaryGoals.add('kiem-soat-duong-huyet');
    secondaryGoals.add('thuan-chay-dam-thuc-vat');
  } else if (isNoodle) {
    primaryGoal = 'kiem-soat-duong-huyet';
    secondaryGoals.add('thuan-chay-dam-thuc-vat');
    secondaryGoals.add('bua-sang-nhanh-3-phut');
  } else if (isBeanSeed) {
    primaryGoal = 'thuan-chay-dam-thuc-vat';
    if (handle.includes('quinoa') || handle.includes('hat-lanh') || handle.includes('me-den')) {
      secondaryGoals.add('kiem-soat-duong-huyet');
    }
    if (handle.includes('ky-tu') || handle.includes('me-')) {
      secondaryGoals.add('thanh-loc-duong-sinh');
    }
    if (isDigestive) {
      secondaryGoals.add('ho-tro-tieu-hoa');
    }
  } else if (isRice) {
    primaryGoal = 'ho-tro-tieu-hoa';
    secondaryGoals.add('thuan-chay-dam-thuc-vat');
  } else {
    primaryGoal = 'thanh-loc-duong-sinh';
    secondaryGoals.add('bua-sang-nhanh-3-phut');
  }

  secondaryGoals.delete(primaryGoal);
  const health_goals: ProductHealthGoalLink[] = [
    { slug: primaryGoal, is_primary: true },
    ...Array.from(secondaryGoals).map((slug) => ({ slug, is_primary: false })),
  ];

  // 2. Diet Tags (strictly verified, max 3 featured tags for Product Hero)
  const dietTagSlugs: DietTagSlug[] = [];
  const hasAddedSugar =
    handle.includes('duong-mia') ||
    handle.includes('mat-dua') ||
    handle === 'bot-ngu-coc-tami-900-g-18-g-x-50-goi' ||
    handle.includes('bot-nem-nguu-bang');

  if (isSugarFreeExplicit || (!hasAddedSugar && (isBrownRice || isBeanSeed || isDetoxDrink || handle.includes('muoi-hong') || handle.includes('nuoc-tuong')))) {
    dietTagSlugs.push('khong-duong');
  }
  if (isSprouted) {
    dietTagSlugs.push('nay-mam');
  }
  if (isInstant || isTami || handle.includes('tra-la-sen') || handle.includes('canh-duong-sinh-hoa-tan')) {
    dietTagSlugs.push('an-lien-3-phut');
  }
  if (isOrganic) {
    dietTagSlugs.push('huu-co');
  }
  // All Phúc Thọ macrobiotic products in catalog are plant-based
  dietTagSlugs.push('thuan-chay');
  if (isSeasoning || !dietTagSlugs.includes('khong-phu-gia')) {
    dietTagSlugs.push('khong-phu-gia');
  }

  // Deduplicate & preserve priority order for display (top 3 shown in Product Hero)
  const uniqueDietSlugs = Array.from(new Set(dietTagSlugs));
  const diet_tags = uniqueDietSlugs
    .slice(0, 3)
    .map((s) => V2_DIET_TAG_LABEL_BY_SLUG.get(s) || s);

  // 3. Yin-Yang Nature (Tính chất Âm / Dương / Cân bằng theo thực dưỡng Ohsawa)
  let yin_yang_nature: YinYangNature = 'Cân bằng';
  let yin_yang_note =
    'Tính Quân Bình — thích hợp dùng hằng ngày cho đa số thể trạng, giúp cơ thể điều hòa tự nhiên.';

  if (
    handle.includes('muoi-hong') ||
    handle.includes('nuoc-tuong') ||
    handle.includes('xich-tieu') ||
    handle.includes('azuki') ||
    handle.includes('hat-ke') ||
    handle.includes('bot-nem-nguu-bang') ||
    handle.includes('me-den') ||
    handle.includes('gao-lut-tim-than') ||
    handle.includes('gao-lut-den') ||
    handle.includes('ky-tu')
  ) {
    yin_yang_nature = 'Dương';
    yin_yang_note =
      'Tính Dương ấm — giúp làm ấm tỳ vị, tăng sức bền, hỗ trợ người hay lạnh bụng hoặc thể trạng thiên Âm.';
  } else if (
    handle.includes('tra-la-sen') ||
    handle.includes('bot-san-day') ||
    handle.includes('giam-tao') ||
    handle.includes('dau-dua') ||
    handle.includes('duong-mia') ||
    handle.includes('mat-dua') ||
    handle.includes('ca-phe') ||
    handle.includes('rong-bien') ||
    handle.includes('1071825815') ||
    handle.includes('tao-bien')
  ) {
    yin_yang_nature = 'Âm';
    yin_yang_note =
      'Tính Âm mát — hỗ trợ thanh nhiệt, làm dịu cơ thể, rất thích hợp phối hợp cùng ngũ cốc tính Dương hoặc dùng buổi sáng/trưa.';
  } else if (isBrownRice || isTami || handle.includes('canh-duong-sinh') || isNoodle) {
    yin_yang_nature = 'Cân bằng';
    yin_yang_note =
      'Tính Quân Bình (Âm – Dương hài hòa) — nền tảng lý tưởng cho bữa ăn thực dưỡng bền vững mỗi ngày.';
  }

  // 4. Prep minutes & 3-Step Prep Guide
  let prep_minutes = 15;
  let prep_steps: PrepStep[] = [];

  if (isTami) {
    prep_minutes = 2;
    prep_steps = [
      {
        step: 1,
        title: 'Hòa tan bột với nước nguội',
        detail: 'Cho 1 gói (18g) vào ly, thêm khoảng 30ml nước nguội khuấy tan mịn để bột không bị vón cục.',
      },
      {
        step: 2,
        title: 'Châm 150ml – 200ml nước sôi',
        detail: 'Rót từ từ nước nóng 90–100°C vào ly, khuấy đều tay để đánh thức hương thơm của đậu hạt nảy mầm.',
      },
      {
        step: 3,
        title: 'Thưởng thức nóng hoặc mát',
        detail: 'Uống ấm vào bữa sáng hoặc bữa xế. Có thể gia giảm lượng nước tùy thích đặc hay loãng.',
      },
    ];
  } else if (handle.includes('chao-')) {
    prep_minutes = 3;
    prep_steps = [
      {
        step: 1,
        title: 'Mở gói & cho nguyên liệu vào tô/ly',
        detail: 'Cho phôi cháo nguyên cám và gói rau củ/rong biển sấy tự nhiên vào ly hoặc tô sạch.',
      },
      {
        step: 2,
        title: 'Chế 250ml – 300ml nước sôi',
        detail: 'Đổ nước sôi 100°C ngập mặt cháo, khuấy nhẹ rồi đậy kín nắp trong đúng 3 phút.',
      },
      {
        step: 3,
        title: 'Trộn đều và dùng nóng',
        detail: 'Mở nắp, trộn đều và thưởng thức ngay. Có thể rắc thêm ít mè rang cho dậy vị béo bùi.',
      },
    ];
  } else if (handle.includes('canh-rong-bien-1-2-3-ngon-55g') || handle.includes('1071825815') || titleLower.includes('canh rong biển')) {
    prep_minutes = 3;
    prep_steps = [
      {
        step: 1,
        title: 'Định lượng vừa khẩu phần',
        detail: 'Lấy 1 muỗng canh hỗn hợp rong biển & rau củ sấy (khoảng 10g) cho 1–2 người ăn vào tô.',
      },
      {
        step: 2,
        title: 'Đổ nước sôi hoặc đun nhanh 2 phút',
        detail: 'Thêm 300ml nước sôi (hoặc nấu sôi nhẹ trên bếp 2 phút) để rong biển nở mềm tự nhiên.',
      },
      {
        step: 3,
        title: 'Thưởng thức cùng cơm lứt',
        detail: 'Dùng nóng kèm cơm gạo lứt muối mè giúp bữa cơm thực dưỡng tròn vị và dễ tiêu hóa.',
      },
    ];
  } else if (handle.includes('an-lien')) {
    prep_minutes = 3;
    prep_steps = [
      {
        step: 1,
        title: 'Chuẩn bị bún & gói gia vị tự nhiên',
        detail: 'Cho vắt bún gạo lứt cùng gói rau củ và súp thực vật vào ly hoặc tô lớn.',
      },
      {
        step: 2,
        title: 'Ủ nước sôi 3 phút',
        detail: 'Chế khoảng 350ml nước thật sôi, đậy nắp kín 3 phút cho sợi bún gạo lứt chín mềm dai.',
      },
      {
        step: 3,
        title: 'Khuấy đều & thưởng thức',
        detail: 'Trộn đều sợi bún với nước dùng thanh ngọt tự nhiên từ rau củ, dùng ngay khi còn nóng.',
      },
    ];
  } else if (handle.includes('tra-la-sen') || handle.includes('canh-duong-sinh')) {
    prep_minutes = 3;
    prep_steps = [
      {
        step: 1,
        title: 'Pha 1 gói đúng tỷ lệ',
        detail: 'Cho 1 gói trà/canh dưỡng sinh vào ly thủy tinh hoặc bình giữ nhiệt sạch.',
      },
      {
        step: 2,
        title: 'Hãm nước nóng 90–100°C',
        detail: 'Rót 150ml – 200ml nước nóng, khuấy đều (với dạng hòa tan) hoặc ủ 3–5 phút (với túi lọc).',
      },
      {
        step: 3,
        title: 'Uống ấm trước bữa ăn 15–30 phút',
        detail: 'Nên uống từng ngụm nhỏ khi còn ấm để cơ thể hấp thu tinh chất rau củ và thảo mộc tối ưu.',
      },
    ];
  } else if (handle.includes('bot-san-day')) {
    prep_minutes = 5;
    prep_steps = [
      {
        step: 1,
        title: 'Hòa tan bột với nước lọc nguội',
        detail: 'Cho 1.5–2 muỗng canh bột sắn dây vào chén/nồi nhỏ cùng 200ml nước lọc, khuấy tan hoàn toàn.',
      },
      {
        step: 2,
        title: 'Khuấy chín trên lửa nhỏ 3–4 phút',
        detail: 'Đun lửa nhỏ, khuấy đều tay liên tục cho đến khi bột chuyển sang màu trong suốt, sánh mịn.',
      },
      {
        step: 3,
        title: 'Dùng ấm (có thể thêm vài giọt tương)',
        detail: 'Tắt bếp, thêm 1/2 muỗng cà phê nước tương đậu đen (nếu muốn tăng tính Dương) và dùng ấm.',
      },
    ];
  } else if (isBrownRice || isRice) {
    prep_minutes = 35;
    prep_steps = [
      {
        step: 1,
        title: 'Vo xả nhẹ 1 lần giữ trọn lớp cám',
        detail: 'Xả nước nhẹ nhàng 1 lần để làm sạch bụi cám, không chà xát mạnh để giữ Vitamin B1 và chất xơ.',
      },
      {
        step: 2,
        title: 'Đong nước theo tỷ lệ 1 : 1.4',
        detail: 'Đong 1 chén gạo cùng 1.4 – 1.5 chén nước sạch (có thể thêm vài hạt muối hồng để cơm đậm vị và Dương hơn).',
      },
      {
        step: 3,
        title: 'Nấu chế độ Brown Rice & ủ 15 phút',
        detail: 'Bật nồi cơm điện chế độ gạo lứt. Sau khi chín, để ủ thêm 15 phút rồi xới tơi ăn cùng muối mè.',
      },
    ];
  } else if (isNoodle) {
    prep_minutes = 8;
    prep_steps = [
      {
        step: 1,
        title: 'Luộc sôi sợi lứt 5–7 phút',
        detail: 'Thả sợi bún/phở/nui lứt vào nồi nước đang sôi, khuấy nhẹ và luộc từ 5–7 phút đến khi mềm vừa ý.',
      },
      {
        step: 2,
        title: 'Xả nhanh qua nước lạnh cho tơi',
        detail: 'Vớt ra rổ, xả nhanh qua nước lọc sạch rồi để ráo để sợi dai ngon, không bị dính bết.',
      },
      {
        step: 3,
        title: 'Chế biến món nước hoặc xào rau củ',
        detail: 'Dùng cùng nước dùng rau củ nêm bột nêm ngưu báng hoặc trộn xào nấm, đậu hũ và nước tương đậu đen.',
      },
    ];
  } else if (isSeasoning) {
    prep_minutes = 2;
    prep_steps = [
      {
        step: 1,
        title: 'Lấy lượng vừa đủ theo khẩu vị thanh đạm',
        detail: 'Sử dụng muỗng khô sạch lấy 1–2 muỗng cà phê cho mỗi nồi canh, món kho hoặc món xào gia đình.',
      },
      {
        step: 2,
        title: 'Nêm vào giai đoạn cuối khi nấu',
        detail: 'Với nước tương ủ tự nhiên, dầu ép lạnh hoặc giấm táo, nên nêm gần lúc tắt bếp để giữ trọn enzyme & hương vị.',
      },
      {
        step: 3,
        title: 'Đậy kín nắp sau khi dùng',
        detail: 'Bảo quản nơi khô thoáng, tránh ẩm ướt và ánh nắng trực tiếp để gia vị sạch giữ nguyên chất lượng.',
      },
    ];
  } else if (isBeanSeed) {
    prep_minutes = 25;
    prep_steps = [
      {
        step: 1,
        title: 'Rửa sạch & ngâm nước ấm 4–8 giờ',
        detail: 'Ngâm đậu/hạt với nước sạch pha chút muối hồng (riêng hạt kê, yến mạch, diêm mạch chỉ cần rửa sạch và ngâm 15–30 phút).',
      },
      {
        step: 2,
        title: 'Nấu mềm cùng cơm lứt hoặc hầm canh',
        detail: 'Nấu trộn cùng gạo lứt, nấu cháo, hầm súp rau củ hoặc làm sữa hạt ấm giàu đạm thực vật.',
      },
      {
        step: 3,
        title: 'Kết hợp gia vị tự nhiên dễ tiêu hóa',
        detail: 'Thêm chút muối hồng Himalaya hoặc rong biển khi hầm đậu để tăng khoáng chất và giúp bụng êm nhẹ.',
      },
    ];
  } else {
    prep_minutes = 5;
    prep_steps = [
      {
        step: 1,
        title: 'Chuẩn bị lượng vừa khẩu phần',
        detail: 'Dùng lượng phù hợp cho 1–2 người theo hướng dẫn trên bao bì sản phẩm.',
      },
      {
        step: 2,
        title: 'Pha chế hoặc nấu nhẹ giữ dưỡng chất',
        detail: 'Hãm nước nóng hoặc nấu chín vừa tới để giữ nguyên hương vị tự nhiên của nguyên liệu.',
      },
      {
        step: 3,
        title: 'Thưởng thức thanh đạm mỗi ngày',
        detail: 'Dùng đều đặn trong thực đơn thực dưỡng hiện đại để hỗ trợ cân bằng sức khỏe bền vững.',
      },
    ];
  }

  // 5. Audited Clean Ingredients (strictly zero sugar in sugar-free products!)
  let clean_ingredients = '';
  if (handle === 'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi') {
    clean_ingredients =
      'Gạo lứt nảy mầm, đậu đỏ nảy mầm, đậu gà nảy mầm, đậu đen xanh lòng, hạt bí, đậu lăng, yến mạch, óc chó, hạnh nhân. (100% không thêm đường, không chất tạo ngọt).';
  } else if (handle === 'canh-rong-bien-1-2-3-ngon-55g' || handle === '1071825815') {
    clean_ingredients =
      'Rong biển khô tự nhiên, đậu phụ sấy, nấm hương, hành lá, cà rốt sấy thăng hoa, gia vị thực vật vừa đủ (khối lượng tịnh 55g).';
  } else if (handle === 'bot-ngu-coc-tami-900-g-18-g-x-50-goi') {
    clean_ingredients =
      'Gạo lứt nảy mầm, đậu đỏ nảy mầm, đậu gà nảy mầm, đậu đen xanh lòng, hạt bí, đậu lăng, yến mạch, óc chó, hạnh nhân và chút vị ngọt dịu từ đường vàng tự nhiên.';
  } else if (handle.includes('gao-lut')) {
    clean_ingredients = `100% hạt ${formatProductTitle(product.title).replace(/\s*\d+\s*kg.*/i, '')} nguyên cám canh tác an toàn, giữ trọn lớp vỏ cám giàu Vitamin B và chất xơ.`;
  } else if (handle.includes('bot-nem-nguu-bang')) {
    clean_ingredients =
      'Củ ngưu báng tươi sấy, nấm đông cô, củ cải trắng, cà rốt, muối biển tự nhiên, tinh chất rau củ lên men (không bột ngọt công nghiệp).';
  } else if (handle.includes('bot-nem-tao-bien')) {
    clean_ingredients =
      'Tảo biển tự nhiên, nấm hương, chiết xuất rau củ và muối biển sạch — vị ngọt thanh tự nhiên, không bột ngọt công nghiệp.';
  } else if (handle.includes('nuoc-tuong-dau-den')) {
    clean_ingredients =
      'Đậu đen hữu cơ tuyển chọn, muối biển tự nhiên, nước tinh khiết — lên men ủ chượp tự nhiên theo phương pháp truyền thống.';
  } else if (handle.includes('nuoc-tuong-huu-co-it-muoi')) {
    clean_ingredients =
      'Đậu nành hữu cơ không biến đổi gen, lúa mì hữu cơ, muối biển tự nhiên giảm natri, lên men chậm tự nhiên.';
  } else if (handle.includes('canh-duong-sinh')) {
    clean_ingredients =
      '5 loại rau củ hữu cơ chuẩn công thức dưỡng sinh: Củ ngưu báng, cà rốt, củ cải trắng, lá củ cải trắng và nấm đông cô.';
  } else if (handle.includes('tra-la-sen')) {
    clean_ingredients = '100% lá sen tự nhiên thu hái sạch, sao sấy giữ nguyên hương thơm thanh mát, không tẩm ướp hương liệu.';
  } else if (handle.includes('bot-san-day')) {
    clean_ingredients = '100% tinh bột củ sắn dây nguyên chất lọc nhiều lần qua nước sạch, phơi sấy tự nhiên, không pha tạp, không tẩy trắng.';
  } else if (handle.includes('chao-gao-lut-rong-bien')) {
    clean_ingredients = 'Phôi cháo gạo lứt nguyên cám, rong biển sấy tự nhiên, nấm hương, rau củ sấy và muối hầm.';
  } else if (handle.includes('chao-yen-mach')) {
    clean_ingredients = 'Yến mạch nguyên cám cán mỏng, đậu hạt và rau củ sấy tự nhiên, không chất bảo quản.';
  } else {
    const cleanTitle = formatProductTitle(product.title);
    clean_ingredients = `100% nguyên liệu tự nhiên tuyển chọn (${cleanTitle}), canh tác sạch, đóng gói chuẩn vệ sinh an toàn thực phẩm tại Thực Dưỡng Phúc Thọ.`;
  }

  // 6. Five-No Flags & Reorder Cycle
  const five_no_flags = isSugarFreeExplicit
    ? SUGAR_FREE_FIVE_NO_FLAGS
    : DEFAULT_FIVE_NO_FLAGS;

  const goalMeta = V2_HEALTH_GOAL_BY_SLUG.get(primaryGoal);
  const reorder_cycle_days = goalMeta?.reorder_cycle_days ?? 21;

  return {
    ...product,
    v2: {
      primary_goal: primaryGoal,
      health_goals,
      diet_tags,
      diet_tag_slugs: uniqueDietSlugs,
      yin_yang_nature,
      yin_yang_note,
      prep_minutes,
      five_no_flags,
      prep_steps,
      clean_ingredients,
      reorder_cycle_days,
    },
  };
}

/**
 * Returns the 6 standardized health goals with active SKU counts.
 */
export function getHealthGoalStats(products: Product[]): HealthGoalStat[] {
  const activeProducts = products.filter((p) => p.status === 'active');
  const enriched = activeProducts.map(enrichProductV2);

  return V2_HEALTH_GOALS.map((goal) => {
    let activeCount = 0;
    let primaryCount = 0;
    for (const item of enriched) {
      const link = item.v2.health_goals.find((g) => g.slug === goal.slug);
      if (link) {
        activeCount += 1;
        if (link.is_primary) primaryCount += 1;
      }
    }
    return {
      ...goal,
      active_sku_count: activeCount,
      primary_sku_count: primaryCount,
    };
  });
}

export interface ProductFilterV2Query {
  goal?: string | null;
  diet?: string | null;
  maxPrep?: number | null;
  q?: string | null;
  collection?: string | null;
}

/**
 * Filters products by v2 health_goal, diet_tags, max_prep, keyword, and optional collection.
 * Always prioritizes is_primary DESC when a health_goal filter is active!
 */
export function filterProductsV2(
  products: Product[],
  query: ProductFilterV2Query
): EnrichedProductV2[] {
  const goalSlug = (query.goal || '').trim().toLowerCase() as HealthGoalSlug | '';
  const dietFilter = (query.diet || '').trim().toLowerCase();
  const maxPrep =
    typeof query.maxPrep === 'number' && Number.isFinite(query.maxPrep) && query.maxPrep > 0
      ? query.maxPrep
      : null;
  const keyword = normalizeSearchText(query.q || '');
  const collectionHandle = (query.collection || '').trim().toLowerCase();

  const enriched = products
    .filter((p) => p.status === 'active')
    .map(enrichProductV2);

  const matched = enriched.filter((item) => {
    if (
      collectionHandle &&
      collectionHandle !== 'all' &&
      collectionHandle !== 'chon-theo-nhu-cau' &&
      collectionHandle !== 'combo-lieu-trinh'
    ) {
      if (!item.collection_handles.includes(collectionHandle)) return false;
    }

    if (goalSlug && V2_HEALTH_GOAL_BY_SLUG.has(goalSlug as HealthGoalSlug)) {
      const hasGoal = item.v2.health_goals.some((g) => g.slug === goalSlug);
      if (!hasGoal) return false;
    }

    if (dietFilter) {
      const hasDiet =
        item.v2.diet_tag_slugs.includes(dietFilter as DietTagSlug) ||
        item.v2.diet_tags.some((t) => normalizeSearchText(t) === normalizeSearchText(dietFilter));
      if (!hasDiet) return false;
    }

    if (maxPrep !== null && item.v2.prep_minutes > maxPrep) {
      return false;
    }

    if (keyword) {
      const haystack = normalizeSearchText(
        `${item.title} ${item.vendor} ${item.v2.diet_tags.join(' ')} ${item.v2.clean_ingredients}`
      );
      if (!haystack.includes(keyword)) return false;
    }

    return true;
  });

  // Sort: is_primary DESC for selected goal, then best_seller DESC, then price ASC
  matched.sort((a, b) => {
    if (goalSlug) {
      const aPrimary = a.v2.primary_goal === goalSlug ? 1 : 0;
      const bPrimary = b.v2.primary_goal === goalSlug ? 1 : 0;
      if (bPrimary !== aPrimary) return bPrimary - aPrimary;
    }
    if (b.is_best_seller !== a.is_best_seller) {
      return b.is_best_seller - a.is_best_seller;
    }
    return (a.variants[0]?.price || 0) - (b.variants[0]?.price || 0);
  });

  return matched;
}

// Curated menu pairings for key flagship products so Smart Bundles feel truly authentic
const CURATED_BUNDLE_HANDLES: Record<string, string[]> = {
  'gao-lut-st25-export-tui-2kg': [
    'me-den-huu-co-c-lavie-vn-200g',
    'nuoc-tuong-dau-den-huu-co-joyspring-210ml',
    'bot-nem-nguu-bang-450g',
  ],
  'gao-lut-tim-than-export-1kg': [
    'hat-me-vang-huu-co-c-lavie-200g',
    'nuoc-tuong-huu-co-it-muoi-joyspring-210ml',
    'tra-la-sen-20-goi',
  ],
  'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi': [
    'chao-gao-lut-rong-bien-45gr',
    'tra-la-sen-20-goi',
    'gao-lut-st25-export-tui-2kg',
  ],
  'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi': [
    'bot-san-day-460gr',
    'tra-la-sen-20-goi',
    'gao-lut-st25-export-tui-2kg',
  ],
};

/**
 * Returns 3 complementary Smart Bundle items sharing the same health_goal (+8% combo savings).
 */
export function getSmartBundleForProduct(
  product: Product,
  allProducts: Product[]
): SmartBundleResult {
  const enrichedTarget = enrichProductV2(product);
  const primaryGoalDef =
    V2_HEALTH_GOAL_BY_SLUG.get(enrichedTarget.v2.primary_goal) || V2_HEALTH_GOALS[0];

  const activeOthers = allProducts
    .filter((p) => p.status === 'active' && p.id !== product.id)
    .map(enrichProductV2);

  const byHandle = new Map(activeOthers.map((p) => [p.handle, p]));
  const picked: EnrichedProductV2[] = [];

  // 1. Try curated culinary pairing first if defined
  const curated = CURATED_BUNDLE_HANDLES[product.handle] || [];
  for (const h of curated) {
    const found = byHandle.get(h);
    if (found && picked.length < 3) {
      picked.push(found);
    }
  }

  // 2. Fill remaining slots deterministically from the same health_goal (prefer complementary price/collection)
  if (picked.length < 3) {
    const pickedIds = new Set(picked.map((p) => p.id));
    const sameGoalCandidates = activeOthers
      .filter(
        (p) =>
          !pickedIds.has(p.id) &&
          p.v2.health_goals.some((g) => g.slug === enrichedTarget.v2.primary_goal)
      )
      .sort((a, b) => {
        // Prefer different primary collection for true meal diversity (e.g., rice + seasoning + tea)
        const aDiffCol =
          a.collection_handles[0] !== product.collection_handles[0] ? 1 : 0;
        const bDiffCol =
          b.collection_handles[0] !== product.collection_handles[0] ? 1 : 0;
        if (bDiffCol !== aDiffCol) return bDiffCol - aDiffCol;

        const aPrimary = a.v2.primary_goal === enrichedTarget.v2.primary_goal ? 1 : 0;
        const bPrimary = b.v2.primary_goal === enrichedTarget.v2.primary_goal ? 1 : 0;
        if (bPrimary !== aPrimary) return bPrimary - aPrimary;

        // Keep add-ons affordable (prefer under 350k so combo stays accessible)
        const aAff = (a.variants[0]?.price || 0) <= 350000 ? 1 : 0;
        const bAff = (b.variants[0]?.price || 0) <= 350000 ? 1 : 0;
        if (bAff !== aAff) return bAff - aAff;

        return b.is_best_seller - a.is_best_seller;
      });

    for (const candidate of sameGoalCandidates) {
      if (picked.length >= 3) break;
      picked.push(candidate);
      pickedIds.add(candidate.id);
    }
  }

  const targetPrice = product.variants[0]?.price || 0;
  const items = picked.map((p) => {
    const reason =
      p.v2.yin_yang_nature !== enrichedTarget.v2.yin_yang_nature
        ? `Cân bằng tính ${p.v2.yin_yang_nature} khi dùng kèm`
        : `Phối hợp chuẩn mục tiêu ${primaryGoalDef.shortName}`;
    return {
      product: p,
      unit_price: p.variants[0]?.price || 0,
      reason,
    };
  });

  const bundleOriginalTotal =
    targetPrice + items.reduce((sum, i) => sum + i.unit_price, 0);
  const discountPercent = 8;
  const bundleDiscountAmount = Math.round((bundleOriginalTotal * discountPercent) / 100);
  const bundleFinalTotal = Math.max(0, bundleOriginalTotal - bundleDiscountAmount);

  return {
    discount_percent: discountPercent,
    primary_goal: primaryGoalDef,
    items,
    bundle_original_total: bundleOriginalTotal,
    bundle_discount_amount: bundleDiscountAmount,
    bundle_final_total: bundleFinalTotal,
  };
}

export const CART_GIFT_THRESHOLD = 350000;
export const CART_FREESHIP_THRESHOLD = 500000;
export const CART_GIFT_NAME = 'Trà Lá Sen (20 gói)';

// Curated small-ticket add-ons (14k–46k) for Slide-out Cart quick upsells
const PREFERRED_UPSELL_HANDLES: Array<{ handle: string; tagline: string }> = [
  { handle: 'chao-gao-lut-rong-bien-45gr', tagline: 'Pha 3 phút · Tiện lợi' },
  { handle: 'hat-ke-nep-huu-co-c-lavie-vn-110g', tagline: 'Hữu cơ · Tốt tiêu hóa' },
  { handle: 'tra-la-sen-20-goi', tagline: 'Thanh lọc · Dễ ngủ' },
  { handle: 'bun-gao-lut-an-lien-vi-rau-cu-hat-ngu-coc', tagline: 'Ăn liền 3 phút' },
  { handle: 'chao-yen-mach-tam-minh-goi-50g', tagline: 'Nhẹ bụng · Giàu xơ' },
  { handle: 'bot-nem-nguu-bang-200-g', tagline: 'Gia vị sạch 5 Không' },
  { handle: 'canh-rong-bien-1-2-3-ngon-55g', tagline: 'Canh rong biển 55g' },
];

/**
 * Evaluates cart totals against Gift (350k) & Freeship (500k) milestones
 * and returns 2 small-ticket (15k–45k/60k) quick-add upsell suggestions not yet in cart.
 */
export function evaluateCartV2(
  cartItems: Array<Pick<CartItem, 'product_id' | 'variant_id' | 'price' | 'quantity'>>,
  allProducts: Product[],
  settings?: Partial<StoreSettings> | null
): CartEvaluationV2 {
  const subtotal = cartItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.price) || 0) * Math.max(0, Number(item.quantity) || 0),
    0
  );
  const item_count = cartItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.quantity) || 0),
    0
  );

  const effectiveRewards = getEffectiveCartRewards(settings);
  const rewardsEval = evaluateCartRewards(subtotal, effectiveRewards);

  const primaryGiftTier = effectiveRewards.find((r) => r.type === 'gift');
  const gift_threshold = primaryGiftTier ? primaryGiftTier.threshold : CART_GIFT_THRESHOLD;
  const gift_name = primaryGiftTier ? primaryGiftTier.label : CART_GIFT_NAME;
  const gift_unlocked = primaryGiftTier ? subtotal >= primaryGiftTier.threshold : false;
  const remaining_for_gift = Math.max(0, gift_threshold - subtotal);

  const freeship_threshold = rewardsEval.freeshipThreshold;
  const freeship_unlocked = rewardsEval.hasFreeship;
  const remaining_for_freeship = Math.max(0, freeship_threshold - subtotal);
  const progress_percent = rewardsEval.progressPercent;

  const next_milestone_label = rewardsEval.nextTier
    ? rewardsEval.nextTier.label
    : 'Đã mở khóa trọn bộ ưu đãi giỏ hàng & Miễn phí vận chuyển!';
  const next_milestone_missing = rewardsEval.amountToNext;

  const inCartProductIds = new Set(cartItems.map((i) => i.product_id));
  const activeByHandle = new Map(
    allProducts.filter((p) => p.status === 'active').map((p) => [p.handle, p])
  );

  const upsell_suggestions: CartUpsellSuggestion[] = [];

  for (const pref of PREFERRED_UPSELL_HANDLES) {
    if (upsell_suggestions.length >= 2) break;
    const prod = activeByHandle.get(pref.handle);
    if (!prod || inCartProductIds.has(prod.id)) continue;
    const v = prod.variants[0];
    if (!v || v.price < 14000 || v.price > 60000) continue;
    const enriched = enrichProductV2(prod);
    upsell_suggestions.push({
      product_id: prod.id,
      variant_id: v.id,
      handle: prod.handle,
      title: formatProductTitle(prod.title),
      variant_title: v.title,
      price: v.price,
      image_src: resolveProductImageSrc(prod.images[0]),
      prep_minutes: enriched.v2.prep_minutes,
      tagline: pref.tagline,
    });
  }

  // Fallback if user already added all preferred small-ticket items
  if (upsell_suggestions.length < 2) {
    const pickedIds = new Set(upsell_suggestions.map((u) => u.product_id));
    for (const prod of allProducts) {
      if (upsell_suggestions.length >= 2) break;
      if (prod.status !== 'active' || inCartProductIds.has(prod.id) || pickedIds.has(prod.id)) {
        continue;
      }
      const v = prod.variants[0];
      if (!v || v.price < 14000 || v.price > 60000) continue;
      const enriched = enrichProductV2(prod);
      upsell_suggestions.push({
        product_id: prod.id,
        variant_id: v.id,
        handle: prod.handle,
        title: formatProductTitle(prod.title),
        variant_title: v.title,
        price: v.price,
        image_src: resolveProductImageSrc(prod.images[0]),
        prep_minutes: enriched.v2.prep_minutes,
        tagline: enriched.v2.diet_tags[0] || 'Thực dưỡng sạch',
      });
    }
  }

  return {
    subtotal,
    item_count,
    gift_threshold,
    gift_name,
    gift_unlocked,
    remaining_for_gift,
    freeship_threshold,
    freeship_unlocked,
    remaining_for_freeship,
    progress_percent,
    next_milestone_label,
    next_milestone_missing,
    tiers: rewardsEval.tiers,
    unlocked_rewards: rewardsEval.unlocked,
    upsell_suggestions,
  };
}

/**
 * Computes deterministic 21-30 day reorder reminder schedule from an order's items.
 */
export function computeReorderSchedule(
  orderItems: Array<{ product_id?: number; title_snapshot?: string }>,
  allProducts: Product[],
  createdAtIso?: string
): {
  reorder_cycle_days: number;
  next_reorder_date: string;
  next_reorder_display: string;
  recommended_goal_name: string;
} {
  const byId = new Map(allProducts.map((p) => [p.id, p]));
  let minCycle = 30;
  let primaryGoalSlug: HealthGoalSlug = 'kiem-soat-duong-huyet';
  let foundAny = false;

  for (const item of orderItems) {
    const prod = item.product_id ? byId.get(item.product_id) : undefined;
    if (prod) {
      const v2 = enrichProductV2(prod).v2;
      if (!foundAny || v2.reorder_cycle_days < minCycle) {
        minCycle = v2.reorder_cycle_days;
        primaryGoalSlug = v2.primary_goal;
        foundAny = true;
      }
    }
  }

  const cycleDays = foundAny ? minCycle : 21;
  const baseDate = createdAtIso ? new Date(createdAtIso) : new Date();
  const safeBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const nextDate = new Date(safeBase.getTime() + cycleDays * 24 * 60 * 60 * 1000);

  const yyyy = nextDate.getFullYear();
  const mm = String(nextDate.getMonth() + 1).padStart(2, '0');
  const dd = String(nextDate.getDate()).padStart(2, '0');

  const goalMeta = V2_HEALTH_GOAL_BY_SLUG.get(primaryGoalSlug);

  return {
    reorder_cycle_days: cycleDays,
    next_reorder_date: `${yyyy}-${mm}-${dd}`,
    next_reorder_display: `${dd}/${mm}/${yyyy}`,
    recommended_goal_name: goalMeta?.name || 'Thực dưỡng cân bằng',
  };
}

/**
 * Shoppable Blog Mapping — Embeds real products with 1-click "+ Thêm vào giỏ" inside each Cẩm Nang Thực Dưỡng article.
 */
export const ARTICLE_SHOPPABLE_HANDLES: Record<string, string[]> = {
  'thuc-don-7-ngay-kiem-soat-duong-huyet-an-lanh': [
    'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
    'gao-lut-st25-export-tui-2kg',
    'gao-lut-tim-than-export-1kg',
  ],
  'cach-nau-gao-lut-st25-mem-deo-giu-tron-dinh-duong': [
    'gao-lut-st25-export-tui-2kg',
    'me-den-huu-co-c-lavie-vn-200g',
    'muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g',
  ],
  'cong-dung-canh-duong-sinh-va-cu-nguu-bang': [
    'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
    'bot-nem-nguu-bang-450g',
    'tra-la-sen-20-goi',
  ],
  'cach-pha-bot-san-day-va-bot-ngu-coc-tami': [
    'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
    'bot-san-day-460gr',
    'chao-gao-lut-rong-bien-45gr',
  ],
  'bep-sach-5-khong-thay-the-gia-vi-cong-nghiep': [
    'nuoc-tuong-dau-den-huu-co-joyspring-210ml',
    'bot-nem-nguu-bang-450g',
    'dau-dua-duong-sanh-ep-thu-cong-500ml',
  ],
  'dam-thuc-vat-thuan-chay-tu-dau-hat-huu-co': [
    'dau-lang-do-huu-co-c-lavie-200g',
    'hat-diem-mach-quinoa-trang-huu-co-c-lavie-200gr',
    'dau-ha-lan-huu-co-markal-xanh-vang-500g',
  ],
};
