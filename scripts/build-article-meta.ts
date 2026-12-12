import fs from 'node:fs';
import path from 'node:path';
import { HEALTH_ARTICLES_20 } from '../src/data/healthArticles20';

export interface GeneratedHealthArticleMeta {
  id: number;
  slug: string;
  legacy_handles?: string[];
  title: string;
  meta_title: string;
  meta_description: string;
  cluster_id: number;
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

const outPath = path.resolve(process.cwd(), 'src/data/healthArticlesMeta.generated.json');

const metadata: GeneratedHealthArticleMeta[] = HEALTH_ARTICLES_20.map((art) => {
  const rawSummary = (art.meta_description || art.summary_points?.[0] || '').trim();
  const summary = rawSummary.length > 200 ? `${rawSummary.slice(0, 197).trim()}...` : rawSummary;
  const productHandles = Array.from(
    new Set([
      ...(art.product_links || []).map((l) => l.product_handle),
      ...(art.combo_cta?.product_handles || []),
    ])
  ).filter(Boolean);

  return {
    id: art.id,
    slug: art.slug,
    ...(art.legacy_handles?.length ? { legacy_handles: art.legacy_handles } : {}),
    title: art.title,
    meta_title: art.meta_title,
    meta_description: art.meta_description,
    cluster_id: art.cluster_id,
    cluster_name: art.cluster_name,
    cover_image_url: art.cover_image_url,
    cover_image_alt: art.cover_image_alt,
    ...(art.fallback_cover_url ? { fallback_cover_url: art.fallback_cover_url } : {}),
    summary,
    reading_minutes: art.reading_minutes,
    published_at: art.published_at,
    is_published: art.is_published,
    product_handles: productHandles,
    combo_product_handles: (art.combo_cta?.product_handles || []).filter(Boolean),
    combo_title: art.combo_cta?.title || 'Combo thực hành gợi ý',
    primary_keyword: art.primary_keyword,
  };
});

fs.writeFileSync(outPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');
console.log(
  `[build-article-meta] Generated ${metadata.length} article metadata records -> ${path.relative(process.cwd(), outPath)}`
);
