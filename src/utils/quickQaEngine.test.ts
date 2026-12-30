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
import { CATALOG_PRODUCTS } from '../data/catalog';

test('QUICK_QA_CORE_SEED contains all 300 upgraded Q&A items (Phase 1 + Phase 2 + Phase 3) across 11 specialized clusters', () => {
  assert.equal(QUICK_QA_CORE_SEED.length, 300);
  const topics = new Map<string, number>();
  for (const item of QUICK_QA_CORE_SEED) {
    topics.set(item.topic, (topics.get(item.topic) || 0) + 1);
  }
  assert.equal(topics.size, 11);
  assert.equal(topics.get('Tiểu đường & Đường huyết'), 70);
  assert.equal(topics.get('Giảm cân & Chuyển hóa'), 40);
  assert.equal(topics.get('Tim mạch, Huyết áp & Mỡ máu'), 110);
  assert.equal(topics.get('Nền tảng Thực Dưỡng Hiện Đại'), 10);
});

test('correctVietnameseQuery repairs missing diacritics, phonetic swaps, Telex glitches & new medical acronyms', () => {
  const q1 = correctVietnameseQuery('nguoi bi tieu duog an gao nut dc ko');
  assert.equal(q1.wasCorrected, true);
  assert.ok(q1.normalized.includes('tieu duong'));
  assert.ok(q1.normalized.includes('gao lut'));
  assert.ok(q1.detectedTopics.length > 0);

  const q2 = correctVietnameseQuery('chao nguoc da day uong bot san day');
  assert.equal(q2.wasCorrected, true);
  assert.ok(q2.normalized.includes('trao nguoc'));
  assert.ok(q2.normalized.includes('san day'));

  // Protect medical acronyms (PCOS, IBS, Hashimoto, PBA asen, SGLT2i, GLP-1, HOMA-IR, DOAC, Statin, CoQ10, hs-CRP)
  const q3 = correctVietnameseQuery('suy giap hashimoto an rong bien');
  assert.ok(q3.normalized.includes('hashimoto'));
  assert.ok(q3.detectedTopics.includes('Nội tiết, Tuyến giáp & Giấc ngủ'));

  const q4 = correctVietnameseQuery('pcos buong trung da nang an thuc duong');
  assert.ok(q4.normalized.includes('pcos'));

  const q5 = correctVietnameseQuery('nau chan pba giam asen trong gao lut');
  assert.ok(q5.normalized.includes('pba'));
  assert.ok(q5.normalized.includes('asen'));

  const q6 = correctVietnameseQuery('nhin an gian doan 16:8 giam mo noi tang homa-ir');
  assert.ok(q6.detectedTopics.includes('Giảm cân & Chuyển hóa'));
  assert.ok(q6.normalized.includes('homa ir'));

  const q7 = correctVietnameseQuery('uong thuoc chong dong doac xarelto va statin coq10');
  assert.ok(q7.detectedTopics.includes('Tim mạch, Huyết áp & Mỡ máu'));
  assert.ok(q7.normalized.includes('doac'));
  assert.ok(q7.normalized.includes('coq10'));
});

test('damerauLevenshtein measures adjacent character transposition as edit distance 1', () => {
  assert.equal(damerauLevenshtein('tamari', 'tamrai'), 1);
  assert.equal(damerauLevenshtein('miso', 'miso'), 0);
  assert.equal(damerauLevenshtein('gout', 'gut'), 1);
});

