import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles, ArrowRight } from 'lucide-react';
import type { Product, StoreSettings } from '../types/commerce';
import type { QuickQaItem } from '../types/quickQa';
import { QUICK_QA_CORE_SEED } from '../data/quickQaCoreSeed';
import { PhucThoApi } from '../services/api';
import { QuickQaExperience } from '../components/QuickQaExperience';
import { normalizeVietnameseText } from '../utils/quickQaEngine';

interface QuickQaPageProps {
  allProducts: Product[];
  settings: StoreSettings;
  onNavigate: (path: string) => void;
  onQuickAddProduct: (product: Product) => void;
}

export const QuickQaPage: React.FC<QuickQaPageProps> = ({
  allProducts,
  settings,
  onNavigate,
  onQuickAddProduct,
}) => {
  const [items, setItems] = useState<QuickQaItem[]>(QUICK_QA_CORE_SEED);
  const [activeTopic, setActiveTopic] = useState<string>('all');
  const [directoryFilter, setDirectoryFilter] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q')?.trim() || '';
  });

  useEffect(() => {
    let alive = true;
    PhucThoApi.getQuickQaKnowledgeCached()
      .then((res) => {
        if (alive && Array.isArray(res.items) && res.items.length > 0) {
          setItems(res.items);
        }
      })
      .catch(() => {
        // fallback already loaded
      });
    return () => {
      alive = false;
    };
  }, []);

  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      if (!item.is_active) continue;
      counts.set(item.topic, (counts.get(item.topic) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
  }, [items]);

  const filteredDirectory = useMemo(() => {
    const normFilter = normalizeVietnameseText(directoryFilter);
    return items.filter((item) => {
      if (!item.is_active) return false;
      if (activeTopic !== 'all' && item.topic !== activeTopic) return false;
      if (!normFilter) return true;
      const hay = normalizeVietnameseText(
        `${item.question} ${item.short_answer} ${item.topic} ${(item.aliases || []).join(' ')}`,
      );
      return hay.includes(normFilter);
    });
  }, [items, activeTopic, directoryFilter]);

  return (
    <div className="bg-[#FAF8F4] min-h-[78vh] pb-24">
      {/* Editorial Masthead */}
      <section className="bg-white border-b border-[#E7E2D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#78716C] mb-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-[#2D4A3E] transition-colors cursor-pointer"
            >
              Trang chủ
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#1C1917] font-medium">Hỏi Nhanh Thực Dưỡng</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2D4A3E] mb-1.5 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Kho Giải Đáp Thực Dưỡng Hiện Đại &amp; Bệnh Mạn Tính</span>
              </p>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight leading-tight">
                Hỏi Nhanh Thực Dưỡng Phúc Thọ
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[#57534E] leading-relaxed">
                Đặt câu hỏi bằng ngôn ngữ tự nhiên (gõ không dấu hoặc sai chính tả nhẹ vẫn nhận diện chuẩn) để nhận ngay hướng dẫn Thực Dưỡng Hiện Đại kèm thực phẩm, bài viết và sách PDF miễn phí phù hợp.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/thu-vien-sach-thuc-duong')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D8D2C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#1C1917] hover:text-[#2D4A3E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Thư Viện Sách PDF
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/cam-nang-suc-khoe')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D4A3E] hover:bg-[#1E352B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Cẩm Nang Sức Khỏe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Interactive Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Live Conversational Chatbot Experience */}
          <div className="lg:col-span-7">
            <QuickQaExperience
              mode="page"
              allProducts={allProducts}
              settings={settings}
              initialQuestion={selectedQuestion}
              onNavigate={onNavigate}
              onQuickAddProduct={onQuickAddProduct}
            />
          </div>

          {/* Right 5 Columns: Browseable Collected Q&A Directory by Chronic Condition */}
          <aside className="lg:col-span-5 bg-white border border-[#E7E2D9] flex flex-col max-h-[82vh]">
            <div className="p-4 border-b border-[#E7E2D9] bg-[#FAF8F4] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-display text-base font-semibold text-[#1C1917]">
                  Danh mục câu hỏi sưu tầm
                </h2>
                <span className="text-xs font-medium text-[#78716C] tabular-nums">
                  {filteredDirectory.length} câu hỏi
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={directoryFilter}
                  onChange={(e) => setDirectoryFilter(e.target.value)}
                  placeholder="Lọc nhanh theo bệnh hoặc từ khóa..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#D8D2C8] focus:outline-none focus:border-[#2D4A3E]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTopic('all')}
                  className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                    activeTopic === 'all'
                      ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                      : 'bg-white text-[#57534E] border-[#E5DFD5] hover:border-[#2D4A3E]'
                  }`}
                >
                  Tất cả ({items.length})
                </button>
                {topics.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setActiveTopic(t.name)}
                    className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                      activeTopic === t.name
                        ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                        : 'bg-white text-[#57534E] border-[#E5DFD5] hover:border-[#2D4A3E]'
                    }`}
                  >
                    {t.name} ({t.count})
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-[#F0ECE4]">
              {filteredDirectory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedQuestion(item.question)}
                  className="w-full text-left p-4 hover:bg-[#FAF8F4] transition-colors cursor-pointer group space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#2D4A3E]">
                      {item.topic}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#78716C] group-hover:text-[#2D4A3E] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="text-xs sm:text-[13px] font-semibold text-[#1C1917] group-hover:text-[#2D4A3E] leading-snug">
                    {item.question}
                  </p>
                  <p className="text-xs text-[#6B645C] line-clamp-2 leading-relaxed">
                    {item.short_answer}
                  </p>
                </button>
              ))}

              {filteredDirectory.length === 0 && (
                <div className="p-8 text-center text-xs text-[#78716C]">
                  Chưa thấy câu hỏi khớp trong danh mục — bạn hãy nhập trực tiếp vào khung bên trái để nhận giải đáp tức thì!
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
