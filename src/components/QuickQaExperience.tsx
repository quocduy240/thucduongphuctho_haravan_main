import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Send,
  Sparkles,
  BookOpen,
  FileText,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  MessageCircle,
  RotateCcw,
  Check,
  Wand2,
  FastForward,
  Maximize2,
  X,
} from 'lucide-react';
import type { Product, StoreSettings } from '../types/commerce';
import type { QuickQaItem, QuickQaPublicResponse } from '../types/quickQa';
import type { LibraryBook } from '../types/bookLibrary';
import { QUICK_QA_CORE_SEED } from '../data/quickQaCoreSeed';
import { HEALTH_ARTICLES_20 } from '../data/healthArticles20';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { formatProductTitle, formatVND } from '../utils/commerceRules';
import { PhucThoApi } from '../services/api';
import {
  answerQuickQuestion,
  buildQuickQaSearchIndex,
  correctVietnameseQuery,
  queryQuickQaIndexCandidates,
  type QuickQaAnswerResult,
} from '../utils/quickQaEngine';
import { SocialShareTrigger } from './SocialShareKit';

interface ChatTurn {
  id: string;
  userQuery: string;
  result: QuickQaAnswerResult;
  phase: 'thinking' | 'streaming' | 'done';
  thinkingStepIdx: number;
  visibleChars: number;
  helpfulVoted?: 'yes' | 'no';
}

export interface QuickQaExperienceProps {
  mode: 'widget' | 'page';
  allProducts: Product[];
  settings: StoreSettings;
  initialQuestion?: string;
  onNavigate: (path: string) => void;
  onQuickAddProduct?: (product: Product) => void;
  onCloseWidget?: () => void;
  onExpandToPage?: (currentQuery?: string) => void;
}

const FEATURED_STARTER_TOPICS = [
  'Nền tảng Thực Dưỡng Hiện Đại',
  'Tiểu đường & Đường huyết',
  'Giảm cân & Chuyển hóa',
  'Tim mạch, Huyết áp & Mỡ máu',
  'Dạ dày & Tiêu hóa',
  'Gan, Thận & Gout',
  'Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch',
  'Xương khớp & Bệnh Tự miễn',
  'Nội tiết, Tuyến giáp & Giấc ngủ',
  'An toàn Dinh dưỡng & Vi chất',
  'Thực hành Bếp & Lối sống Thực Dưỡng',
];

const FEATURED_STARTER_QUESTIONS = [
  'Thực dưỡng là gì và Thực Dưỡng Hiện Đại khác gì thực dưỡng cổ điển?',
  'Người bị tiểu đường tuýp 2 ăn gạo lứt có giúp ổn định đường huyết không?',
  'Ăn cơm gạo lứt giảm cân có hiệu quả thật không? Nguyên tắc thâm hụt calo an toàn là gì?',
  'Nhịn ăn gián đoạn (16:8 hoặc 14:10) kết hợp Thực Dưỡng Hiện Đại có an toàn và hiệu quả không?',
  'Người bị đau dạ dày, trào ngược axit (GERD) ăn gạo lứt thế nào để không bị đầy chướng?',
  'Người tăng huyết áp ăn thực dưỡng có phải lo tương Tamari, Miso và muối mè quá mặn không?',
];

