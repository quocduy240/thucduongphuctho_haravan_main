import React, { useEffect, useState } from 'react';
import { BookOpen, ArrowRight, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { HEALTH_ARTICLE_META, resolveArticleImageSrc } from '../data/healthArticlesMeta';
import { PhucThoApi } from '../services/api';

interface RelatedArticlesForProductProps {
  productHandle: string;
  onNavigate: (path: string) => void;
}

export const RelatedArticlesForProduct: React.FC<RelatedArticlesForProductProps> = ({
  productHandle,
  onNavigate,
}) => {
  const [articles, setArticles] = useState<
    Array<{
      id: number;
      slug: string;
      title: string;
      meta_description: string;
      cluster_name: string;
      cover_image_url: string;
      cover_image_alt: string;
      reading_minutes: number;
      custom_badge?: string | null;
    }>
  >([]);
  const [isOpen, setIsOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );

  useEffect(() => {
    let active = true;
    PhucThoApi.getRelatedArticlesByProduct(productHandle).then((rows) => {
      if (active) setArticles(rows);
    });
    return () => {
      active = false;
    };
  }, [productHandle]);

  if (articles.length === 0) return null;

  return (
    <section
      aria-label="Kiến thức khoa học và Cách dùng hiệu quả"
      className="bg-[#F9F6F0] border border-[#C89B3C]/55 p-5 sm:p-7 space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="tap-44 flex-1 text-left flex items-start justify-between gap-3 cursor-pointer"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7221] inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span>Cẩm Nang Sức Khỏe · Chuẩn Khoa Học</span>
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2D5A27]">
              Kiến Thức Khoa Học &amp; Cách Dùng Hiệu Quả
            </h2>
            {!isOpen && (
              <p className="text-xs sm:text-sm text-[#4B5563] line-clamp-1">
                {articles.length} bài viết chuyên môn: {articles[0]?.title}
              </p>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2D5A27] shrink-0 pt-1">
            <span className="hidden sm:inline">{isOpen ? 'Thu gọn' : 'Xem'}</span>
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>
      </div>

      {isOpen && (
        <div className="space-y-4 border-t border-[#C89B3C]/30 pt-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('/cam-nang-suc-khoe')}
              className="text-xs font-bold text-[#2D5A27] hover:text-[#9A7221] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Xem tất cả {HEALTH_ARTICLE_META.length} bài chuyên môn</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {articles.map((art) => (
              <article
                key={art.id}
                className="bg-white border border-[#E5DEC9] hover:border-[#2D5A27] transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <a
                    href={`/cam-nang-suc-khoe/${art.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cam-nang-suc-khoe/${art.slug}`);
                    }}
                    className="block aspect-[16/9] bg-[#FAF9F6] overflow-hidden"
                  >
                    <img
                      src={resolveArticleImageSrc(art.cover_image_url)}
                      alt={art.cover_image_alt}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied) return;
                        img.dataset.fallbackApplied = '1';
                        const localMatch = HEALTH_ARTICLE_META.find((a) => a.id === art.id);
                        img.src = localMatch?.fallback_cover_url || '/blog-assets/bai-01-cover.jpg';
                      }}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </a>
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C646D]">
                      <span className="font-bold text-[#2D5A27]">{art.cluster_name}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {art.reading_minutes} phút
                      </span>
                    </div>
                    <h3 className="font-editorial text-sm sm:text-[15px] font-bold text-[#1F2937] hover:text-[#2D5A27] leading-snug line-clamp-2">
                      <a
                        href={`/cam-nang-suc-khoe/${art.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/cam-nang-suc-khoe/${art.slug}`);
                        }}
                      >
                        {art.title}
                      </a>
                    </h3>
                    <p className="text-xs text-[#4B5563] leading-relaxed line-clamp-2">
                      {art.meta_description}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <a
                    href={`/cam-nang-suc-khoe/${art.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cam-nang-suc-khoe/${art.slug}`);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D5A27] hover:text-[#9A7221]"
                  >
                    <span>Đọc bài hướng dẫn</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
