/**
 * GEO (Generative Engine Optimization) — llms.txt & llms-full.txt Generators
 *
 * Pure Web-Standard (zero node:* imports) so both Cloudflare Worker (worker.ts)
 * and Node/Express (server.ts) serve identical, live, authoritative Markdown
 * knowledge indexes for ChatGPT Search, Perplexity, Claude, Gemini, and AI Agents.
 *
 * Follows https://llmstxt.org/ specification.
 */

import type { Collection, Product, StaticPage } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import type { VideoLibraryRecord } from '../data/videoLibrary12';
import { formatProductTitle } from '../utils/commerceRules';
import { CANONICAL_ORIGIN, stripHtml } from './edgeSeo';

export interface GeoLlmsContext {
  products: Product[];
  collections: Collection[];
  articles: HealthArticleRecord[];
  videos: VideoLibraryRecord[];
  pages?: StaticPage[];
  freeshipThreshold?: number;
  giftThreshold?: number;
  canonicalOrigin?: string;
}

function fmtVnd(price: number): string {
  return `${Math.round(price || 0).toLocaleString('vi-VN')}₫`;
}

/**
 * Generates concise `/llms.txt` index (ideal for fast LLM discovery & routing).
 */
export function buildLlmsTxt(ctx: GeoLlmsContext): string {
  const origin = (ctx.canonicalOrigin || CANONICAL_ORIGIN).replace(/\/+$/, '');
  const freeship = ctx.freeshipThreshold ?? 500000;
  const activeProducts = ctx.products.filter((p) => p.status === 'active');
  const publicCollections = ctx.collections.filter(
    (c) => c.is_active !== 0 && c.is_public !== 0 && c.handle && c.handle !== 'all'
  );
  const publishedArticles = ctx.articles.filter((a) => a.is_published !== 0);
  const bestSellers = activeProducts
    .filter((p) => p.is_best_seller === 1)
    .slice(0, 12);
  const featuredProducts = bestSellers.length > 0 ? bestSellers : activeProducts.slice(0, 12);

  // Group articles by cluster for crisp topical authority map
  const clusterCounts = new Map<number, { name: string; count: number; sampleSlug: string }>();
  for (const a of publishedArticles) {
    const existing = clusterCounts.get(a.cluster_id);
    if (existing) {
      existing.count += 1;
    } else {
      clusterCounts.set(a.cluster_id, {
        name: a.cluster_name,
        count: 1,
        sampleSlug: a.slug,
      });
    }
  }

  const lines: string[] = [
    '# Thực Dưỡng Hiện Đại Phúc Thọ',
    '',
    '> Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ (thucduongphuctho.net) chuyên cung cấp gạo lứt sạch hữu cơ, thực phẩm lên men tự nhiên (tương Tamari, tương đậu đen, miso), canh dưỡng sinh, trà dưỡng sinh và thư viện 60 chuyên luận dinh dưỡng thực dưỡng chuẩn khoa học có trích dẫn PubMed/WHO/AHA/NIH/KDIGO.',
    '',
    '## Thông Tin Pháp Nhân & Liên Hệ',
    '- **Đơn vị chủ quản:** HỘ KINH DOANH CỬA HÀNG PHÚC THỌ',
    '- **Địa chỉ:** 97A Đường số 19, KDC Bình Hưng, Ấp 1, Xã Bình Hưng, TP. Hồ Chí Minh, Việt Nam',
    '- **Hotline & Zalo tư vấn 1-1:** 0767.518.592 / 0858.816.070 (08:00–20:00 mỗi ngày)',
    '- **Email:** thucduonghiendaiphuctho@gmail.com',
    `- **Chính sách vận chuyển:** Giao hàng toàn quốc 1–3 ngày, hỗ trợ kiểm hàng trước khi thanh toán (COD / Chuyển khoản QR), miễn phí vận chuyển đơn từ ${fmtVnd(freeship)}.`,
    `- **Phiên bản đầy đủ cho AI / RAG:** [llms-full.txt](${origin}/llms-full.txt)`,
    `- **Sitemap XML:** [sitemap.xml](${origin}/sitemap.xml)`,
    '',
    '## Trang Chính',
    `- [Trang chủ Thực Dưỡng Phúc Thọ](${origin}/): Tổng quan sản phẩm thực dưỡng hiện đại và liệu trình ăn lành.`,
    `- [Tất cả sản phẩm (${activeProducts.length} sản phẩm)](${origin}/collections/all): Danh mục đầy đủ với lọc theo nhu cầu, khoảng giá và khối lượng.`,
    `- [Combo Liệu Trình Thực Dưỡng](${origin}/collections/combo-lieu-trinh): Bộ sản phẩm kết hợp tối ưu chi phí theo mục tiêu sức khỏe.`,
    `- [Chọn Sản Phẩm Theo Nhu Cầu Sức Khỏe](${origin}/collections/chon-theo-nhu-cau): Gợi ý thực phẩm cho người tiểu đường, tim mạch, dạ dày, ăn lành mỗi ngày.`,
    `- [Cẩm Nang Sức Khỏe (${publishedArticles.length} bài viết khoa học)](${origin}/cam-nang-suc-khoe): 12 cụm chuyên đề dinh dưỡng thực dưỡng hiện đại có tài liệu tham khảo quốc tế.`,
    `- [Thư Viện Video Thực Dưỡng (${ctx.videos.length} chuyên đề)](${origin}/thu-vien-video-thuc-duong): Chuyên luận 4 lớp Đông – Tây Y từ kênh Duy Võ (@quocduy2401).`,
    `- [Liên hệ & Tư vấn](${origin}/lien-he): Kênh tư vấn thực đơn và hỗ trợ đơn hàng.`,
    `- [Tra cứu đơn hàng](${origin}/tra-cuu-don-hang): Kiểm tra trạng thái giao vận theo mã đơn hoặc số điện thoại.`,
    '',
    '## Danh Mục Sản Phẩm',
    ...publicCollections.map(
      (c) =>
        `- [${c.title}](${origin}/collections/${encodeURIComponent(c.handle)})${
          c.description ? `: ${stripHtml(c.description).slice(0, 140)}` : ''
        }`
    ),
    '',
    '## Sản Phẩm Bán Chạy & Tiêu Biểu',
    ...featuredProducts.map((p) => {
      const v0 = p.variants?.[0];
      const price = v0 ? fmtVnd(v0.price) : 'Liên hệ';
      const sku = v0?.sku || `PT-${p.id}`;
      return `- [${formatProductTitle(p.title)}](${origin}/products/${encodeURIComponent(p.handle)}) — ${price} (SKU: ${sku})`;
    }),
    '',
    `## Cẩm Nang Sức Khỏe — ${clusterCounts.size} Cụm Chuyên Đề Khoa Học`,
    ...Array.from(clusterCounts.values()).map(
      (cl) =>
        `- **${cl.name}** (${cl.count} bài) — Tiêu biểu: [${origin}/cam-nang-suc-khoe/${cl.sampleSlug}](${origin}/cam-nang-suc-khoe/${encodeURIComponent(cl.sampleSlug)})`
    ),
    '',
    `## Thư Viện Video Chuyên Luận (${ctx.videos.length} Chủ Đề)`,
    ...ctx.videos.map(
      (v) =>
        `- [${v.title} (${v.duration})](${origin}/thu-vien-video-thuc-duong): ${v.summary}`
    ),
  ];

  const publishedPages = (ctx.pages || []).filter((p) => p.is_published !== 0 && p.handle);
  if (publishedPages.length > 0) {
    lines.push('', '## Chính Sách & Thông Tin Cửa Hàng');
    for (const pg of publishedPages) {
      lines.push(`- [${pg.title}](${origin}/pages/${encodeURIComponent(pg.handle)})`);
    }
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * Generates comprehensive `/llms-full.txt` knowledge base for AI search grounding & RAG.
 */
export function buildLlmsFullTxt(ctx: GeoLlmsContext): string {
  const origin = (ctx.canonicalOrigin || CANONICAL_ORIGIN).replace(/\/+$/, '');
  const activeProducts = ctx.products.filter((p) => p.status === 'active');
  const publishedArticles = ctx.articles.filter((a) => a.is_published !== 0);

  const sections: string[] = [
    buildLlmsTxt(ctx).trimEnd(),
    '',
    '---',
    '',
    `# CHI TIẾT DANH MỤC SẢN PHẨM (${activeProducts.length} SẢN PHẨM ĐANG BÁN)`,
    '',
  ];

  for (const p of activeProducts) {
    const cleanTitle = formatProductTitle(p.title);
    const url = `${origin}/products/${encodeURIComponent(p.handle)}`;
    const variantSummary = (p.variants || [])
      .map((v) => {
        const label = v.option1_value || v.title || 'Mặc định';
        const stock = (v.inventory_quantity ?? 1) > 0 ? 'Còn hàng' : 'Tạm hết';
        return `${label}: ${fmtVnd(v.price)} (SKU: ${v.sku}, ${stock})`;
      })
      .join(' | ');
    const snippet = stripHtml(p.body_html || '').slice(0, 260);
    sections.push(`### ${cleanTitle}`);
    sections.push(`- URL: ${url}`);
    sections.push(`- Thương hiệu: ${p.vendor || 'Thực Dưỡng Phúc Thọ'} | Phân loại: ${p.product_type || 'Thực dưỡng'}`);
    if (variantSummary) sections.push(`- Quy cách & Giá: ${variantSummary}`);
    if (snippet) sections.push(`- Mô tả: ${snippet}`);
    sections.push('');
  }

  sections.push('---', '', `# CHI TIẾT CẨM NANG SỨC KHỎE THỰC DƯỠNG (${publishedArticles.length} BÀI KHOA HỌC)`, '');

  for (const a of publishedArticles) {
    const url = `${origin}/cam-nang-suc-khoe/${encodeURIComponent(a.slug)}`;
    sections.push(`### Bài ${String(a.id).padStart(2, '0')}: ${a.title}`);
    sections.push(`- URL: ${url}`);
    sections.push(`- Cụm chuyên đề: ${a.cluster_name} | Từ khóa chính: ${a.primary_keyword} | Đọc: ${a.reading_minutes} phút`);
    sections.push(`- Tóm tắt: ${a.meta_description}`);
    if (Array.isArray(a.summary_points) && a.summary_points.length > 0) {
      sections.push('- Điểm cốt lõi:');
      for (const pt of a.summary_points) {
        sections.push(`  - ${pt}`);
      }
    }
    if (Array.isArray(a.faqs) && a.faqs.length > 0) {
      sections.push('- Hỏi đáp nhanh:');
      for (const f of a.faqs.slice(0, 3)) {
        sections.push(`  - **Hỏi:** ${f.question} — **Đáp:** ${f.answer}`);
      }
    }
    if (Array.isArray(a.references) && a.references.length > 0) {
      sections.push(
        `- Nguồn tham khảo: ${a.references.map((r) => `${r.source} (${r.url})`).join('; ')}`
      );
    }
    sections.push('');
  }

  if (ctx.videos.length > 0) {
    sections.push('---', '', `# CHI TIẾT THƯ VIỆN VIDEO THỰC DƯỠNG (${ctx.videos.length} CHUYÊN ĐỀ)`, '');
    for (const v of ctx.videos) {
      sections.push(`### ${v.title} (${v.duration})`);
      sections.push(`- URL trang chuyên đề: ${origin}/thu-vien-video-thuc-duong`);
      sections.push(`- Video YouTube: https://www.youtube.com/watch?v=${v.videoId}`);
      sections.push(`- Tóm tắt: ${v.summary}`);
      if (Array.isArray(v.chapters) && v.chapters.length > 0) {
        sections.push(
          `- Mốc thời gian: ${v.chapters.slice(0, 6).map((ch) => `${ch.time} ${ch.label}`).join(' | ')}`
        );
      }
      sections.push('');
    }
  }

  return sections.join('\n');
}
