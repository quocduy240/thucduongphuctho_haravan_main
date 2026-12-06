import {
  VIDEO_LIBRARY_12,
  type VideoChapter,
  type VideoLibraryRecord,
} from '../data/videoLibrary12';

export interface ContextualScoreBreakdown {
  symScore: number;
  ingScore: number;
  mecScore: number;
  posScore: number;
}

export interface ContextualVideoInjection {
  blockIndex: number;
  video: VideoLibraryRecord;
  chapter: VideoChapter;
  matchedProductHandle: string;
  score: number;
  breakdown: ContextualScoreBreakdown;
}

export interface ContextualEmbedConfig {
  minScoreThreshold?: number;
  maxEmbedsPerArticle?: number;
  minBlockGap?: number;
}

const DEFAULT_CONFIG: Required<ContextualEmbedConfig> = {
  minScoreThreshold: 25,
  maxEmbedsPerArticle: 2,
  minBlockGap: 3,
};

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeVi(text: string): string[] {
  return normalizeVi(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function countKeywordHits(haystackNorm: string, keywords: string[]): number {
  let hits = 0;
  for (const kw of keywords) {
    const normKw = normalizeVi(kw);
    if (normKw && haystackNorm.includes(normKw)) {
      hits += 1;
    }
  }
  return hits;
}

function pickBestChapter(paragraphNorm: string, video: VideoLibraryRecord): VideoChapter {
  const paraTokens = new Set(tokenizeVi(paragraphNorm));
  let best = video.chapters[0];
  let bestScore = -1;

  for (const ch of video.chapters) {
    let score = 0;
    for (const kw of ch.keywords) {
      const normKw = normalizeVi(kw);
      if (normKw && paragraphNorm.includes(normKw)) {
        score += 3;
      }
    }
    for (const tok of tokenizeVi(ch.label)) {
      if (paraTokens.has(tok)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = ch;
    }
  }

  return best;
}

/**
 * Contextual Video-to-Paragraph Auto-Embedding Algorithm (PhucThoContextualEmbedEngine v2.0):
 * S(p_i, v_j) = 0.35 * M_sym + 0.30 * M_ing + 0.20 * M_mec + 0.15 * W_pos(i, n)
 *
 * Enforces 3 anti-clutter constraints:
 * 1. Max 2 embeds per article
 * 2. Minimum spacing of >= 3 content blocks between embeds
 * 3. Never embeds the same videoId twice in one article
 */
export function computeContextualVideoInjections(
  contentBlocks: string[],
  articleContextHint = '',
  customConfig?: ContextualEmbedConfig
): ContextualVideoInjection[] {
  const cfg = { ...DEFAULT_CONFIG, ...customConfig };
  const total = contentBlocks.length;
  if (total === 0) return [];

  const contextNorm = normalizeVi(articleContextHint);
  const candidates: ContextualVideoInjection[] = [];

  contentBlocks.forEach((rawBlock, index) => {
    const trimmed = rawBlock.trim();
    // Skip short headings, markdown dividers, tables, or callout markers — inject only after substantive paragraphs/lists
    if (
      trimmed.length < 70 ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('|') ||
      trimmed.startsWith('>') ||
      trimmed.startsWith('---')
    ) {
      return;
    }

    const blockNorm = normalizeVi(trimmed);
    const relativePos = total > 1 ? index / (total - 1) : 0.5;
    // Golden conversion zone: 25%..85% of article length
    const posScore = relativePos >= 0.25 && relativePos <= 0.85 ? 100 : 40;

    for (const video of VIDEO_LIBRARY_12) {
      // Combine paragraph hits (primary) with subtle article-level topical reinforcement
      const symHits =
        countKeywordHits(blockNorm, video.symptomKeywords) +
        (countKeywordHits(contextNorm, video.symptomKeywords) > 0 ? 0.35 : 0);
      const ingHits =
        countKeywordHits(blockNorm, video.ingredientKeywords) +
        (countKeywordHits(contextNorm, video.ingredientKeywords) > 0 ? 0.25 : 0);
      const mecHits =
        countKeywordHits(blockNorm, video.mechanismKeywords) +
        (countKeywordHits(contextNorm, video.mechanismKeywords) > 0 ? 0.25 : 0);

      // Require at least 1 direct match inside the paragraph itself so injection is genuinely contextual
      const directHits =
        countKeywordHits(blockNorm, video.symptomKeywords) +
        countKeywordHits(blockNorm, video.ingredientKeywords) +
        countKeywordHits(blockNorm, video.mechanismKeywords);
      if (directHits < 1) continue;

      const symScore = Math.min(100, Math.round(symHits * 45));
      const ingScore = Math.min(100, Math.round(ingHits * 40));
      const mecScore = Math.min(100, Math.round(mecHits * 45));

      const score = Math.round(
        0.35 * symScore + 0.30 * ingScore + 0.20 * mecScore + 0.15 * posScore
      );

      if (score >= cfg.minScoreThreshold) {
        const chapter = pickBestChapter(blockNorm, video);
        const matchedProductHandle =
          chapter.matchedProductHandle || video.linkedProducts[0]?.handle || '';
        candidates.push({
          blockIndex: index,
          video,
          chapter,
          matchedProductHandle,
          score,
          breakdown: { symScore, ingScore, mecScore, posScore },
        });
      }
    }
  });

  // Sort candidates by score descending, preferring golden zone on ties
  candidates.sort(
    (a, b) => b.score - a.score || b.breakdown.posScore - a.breakdown.posScore || a.blockIndex - b.blockIndex
  );

  // Greedy selection honoring max density, minimum spacing, and unique videoId
  const selected: ContextualVideoInjection[] = [];
  const usedVideos = new Set<string>();

  for (const cand of candidates) {
    if (selected.length >= cfg.maxEmbedsPerArticle) break;
    if (usedVideos.has(cand.video.videoId)) continue;
    const tooClose = selected.some(
      (existing) => Math.abs(existing.blockIndex - cand.blockIndex) < cfg.minBlockGap
    );
    if (tooClose) continue;

    selected.push(cand);
    usedVideos.add(cand.video.videoId);
  }

  return selected.sort((a, b) => a.blockIndex - b.blockIndex);
}
