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
  ChevronUp,
  PackageCheck,
  CheckCircle2,
  ListVideo,
} from 'lucide-react';
import type { Product } from '../types/haravan';
import {
  VIDEO_LIBRARY_12,
  VIDEO_TOPIC_CATEGORIES,
  getVideoById,
  getVideoThumbnailUrl,
  type VideoChapter,
  type VideoLibraryRecord,
  type VideoTopicCategory,
} from '../data/videoLibrary12';
import { resolveProductImageSrc } from '../data/catalog';
import { formatProductTitle, formatVND } from '../utils/commerceRules';
import { trackProductInteraction } from '../utils/reviewPersonalization';

interface VideoLibraryPageProps {
  initialVideoId?: string;
  initialStartSeconds?: number;
  allProducts: Product[];
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
  onBatchAddToCart: (items: { product: Product; quantity: number }[], isCombo?: boolean) => void;
}

type MonographTab = 'all' | 'thucDuong' | 'dongY' | 'tayY' | 'thucNghiem';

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
  onNavigate,
  onRequestAddToCart,
  onBatchAddToCart,
}) => {
  const initialVideo = (initialVideoId && getVideoById(initialVideoId)) || VIDEO_LIBRARY_12[0];

  const [activeTopic, setActiveTopic] = useState<'all' | VideoTopicCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideoId, setActiveVideoId] = useState<string>(initialVideo.videoId);
  const [activeStartSeconds, setActiveStartSeconds] = useState<number>(initialStartSeconds || 0);
  const [isPlayerLoaded, setIsPlayerLoaded] = useState<boolean>(Boolean(initialVideoId && initialStartSeconds > 0));
  const [playerNonce, setPlayerNonce] = useState<number>(0);
  const [highlightedHandle, setHighlightedHandle] = useState<string | null>(null);
  const [activeChapterTime, setActiveChapterTime] = useState<string | null>(null);
  const [monographTab, setMonographTab] = useState<MonographTab>('all');

  // Floating PiP Dock Observer
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isStageOutOfView, setIsStageOutOfView] = useState(false);
  const [pipDismissed, setPipDismissed] = useState(false);

  // Sync deep-link query params if user clicks another video link while already on page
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

  // Record product affinity softly when watching a video so homepage reviews adapt too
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

  const handleSelectVideo = (video: VideoLibraryRecord) => {
    setActiveVideoId(video.videoId);
    setActiveStartSeconds(0);
    setActiveChapterTime(null);
    setHighlightedHandle(null);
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

  const zaloMessage = encodeURIComponent(
    `Chào Thực Dưỡng Phúc Thọ, tôi vừa xem video "${activeVideo.shortTitle}" trên website và muốn tư vấn "${activeVideo.comboTitle}".`
  );

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-16">
      {/* Biophilic Editorial Header */}
      <section className="bg-[#1B4332] text-[#FAF7F2] border-b border-[#2D6A4F]/40">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-3xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F6DCA8]">
                Thư Viện Học Liệu Thực Dưỡng · Duy Võ (@quocduy2401)
              </p>
              <h1 className="font-serif-display text-2xl sm:text-3xl lg:text-[36px] font-bold leading-tight text-white">
                Thư Viện Video Thực Dưỡng Hiện Đại &amp; Chuyên Luận Đông – Tây Y
              </h1>
              <p className="text-sm text-[#D8E7DF] leading-relaxed">
                12 chuyên đề cốt lõi về khẩu phần 5:2:1, gạo lứt ngừa 3 Cao 1 Thấp, phục hồi dạ dày,
                gan thận và tiền tiểu đường — đồng bộ mốc thời gian tua nhanh tới đúng sản phẩm thực
                hành tại Thực Dưỡng Hiện Đại Phúc Thọ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-semibold transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#F6DCA8]" />
                <span>Ms. Dung · 0858.816.070</span>
              </a>
            </div>
          </div>

          {/* 5-Topic Filter Tabs + Search */}
          <div className="mt-6 pt-5 border-t border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setActiveTopic('all')}
                className={`shrink-0 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  activeTopic === 'all'
                    ? 'bg-[#FAF7F2] text-[#1B4332] border-[#FAF7F2]'
                    : 'bg-white/5 text-[#E5F0EA] border-white/20 hover:bg-white/15'
                }`}
              >
                Tất cả ({VIDEO_LIBRARY_12.length})
              </button>
              {VIDEO_TOPIC_CATEGORIES.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setActiveTopic(topic)}
                  className={`shrink-0 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    activeTopic === topic
                      ? 'bg-[#FAF7F2] text-[#1B4332] border-[#FAF7F2]'
                      : 'bg-white/5 text-[#E5F0EA] border-white/20 hover:bg-white/15'
                  }`}
                >
                  {topic} ({topicCounts[topic] || 0})
                </button>
              ))}
            </div>

            <div className="relative lg:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#A7C4B5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm bệnh lý, gạo lứt, dạ dày..."
                aria-label="Tìm kiếm video thực dưỡng"
                className="w-full h-8 pl-8 pr-7 text-xs bg-white/10 border border-white/25 text-white placeholder:text-[#BFD7CB] focus:outline-none focus:border-[#F6DCA8]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#BFD7CB] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Bento Split-Stage (8:4 Asymmetric Grid) */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 8-COL MAIN STAGE: Player + Timestamp Chapters + 4-Layer Expert Monograph */}
          <div className="lg:col-span-8 space-y-6">
            {/* Video Player Stage */}
            <div
              ref={stageRef}
              className="bg-white border border-[#E5DEC9] overflow-hidden shadow-xs"
            >
              <div className="aspect-video w-full bg-[#111915] relative">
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-between p-4 sm:p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 bg-[#1B4332]/90 text-[#F6DCA8] text-[11px] font-semibold">
                          {activeVideo.highlightBadge}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-black/70 text-white text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5 text-[#F6C453]" />
                          <span>{activeVideo.duration}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-center my-auto">
                        <span className="w-16 h-16 rounded-full bg-[#D97706] group-hover:bg-[#B45309] text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-105">
                          <Play className="w-7 h-7 fill-current ml-1" />
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-white/95 font-medium">
                        Bấm để phát video hoặc chọn mốc thời gian bên dưới để tua thẳng đến phần bạn quan tâm
                      </p>
                    </div>
                  </button>
                )}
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
                <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[#1B4332] leading-snug">
                  {activeVideo.title}
                </h2>
                <p className="text-sm text-[#4F4A41] leading-relaxed">{activeVideo.summary}</p>
              </div>

              {/* Interactive Timestamp-to-SKU Chapters */}
              <div className="p-4 sm:p-5 bg-[#FAF7F2]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#1B4332] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>Phân đoạn tua nhanh · Tự động đánh dấu sản phẩm tương ứng</span>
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

                    return (
                      <button
                        key={chapter.time}
                        type="button"
                        onClick={() => handleSelectChapter(chapter)}
                        className={`text-left p-3 border transition-all cursor-pointer flex items-start gap-2.5 ${
                          isSelected
                            ? 'bg-[#1B4332] text-white border-[#1B4332]'
                            : 'bg-white hover:border-[#D97706] text-[#2C2A26] border-[#E4DEC9]'
                        }`}
                      >
                        <span
                          className={`shrink-0 px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                            isSelected
                              ? 'bg-[#D97706] text-white'
                              : 'bg-[#F4EFE6] text-[#9C6644]'
                          }`}
                        >
                          {chapter.time}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs font-semibold leading-snug">{chapter.label}</p>
                          {linkedProd && (
                            <p
                              className={`text-[10.5px] truncate ${
                                isSelected ? 'text-[#F6DCA8]' : 'text-[#2D6A4F]'
                              }`}
                            >
                              Liên kết: {formatProductTitle(linkedProd.title)}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 4-Layer Expert Monograph Architecture */}
            <article className="bg-white border border-[#E5DEC9] overflow-hidden">
              <div className="px-4 sm:px-6 pt-5 pb-4 border-b border-[#EFEADF] bg-[#FAF7F2]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C6644]">
                  Chuyên luận 4 lớp liền dưới video
                </p>
                <h3 className="font-serif-display text-lg sm:text-xl font-bold text-[#1B4332] mt-1">
                  Phân Tích Đông – Tây Y &amp; Phác Đồ Thực Hành Tại Nhà
                </h3>

                {/* 5 Filter Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto mt-3.5 pb-1">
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
                      className={`shrink-0 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                        monographTab === tab.id
                          ? 'bg-[#1B4332] text-white border-[#1B4332]'
                          : 'bg-white text-[#4A463F] border-[#E0D8C5] hover:border-[#1B4332]/50'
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

                    <div className="bg-[#FAF7F2] border border-[#E5DEC9] p-4 space-y-2.5 mt-3">
                      <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#9C6644]">
                        3 Bước Áp Dụng Đúng Định Lượng Tại Nhà
                      </p>
                      <ol className="space-y-2 text-sm text-[#2C2A26]">
                        {activeVideo.monograph.protocolSteps.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="w-5 h-5 shrink-0 bg-[#1B4332] text-white text-[11px] font-bold flex items-center justify-center mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ol>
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

          {/* RIGHT 4-COL STICKY CONTEXTUAL SHELF: Matched SKUs + Combo + Playlist */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            {/* Contextual Product Shelf */}
            <div className="bg-white border border-[#E5DEC9] overflow-hidden">
              <div className="px-4 py-3.5 bg-[#1B4332] text-white">
                <p className="text-[10.5px] uppercase tracking-[0.12em] text-[#F6DCA8] font-semibold flex items-center gap-1.5">
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Sản phẩm xuất hiện trong video này</span>
                </p>
                <h3 className="font-serif-display text-base font-bold mt-0.5 leading-snug">
                  {activeVideo.comboTitle}
                </h3>
              </div>

              <div className="divide-y divide-[#EFEADF]">
                {resolvedShelfProducts.map(({ product, role }) => {
                  const variant = product.variants[0];
                  const isHighlighted = highlightedHandle === product.handle;

                  return (
                    <div
                      key={product.handle}
                      className={`p-3.5 transition-all ${
                        isHighlighted
                          ? 'bg-[#FEF8EB] ring-2 ring-inset ring-[#D97706]'
                          : 'bg-white hover:bg-[#FAF7F2]/60'
                      }`}
                    >
                      {isHighlighted && activeChapterTime && (
                        <p className="text-[10.5px] font-bold text-[#B45309] flex items-center gap-1 mb-1.5">
                          <Sparkles className="w-3 h-3" />
                          <span>Đang nhắc đến tại mốc {activeChapterTime}</span>
                        </p>
                      )}
                      <div className="flex items-start gap-3">
                        <a
                          href={`/products/${product.handle}`}
                          onClick={(e) => {
                            e.preventDefault();
                            trackProductInteraction(product.handle, 4, product.title);
                            onNavigate(`/products/${product.handle}`);
                          }}
                          className="w-14 h-14 shrink-0 border border-[#EAE3D2] overflow-hidden block"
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
                          <p className="text-[11px] text-[#5B554B] mt-1 leading-relaxed">{role}</p>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#9C6644] tabular-nums">
                              {variant ? formatVND(variant.price) : ''}
                            </span>
                            {variant && (
                              <button
                                type="button"
                                onClick={() => onRequestAddToCart(product, 1, variant.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-[11px] font-semibold transition-colors cursor-pointer"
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

              {/* 1-Tap Combo Checkout + Zalo Consultation */}
              {resolvedShelfProducts.length > 0 && (
                <div className="p-4 bg-[#FAF7F2] border-t border-[#E5DEC9] space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#2C2A26]">
                      Trọn bộ {resolvedShelfProducts.length} món (giảm 8%):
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
                    className="w-full py-2.5 px-4 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Thêm Trọn Bộ Combo Video Này (Mã COMBO8)</span>
                  </button>

                  <a
                    href={`https://zalo.me/0767518592?text=${zaloMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-3 bg-white hover:bg-[#F3EFE6] border border-[#D8D0BE] text-[#1B4332] text-[11.5px] font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#9C6644]" />
                    <span>Nhờ Ms. Trân / Ms. Dung tư vấn theo thể trạng</span>
                  </a>
                </div>
              )}
            </div>

            {/* Topic Playlist Selector */}
            <div className="bg-white border border-[#E5DEC9] overflow-hidden">
              <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E5DEC9] flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1B4332] flex items-center gap-1.5">
                  <ListVideo className="w-4 h-4 text-[#9C6644]" />
                  <span>Danh Sách Video ({filteredVideos.length})</span>
                </p>
                <a
                  href="/cam-nang-suc-khoe"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/cam-nang-suc-khoe');
                  }}
                  className="text-[11px] font-semibold text-[#9C6644] hover:text-[#1B4332] inline-flex items-center gap-0.5"
                >
                  <span>Đọc Cẩm Nang</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>

              <div className="max-h-[420px] overflow-y-auto divide-y divide-[#F2ECE0]">
                {filteredVideos.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[#6B655B] space-y-2">
                    <p>Không có video khớp với từ khóa hiện tại.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTopic('all');
                        setSearchQuery('');
                      }}
                      className="text-[#1B4332] font-semibold underline cursor-pointer"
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
            </div>
          </aside>
        </div>
      </div>

      {/* Smart Floating PiP Quick-Action Dock (Appears when scrolling deep into Expert Monograph) */}
      {isStageOutOfView && !pipDismissed && (
        <div
          role="region"
          aria-label="Thanh phát nhanh video và thêm combo"
          className="fixed bottom-16 lg:bottom-5 left-4 z-40 max-w-sm w-[calc(100vw-2rem)] bg-[#1B4332] text-white border border-[#2D6A4F] shadow-2xl p-3 flex items-center gap-3"
        >
          <button
            type="button"
            onClick={() => stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="relative w-20 aspect-video shrink-0 overflow-hidden bg-black cursor-pointer group"
            title="Cuộn lên khung video"
          >
            <img
              src={getVideoThumbnailUrl(activeVideo.videoId)}
              alt={activeVideo.shortTitle}
              className="w-full h-full object-cover opacity-90 group-hover:opacity-100"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/30">
              <ChevronUp className="w-5 h-5 text-white" />
            </span>
          </button>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold leading-snug line-clamp-1">{activeVideo.shortTitle}</p>
              <button
                type="button"
                onClick={() => setPipDismissed(true)}
                aria-label="Ẩn thanh nổi video"
                className="text-white/70 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddCombo}
                className="px-2.5 py-1 bg-[#D97706] hover:bg-[#B45309] text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                + Thêm Combo ({formatVND(comboDiscountedTotal)})
              </button>
              <button
                type="button"
                onClick={() =>
                  stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="text-[11px] text-[#F6DCA8] hover:underline cursor-pointer"
              >
                Xem video
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
