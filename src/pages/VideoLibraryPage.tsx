import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Play,
  Clock,
  Search,
  X,
  ShoppingCart,
  Sparkles,
  BookOpen,
  Leaf,
  Stethoscope,
  ClipboardCheck,
  PhoneCall,
  ArrowUpRight,
  Maximize2,
  PackageCheck,
  CheckCircle2,
  ListVideo,
  Truck,
  Plus,
  Check,
  ShieldCheck,
} from 'lucide-react';
import type { Product } from '../types/commerce';
import {
  VIDEO_LIBRARY_12,
  VIDEO_TOPIC_CATEGORIES,
  getVideoById,
  getVideoThumbnailUrl,
  type VideoChapter,
  type VideoLibraryRecord,
  type VideoTopicCategory,
} from '../data/videoLibrary12';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { formatProductTitle, formatVND } from '../utils/commerceRules';
import { trackProductInteraction } from '../utils/reviewPersonalization';
import { getFreeshipThreshold } from '../utils/rewardText';
import type { StoreSettings } from '../types/commerce';

const QUICK_SYMPTOM_TAGS: Array<{
  tag: string;
  videoId: string;
  chapterSeconds?: number;
}> = [
  { tag: '#TràoNgượcGERD', videoId: 'yRJLNb5xyjI', chapterSeconds: 550 },
  { tag: '#Ngừa3Cao1Thấp', videoId: 'hitbDrNY8o8', chapterSeconds: 113 },
  { tag: '#TiềnTiểuĐường', videoId: 'NJz3kJBUpQY', chapterSeconds: 350 },
  { tag: '#TanSỏiThận', videoId: 'tY3lNO324gc', chapterSeconds: 4890 },
  { tag: '#NấuGạoLứtMềm', videoId: 'UTHXhk4Sd3c', chapterSeconds: 300 },
  { tag: '#PhụcHồiGan', videoId: 'zVAJ6bPL9Ng', chapterSeconds: 360 },
  { tag: '#MấtNgủĐườngRuột', videoId: 'R_X4GsW2Jas', chapterSeconds: 820 },
];

const UPSELL_CANDIDATE_HANDLES = [
  'bot-ngu-coc-tami-green-300gr',
  'bot-san-day-460gr',
  'nhan-ban-tu-bot-nem-nguu-bang-1kg',
  'nuoc-tuong-dau-den-huu-co-joyspring-210ml',
  'ky-tu-huu-co-c-lavie-170g',
];

interface VideoLibraryPageProps {
  initialVideoId?: string;
  initialStartSeconds?: number;
  allProducts: Product[];
  cartSubtotal?: number;
  settings?: StoreSettings | null;
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
}