export const QuickQaExperience: React.FC<QuickQaExperienceProps> = ({
  mode,
  allProducts,
  settings,
  initialQuestion,
  onNavigate,
  onQuickAddProduct,
  onCloseWidget,
  onExpandToPage,
}) => {
  const [qaItems, setQaItems] = useState<QuickQaItem[]>(QUICK_QA_CORE_SEED);
  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>([]);
  const [kbConfig, setKbConfig] = useState<QuickQaPublicResponse['config'] | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [inputValue, setInputValue] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [addedProductId, setAddedProductId] = useState<number | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const handledInitialRef = useRef<string>('');
  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
    };
  }, [clearScheduledTimers]);

  // Hydrate live Google Sheets / Cloudflare KV Knowledge Base (with browser SWR+ETag cache => 0 D1/KV reads) + PDF Book Library
  useEffect(() => {
    let alive = true;
    PhucThoApi.getQuickQaKnowledgeCached()
      .then((res) => {
        if (!alive) return;
        if (Array.isArray(res.items) && res.items.length > 0) {
          setQaItems(res.items);
        }
        if (res.config) setKbConfig(res.config);
      })
      .catch(() => {
        // Core seed already active
      });

    PhucThoApi.getLibraryBooks()
      .then((res) => {
        if (!alive) return;
        if (Array.isArray(res.books)) {
          setLibraryBooks(res.books);
        }
      })
      .catch(() => {
        // Optional enrichment
      });

    return () => {
      alive = false;
    };
  }, []);

  // Prebuild pure-code inverted token/bigram index for <1ms autocomplete & matching even at 5,000+ Q&As
  const searchIndex = useMemo(() => buildQuickQaSearchIndex(qaItems), [qaItems]);

  // Scroll cleanly to newest message as turns update
  useEffect(() => {
    if (turns.length === 0) return;
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns.length, turns[turns.length - 1]?.phase]);

  // Real-time typo-tolerant autocomplete suggestions while typing
  const liveSuggestions = useMemo(() => {
    const trimmed = inputValue.trim();
    if (trimmed.length < 2) return [];
    const corrected = correctVietnameseQuery(trimmed);
    const norm = corrected.normalized;
    if (!norm) return [];

    const pool = queryQuickQaIndexCandidates(searchIndex, corrected, 40);
    return pool
      .map((item) => {
        const hay = searchIndex.normalizedHaystackById.get(item.id) || '';
        let score = 0;
        if (hay.includes(norm)) score += 30;
        for (const tok of corrected.tokens) {
          if (hay.includes(tok)) score += 8;
        }
        return { item, score };
      })
      .filter((entry) => entry.score >= 8)
      .sort((a, b) => b.score - a.score || b.item.priority - a.item.priority)
      .slice(0, 4)
      .map((entry) => entry.item);
  }, [inputValue, searchIndex]);

  const topicQuickQuestions = useMemo(() => {
    if (selectedTopic === 'all') {
      return FEATURED_STARTER_QUESTIONS;
    }
    const filtered = qaItems
      .filter((item) => item.is_active && item.topic === selectedTopic)
      .slice(0, 5)
      .map((item) => item.question);
    return filtered.length > 0 ? filtered : FEATURED_STARTER_QUESTIONS.slice(0, 4);
  }, [selectedTopic, qaItems]);

  const finishTurnImmediately = useCallback((turnId: string) => {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === turnId
          ? {
              ...t,
              phase: 'done',
              visibleChars: t.result.fullAnswer.length,
            }
          : t,
      ),
    );
  }, []);

  const askQuestion = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      setInputValue('');
      setShowSuggestions(false);

      const answerResult = answerQuickQuestion(cleaned, qaItems, {
        products: allProducts,
        articles: HEALTH_ARTICLES_20,
        books: libraryBooks,
        searchIndex,
      });

      // Gap-Only D1 Logging: ZERO backend calls / ZERO D1 writes when answered cleanly!
      if (answerResult.shouldLogGap) {
        void PhucThoApi.logQuickQaQuestion({
          original_query: cleaned,
          corrected_query: answerResult.correction.corrected,
          matched_item_id: answerResult.primaryItem?.id || null,
          matched_topic: answerResult.topic,
          best_score: answerResult.score,
          is_gap: true,
        });
      }

      const turnId = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newTurn: ChatTurn = {
        id: turnId,
        userQuery: cleaned,
        result: answerResult,
        phase: 'thinking',
        thinkingStepIdx: 0,
        visibleChars: 0,
      };

      setTurns((prev) => [...prev, newTurn]);

      // Realistic AI-like staged thinking (3 steps ~ 1150ms total) followed by smooth streaming reveal
      const step2Timer = window.setTimeout(() => {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId && t.phase === 'thinking'
              ? { ...t, thinkingStepIdx: 1 }
              : t,
          ),
        );
      }, 360);

      const step3Timer = window.setTimeout(() => {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId && t.phase === 'thinking'
              ? { ...t, thinkingStepIdx: 2 }
              : t,
          ),
        );
      }, 760);

      const startStreamTimer = window.setTimeout(() => {
        const totalLength = answerResult.fullAnswer.length;
        const stepChars = Math.max(10, Math.ceil(totalLength / 42));

        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId && t.phase === 'thinking'
              ? { ...t, phase: 'streaming', visibleChars: Math.min(totalLength, stepChars) }
              : t,
          ),
        );

        const streamInterval = window.setInterval(() => {
          let reachedEnd = false;
          setTurns((prev) =>
            prev.map((t) => {
              if (t.id !== turnId) return t;
              if (t.phase === 'done') {
                reachedEnd = true;
                return t;
              }
              const nextChars = Math.min(totalLength, t.visibleChars + stepChars);
              if (nextChars >= totalLength) {
                reachedEnd = true;
                return { ...t, phase: 'done', visibleChars: totalLength };
              }
              return { ...t, visibleChars: nextChars };
            }),
          );
          if (reachedEnd) {
            window.clearInterval(streamInterval);
          }
        }, 24);

        timersRef.current.push(streamInterval);
      }, 1180);

      timersRef.current.push(step2Timer, step3Timer, startStreamTimer);
    },
    [qaItems, allProducts, libraryBooks, searchIndex],
  );

  // Auto-run initialQuestion if passed (e.g., from /hoi-nhanh?q=... or expanding from widget)
  useEffect(() => {
    const q = (initialQuestion || '').trim();
    if (!q || handledInitialRef.current === q) return;
    handledInitialRef.current = q;
    askQuestion(q);
  }, [initialQuestion, askQuestion]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    askQuestion(inputValue);
  };

  const handleQuickAdd = (product: Product) => {
    if (!onQuickAddProduct) {
      onNavigate(`/products/${product.handle}`);
      return;
    }
    onQuickAddProduct(product);
    setAddedProductId(product.id);
    window.setTimeout(() => setAddedProductId(null), 1500);
  };

  const handleNavigateLink = (path: string) => {
    if (mode === 'widget' && onCloseWidget) {
      onCloseWidget();
    }
    onNavigate(path);
  };

  const primaryZaloPhone = (settings.primary_phone || '0767518592').replace(/\D/g, '') || '0767518592';

  const isWidget = mode === 'widget';

  return (
    <div
      className={`flex flex-col bg-[#FAF8F4] ${
        isWidget
          ? 'h-full w-full overflow-hidden'
          : 'border border-[#E7E2D9] min-h-[620px] max-h-[82vh]'
      }`}
    >
      {/* Top Assistant Header */}
      <div className="px-4 py-3.5 bg-[#1E352B] text-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 bg-[#2D4A3E] border border-[#E6C98B]/45 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[#E6C98B]" />
          </span>
          <div className="min-w-0">
            <h2 className="font-serif-display text-sm sm:text-base font-semibold leading-tight truncate">
              Hỏi Nhanh Thực Dưỡng Phúc Thọ
            </h2>
            <p className="text-[11px] text-[#C8D6CE] truncate">
              Tra cứu thực dưỡng &amp; bệnh mạn tính · {qaItems.length} chủ đề giải đáp
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {turns.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearScheduledTimers();
                setTurns([]);
              }}
              title="Làm mới cuộc trò chuyện"
              aria-label="Làm mới cuộc trò chuyện"
              className="p-1.5 text-[#C8D6CE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {isWidget && onExpandToPage && (
            <button
              type="button"
              onClick={() =>
                onExpandToPage(
                  turns[turns.length - 1]?.userQuery || inputValue.trim() || undefined,
                )
              }
              title="Mở trang Hỏi nhanh toàn màn hình"
              aria-label="Mở trang Hỏi nhanh toàn màn hình"
              className="p-1.5 text-[#C8D6CE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}

          {isWidget && onCloseWidget && (
            <button
              type="button"
              onClick={onCloseWidget}
              aria-label="Đóng khung Hỏi nhanh"
              className="p-1.5 text-[#C8D6CE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Topic Filter Strip */}
      <div className="px-3.5 py-2 bg-white border-b border-[#E7E2D9] overflow-x-auto shrink-0">
        <div className="flex items-center gap-1.5 min-w-max">
          <button
            type="button"
            onClick={() => setSelectedTopic('all')}
            className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              selectedTopic === 'all'
                ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                : 'bg-[#FAF8F4] text-[#57534E] border-[#E5DFD5] hover:border-[#2D4A3E] hover:text-[#2D4A3E]'
            }`}
          >
            Phổ biến nhất
          </button>
          {FEATURED_STARTER_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                selectedTopic === topic
                  ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                  : 'bg-[#FAF8F4] text-[#57534E] border-[#E5DFD5] hover:border-[#2D4A3E] hover:text-[#2D4A3E]'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Conversational Thread */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-5 py-4 space-y-5">
        {/* Welcome & Starter Prompt Deck */}
        {turns.length === 0 ? (
          <div className="space-y-4">
            <div className="bg-white border border-[#E7E2D9] p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2D4A3E]">
                Trợ lý tra cứu Thực Dưỡng Hiện Đại
              </p>
              <p className="text-sm text-[#1C1917] leading-relaxed">
                Xin chào bạn! Hãy nhập câu hỏi về <strong>Thực Dưỡng Hiện Đại</strong>, cách ăn gạo lứt hoặc chế độ dinh dưỡng cho bệnh mạn tính (tiểu đường, dạ dày, huyết áp, mỡ máu, gout, xương khớp...).
              </p>
              <p className="text-xs text-[#6B645C] leading-relaxed">
                Bạn có thể gõ nhanh không dấu hoặc sai chính tả nhỏ (ví dụ: <em>&ldquo;gao nut tieu duog&rdquo;</em>, <em>&ldquo;chao nguoc da day&rdquo;</em>) — hệ thống sẽ tự hiểu ý và gợi ý kèm thực phẩm, sách PDF miễn phí &amp; bài viết chuyên sâu.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                {selectedTopic === 'all'
                  ? 'Câu hỏi khách thường hỏi nhất'
                  : `Câu hỏi về ${selectedTopic}`}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {topicQuickQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="w-full text-left px-3.5 py-2.5 bg-white border border-[#E7E2D9] hover:border-[#2D4A3E] hover:bg-[#F5F8F6] text-xs sm:text-[13px] font-medium text-[#1C1917] flex items-center justify-between gap-2.5 transition-colors cursor-pointer group"
                  >
                    <span className="leading-snug">{q}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          turns.map((turn) => {
            const { result } = turn;
            const visibleText =
              turn.phase === 'done'
                ? result.fullAnswer
                : result.fullAnswer.slice(0, turn.visibleChars);

            const zaloAskHref = `https://zalo.me/${primaryZaloPhone}?text=${encodeURIComponent(
              `Xin chào Phúc Thọ, mình muốn hỏi thêm về: ${turn.userQuery}`,
            )}`;

            return (
              <div key={turn.id} className="space-y-3">
                {/* User Message Bubble */}
                <div className="flex justify-end">
                  <div className="max-w-[86%] bg-[#2D4A3E] text-white px-3.5 py-2.5 text-xs sm:text-[13.5px] leading-relaxed">
                    {turn.userQuery}
                  </div>
                </div>

                {/* Assistant Response Card */}
                <div className="bg-white border border-[#E7E2D9] p-4 space-y-3.5">
                  {/* Auto Spell-Correction Transparency Notice */}
                  {result.correction.wasCorrected && (
                    <div className="px-3 py-1.5 bg-[#F4F8F5] border border-[#D4E3D9] text-[11.5px] text-[#1E3A2F] flex items-center gap-1.5">
                      <Wand2 className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
                      <span>
                        Đã tự nhận diện ý câu hỏi:{' '}
                        <strong>&ldquo;{result.correction.corrected}&rdquo;</strong>
                      </span>
                    </div>
                  )}

                  {/* Phase 1: Realistic Staged AI-like Thinking */}
                  {turn.phase === 'thinking' ? (
                    <div className="py-2 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#2D4A3E]">
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          <span className="w-1.5 h-1.5 bg-[#2D4A3E] rounded-full animate-bounce [animation-delay:-0.25s]" />
                          <span className="w-1.5 h-1.5 bg-[#2D4A3E] rounded-full animate-bounce [animation-delay:-0.12s]" />
                          <span className="w-1.5 h-1.5 bg-[#2D4A3E] rounded-full animate-bounce" />
                        </span>
                        <span>
                          {result.thinkingSteps[turn.thinkingStepIdx] ||
                            result.thinkingSteps[0]}
                        </span>
                      </div>

                      <div className="space-y-1.5 animate-pulse">
                        <div className="h-3 bg-[#EFECE5] w-11/12" />
                        <div className="h-3 bg-[#EFECE5] w-4/5" />
                        <div className="h-3 bg-[#EFECE5] w-2/3" />
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Answer Topic & Headline */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2D4A3E]">
                            {result.topic}
                          </span>
                          {turn.phase === 'streaming' && (
                            <button
                              type="button"
                              onClick={() => finishTurnImmediately(turn.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C] hover:text-[#2D4A3E] cursor-pointer"
                            >
                              <FastForward className="w-3 h-3" />
                              Hiện nhanh
                            </button>
                          )}
                        </div>
                        <h3 className="font-serif-display text-sm sm:text-base font-semibold text-[#1C1917] leading-snug">
                          {result.headline}
                        </h3>
                      </div>

                      {/* Executive Short Answer Box */}
                      <div className="p-3 bg-[#F9F6F0] border-l-2 border-[#2D4A3E] text-xs sm:text-[13.5px] font-medium text-[#1C1917] leading-relaxed">
                        {result.shortAnswer}
                      </div>

                      {/* Streamed Detailed Guidance */}
                      <div className="text-xs sm:text-[13.5px] text-[#374151] leading-relaxed whitespace-pre-line">
                        {visibleText}
                        {turn.phase === 'streaming' && (
                          <span
                            aria-hidden="true"
                            className="inline-block w-1.5 h-3.5 bg-[#2D4A3E] ml-0.5 align-middle animate-pulse"
                          />
                        )}
                      </div>

                      {/* Post-stream Rich Attachments (Image, Caution, Products, Articles, PDF Books, Follow-ups) */}
                      {turn.phase === 'done' && (
                        <div className="space-y-4 pt-1">
                          {/* Optional Illustration Image from Cloudflare R2 or Drive MEDIA */}
                          {result.imageUrl && (
                            <figure className="bg-[#FAF8F4] border border-[#E7E2D9] p-2">
                              <img
                                src={result.imageUrl}
                                alt={result.imageAlt || result.headline}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="max-h-60 w-auto mx-auto object-contain block"
                              />
                            </figure>
                          )}

                          {/* Medical Safety Caution */}
                          {result.caution && (
                            <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] text-[11.5px] sm:text-xs text-[#92400E] flex items-start gap-2 leading-relaxed">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>
                                <strong>Lưu ý an toàn sức khỏe:</strong> {result.caution}
                              </span>
                            </div>
                          )}

                          {/* Contextual Cross-Linked Thực Dưỡng Products */}
                          {result.relatedProducts.length > 0 && (
                            <div className="pt-2 border-t border-[#EFECE4] space-y-2">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D4A3E] flex items-center gap-1.5">
                                <ShoppingBag className="w-3.5 h-3.5" />
                                <span>Thực phẩm thực dưỡng phù hợp trên trang</span>
                              </p>
                              <div className="space-y-2">
                                {result.relatedProducts.map((prod) => {
                                  const variant = prod.variants[0];
                                  const imgSrc = resolveProductImageSrc(prod.images[0]);
                                  const title = formatProductTitle(prod.title);
                                  const isContact = prod.show_contact_price === 1;
                                  const justAdded = addedProductId === prod.id;
                                  return (
                                    <div
                                      key={prod.id}
                                      className="p-2 bg-[#FAF8F4] border border-[#E7E2D9] hover:border-[#2D4A3E]/50 flex items-center gap-2.5 transition-colors"
                                    >
                                      <a
                                        href={`/products/${prod.handle}`}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          handleNavigateLink(`/products/${prod.handle}`);
                                        }}
                                        className="w-12 h-12 bg-white border border-[#EFEAE2] p-1 shrink-0 flex items-center justify-center"
                                      >
                                        <img
                                          src={imgSrc}
                                          alt={title}
                                          loading="lazy"
                                          className="max-h-full max-w-full object-contain"
                                        />
                                      </a>
                                      <div className="min-w-0 flex-1">
                                        <a
                                          href={`/products/${prod.handle}`}
                                          onClick={(e) => {
                                            e.preventDefault();
                                            handleNavigateLink(`/products/${prod.handle}`);
                                          }}
                                          className="text-xs font-semibold text-[#1C1917] hover:text-[#2D4A3E] line-clamp-1 block"
                                        >
                                          {title}
                                        </a>
                                        <p className="text-xs font-bold text-[#9A5B13] tabular-nums">
                                          {isContact
                                            ? 'Liên hệ tư vấn'
                                            : formatVND(variant?.price || 0)}
                                        </p>
                                      </div>
                                      {!isContact ? (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickAdd(prod)}
                                          className={`px-2.5 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                            justAdded
                                              ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                                              : 'bg-white text-[#2D4A3E] border-[#2D4A3E] hover:bg-[#2D4A3E] hover:text-white'
                                          }`}
                                        >
                                          {justAdded ? (
                                            <span className="inline-flex items-center gap-1">
                                              <Check className="w-3 h-3" /> Đã thêm
                                            </span>
                                          ) : (
                                            '+ Giỏ'
                                          )}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleNavigateLink(`/products/${prod.handle}`)}
                                          className="px-2.5 py-1.5 text-[11px] font-semibold bg-white text-[#2D4A3E] border border-[#D8D2C8] hover:border-[#2D4A3E] cursor-pointer whitespace-nowrap shrink-0"
                                        >
                                          Xem
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Contextual Cross-Linked Articles & Free PDF Books */}
                          {(result.relatedArticles.length > 0 || result.relatedBooks.length > 0) && (
                            <div className="pt-2 border-t border-[#EFECE4] space-y-2">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D4A3E] flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Bài viết &amp; Sách PDF miễn phí nên đọc thêm</span>
                              </p>
                              <div className="space-y-1.5">
                                {result.relatedArticles.map((art) => (
                                  <a
                                    key={art.id}
                                    href={`/cam-nang-suc-khoe/${art.slug}`}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleNavigateLink(`/cam-nang-suc-khoe/${art.slug}`);
                                    }}
                                    className="px-3 py-2 bg-[#FAF8F4] border border-[#E7E2D9] hover:border-[#2D4A3E] flex items-center justify-between gap-2 text-xs text-[#1C1917] hover:text-[#2D4A3E] transition-colors"
                                  >
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <FileText className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
                                      <span className="truncate font-medium">{art.title}</span>
                                    </span>
                                    <span className="text-[11px] text-[#78716C] shrink-0 whitespace-nowrap">
                                      {art.reading_minutes} phút
                                    </span>
                                  </a>
                                ))}

                                {result.relatedBooks.map((book) => (
                                  <a
                                    key={book.id}
                                    href={`/thu-vien-sach-thuc-duong?book=${encodeURIComponent(book.slug)}`}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleNavigateLink(
                                        `/thu-vien-sach-thuc-duong?book=${encodeURIComponent(book.slug)}`,
                                      );
                                    }}
                                    className="px-3 py-2 bg-[#F4F8F5] border border-[#D4E3D9] hover:border-[#2D4A3E] flex items-center justify-between gap-2 text-xs text-[#1E3A2F] transition-colors"
                                  >
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <BookOpen className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
                                      <span className="truncate font-semibold">
                                        Sách PDF: {book.title}
                                      </span>
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#2D4A3E] shrink-0 whitespace-nowrap">
                                      Đọc miễn phí
                                    </span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Follow-up Question Prompts */}
                          {result.followUps.length > 0 && (
                            <div className="pt-2 border-t border-[#EFECE4] space-y-1.5">
                              <p className="text-[11px] font-semibold text-[#78716C]">
                                Bạn có muốn hỏi tiếp:
                              </p>
                              <div className="flex flex-col gap-1.5">
                                {result.followUps.map((fq) => (
                                  <button
                                    key={fq}
                                    type="button"
                                    onClick={() => askQuestion(fq)}
                                    className="text-left px-3 py-1.5 bg-[#FAF8F4] hover:bg-[#F0F5F2] border border-[#E5DFD5] hover:border-[#2D4A3E] text-xs text-[#2D4A3E] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer"
                                  >
                                    <span className="line-clamp-1">{fq}</span>
                                    <ArrowRight className="w-3 h-3 shrink-0" />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Footer Actions: Share + Direct Zalo Specialist */}
                          <div className="pt-2.5 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78716C]">
                            <span className="truncate">{result.sourceLabel}</span>
                            <div className="flex items-center gap-3 shrink-0">
                              <SocialShareTrigger
                                payload={{
                                  type: 'article',
                                  title: result.headline,
                                  canonicalPath: `/hoi-nhanh?q=${encodeURIComponent(result.correction.corrected)}`,
                                  category: result.topic,
                                  summary: result.shortAnswer,
                                  imageUrl: result.imageUrl,
                                }}
                                variant="subtle"
                                label="Chia sẻ"
                              />
                              <a
                                href={zaloAskHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#0068FF] hover:underline whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Hỏi chuyên gia Zalo
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={threadEndRef} />
      </div>

      {/* Bottom Input Composer with Live Typo-Tolerant Suggestions */}
      <div className="relative p-3 bg-white border-t border-[#E7E2D9] shrink-0">
        {showSuggestions && liveSuggestions.length > 0 && (
          <div className="absolute left-3 right-3 bottom-full mb-1.5 bg-white border border-[#D8D2C8] shadow-xl z-20 divide-y divide-[#F0ECE4]">
            {liveSuggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  askQuestion(item.question);
                }}
                className="w-full px-3.5 py-2.5 text-left hover:bg-[#F4F8F5] transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#1C1917] line-clamp-1">
                    {item.question}
                  </p>
                  <p className="text-[10.5px] text-[#78716C]">{item.topic}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => window.setTimeout(() => setShowSuggestions(false), 160)}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Nhập câu hỏi thực dưỡng, bệnh mạn tính (gõ không dấu vẫn hiểu)..."
            className="flex-1 min-w-0 h-10 px-3 text-xs sm:text-sm bg-[#FAF8F4] border border-[#D8D2C8] text-[#1C1917] placeholder:text-[#9A938A] focus:outline-none focus:border-[#2D4A3E] focus:bg-white"
          />
          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label="Gửi câu hỏi"
            className="h-10 px-3.5 bg-[#2D4A3E] hover:bg-[#1E352B] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hỏi ngay</span>
          </button>
        </form>

        {kbConfig && kbConfig.total_items > 0 && !isWidget && (
          <p className="mt-1.5 text-[11px] text-[#8B847B] flex items-center justify-between gap-2">
            <span>Tự động sửa lỗi chính tả tiếng Việt · Kèm gợi ý thực phẩm, sách PDF &amp; bài viết</span>
            <span className="tabular-nums shrink-0">
              {kbConfig.total_items} câu hỏi
            </span>
          </p>
        )}
      </div>
    </div>
  );
};
