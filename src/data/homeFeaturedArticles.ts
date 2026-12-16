/**
 * Lightweight homepage featured article metadata (~2 KB) so HomePage and App.tsx
 * do not eagerly bundle the full 110 KB 60-article metadata catalog on initial load.
 */

export const TOTAL_HEALTH_ARTICLES = 60;

export interface HomeFeaturedArticleMeta {
  id: number;
  slug: string;
  title: string;
  cover_image_url: string;
  cover_image_alt: string;
  fallback_cover_url?: string;
  summary: string;
  reading_minutes: number;
  product_handles: string[];
  combo_product_handles: string[];
  combo_title: string;
}

export const HOME_FEATURED_ARTICLE_META: HomeFeaturedArticleMeta[] = [
  {
    id: 50,
    slug: 'lo-trinh-14-ngay-chuyen-sang-bep-thuc-duong-hien-dai-khong-soc-tieu-hoa',
    title:
      'Lộ Trình 14 Ngày Chuyển Sang Bếp Thực Dưỡng Hiện Đại Không Bị "Sốc Tiêu Hóa" — Hướng Dẫn Cho Người Mới Bắt Đầu',
    cover_image_url: 'r2://phuctho-media/articles/batch3/bai-50-cover.webp',
    cover_image_alt:
      'Bộ 5 nguyên liệu thực dưỡng thân thiện kết hợp uống đủ nước giúp gia đình chuyển đổi nhẹ nhàng trong 14 ngày không bị sốc tiêu hóa',
    fallback_cover_url: '/media/homepage/banner-02-gao-sach-huu-co.webp',
    summary:
      'Lộ trình khoa học 14 ngày chuyển sang bếp thực dưỡng hiện đại cho người mới: tăng dần chất xơ +5 g/tuần theo WHO, uống đủ 1,5–2,0 L nước và bộ 5 sản phẩm khởi đầu dễ ăn nhất cho cả gia đình.',
    reading_minutes: 7,
    product_handles: [
      'gao-trang-st25-loai-6-thang-tui-5kg',
      'gao-lut-st25-export-tui-2kg',
      'bot-nem-nguu-bang-450g',
      'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
      'pho-lut-do-500g',
    ],
    combo_product_handles: [
      'gao-trang-st25-loai-6-thang-tui-5kg',
      'gao-lut-st25-export-tui-2kg',
      'bot-nem-nguu-bang-450g',
    ],
    combo_title: 'Bộ 3 Khởi Đầu Bếp Thực Dưỡng 14 Ngày Dễ Ăn Nhất (Mã COMBO8 -8%)',
  },
  {
    id: 45,
    slug: 'dinh-duong-tien-cao-huyet-ap-khau-phan-dash-kieu-viet-ty-le-kali-natri',
    title:
      'Dinh Dưỡng Cho Người Tiền Cao Huyết Áp & Khẩu Phần DASH Kiểu Việt — Cân Bằng Tỷ Lệ Kali : Natri Trong Bữa Cơm Thực Dưỡng',
    cover_image_url: 'r2://phuctho-media/articles/batch3/bai-45-cover.webp',
    cover_image_alt:
      'Khẩu phần DASH kiểu Việt cân bằng tỷ lệ Kali : Natri từ họ đậu, rau luộc và gia vị hữu cơ ít muối',
    fallback_cover_url: '/media/homepage/banner-01-gia-vi-tu-nhien.webp',
    summary:
      'Hướng dẫn áp dụng chế độ ăn DASH kiểu Việt chuẩn WHO và AHA/ACC 2025: giữ Natri <2.000 mg, tăng Kali tự nhiên từ họ đậu và rau xanh, thay gia vị mặn bằng nước tương ít muối.',
    reading_minutes: 7,
    product_handles: [
      'nuoc-tuong-huu-co-it-muoi-joyspring-210ml',
      'bot-nem-rau-cu-tu-nhien-450g-my-goi',
      'dau-trang-kidney-huu-co-clavievn-200g',
    ],
    combo_product_handles: [
      'nuoc-tuong-huu-co-it-muoi-joyspring-210ml',
      'bot-nem-rau-cu-tu-nhien-450g-my-goi',
      'dau-trang-kidney-huu-co-clavievn-200g',
    ],
    combo_title: 'Bộ 3 Gia Vị Ít Muối & Đậu Giàu Kali Chuẩn DASH (Mã COMBO8 -8%)',
  },
  {
    id: 41,
    slug: 'dinh-duong-thuc-duong-cho-me-bau-3-tam-ca-nguyet-tieu-duong-thai-ky-gdm',
    title:
      'Dinh Dưỡng Thực Dưỡng Cho Mẹ Bầu 3 Tam Cá Nguyệt & Kiểm Soát Tiểu Đường Thai Kỳ (GDM)',
    cover_image_url: 'r2://phuctho-media/articles/batch3/bai-41-cover.webp',
    cover_image_alt:
      'Khẩu phần thực dưỡng cân bằng giàu folate, sắt và tinh bột chậm giúp mẹ bầu ổn định đường huyết suốt 3 tam cá nguyệt',
    fallback_cover_url: '/media/products/dau-lang-do-cam-san-ho-huu-co-markal-500g/01.webp',
    summary:
      'Hướng dẫn dinh dưỡng thực dưỡng hiện đại cho mẹ bầu 3 tam cá nguyệt chuẩn WHO, NIH và ADA 2026: đủ folate, sắt, tối thiểu 175 g tinh bột chậm/ngày để hỗ trợ kiểm soát đường huyết thai kỳ an toàn.',
    reading_minutes: 8,
    product_handles: [
      'gao-lut-st25-export-tui-2kg',
      'dau-lang-do-cam-san-ho-huu-co-markal-500g',
      'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
    ],
    combo_product_handles: [
      'gao-lut-st25-export-tui-2kg',
      'dau-lang-do-cam-san-ho-huu-co-markal-500g',
      'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
    ],
    combo_title: 'Bộ 3 Thực Dưỡng Ổn Định Đường Huyết Cho Mẹ Bầu (Mã COMBO8 -8%)',
  },
];

export function resolveHomeArticleImageSrc(rawUrl?: string): string {
  if (!rawUrl) return '/blog-assets/bai-01-cover.webp';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('r2://phuctho-media/')) {
    return `/r2/${trimmed.slice('r2://phuctho-media/'.length)}`;
  }
  if (
    (trimmed.startsWith('/blog-assets/') || trimmed.startsWith('/src/assets/images/')) &&
    /\.(jpe?g|png)$/i.test(trimmed)
  ) {
    return trimmed.replace(/\.(jpe?g|png)$/i, '.webp');
  }
  return trimmed;
}