type MonographTab = 'all' | 'thucDuong' | 'dongY' | 'tayY' | 'thucNghiem';
type RightDockTab = 'products' | 'playlist';

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export const VideoLibraryPage: React.FC<VideoLibraryPageProps> = ({
  initialVideoId,
  initialStartSeconds = 0,
  allProducts,
  cartSubtotal = 0,
  settings,
  onNavigate,
  onRequestAddToCart,
  onBatchAddToCart,
}) => {
  const initialVideo = (initialVideoId && getVideoById(initialVideoId)) || VIDEO_LIBRARY_12[0];

  const [activeTopic, setActiveTopic] = useState<'all' | VideoTopicCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideoId, setActiveVideoId] = useState<string>(initialVideo.videoId);
  const [activeStartSeconds, setActiveStartSeconds] = useState<number>(initialStartSeconds || 0);
  const [isPlayerLoaded, setIsPlayerLoaded] = useState<boolean>(
    Boolean(initialVideoId && initialStartSeconds > 0)
  );
  const [playerNonce, setPlayerNonce] = useState<number>(0);
  const [highlightedHandle, setHighlightedHandle] = useState<string | null>(null);
  const [activeChapterTime, setActiveChapterTime] = useState<string | null>(null);
  const [monographTab, setMonographTab] = useState<MonographTab>('all');
  const [rightDockTab, setRightDockTab] = useState<RightDockTab>('products');

  // Interactive 3-step recipe checklist selection state (keyed by product handle)
  const [checkedRecipeHandles, setCheckedRecipeHandles] = useState<Record<string, boolean>>({});

  // True Live PiP Observer
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isStageOutOfView, setIsStageOutOfView] = useState(false);
  const [pipDismissed, setPipDismissed] = useState(false);

  useEffect(() => {
    if (initialVideoId) {
      const found = getVideoById(initialVideoId);
      if (found) {
        setActiveVideoId(found.videoId);
        setActiveStartSeconds(initialStartSeconds || 0);
        if (initialStartSeconds > 0) {
          setIsPlayerLoaded(true);
          setPlayerNonce((n) => n + 1);
          const matchedCh = found.chapters.find((c) => c.seconds === initialStartSeconds);
          if (matchedCh) {
            setActiveChapterTime(matchedCh.time);
            setHighlightedHandle(matchedCh.matchedProductHandle || null);
          }
        }
      }
    }
  }, [initialVideoId, initialStartSeconds]);

  useEffect(() => {
    const target = stageRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsStageOutOfView(!entry.isIntersecting);
      },
      { threshold: 0.12 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const activeVideo: VideoLibraryRecord = useMemo(
    () => getVideoById(activeVideoId) || VIDEO_LIBRARY_12[0],
    [activeVideoId]
  );

  // Initialize checklist selection whenever active video changes (all linked ingredients checked by default)
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const lp of activeVideo.linkedProducts) {
      next[lp.handle] = true;
    }
    setCheckedRecipeHandles(next);
  }, [activeVideo.videoId, activeVideo.linkedProducts]);

  useEffect(() => {
    const primaryHandle = activeVideo.linkedProducts[0]?.handle;
    if (primaryHandle) {
      trackProductInteraction(primaryHandle, 2.5);
    }
  }, [activeVideo.videoId, activeVideo.linkedProducts]);

  const filteredVideos = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return VIDEO_LIBRARY_12.filter((v) => {
      if (activeTopic !== 'all' && v.topic !== activeTopic) return false;
      if (!q) return true;
      const hay = normalizeSearch(
        `${v.title} ${v.topic} ${v.summary} ${v.symptomKeywords.join(' ')} ${v.ingredientKeywords.join(' ')} ${v.mechanismKeywords.join(' ')}`
      );
      return hay.includes(q);
    });
  }, [activeTopic, searchQuery]);

  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of VIDEO_LIBRARY_12) {
      counts[v.topic] = (counts[v.topic] || 0) + 1;
    }
    return counts;
  }, []);

  const resolvedShelfProducts = useMemo(() => {
    return activeVideo.linkedProducts
      .map((link) => {
        const prod = allProducts.find((p) => p.handle === link.handle);
        if (!prod) return null;
        return { product: prod, role: link.role };
      })
      .filter((x): x is { product: Product; role: string } => Boolean(x));
  }, [activeVideo, allProducts]);

  const comboTotal = useMemo(
    () =>
      resolvedShelfProducts.reduce(
        (sum, item) => sum + (item.product.variants[0]?.price || 0),
        0
      ),
    [resolvedShelfProducts]
  );

  const comboDiscountedTotal = Math.round(comboTotal * 0.92);

  // Dynamic Freeship Progress Calculation & 1-Tap Upsell Suggestion
  const freeshipThreshold = getFreeshipThreshold(settings);
  const projectedWithCombo = Math.max(cartSubtotal, 0) + comboDiscountedTotal;
  const freeshipRemaining =
    freeshipThreshold !== null ? Math.max(0, freeshipThreshold - projectedWithCombo) : 0;
  const freeshipProgressPct =
    freeshipThreshold !== null && freeshipThreshold > 0
      ? Math.min(100, Math.round((projectedWithCombo / freeshipThreshold) * 100))
      : 100;

  const upsellProduct = useMemo(() => {
    const currentHandles = new Set(resolvedShelfProducts.map((x) => x.product.handle));
    const candidates = UPSELL_CANDIDATE_HANDLES.map((h) =>
      allProducts.find((p) => p.handle === h && !currentHandles.has(p.handle))
    ).filter((p): p is Product => Boolean(p));

    if (candidates.length === 0) return null;
    // Pick the candidate closest to filling the remaining Freeship gap
    return (
      candidates.find((p) => (p.variants[0]?.price || 0) >= freeshipRemaining * 0.65) ||
      candidates[0]
    );
  }, [allProducts, resolvedShelfProducts, freeshipRemaining]);

  // Map each of the 3 practical protocol steps to a real ingredient product for the Interactive Recipe Checklist
  const recipeChecklistItems = useMemo(() => {
    return activeVideo.monograph.protocolSteps.map((stepText, idx) => {
      const matched =
        resolvedShelfProducts[idx] ||
        resolvedShelfProducts[idx % Math.max(resolvedShelfProducts.length, 1)] ||
        null;
      return {
        stepIndex: idx,
        stepText,
        product: matched?.product || null,
      };
    });
  }, [activeVideo.monograph.protocolSteps, resolvedShelfProducts]);

  const selectedRecipeProducts = useMemo(() => {
    const seen = new Set<string>();
    const list: Product[] = [];
    for (const item of resolvedShelfProducts) {
      if (checkedRecipeHandles[item.product.handle] && !seen.has(item.product.handle)) {
        seen.add(item.product.handle);
        list.push(item.product);
      }
    }
    return list;
  }, [resolvedShelfProducts, checkedRecipeHandles]);

  const selectedRecipeTotal = useMemo(
    () => selectedRecipeProducts.reduce((sum, p) => sum + (p.variants[0]?.price || 0), 0),
    [selectedRecipeProducts]
  );

  const handleSelectVideo = (video: VideoLibraryRecord, startSec = 0) => {
    setActiveVideoId(video.videoId);
    setActiveStartSeconds(startSec);
    const matchedCh = startSec > 0 ? video.chapters.find((c) => c.seconds === startSec) : null;
    setActiveChapterTime(matchedCh ? matchedCh.time : null);
    setHighlightedHandle(matchedCh?.matchedProductHandle || null);
    setIsPlayerLoaded(true);
    setPlayerNonce((n) => n + 1);
    setPipDismissed(false);
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectChapter = (chapter: VideoChapter) => {
    setActiveStartSeconds(chapter.seconds);
    setActiveChapterTime(chapter.time);
    setIsPlayerLoaded(true);
    setPlayerNonce((n) => n + 1);
    setHighlightedHandle(chapter.matchedProductHandle || null);
    setRightDockTab('products');
    if (chapter.matchedProductHandle) {
      trackProductInteraction(chapter.matchedProductHandle, 3);
    }
  };

  const handleAddCombo = () => {
    const items = resolvedShelfProducts.map((item) => ({
      product: item.product,
      quantity: 1,
    }));
    if (items.length > 0) {
      onBatchAddToCart(items, true);
    }
  };

  const handleAddSelectedRecipeItems = () => {
    if (selectedRecipeProducts.length === 0) return;
    onBatchAddToCart(
      selectedRecipeProducts.map((p) => ({ product: p, quantity: 1 })),
      selectedRecipeProducts.length >= 2
    );
  };

  const toggleRecipeHandle = (handle: string) => {
    setCheckedRecipeHandles((prev) => ({
      ...prev,
      [handle]: !prev[handle],
    }));
  };

  const isPipActive = isStageOutOfView && !pipDismissed;

  const zaloMessage = encodeURIComponent(
    `Chào Thực Dưỡng Phúc Thọ, tôi vừa xem video "${activeVideo.shortTitle}" trên website và muốn tư vấn "${activeVideo.comboTitle}".`
  );

  const nextVideoSuggestion = useMemo(() => {
    const currentIdx = VIDEO_LIBRARY_12.findIndex((v) => v.videoId === activeVideo.videoId);
    return VIDEO_LIBRARY_12[(currentIdx + 1) % VIDEO_LIBRARY_12.length];
  }, [activeVideo.videoId]);

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-16">
      {/* 1. Dynamic Ngũ Hành Synchronized Hero Banner (60-30-10 Harmony) */}
      <section className="bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)] text-[#FAF7F2] border-b border-[var(--color-accent)]/35">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-7 md:py-9">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F6DCA8]">
                <span>Thư Viện Học Liệu Thực Dưỡng · Duy Võ (@quocduy2401)</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1B4332] text-[#E6F5EC] normal-case tracking-normal text-[10.5px] border border-white/15">
                  <ShieldCheck className="w-3 h-3 text-[#74C69D]" />
                  <span>Kiểm chứng Đông – Tây Y</span>
                </span>
              </div>
              <h1 className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-bold leading-tight text-white">
                Thư Viện Video Thực Dưỡng Hiện Đại &amp; Chuyên Luận Đông – Tây Y
              </h1>
              <p className="text-sm text-white/85 leading-relaxed">
                12 chuyên đề cốt lõi đồng bộ mốc thời gian tua nhanh tới đúng sản phẩm thực hành và
                phác đồ định lượng tại Thực Dưỡng Hiện Đại Phúc Thọ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`https://zalo.me/0767518592?text=${zaloMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Zalo Ms. Trân · 0767.518.592</span>
              </a>
              <a
                href={`https://zalo.me/0858816070?text=${zaloMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs font-semibold transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#F6DCA8]" />
                <span>Ms. Dung · 0858.816.070</span>
              </a>
            </div>
          </div>

          {/* 2. Flex-Wrap Multi-Row Topic Filter Bar (100% Zero Text Truncation!) + Quick Symptom Tags */}
          <div className="mt-5 pt-4 border-t border-white/15 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
              {/* Full Flex-Wrap Topic Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTopic('all')}
                  className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    activeTopic === 'all'
                      ? 'bg-[#FAF7F2] text-[var(--color-primary)] border-[#FAF7F2]'
                      : 'bg-white/8 text-white/90 border-white/20 hover:bg-white/18'
                  }`}
                >
                  Tất cả ({VIDEO_LIBRARY_12.length})
                </button>
                {VIDEO_TOPIC_CATEGORIES.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setActiveTopic(topic);
                      setRightDockTab('playlist');
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      activeTopic === topic
                        ? 'bg-[#FAF7F2] text-[var(--color-primary)] border-[#FAF7F2]'
                        : 'bg-white/8 text-white/90 border-white/20 hover:bg-white/18'
                    }`}
                  >
                    {topic} ({topicCounts[topic] || 0})
                  </button>
                ))}
              </div>

              {/* Search Input */}
              <div className="relative lg:w-60 shrink-0">
                <Search className="w-3.5 h-3.5 text-white/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim()) setRightDockTab('playlist');
                  }}
                  placeholder="Tìm bệnh lý, gạo lứt, dạ dày..."
                  aria-label="Tìm kiếm video thực dưỡng"
                  className="w-full h-8 pl-8 pr-7 text-xs bg-white/12 border border-white/25 text-white placeholder:text-white/70 focus:outline-none focus:border-[#F6DCA8]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-white/70 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Symptom Jump Tags */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#F6DCA8] font-semibold mr-1">Tìm nhanh theo nhu cầu:</span>
              {QUICK_SYMPTOM_TAGS.map((item) => {
                const isSelected = activeVideo.videoId === item.videoId;
                return (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => {
                      const target = getVideoById(item.videoId);
                      if (target) {
                        setActiveTopic('all');
                        handleSelectVideo(target, item.chapterSeconds || 0);
                      }
                    }}
                    className={`px-2 py-0.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#D97706] text-white border-[#D97706] font-semibold'
                        : 'bg-black/15 hover:bg-black/30 text-white/90 border-white/20'
                    }`}
                  >
                    {item.tag}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main Bento Split-Stage (8:4 Asymmetric Grid) */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 8-COL MAIN STAGE */}
          <div className="lg:col-span-8 space-y-6">
            {/* Video Player Stage + Persistent True Live PiP Player */}
            <div
              ref={stageRef}
              className="bg-white border border-[#E5DEC9] overflow-hidden shadow-xs"
            >
              {/* Fixed-height Aspect Wrapper so scrolling never jumps when video enters Live PiP */}
              <div className="relative aspect-video w-full bg-[#111915]">
                {isPipActive && (
                  <div className="absolute inset-0 bg-[#1B1917] flex flex-col items-center justify-center gap-3 p-6 text-center text-white/90">
                    <p className="text-xs sm:text-sm font-medium">
                      Video đang thu nhỏ ở góc dưới bên trái để bạn vừa nghe vừa đọc Chuyên luận
                    </p>
                    <button
                      type="button"
                      onClick={() => setPipDismissed(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Đưa video về khung lớn</span>
                    </button>
                  </div>
                )}

                {/* SINGLE MOUNTED PLAYER NODE: Seamless Live PiP without pausing/reloading YouTube iframe! */}
                <div
                  className={
                    isPipActive
                      ? 'fixed bottom-16 lg:bottom-5 left-4 z-40 w-[308px] sm:w-[356px] bg-[#111915] border-2 border-[var(--color-accent)] shadow-2xl overflow-hidden transition-all'
                      : 'absolute inset-0 w-full h-full'
                  }
                >
                  {/* PiP Top Header Bar */}
                  {isPipActive && (
                    <div className="px-2.5 py-1.5 bg-[var(--color-primary)] text-white flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold truncate flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#D97706] shrink-0" />
                        <span className="truncate">{activeVideo.shortTitle}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                          }
                          title="Phóng to về khung chính"
                          className="p-1 text-white/80 hover:text-white cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPipDismissed(true)}
                          title="Đóng cửa sổ nổi"
                          className="p-1 text-white/80 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Actual Video Area (Iframe or Click-to-Play Facade) */}
                  <div className={isPipActive ? 'aspect-video w-full bg-black' : 'w-full h-full'}>
                    {isPlayerLoaded ? (
                      <iframe
                        key={`${activeVideo.videoId}-${activeStartSeconds}-${playerNonce}`}
                        src={`https://www.youtube.com/embed/${activeVideo.videoId}?start=${activeStartSeconds}&autoplay=1&rel=0`}
                        title={activeVideo.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlayerLoaded(true);
                          setPlayerNonce((n) => n + 1);
                        }}
                        className="w-full h-full relative group cursor-pointer text-left"
                      >
                        <img
                          src={getVideoThumbnailUrl(activeVideo.videoId)}
                          alt={activeVideo.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-between p-4 sm:p-5">
                          {!isPipActive && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-2.5 py-1 bg-[#1B4332]/90 text-[#F6DCA8] text-[11px] font-semibold">
                                {activeVideo.highlightBadge}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-black/70 text-white text-xs font-semibold">
                                <Clock className="w-3.5 h-3.5 text-[#F6C453]" />
                                <span>{activeVideo.duration}</span>
                              </span>
                            </div>
                          )}

                          <div className="flex items-center justify-center my-auto">
                            <span
                              className={`${
                                isPipActive ? 'w-11 h-11' : 'w-16 h-16'
                              } rounded-full bg-[#D97706] group-hover:bg-[#B45309] text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-105`}
                            >
                              <Play
                                className={`${
                                  isPipActive ? 'w-4 h-4' : 'w-7 h-7'
                                } fill-current ml-0.5`}
                              />
                            </span>
                          </div>

                          {!isPipActive && (
                            <p className="text-xs sm:text-sm text-white/95 font-medium">
                              Bấm phát video hoặc chọn mốc thời gian bên dưới để tua thẳng đến phần bạn quan tâm
                            </p>
                          )}
                        </div>
                      </button>
                    )}
                  </div>

                  {/* PiP Bottom Quick-Buy Bar */}
                  {isPipActive && (
                    <div className="px-2.5 py-2 bg-[#FAF7F2] border-t border-[#E5DEC9] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#1B4332] truncate">
                        Combo {resolvedShelfProducts.length} món · Mã COMBO8
                      </span>
                      <button
                        type="button"
                        onClick={handleAddCombo}
                        className="shrink-0 px-2.5 py-1 bg-[#D97706] hover:bg-[#B45309] text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        + Thêm ({formatVND(comboDiscountedTotal)})
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Video Header Metadata */}
              <div className="p-4 sm:p-5 border-b border-[#EFEADF] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#EBF4EE] text-[#1B4332] font-semibold">
                      {activeVideo.topic}
                    </span>
                    <span className="text-[#9C6644] font-semibold">
                      {activeVideo.highlightBadge}
                    </span>
                  </div>
                  <span className="text-[#6E685D] inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Thời lượng {activeVideo.duration}</span>
                  </span>
                </div>
                <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--color-primary)] leading-snug">
                  {activeVideo.title}
                </h2>
                <p className="text-sm text-[#4F4A41] leading-relaxed">{activeVideo.summary}</p>
              </div>

              {/* 3. Interactive 2x2 Timestamp Chapters WITH Inline Price & "+ Thêm vào giỏ" */}
              <div className="p-4 sm:p-5 bg-[#FAF7F2]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--color-primary)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>Phân đoạn tua nhanh · Mua ngay sản phẩm trong mốc</span>
                  </p>
                  {activeChapterTime && (
                    <span className="text-[11px] font-semibold text-[#9C6644]">
                      Đang xem mốc {activeChapterTime}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeVideo.chapters.map((chapter) => {
                    const isSelected = activeChapterTime === chapter.time;
                    const linkedProd = chapter.matchedProductHandle
                      ? allProducts.find((p) => p.handle === chapter.matchedProductHandle)
                      : null;
                    const linkedVariant = linkedProd?.variants[0];

                    return (
                      <div
                        key={chapter.time}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectChapter(chapter)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectChapter(chapter);
                          }
                        }}
                        className={`text-left p-3 border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                            : 'bg-white hover:border-[#D97706] text-[#2C2A26] border-[#E4DEC9]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`shrink-0 px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                              isSelected
                                ? 'bg-[#D97706] text-white'
                                : 'bg-[#F4EFE6] text-[#9C6644]'
                            }`}
                          >
                            {chapter.time}
                          </span>
                          <p className="text-xs font-semibold leading-snug">{chapter.label}</p>
                        </div>

                        {linkedProd && linkedVariant && (
                          <div
                            className={`pt-2 border-t flex items-center justify-between gap-2 ${
                              isSelected ? 'border-white/20' : 'border-[#F2ECE0]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-[10.5px] font-medium truncate ${
                                  isSelected ? 'text-[#F6DCA8]' : 'text-[#1B4332]'
                                }`}
                              >
                                {formatProductTitle(linkedProd.title)}
                              </p>
                              <p
                                className={`text-[11px] font-bold tabular-nums ${
                                  isSelected ? 'text-white' : 'text-[#9C6644]'
                                }`}
                              >
                                {formatVND(linkedVariant.price)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRequestAddToCart(linkedProd, 1, linkedVariant.id);
                              }}
                              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#D97706] hover:bg-[#B45309] text-white'
                                  : 'bg-[#1B4332] hover:bg-[#2D6A4F] text-white'
                              }`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>Thêm</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Mobile-First Inline Combo Bar (Eliminates Mobile Conversion Blindspot!) */}
                {resolvedShelfProducts.length > 0 && (
                  <div className="lg:hidden mt-4 p-3.5 bg-white border border-[var(--color-accent)]/60 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#9C6644]">
                          Combo video này (-8% · Mã COMBO8)
                        </p>
                        <p className="text-xs font-bold text-[var(--color-primary)]">
                          {activeVideo.comboTitle}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] text-[#8A8275] line-through tabular-nums">
                          {formatVND(comboTotal)}
                        </p>
                        <p className="text-sm font-bold text-[#1B4332] tabular-nums">
                          {formatVND(comboDiscountedTotal)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCombo}
                      className="w-full py-2 px-3 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>
                        Thêm trọn bộ {resolvedShelfProducts.length} món ({formatVND(comboDiscountedTotal)})
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 4-Layer Expert Monograph Architecture + Interactive 3-Step Recipe Checklist */}
            <article className="bg-white border border-[#E5DEC9] overflow-hidden">
              <div className="px-4 sm:px-6 pt-5 pb-4 border-b border-[#EFEADF] bg-[#FAF7F2]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C6644]">
                  Chuyên luận 4 lớp liền dưới video
                </p>
                <h3 className="font-serif-display text-lg sm:text-xl font-bold text-[var(--color-primary)] mt-1">
                  Phân Tích Đông – Tây Y &amp; Phác Đồ Thực Hành Tại Nhà
                </h3>

                {/* 5 Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 mt-3.5">
                  {(
                    [
                      { id: 'all', label: 'Xem toàn bộ 4 lớp' },
                      { id: 'thucDuong', label: '1. Thực Dưỡng' },
                      { id: 'dongY', label: '2. Y Lý Đông Y' },
                      { id: 'tayY', label: '3. Tây Y & Nobel' },
                      { id: 'thucNghiem', label: '4. Thực Nghiệm & Công Thức' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMonographTab(tab.id)}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                        monographTab === tab.id
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-white text-[#4A463F] border-[#E0D8C5] hover:border-[var(--color-primary)]/50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-6 text-[15px] leading-[1.8] text-[#2C2A26]">
                {(monographTab === 'all' || monographTab === 'thucDuong') && (
                  <section className="space-y-2">
                    <h4 className="font-serif-display text-base sm:text-lg font-bold text-[#1B4332] flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                      <span>1. Nhận Định Chuyên Gia Thực Dưỡng Hiện Đại</span>
                    </h4>
                    <p>{activeVideo.monograph.thucDuong}</p>
                  </section>
                )}

                {(monographTab === 'all' || monographTab === 'dongY') && (
                  <section className="space-y-2 pt-4 border-t border-[#F2ECE0] first:pt-0 first:border-t-0">
                    <h4 className="font-serif-display text-base sm:text-lg font-bold text-[#1B4332] flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#9C6644] shrink-0" />
                      <span>2. Luận Giải Y Lý Đông Y Cổ Truyền</span>
                    </h4>
                    <p>{activeVideo.monograph.dongY}</p>
                  </section>
                )}

                {(monographTab === 'all' || monographTab === 'tayY') && (
                  <section className="space-y-2 pt-4 border-t border-[#F2ECE0] first:pt-0 first:border-t-0">
                    <h4 className="font-serif-display text-base sm:text-lg font-bold text-[#1B4332] flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-[#1B4332] shrink-0" />
                      <span>3. Dẫn Chứng Tây Y &amp; Y Học Hiện Đại Nhất</span>
                    </h4>
                    <p>{activeVideo.monograph.tayY}</p>
                  </section>
                )}

                {(monographTab === 'all' || monographTab === 'thucNghiem') && (
                  <section className="space-y-3 pt-4 border-t border-[#F2ECE0] first:pt-0 first:border-t-0">
                    <h4 className="font-serif-display text-base sm:text-lg font-bold text-[#1B4332] flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-[#D97706] shrink-0" />
                      <span>4. Bằng Chứng Thực Nghiệm &amp; Phác Đồ Định Lượng</span>
                    </h4>
                    <p>{activeVideo.monograph.thucNghiem}</p>

                    {/* 7. Interactive Recipe-to-Cart Checklist */}
                    <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-4 sm:p-5 space-y-3.5 mt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#9C6644]">
                          3 Bước Áp Dụng Đúng Định Lượng Tại Nhà · Chọn Nguyên Liệu Mua Nhanh
                        </p>
                        <span className="text-[11px] font-semibold text-[#1B4332]">
                          Đã chọn {selectedRecipeProducts.length}/{resolvedShelfProducts.length} món
                        </span>
                      </div>

                      <ol className="space-y-3 text-sm text-[#2C2A26]">
                        {recipeChecklistItems.map(({ stepIndex, stepText, product }) => {
                          const variant = product?.variants[0];
                          const isChecked = product
                            ? Boolean(checkedRecipeHandles[product.handle])
                            : false;

                          return (
                            <li
                              key={stepIndex}
                              className="bg-white border border-[#EAE3D2] p-3 space-y-2.5"
                            >
                              <div className="flex items-start gap-2.5">
                                <span className="w-5 h-5 shrink-0 bg-[var(--color-primary)] text-white text-[11px] font-bold flex items-center justify-center mt-0.5">
                                  {stepIndex + 1}
                                </span>
                                <span className="leading-relaxed text-[13.5px]">{stepText}</span>
                              </div>

                              {product && variant && (
                                <div className="pl-7 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F3EEE4]">
                                  <label className="inline-flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={isChecked}
                                      onClick={() => toggleRecipeHandle(product.handle)}
                                      className={`w-4 h-4 shrink-0 border flex items-center justify-center transition-colors cursor-pointer ${
                                        isChecked
                                          ? 'bg-[#1B4332] border-[#1B4332] text-white'
                                          : 'bg-white border-[#C8BEAA]'
                                      }`}
                                    >
                                      {isChecked && <Check className="w-3 h-3" />}
                                    </button>
                                    <span className="text-xs font-semibold text-[#1B4332] truncate">
                                      {formatProductTitle(product.title)}
                                    </span>
                                    <span className="text-xs font-bold text-[#9C6644] tabular-nums shrink-0">
                                      {formatVND(variant.price)}
                                    </span>
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() => onRequestAddToCart(product, 1, variant.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF7F2] hover:bg-[#1B4332] text-[#1B4332] hover:text-white border border-[#D8D0BE] text-[11px] font-semibold transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Thêm bước này</span>
                                  </button>
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ol>

                      {resolvedShelfProducts.length > 0 && (
                        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E5DEC9]">
                          <div className="text-xs text-[#4F4A41]">
                            Nguyên liệu đã tích chọn ({selectedRecipeProducts.length} món):{' '}
                            <strong className="text-[#1B4332] text-sm tabular-nums">
                              {formatVND(selectedRecipeTotal)}
                            </strong>
                            {selectedRecipeProducts.length >= 2 && (
                              <span className="ml-1.5 text-[11px] font-semibold text-[#D97706]">
                                (Giảm thêm 8% với mã COMBO8)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={selectedRecipeProducts.length === 0}
                            onClick={handleAddSelectedRecipeItems}
                            className="px-4 py-2 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>
                              Thêm {selectedRecipeProducts.length} nguyên liệu đã chọn vào giỏ
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {/* Calm Medical Transparency Note */}
                <div className="bg-[#FEF9EC] border border-[#F0D99E] px-4 py-3 text-xs text-[#6B4E16] leading-relaxed">
                  <strong>Lưu ý y khoa minh bạch:</strong> Kiến thức dinh dưỡng thực dưỡng hiện đại
                  nhằm hỗ trợ nâng cao sức khỏe tự thân và tối ưu bữa ăn hằng ngày, không thay thế
                  chẩn đoán hoặc phác đồ điều trị của bác sĩ chuyên khoa. Quý khách có bệnh nền mạn
                  tính (suy thận độ 3–4, tiểu đường đang tiêm Insulin) nên theo dõi chỉ số định kỳ
                  cùng bác sĩ.
                </div>
              </div>
            </article>
          </div>

          {/* 4. RIGHT 4-COL STICKY SEGMENTED DOCK (Combo & 12 Video Playlist Always Above the Fold!) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E5DEC9] overflow-hidden shadow-xs">
              {/* Segmented Tab Header Synchronized with Ngũ Hành Primary */}
              <div className="bg-[var(--color-primary)] text-white p-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRightDockTab('products')}
                  className={`py-2 px-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    rightDockTab === 'products'
                      ? 'bg-[#FAF7F2] text-[var(--color-primary)]'
                      : 'bg-white/10 text-white/90 hover:bg-white/20'
                  }`}
                >
                  <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Sản phẩm ({resolvedShelfProducts.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightDockTab('playlist')}
                  className={`py-2 px-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    rightDockTab === 'playlist'
                      ? 'bg-[#FAF7F2] text-[var(--color-primary)]'
                      : 'bg-white/10 text-white/90 hover:bg-white/20'
                  }`}
                >
                  <ListVideo className="w-3.5 h-3.5 shrink-0" />
                  <span>12 Video ({filteredVideos.length})</span>
                </button>
              </div>

              {/* TAB A: Contextual Product Shelf + Dynamic Freeship Progress + Combo COMBO8 */}
              {rightDockTab === 'products' ? (
                <div>
                  <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#EFEADF]">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#9C6644]">
                      Sản phẩm xuất hiện trong video này
                    </p>
                    <h3 className="font-serif-display text-[15px] font-bold text-[var(--color-primary)] mt-0.5 leading-snug">
                      {activeVideo.comboTitle}
                    </h3>
                  </div>

                  <div className="divide-y divide-[#EFEADF] max-h-[340px] overflow-y-auto">
                    {resolvedShelfProducts.map(({ product, role }) => {
                      const variant = product.variants[0];
                      const isHighlighted = highlightedHandle === product.handle;

                      return (
                        <div
                          key={product.handle}
                          className={`p-3 transition-all ${
                            isHighlighted
                              ? 'bg-[#FEF8EB] ring-2 ring-inset ring-[#D97706]'
                              : 'bg-white hover:bg-[#FAF7F2]/60'
                          }`}
                        >
                          {isHighlighted && activeChapterTime && (
                            <p className="text-[10.5px] font-bold text-[#B45309] flex items-center gap-1 mb-1">
                              <Sparkles className="w-3 h-3" />
                              <span>Đang nhắc tại mốc {activeChapterTime}</span>
                            </p>
                          )}
                          <div className="flex items-start gap-2.5">
                            <a
                              href={`/products/${product.handle}`}
                              onClick={(e) => {
                                e.preventDefault();
                                trackProductInteraction(product.handle, 4, product.title);
                                onNavigate(`/products/${product.handle}`);
                              }}
                              className="w-12 h-12 shrink-0 border border-[#EAE3D2] overflow-hidden block"
                            >
                              <img
                                src={resolveProductImageSrc(product.images[0])}
                                alt={formatProductTitle(product.title)}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </a>
                            <div className="flex-1 min-w-0">
                              <a
                                href={`/products/${product.handle}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  trackProductInteraction(product.handle, 4, product.title);
                                  onNavigate(`/products/${product.handle}`);
                                }}
                                className="text-xs font-bold text-[#1B4332] hover:text-[#D97706] leading-snug line-clamp-2 transition-colors"
                              >
                                {formatProductTitle(product.title)}
                              </a>
                              <p className="text-[11px] text-[#5B554B] mt-0.5 line-clamp-2 leading-relaxed">
                                {role}
                              </p>

                              <div className="mt-1.5 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#9C6644] tabular-nums">
                                  {variant ? formatVND(variant.price) : ''}
                                </span>
                                {variant && (
                                  <button
                                    type="button"
                                    onClick={() => onRequestAddToCart(product, 1, variant.id)}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                  >
                                    <ShoppingCart className="w-3 h-3" />
                                    <span>Thêm</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 6. Dynamic Freeship Progress Bar + 1-Tap Upsell + Combo COMBO8 CTA */}
                  {resolvedShelfProducts.length > 0 && (
                    <div className="p-3.5 bg-[#FAF7F2] border-t border-[#E5DEC9] space-y-3">
                      {/* Dynamic Freeship Progress Bar */}
                      {freeshipThreshold !== null && freeshipThreshold > 0 && (
                        <div className="bg-white border border-[#E6DEC9] p-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[#1B4332] inline-flex items-center gap-1">
                              <Truck className="w-3.5 h-3.5 text-[#2D6A4F]" />
                              {freeshipRemaining === 0
                                ? `Đã mở khóa Freeship ${formatVND(freeshipThreshold)}!`
                                : `Tiến trình Freeship (${freeshipProgressPct}%)`}
                            </span>
                            {freeshipRemaining > 0 && (
                              <span className="font-bold text-[#D97706] tabular-nums">
                                Thiếu {formatVND(freeshipRemaining)}
                              </span>
                            )}
                          </div>
                        <div className="w-full h-1.5 bg-[#ECE5D5] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              freeshipRemaining === 0 ? 'bg-[#1B4332]' : 'bg-[#D97706]'
                            }`}
                            style={{ width: `${freeshipProgressPct}%` }}
                          />
                        </div>

                        {freeshipRemaining > 0 && upsellProduct && upsellProduct.variants[0] && (
                          <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#524C42] leading-snug line-clamp-2 flex-1">
                              Thêm{' '}
                              <strong className="text-[#1B4332]">
                                {formatProductTitle(upsellProduct.title)}
                              </strong>{' '}
                              ({formatVND(upsellProduct.variants[0].price)}) để nhận Freeship
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onRequestAddToCart(upsellProduct, 1, upsellProduct.variants[0].id)
                              }
                              className="shrink-0 px-2 py-1 bg-[#EBF4EE] hover:bg-[#1B4332] text-[#1B4332] hover:text-white border border-[#C6DFCF] text-[10.5px] font-bold transition-colors cursor-pointer"
                            >
                              + Thêm
                            </button>
                          </div>
                        )}
                        </div>
                      )}

                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#2C2A26]">
                          Trọn bộ {resolvedShelfProducts.length} món (-8%):
                        </span>
                        <div className="text-right">
                          <span className="text-[11px] text-[#8A8275] line-through mr-1.5 tabular-nums">
                            {formatVND(comboTotal)}
                          </span>
                          <span className="text-sm font-bold text-[#1B4332] tabular-nums">
                            {formatVND(comboDiscountedTotal)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddCombo}
                        className="w-full py-2.5 px-3 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Thêm Trọn Bộ Combo (Mã COMBO8)</span>
                      </button>

                      <a
                        href={`https://zalo.me/0767518592?text=${zaloMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-3 bg-white hover:bg-[#F3EFE6] border border-[#D8D0BE] text-[var(--color-primary)] text-[11.5px] font-semibold transition-colors flex items-center justify-center gap-1.5"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-[#9C6644]" />
                        <span>Tư vấn theo thể trạng (Ms. Trân / Ms. Dung)</span>
                      </a>
                    </div>
                  )}

                  {/* Quick Next-Video Strip right at eye level */}
                  <div className="px-3.5 py-2.5 bg-white border-t border-[#EFEADF] flex items-center justify-between gap-2 text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => handleSelectVideo(nextVideoSuggestion)}
                      className="text-left min-w-0 flex-1 group cursor-pointer"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9C6644] block">
                        Video kế tiếp
                      </span>
                      <span className="font-bold text-[#1B4332] group-hover:text-[#D97706] truncate block">
                        {nextVideoSuggestion.shortTitle}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightDockTab('playlist')}
                      className="shrink-0 text-[11px] font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      Xem cả 12 →
                    </button>
                  </div>
                </div>
              ) : (
                /* TAB B: Full 12-Video Playlist right next to the Player + Pinned Combo Footer */
                <div>
                  <div className="px-3.5 py-2.5 bg-[#FAF7F2] border-b border-[#EFEADF] flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#4F4A41]">
                      Chọn bài giảng để phát ngay ({filteredVideos.length})
                    </span>
                    <a
                      href="/cam-nang-suc-khoe"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/cam-nang-suc-khoe');
                      }}
                      className="text-[11px] font-semibold text-[#9C6644] hover:text-[var(--color-primary)] inline-flex items-center gap-0.5"
                    >
                      <span>Cẩm Nang</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="max-h-[440px] overflow-y-auto divide-y divide-[#F2ECE0]">
                    {filteredVideos.length === 0 ? (
                      <div className="p-5 text-center text-xs text-[#6B655B] space-y-2">
                        <p>Không có video khớp với từ khóa hiện tại.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTopic('all');
                            setSearchQuery('');
                          }}
                          className="text-[var(--color-primary)] font-semibold underline cursor-pointer"
                        >
                          Xem lại tất cả 12 video
                        </button>
                      </div>
                    ) : (
                      filteredVideos.map((vid) => {
                        const isActive = vid.videoId === activeVideo.videoId;
                        return (
                          <button
                            key={vid.videoId}
                            type="button"
                            onClick={() => handleSelectVideo(vid)}
                            className={`w-full text-left p-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                              isActive ? 'bg-[#EBF4EE]' : 'hover:bg-[#FAF7F2]'
                            }`}
                          >
                            <div className="relative w-20 aspect-video shrink-0 bg-[#1B4332] overflow-hidden">
                              <img
                                src={getVideoThumbnailUrl(vid.videoId)}
                                alt={vid.shortTitle}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-0.5 right-0.5 px-1 bg-black/75 text-white text-[9.5px] font-semibold tabular-nums">
                                {vid.duration}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-xs font-bold leading-snug line-clamp-2 ${
                                  isActive ? 'text-[#1B4332]' : 'text-[#2C2A26]'
                                }`}
                              >
                                {vid.shortTitle}
                              </p>
                              <p className="text-[10.5px] text-[#7A7468] mt-1 truncate">
                                {isActive ? 'Đang mở · ' : ''}
                                {vid.topic}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Pinned Mini Combo Bar while browsing playlist */}
                  {resolvedShelfProducts.length > 0 && (
                    <div className="p-3 bg-[#FAF7F2] border-t border-[#E5DEC9] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-[#9C6644]">
                          Combo video đang xem (-8%)
                        </p>
                        <p className="text-xs font-bold text-[#1B4332] tabular-nums">
                          {formatVND(comboDiscountedTotal)} · Mã COMBO8
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddCombo}
                        className="shrink-0 px-3 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold cursor-pointer"
                      >
                        + Thêm Combo
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
