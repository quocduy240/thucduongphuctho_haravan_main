import type { Article } from '../types/commerce';
import rawMeta from './healthArticlesMeta.generated.json';

export type HealthClusterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface HealthClusterDefinition {
  id: HealthClusterId;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  articleRange: string;
}

export interface HealthArticleMeta {
  id: number;
  slug: string;
  legacy_handles?: string[];
  title: string;
  meta_title: string;
  meta_description: string;
  cluster_id: HealthClusterId;
  cluster_name: string;
  cover_image_url: string;
  cover_image_alt: string;
  fallback_cover_url?: string;
  summary: string;
  reading_minutes: number;
  published_at: string;
  is_published: number;
  product_handles: string[];
  combo_product_handles: string[];
  combo_title: string;
  primary_keyword: string;
}

export const HEALTH_CLUSTERS: HealthClusterDefinition[] = [
  {
    id: 1,
    slug: 'nen-tang-thuc-duong',
    name: 'Nền Tảng Thực Dưỡng Khoa Học',
    shortName: 'Nền tảng Thực dưỡng',
    description:
      'Giải mã bản chất thực dưỡng hiện đại, cấu trúc ngũ cốc nguyên cám, hạt nảy mầm, lên men tự nhiên và vị Umami thuần thực vật.',
    articleRange: 'Bài 1 – 5',
  },
  {
    id: 2,
    slug: 'benh-ly-man-tinh',
    name: 'Hỗ Trợ Bệnh Lý Mạn Tính',
    shortName: 'Hỗ trợ Bệnh mạn tính',
    description:
      'Dinh dưỡng bằng chứng y học cho tiểu đường, tim mạch – mỡ máu LDL-C, bệnh Gút, dạ dày trào ngược, viêm mạn tính và gan nhiễm mỡ.',
    articleRange: 'Bài 6 – 11',
  },
  {
    id: 3,
    slug: 'khoang-chat-gia-vi-sach',
    name: 'Khoáng Chất, Chất Béo & Gia Vị Sạch',
    shortName: 'Khoáng chất & Gia vị',
    description:
      'Ứng dụng thực tế mè đen – tảo biển cho xương khớp, dầu dừa ép lạnh đúng liều, muối hồng <5g/ngày theo WHO và dinh dưỡng mẹ bầu – trẻ nhỏ.',
    articleRange: 'Bài 12 – 15',
  },
  {
    id: 4,
    slug: 'thuc-hanh-lo-trinh-7-ngay',
    name: 'Thực Hành & Lộ Trình 7 Ngày',
    shortName: 'Thực hành & 7 Ngày',
    description:
      'Công nghệ sấy thăng hoa 3 phút, Canh Dưỡng Sinh Ngũ Hành, kỹ thuật ngâm nấu gạo lứt ST25 mềm dẻo, tạo ngọt tự nhiên và lộ trình 7 ngày.',
    articleRange: 'Bài 16 – 20',
  },
  {
    id: 5,
    slug: 'giac-ngu-than-kinh-noi-tiet',
    name: 'GIẤC NGỦ, THẦN KINH & NỘI TIẾT CÂN BẰNG',
    shortName: 'Giấc ngủ & Nội tiết',
    description:
      'Dinh dưỡng hỗ trợ giấc ngủ tự nhiên (Tryptophan – Magie – GABA), ổn định đường huyết cắt vòng xoáy stress, tuyến giáp (suy giáp – cường giáp), tiền mãn kinh và thiếu máu thiếu sắt.',
    articleRange: 'Bài 21 – 25',
  },
  {
    id: 6,
    slug: 'can-nang-than-tieu-hoa-lan-da',
    name: 'CÂN NẶNG, THẬN – TIÊU HÓA & LÀN DA',
    shortName: 'Cân nặng, Thận & Làn da',
    description:
      'Giảm mỡ nội tạng bền vững theo cơ chế GLP-1, bảo vệ chức năng thận chuẩn KDIGO 2024, miễn dịch hô hấp giao mùa, kiểm soát ruột kích thích IBS và chống đường hóa AGEs cho làn da.',
    articleRange: 'Bài 26 – 30',
  },
  {
    id: 7,
    slug: 'the-thao-cao-tuoi-gia-dinh',
    name: 'THỂ THAO, NGƯỜI CAO TUỔI & GIA ĐÌNH HIỆN ĐẠI',
    shortName: 'Thể thao, Cao tuổi & Gia đình',
    description:
      'Phòng chống teo cơ (Sarcopenia) bằng đạm thực vật đủ axit amin, bữa ăn 3 phút cho dân văn phòng, đổi món bún phở mì Ý hữu cơ, tỷ lệ phối gạo ST25 3 thế hệ và phục hồi sau ốm.',
    articleRange: 'Bài 31 – 35',
  },
  {
    id: 8,
    slug: 'bep-sach-5-khong-bon-mua',
    name: 'BẾP SẠCH 5 KHÔNG, ĐỌC NHÃN & DƯỠNG SINH 4 MÙA',
    shortName: 'Bếp sạch 5 Không & 4 Mùa',
    description:
      'Nghệ thuật đọc nhãn thành phần 30 giây chuẩn FDA/WHO, dưỡng sinh thuận tự nhiên 4 mùa, nhiệt độ nấu ăn tránh AGEs/Acrylamide, nước dùng Umami 15 phút và tủ bếp 30 ngày ngừa Aflatoxin.',
    articleRange: 'Bài 36 – 40',
  },
  {
    id: 9,
    slug: 'thai-san-tre-nho-thi-luc-huyet-ap',
    name: 'THAI SẢN, TRẺ NHỎ, THỊ LỰC & HUYẾT ÁP DASH',
    shortName: 'Thai sản, Trẻ nhỏ & Huyết áp',
    description:
      'Dinh dưỡng thai kỳ an toàn & kiểm soát đái tháo đường thai kỳ (GDM), lợi sữa sau sinh, ăn dặm trẻ nhỏ cân bằng xơ–năng lượng, dưỡng chất bảo vệ mắt – trí não và thực hành ăn nhạt chuẩn DASH.',
    articleRange: 'Bài 41 – 45',
  },
  {
    id: 10,
    slug: 'khoa-hoc-che-bien-ngam-u-lo-trinh-14-ngay',
    name: 'KHOA HỌC CHẾ BIẾN, NGÂM Ủ & LỘ TRÌNH 14 NGÀY',
    shortName: 'Khoa học Chế biến & Bắt đầu',
    description:
      'Kỹ thuật ngâm nảy mầm và đun sôi đậu hạt giảm lectin PHA/phytate, tạo tinh bột kháng RS3 an toàn tránh Bacillus cereus, nhai kỹ kích hoạt hormone no, nhịn ăn gián đoạn 14:10 và lộ trình 14 ngày không sốc tiêu hóa.',
    articleRange: 'Bài 46 – 50',
  },
  {
    id: 11,
    slug: 'chuyen-hoa-viem-man-tinh-nam-nu',
    name: 'CHUYỂN HÓA CHUYÊN SÂU, VIÊM MẠN & SỨC KHỎE NAM – NỮ',
    shortName: 'Chuyển hóa, Viêm & Nam – Nữ',
    description:
      'Dinh dưỡng hỗ trợ kiểm soát kháng insulin ở phụ nữ PCOS, bảo vệ tim mạch – tuyến tiền liệt nam giới 40+, khẩu phần kháng viêm xương khớp, phòng ngừa tác nhân đau nửa đầu và nuôi nang tóc – móng an toàn.',
    articleRange: 'Bài 51 – 55',
  },
  {
    id: 12,
    slug: 'ung-dung-doi-song-du-lich-le-tet',
    name: 'ỨNG DỤNG ĐỜI SỐNG, DU LỊCH – LỄ TẾT & TUYÊN NGÔN THỰC DƯỠNG',
    shortName: 'Đời sống, Lễ Tết & Giải ảo',
    description:
      'Thực hành thực dưỡng khi đi du lịch – công tác, thực đơn Reset 3 ngày sau Lễ Tết, uống nước đúng chuẩn EFSA/IOM, giải mã khoa học giải độc gan Pha I–II và 7 hiểu lầm phổ biến về thực dưỡng.',
    articleRange: 'Bài 56 – 60',
  },
];

export const HEALTH_ARTICLE_META: HealthArticleMeta[] =
  rawMeta as unknown as HealthArticleMeta[];

export function findArticleMetaBySlug(
  slug: string,
  list: HealthArticleMeta[] = HEALTH_ARTICLE_META
): HealthArticleMeta | null {
  const clean = (slug || '').trim().toLowerCase();
  if (!clean) return null;
  return (
    list.find(
      (a) =>
        a.slug.toLowerCase() === clean ||
        (a.legacy_handles || []).some((h) => h.toLowerCase() === clean)
    ) || null
  );
}

export function toLegacyArticleFromMeta(meta: HealthArticleMeta): Article {
  return {
    id: meta.id,
    handle: meta.slug,
    title: meta.title,
    blog_handle: 'cam-nang-suc-khoe',
    author: 'Ban Chuyên Môn Thực Dưỡng Phúc Thọ',
    excerpt: meta.summary,
    body_html: '',
    cover_image: meta.cover_image_url,
    read_time: `${meta.reading_minutes} phút đọc`,
    published_at: meta.published_at,
    is_published: meta.is_published,
  };
}

export function resolveArticleImageSrc(rawUrl?: string): string {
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