test('answerQuickQuestion returns exact/high match with real products & articles across Phase 1, 2 & 3 clusters', () => {
  const index = buildQuickQaSearchIndex(QUICK_QA_CORE_SEED);
  const queries = [
    'nguoi bi tieu duong an gao lut co on dinh duong huyet ko?',
    'suy giap hashimoto an rong bien kombu wakame luu y gi',
    'phuong phap nau chan pba giam asen gao lut',
    'dang uong thuoc khang dong warfarin co an duoc natto khong',
    'thuc duong co bo doi te bao ung thu duoc khong',
    'benh nhan gout an dau do va nam duoc khong',
    // Phase 2: Diabetes advanced & Weight loss / Metabolism
    'nguoi dang dung thuoc sglt2i jardiance an thuc duong luu y gi',
    'dang tiem thuoc glp-1 ozempic ket hop thuc duong chu y gi',
    'an com gao lut giam can va giam mo noi tang nhu the nao',
    'nhin an gian doan 16:8 ket hop thuc duong hien dai co an toan khong',
    'chi so homa-ir la gi va giam khang insulin bang thuc duong',
    'tai sao an thuc duong giam can thang dau sau do bi chung can plateau',
    // Phase 3: Cardiology, Hypertension, Stroke & Drug interactions
    'dang uong thuoc statin atorvastatin ha mo mau an thuc duong luu y gi',
    'thuoc chong dong the he moi doac xarelto eliquis co phai kieng rau xanh khong',
    'uong thuoc huyet ap acei arb losartan an thuc duong chu y gi ve kali',
    'bo sung coq10 cho nguoi uong statin bi moi co',
    'thuc duong cho nguoi phuc hoi sau dot quy bi roi loan nuot de sac',
    'tai sao nguoi tang huyet ap va suy tim phai tranh tra cam thao',
    'chi so hs-crp phan ung viem tim mach co giam khi an thuc duong khong',
    'benh dong mach vanh lien quan suc khoe duong ruot tmao',
  ];

  for (const q of queries) {
    const res = answerQuickQuestion(q, QUICK_QA_CORE_SEED, {
      products: CATALOG_PRODUCTS,
      articles: HEALTH_ARTICLES_20,
      searchIndex: index,
    });
    assert.ok(
      res.confidence === 'exact' || res.confidence === 'high',
      `Expected exact/high for "${q}", got ${res.confidence} (${res.score})`,
    );
    assert.equal(res.shouldLogGap, false);
    assert.ok(res.primaryItem !== null);
    assert.ok(res.fullAnswer.length > 80);
    assert.ok(res.relatedArticles.length > 0);
    assert.ok(res.relatedProducts.length > 0);
    assert.equal(res.thinkingSteps.length, 3);
  }

  // Verify bun-gao-lut-huyet-rong alias resolves to active product bun-gao-lut-do
  const bunRes = answerQuickQuestion(
    'Bún gạo lứt phở gạo lứt người tiểu đường ăn có tăng đường huyết nhanh không',
    QUICK_QA_CORE_SEED,
    { products: CATALOG_PRODUCTS, articles: HEALTH_ARTICLES_20, searchIndex: index },
  );
  assert.ok(bunRes.confidence === 'exact' || bunRes.confidence === 'high');
  assert.ok(bunRes.relatedProducts.some((p) => p.handle === 'bun-gao-lut-do'));
});

test('closed-loop follow-up questions resolve directly to Tier 1 matches with zero gap logging across Phase 1, 2 & 3', () => {
  const index = buildQuickQaSearchIndex(QUICK_QA_CORE_SEED);
  const sampleFollowUps = [
    ...QUICK_QA_CORE_SEED.slice(0, 6),
    ...QUICK_QA_CORE_SEED.slice(100, 106),
    ...QUICK_QA_CORE_SEED.slice(140, 146),
    ...QUICK_QA_CORE_SEED.slice(200, 206),
    ...QUICK_QA_CORE_SEED.slice(250, 256),
  ].flatMap((it) => it.follow_ups.slice(0, 1));

  for (const followUp of sampleFollowUps) {
    const res = answerQuickQuestion(followUp, QUICK_QA_CORE_SEED, {
      products: CATALOG_PRODUCTS,
      articles: HEALTH_ARTICLES_20,
      searchIndex: index,
    });
    assert.ok(
      res.confidence === 'exact' || res.confidence === 'high',
      `Expected Tier 1 match for follow-up "${followUp}", got ${res.confidence} (${res.score})`,
    );
    assert.equal(res.shouldLogGap, false);
  }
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

test('inverted search index narrows 1,100 Q&A items cleanly without losing accuracy', () => {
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
    products: CATALOG_PRODUCTS,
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
  assert.equal(computeCoveragePercent(100, 0), 100);
  assert.equal(computeCoveragePercent(80, 20), 80);
  assert.equal(computeCoveragePercent(0, 5), 0);

  const csv = buildUnansweredExportCsv([
    {
      id: 'gap-1',
      original_query: 'uong nuoc ep can tay co tot ko',
      corrected_query: 'uống nước ép cần tây có tốt không',
      normalized_key: 'uong nuoc ep can tay co tot khong',
      matched_topic: 'Nền tảng Thực Dưỡng Hiện Đại',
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
