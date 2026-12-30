import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerQuickQuestion,
  buildQuickQaCsvTemplate,
  buildQuickQaSearchIndex,
  buildUnansweredExportCsv,
  computeCoveragePercent,
  correctVietnameseQuery,
  damerauLevenshtein,
  parseQuickQaCsvToItems,
  queryQuickQaIndexCandidates,
} from './quickQaEngine';
import { QUICK_QA_CORE_SEED } from '../data/quickQaCoreSeed';
import { HEALTH_ARTICLES_20 } from '../data/healthArticles20';

test('correctVietnameseQuery repairs missing diacritics, phonetic swaps, and Telex glitches', () => {
  const q1 = correctVietnameseQuery('nguoi bi tieu duog an gao nut dc ko');
  assert.equal(q1.wasCorrected, true);
  assert.ok(q1.normalized.includes('tieu duong'));
  assert.ok(q1.normalized.includes('gao lut'));
  assert.ok(q1.detectedTopics.length > 0);

  const q2 = correctVietnameseQuery('chao nguoc da day uong bot san day');
  assert.equal(q2.wasCorrected, true);
  assert.ok(q2.normalized.includes('trao nguoc'));
  assert.ok(q2.normalized.includes('san day'));
});

test('damerauLevenshtein measures adjacent character transposition as edit distance 1', () => {
  assert.equal(damerauLevenshtein('tamari', 'tamrai'), 1);
  assert.equal(damerauLevenshtein('miso', 'miso'), 0);
  assert.equal(damerauLevenshtein('gout', 'gut'), 1);
});

test('answerQuickQuestion returns exact/high match with zero gap logging for core health questions', () => {
  const index = buildQuickQaSearchIndex(QUICK_QA_CORE_SEED);
  const res = answerQuickQuestion(
    'nguoi bi tieu duong an gao lut co on dinh duong huyet ko?',
    QUICK_QA_CORE_SEED,
    {
      articles: HEALTH_ARTICLES_20,
      searchIndex: index,
    },
  );

  assert.ok(res.confidence === 'exact' || res.confidence === 'high');
  assert.equal(res.shouldLogGap, false);
  assert.ok(res.primaryItem !== null);
  assert.ok(res.fullAnswer.length > 80);
  assert.ok(res.relatedArticles.length > 0);
  assert.equal(res.thinkingSteps.length, 3);
});

test('answerQuickQuestion always provides a guided answer and marks gap for unseen niche queries', () => {
  const res = answerQuickQuestion(
    'Hội chứng hiếm gặp Xyz123 có ảnh hưởng chỉ số Ferritin không?',
    QUICK_QA_CORE_SEED,
    {
      articles: HEALTH_ARTICLES_20,
    },
  );

  assert.ok(res.confidence === 'composed' || res.confidence === 'guided');
  assert.equal(res.shouldLogGap, true);
  assert.ok(res.fullAnswer.length > 60);
  assert.ok(res.followUps.length > 0);
});

test('inverted search index narrows 1,000+ Q&A items cleanly without losing accuracy', () => {
  const largeItems = [...QUICK_QA_CORE_SEED];
  for (let i = 0; i < 1000; i++) {
    largeItems.push({
      id: `synthetic-${i}`,
      topic: 'Chủ đề mở rộng',
      question: `Câu hỏi tổng quát số ${i} về chế độ sinh hoạt hàng ngày`,
      aliases: [],
      short_answer: `Tóm tắt ngắn ${i}`,
      answer: `Nội dung hướng dẫn mở rộng ${i}`,
      product_handles: [],
      article_slugs: [],
      book_slugs: [],
      follow_ups: [],
      priority: 10,
      hit_count: 0,
      is_active: true,
      source: 'google_sheet',
      updated_at: '2026-01-01T00:00:00Z',
    });
  }

  const index = buildQuickQaSearchIndex(largeItems);
  const correction = correctVietnameseQuery('benh gout an dau duoc khong');
  const candidates = queryQuickQaIndexCandidates(index, correction, 40);

  assert.ok(candidates.length <= 40);
  assert.ok(candidates.some((c) => c.question.toLowerCase().includes('gout')));

  const answer = answerQuickQuestion('benh gout an dau duoc khong', largeItems, {
    articles: HEALTH_ARTICLES_20,
    searchIndex: index,
  });
  assert.ok(answer.confidence === 'exact' || answer.confidence === 'high');
  assert.ok(answer.headline.toLowerCase().includes('gout'));
});

test('parseQuickQaCsvToItems parses RFC-4180 Vietnamese Google Sheets CSV accurately', () => {
  const templateCsv = buildQuickQaCsvTemplate();
  const parsed = parseQuickQaCsvToItems(templateCsv, {
    sheetName: 'HoiDap_TieuDuong',
    defaultTopic: 'Tiểu đường & Đường huyết',
  });

  assert.ok(parsed.length >= 1);
  assert.equal(parsed[0].source, 'google_sheet');
  assert.equal(parsed[0].source_sheet_name, 'HoiDap_TieuDuong');
  assert.ok(parsed[0].question.length > 10);
  assert.ok(parsed[0].answer.length > 20);
});

test('computeCoveragePercent and buildUnansweredExportCsv track coverage expansion cleanly', () => {
  assert.equal(computeCoveragePercent(24, 0), 100);
  assert.equal(computeCoveragePercent(24, 6), 80);
  assert.equal(computeCoveragePercent(0, 5), 0);

  const csv = buildUnansweredExportCsv([
    {
      id: 'gap-1',
      original_query: 'uong nuoc ep can tay co tot ko',
      corrected_query: 'uống nước ép cần tây có tốt không',
      normalized_key: 'uong nuoc ep can tay co tot khong',
      matched_topic: 'Nền tảng Thực Dưỡng',
      best_score: 18,
      hit_count: 3,
      status: 'pending',
      first_asked_at: '2026-01-01T00:00:00Z',
      last_asked_at: '2026-01-02T00:00:00Z',
    },
  ]);
  assert.ok(csv.includes('qa-gap-001'));
  assert.ok(csv.includes('uống nước ép cần tây có tốt không'));
});
