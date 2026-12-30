import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  BookOpen,
  Clock,
  PackageSearch,
  Truck,
  ArrowRight,
  ShoppingCart,
  RotateCcw,
  CalendarClock,
  Copy,
  Check,
} from 'lucide-react';
import type { Article, Product, StaticPage, StoreSettings } from '../types/commerce';
import { resolveBlogCoverImage } from '../data/upgradeContent';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { ARTICLE_SHOPPABLE_HANDLES, enrichProductV2 } from '../data/v2Catalog';
import { formatProductTitle, formatVND } from '../utils/commerceRules';
import { PhucThoApi } from '../services/api';
import { formatShippingAddress } from '../utils/address/shippingAddress';
import { SocialShareBar, SocialShareTrigger } from '../components/SocialShareKit';

interface BlogPageProps {
  articles: Article[];
  allProducts: Product[];
  selectedArticleHandle?: string;
  onNavigate: (path: string) => void;
  onRequestAddToCart: (product: Product, quantity: number, variantId?: number) => void;
}

export const BlogPage: React.FC<BlogPageProps> = ({
  articles,
  allProducts,
  selectedArticleHandle,
  onNavigate,
  onRequestAddToCart,
}) => {
  const activeArticleIdx = selectedArticleHandle
    ? articles.findIndex((a) => a.handle === selectedArticleHandle)
    : -1;
  const activeArticle = activeArticleIdx >= 0 ? articles[activeArticleIdx] : null;

  const productByHandle = useMemo(
    () => new Map(allProducts.map((p) => [p.handle, p])),
    [allProducts]
  );

  const resolveArticleProducts = (handle: string): Product[] => {
    const mappedHandles = ARTICLE_SHOPPABLE_HANDLES[handle] || [];
    const matched = mappedHandles
      .map((h) => productByHandle.get(h))
      .filter((p): p is Product => Boolean(p));
    if (matched.length >= 2) return matched.slice(0, 3);
    return allProducts.filter((p) => p.is_best_seller === 1).slice(0, 3);
  };

  const shoppableProducts = useMemo(
    () => (activeArticle ? resolveArticleProducts(activeArticle.handle) : []),
    [activeArticle, productByHandle, allProducts]
  );

  return (
    <div className="w-full bg-[var(--bg-page)] pb-14 pt-themed">
      <div className="w-full bg-[var(--bg-surface)] py-3 border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2 flex-wrap">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <a
            href="/blogs/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/blogs/cam-nang-suc-khoe');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Cẩm Nang Thực Dưỡng
          </a>
          {activeArticle && (
            <>
              <span className="text-[#A8A196]">/</span>
              <span className="text-[var(--color-primary)] font-semibold line-clamp-1">
                {activeArticle.title}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-10">
        {activeArticle ? (
          <article className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C646D]">
                <div className="flex items-center gap-2">
                  <span>{activeArticle.author || 'Thực Dưỡng Phúc Thọ'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeArticle.read_time || '4 phút đọc'}</span>
                </div>
                <SocialShareTrigger
                  payload={{
                    type: 'article',
                    title: activeArticle.title,
                    canonicalPath: `/blogs/cam-nang-suc-khoe/${activeArticle.handle}`,
                    author: activeArticle.author || 'Thực Dưỡng Phúc Thọ',
                    category: 'Cẩm Nang Thực Dưỡng',
                    summary: activeArticle.excerpt || activeArticle.title,
                    imageUrl: resolveBlogCoverImage(activeArticle.handle, activeArticleIdx),
                  }}
                  variant="button"
                  label="Chia sẻ 1 chạm"
                />
              </div>
              <h1 className="font-serif-display text-2xl md:text-3xl font-bold text-[var(--color-primary)] leading-snug">
                {activeArticle.title}
              </h1>
            </div>

            <img
              src={resolveBlogCoverImage(activeArticle.handle, activeArticleIdx)}
              alt={activeArticle.title}
              className="w-full aspect-[16/9] object-cover border border-[var(--border-subtle)]"
            />

            <div
              className="text-[16px] text-[#22252A] leading-relaxed space-y-4 [&_h4]:font-serif-display [&_h4]:text-lg [&_h4]:font-bold [&_h4]:text-[var(--color-primary)] [&_h4]:pt-2"
              dangerouslySetInnerHTML={{ __html: activeArticle.body_html }}
            />

            {/* Shoppable Blog Product Cards — Direct + Thêm vào giỏ */}
            {shoppableProducts.length > 0 && (
              <section className="mt-8 p-5 md:p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-primary)]">
                      Nguyên liệu chuẩn trong bài viết
                    </p>
                    <h2 className="font-serif-display text-lg md:text-xl font-bold text-[#1A2420]">
                      Sản phẩm thực dưỡng gợi ý — Thêm nhanh vào giỏ
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/collections/all')}
                    className="text-xs font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    Xem toàn bộ danh mục →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {shoppableProducts.map((prod) => {
                    const variant = prod.variants[0];
                    const enriched = enrichProductV2(prod);
                    const imgSrc = resolveProductImageSrc(prod.images[0]);
                    const cleanTitle = formatProductTitle(prod.title);
                    return (
                      <div
                        key={prod.id}
                        className="bg-white border border-[var(--border-subtle)] p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2.5">
                          <a
                            href={`/products/${prod.handle}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/products/${prod.handle}`);
                            }}
                            className="block aspect-square bg-[#FAFBF9] border border-[#EDF2EE] p-2 overflow-hidden"
                          >
                            <img
                              src={imgSrc}
                              alt={cleanTitle}
                              loading="lazy"
                              className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                            />
                          </a>
                          <div className="space-y-1">
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[var(--bg-surface)] text-[var(--color-primary)] border border-[var(--border-subtle)]">
                              {enriched.v2.yin_yang_nature} · {enriched.v2.prep_minutes} phút
                            </span>
                            <a
                              href={`/products/${prod.handle}`}
                              onClick={(e) => {
                                e.preventDefault();
                                onNavigate(`/products/${prod.handle}`);
                              }}
                              className="block text-sm font-bold text-[#1A2420] hover:text-[var(--color-primary)] line-clamp-2 leading-snug"
                            >
                              {cleanTitle}
                            </a>
                            <p className="text-sm font-bold text-[var(--color-accent)] tabular-nums">
                              {formatVND(variant?.price || 0)}
                              {variant?.title && (
                                <span className="text-[11px] font-normal text-[#5C646D] ml-1.5">
                                  / {variant.title}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRequestAddToCart(prod, 1, variant?.id)}
                          className="w-full h-10 px-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>+ Thêm vào giỏ</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <SocialShareBar
              payload={{
                type: 'article',
                title: activeArticle.title,
                canonicalPath: `/blogs/cam-nang-suc-khoe/${activeArticle.handle}`,
                author: activeArticle.author || 'Thực Dưỡng Phúc Thọ',
                category: 'Cẩm Nang Thực Dưỡng',
                summary: activeArticle.excerpt || activeArticle.title,
                imageUrl: resolveBlogCoverImage(activeArticle.handle, activeArticleIdx),
              }}
              heading="Chia sẻ bài viết này đến người thân"
            />

            <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/blogs/cam-nang-suc-khoe')}
                className="px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Xem tất cả bài viết Cẩm Nang Thực Dưỡng
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/collections/all?goal=kiem-soat-duong-huyet')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
              >
                <span>Chọn thực phẩm theo Mục tiêu sức khỏe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ) : (
          <>
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
                Kiến thức ăn lành mỗi ngày
              </p>
              <h1 className="font-serif-display text-2xl md:text-3xl font-bold text-[var(--color-primary)]">
                Cẩm Nang Thực Dưỡng Hiện Đại
              </h1>
              <p className="text-sm text-[#5C646D]">
                Thực đơn kiểm soát đường huyết 7 ngày, hướng dẫn nấu gạo lứt mềm dẻo, canh dưỡng sinh
                và nguyên liệu gợi ý có thể thêm vào giỏ ngay trong từng bài viết.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((article, idx) => {
                const embeddedCount = resolveArticleProducts(article.handle).length;
                return (
                  <article
                    key={article.id}
                    className="group border border-[var(--border-subtle)] bg-white flex flex-col justify-between hover:border-[var(--color-primary)]/50 transition-colors overflow-hidden"
                  >
                    <div>
                      <a
                        href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                        }}
                        className="block aspect-[16/9] overflow-hidden bg-[var(--bg-surface)]"
                      >
                        <img
                          src={resolveBlogCoverImage(article.handle, idx)}
                          alt={article.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </a>
                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#5C646D]">
                          <span>
                            {article.author || 'Thực Dưỡng Phúc Thọ'} ·{' '}
                            {article.read_time || '4 phút đọc'}
                          </span>
                          {embeddedCount > 0 && (
                            <span className="text-[11px] font-semibold text-[var(--color-primary)]">
                              {embeddedCount} món gợi ý
                            </span>
                          )}
                        </div>
                        <h2 className="font-serif-display text-base font-bold text-[var(--color-primary)] leading-snug group-hover:text-[var(--color-accent)] transition-colors">
                          <a
                            href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                            }}
                          >
                            {article.title}
                          </a>
                        </h2>
                        <p className="text-xs text-[#5C646D] leading-relaxed line-clamp-3">
                          {article.excerpt}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 flex items-center justify-between gap-2">
                      <a
                        href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)]"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Đọc bài &amp; chọn nguyên liệu</span>
                      </a>
                      <SocialShareTrigger
                        payload={{
                          type: 'article',
                          title: article.title,
                          canonicalPath: `/blogs/cam-nang-suc-khoe/${article.handle}`,
                          author: article.author || 'Thực Dưỡng Phúc Thọ',
                          category: 'Cẩm Nang Thực Dưỡng',
                          summary: article.excerpt || article.title,
                          imageUrl: resolveBlogCoverImage(article.handle, idx),
                        }}
                        variant="subtle"
                        label="Chia sẻ"
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface PolicyAndContactPageProps {
  pageHandle: string;
  pages: StaticPage[];
  settings: StoreSettings;
  onNavigate: (path: string) => void;
}

export const PolicyAndContactPage: React.FC<PolicyAndContactPageProps> = ({
  pageHandle,
  pages,
  settings,
  onNavigate,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const isContactPage = pageHandle === 'lien-he';
  const activePage = pages.find((p) => p.handle === pageHandle) || pages[0];

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await PhucThoApi.submitLead({
      lead_type: 'CONTACT_MESSAGE',
      full_name: name,
      phone,
      email,
      message: msg,
    });
    setSubmitted(true);
    setName('');
    setPhone('');
    setEmail('');
    setMsg('');
  };

  return (
    <div className="w-full bg-[var(--bg-page)] pb-14 pt-themed">
      <div className="w-full bg-[var(--bg-surface)] py-3 border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[var(--color-primary)] font-semibold">
            {isContactPage ? 'Liên Hệ' : activePage?.title}
          </span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-10">
        {isContactPage ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-5">
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)]">
                Liên hệ Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ
              </h1>
              <p className="text-sm text-[#5C646D] leading-relaxed">
                Quý khách cần tư vấn sản phẩm thực dưỡng theo thể trạng, đặt combo liệu trình hoặc
                hỗ trợ đơn hàng vui lòng liên hệ trực tiếp hoặc gửi lời nhắn cho Phúc Thọ:
              </p>
              <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3.5 text-sm">
                <p className="font-bold text-[var(--color-primary)]">{settings.legal_entity}</p>
                <p className="text-xs text-[#5C646D]">{settings.business_license}</p>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[var(--color-primary)] mt-0.5 shrink-0" />
                  <span>Địa chỉ: {settings.address}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[var(--color-primary)] mt-0.5 shrink-0" />
                  <a
                    href={`tel:${settings.primary_phone}`}
                    className="font-bold text-[var(--color-accent)] hover:underline tabular-nums"
                  >
                    Hotline / Zalo: {settings.hotlines}
                  </a>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[var(--color-primary)] mt-0.5 shrink-0" />
                  <span>Email: {settings.email}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[var(--color-primary)] mt-0.5 shrink-0" />
                  <span>Giờ mở cửa: 08:00 – 20:00 (Thứ 2 – Chủ Nhật)</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 border border-[var(--border-subtle)] bg-white p-6 md:p-8">
              <h2 className="font-serif-display text-lg font-bold text-[var(--color-primary)] mb-4">
                Gửi tin nhắn tư vấn miễn phí
              </h2>
              {submitted ? (
                <div className="py-10 text-center space-y-2.5">
                  <CheckCircle2 className="w-10 h-10 text-[var(--color-primary)] mx-auto" />
                  <p className="font-bold text-[var(--color-primary)]">Đã gửi thông tin liên hệ thành công!</p>
                  <p className="text-xs text-[#5C646D]">
                    Thực Dưỡng Phúc Thọ sẽ phản hồi Quý khách trong thời gian sớm nhất.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-3.5">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Họ và tên của bạn *"
                    className="w-full h-10 px-3.5 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Số điện thoại / Zalo liên hệ *"
                    className="w-full h-10 px-3.5 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email của bạn (không bắt buộc)"
                    className="w-full h-10 px-3.5 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <textarea
                    rows={4}
                    required
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    placeholder="Nội dung cần tư vấn (VD: Người mới ăn thực dưỡng, chọn gạo lứt cho người tiểu đường...)"
                    className="w-full p-3.5 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Gửi yêu cầu tư vấn
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <aside className="lg:col-span-3 border border-[var(--border-subtle)] h-fit">
              <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Hỗ trợ &amp; Chính sách
              </div>
              <ul className="divide-y divide-[#EFECE4] text-xs">
                {pages.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/pages/${p.handle}`)}
                      className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                        p.handle === activePage?.handle
                          ? 'font-bold text-[var(--color-primary)] bg-[var(--bg-surface)]'
                          : 'text-[#22252A] hover:text-[var(--color-primary)]'
                      }`}
                    >
                      {p.title}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            <div className="lg:col-span-9 border border-[var(--border-subtle)] p-6 md:p-8 space-y-4">
              <h1 className="font-serif-display text-2xl font-bold text-[var(--color-primary)] border-b border-[#EFECE4] pb-3">
                {activePage?.title}
              </h1>
              <div
                className="text-sm text-[#22252A] leading-relaxed space-y-3 [&_h3]:font-serif-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[var(--color-primary)] [&_h3]:pt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                dangerouslySetInnerHTML={{ __html: activePage?.body_html || '' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// OrderTrackingPage (/tra-cuu-don-hang)
// ============================================================================

interface OrderTrackingPageProps {
  settings: StoreSettings;
  onNavigate: (path: string) => void;
}

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({ settings, onNavigate }) => {
  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [foundOrder, setFoundOrder] = useState<import('../types/commerce').Order | null>(null);
  const [reorderInfo, setReorderInfo] = useState<{
    reorderPath: string;
    reorderCycleDays: number;
    nextReorderDisplay?: string;
    recommendedGoalName?: string;
  } | null>(null);

  const FULFILLMENT_STEPS = [
    { key: 'unfulfilled', label: 'Tiếp nhận' },
    { key: 'packing', label: 'Đóng gói' },
    { key: 'shipping', label: 'Đang giao' },
    { key: 'delivered', label: 'Hoàn tất' },
  ];

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = orderCode.trim().toUpperCase();
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanCode || cleanPhone.length < 9) return;

    setLoading(true);
    setCopiedLink(false);
    setLookupError(null);
    setFoundOrder(null);
    setReorderInfo(null);

    try {
      const res = await PhucThoApi.lookupOrder(cleanCode, cleanPhone);
      setFoundOrder(res.order);
      try {
        const reorderData = await PhucThoApi.getV2OrderReorderLink(res.order.order_code);
        setReorderInfo({
          reorderPath: reorderData.reorder_path,
          reorderCycleDays: reorderData.reorder_cycle_days,
          nextReorderDisplay: reorderData.next_reorder_display,
          recommendedGoalName: reorderData.recommended_goal_name,
        });
      } catch {
        setReorderInfo({
          reorderPath: `/?reorder=${encodeURIComponent(res.order.order_code)}`,
          reorderCycleDays: 21,
        });
      }
    } catch (err) {
      setLookupError(
        err instanceof Error
          ? err.message
          : `Không tìm thấy đơn hàng "${cleanCode}" khớp với số điện thoại ${cleanPhone}. Vui lòng kiểm tra lại hoặc liên hệ Hotline ${settings.hotlines}.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReorderUrl = async (path: string) => {
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const activeStepIdx = foundOrder
    ? Math.max(
        0,
        FULFILLMENT_STEPS.findIndex((s) => s.key === foundOrder.fulfillment_status)
      )
    : 0;

  return (
    <div className="w-full bg-[var(--bg-page)] pb-16 pt-themed">
      <div className="w-full bg-[var(--bg-surface)] py-3 border-b border-[var(--border-subtle)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-xs flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#5C646D] hover:text-[var(--color-primary)]"
          >
            Trang chủ
          </a>
          <span className="text-[#A8A196]">/</span>
          <span className="text-[var(--color-primary)] font-semibold">Kiểm tra đơn hàng</span>
        </div>
      </div>

      <div className="max-w-[740px] mx-auto px-4 md:px-6 pt-12 space-y-6">
        <div className="text-center space-y-2">
          <PackageSearch className="w-10 h-10 text-[var(--color-primary)] mx-auto" />
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)]">
            Kiểm Tra Trạng Thái Đơn Hàng
          </h1>
          <p className="text-sm text-[#5C646D]">
            Nhập mã đơn hàng (ví dụ: <strong>PT20260001</strong>) và số điện thoại đặt hàng để
            theo dõi tiến độ giao nhận trực tuyến từ hệ thống Phúc Thọ.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="track-code" className="block text-xs font-bold text-[var(--color-primary)] mb-1">
                Mã đơn hàng *
              </label>
              <input
                id="track-code"
                type="text"
                required
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="Ví dụ: PT20260001"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[var(--border-subtle)] uppercase focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label htmlFor="track-phone" className="block text-xs font-bold text-[var(--color-primary)] mb-1">
                Số điện thoại nhận hàng *
              </label>
              <input
                id="track-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ví dụ: 0908123456"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            {loading ? 'Đang tra cứu hệ thống...' : 'Tra cứu đơn hàng ngay'}
          </button>
        </form>

        {lookupError && (
          <div className="p-5 bg-[#FFF8F5] border border-[#C85A32] text-xs text-[#991B1B] leading-relaxed">
            {lookupError}
          </div>
        )}

        {foundOrder && (
          <div className="p-6 bg-white border border-[var(--color-primary)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <p className="text-[11px] uppercase text-[#5C646D] font-bold">Mã đơn hàng</p>
                <p className="text-lg font-extrabold font-mono text-[var(--color-primary)]">
                  {foundOrder.order_code}
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold text-[#22252A]">
                  {foundOrder.financial_status === 'paid'
                    ? 'Đã thanh toán'
                    : foundOrder.financial_status === 'cancelled'
                    ? 'Đơn đã hủy'
                    : 'Chờ thanh toán'}
                </p>
                <p className="text-[#5C646D]">
                  Đặt lúc {new Date(foundOrder.created_at).toLocaleString('vi-VN')}
                </p>
              </div>
            </div>

            {/* Fulfillment Timeline */}
            {foundOrder.financial_status !== 'cancelled' && foundOrder.fulfillment_status !== 'returned' ? (
              <div className="grid grid-cols-4 gap-2 text-center">
                {FULFILLMENT_STEPS.map((step, idx) => {
                  const done = idx <= activeStepIdx;
                  return (
                    <div
                      key={step.key}
                      className={`p-2.5 border text-xs font-bold ${
                        done
                          ? 'bg-[var(--bg-surface)] border-[var(--color-primary)] text-[var(--color-primary)]'
                          : 'bg-white border-[#E5E2DC] text-[#A8A29E]'
                      }`}
                    >
                      <span className="block text-[10px] mb-0.5">Bước {idx + 1}</span>
                      <span>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 bg-[#FEE2E2] text-[#991B1B] text-xs font-bold">
                Đơn hàng này đã chuyển trạng thái hủy / hoàn trả.
              </div>
            )}

            {/* Shipping & Carrier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[var(--bg-surface)] p-4 border border-[var(--border-subtle)]">
              <div className="space-y-1">
                <p className="font-bold text-[var(--color-primary)]">Thông tin người nhận</p>
                <p className="font-semibold">{foundOrder.customer_name} · {foundOrder.customer_phone}</p>
                {foundOrder.shipping_address && (
                  <>
                    <p className="text-[#5C646D]">{formatShippingAddress(foundOrder.shipping_address).primary}</p>
                    {formatShippingAddress(foundOrder.shipping_address).legacyHint && (
                      <p className="text-[#5C646D] italic">
                        {formatShippingAddress(foundOrder.shipping_address).legacyHint}
                      </p>
                    )}
                  </>
                )}
              </div>
              <div className="space-y-1">
                <p className="font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Vận chuyển &amp; Thanh toán</span>
                </p>
                <p>
                  Đơn vị vận chuyển:{' '}
                  <strong>{foundOrder.shipping_carrier || 'Đang điều phối giao hàng'}</strong>
                </p>
                {foundOrder.tracking_code && (
                  <p>
                    Mã vận đơn: <strong className="font-mono">{foundOrder.tracking_code}</strong>
                  </p>
                )}
                <p>
                  Tổng thanh toán:{' '}
                  <strong className="text-[var(--color-accent)]">
                    {foundOrder.total_price.toLocaleString('vi-VN')}₫
                  </strong>
                </p>
              </div>
            </div>

            {/* Pending VietQR quick scan */}
            {foundOrder.payment_method === 'BANK_TRANSFER_VIETQR' &&
              foundOrder.financial_status === 'pending' &&
              foundOrder.vietqr_info && (
                <div className="p-4 bg-[#FAF7F2] border border-[var(--color-primary)] flex flex-col sm:flex-row items-center gap-4 text-xs">
                  <img
                    src={foundOrder.vietqr_info.qr_image_url || foundOrder.vietqr_info.qr_svg_data_uri}
                    onError={(e) => {
                      if (foundOrder.vietqr_info?.qr_svg_data_uri) {
                        (e.currentTarget as HTMLImageElement).src =
                          foundOrder.vietqr_info.qr_svg_data_uri;
                      }
                    }}
                    alt={`VietQR ${foundOrder.order_code}`}
                    className="w-32 h-32 bg-white p-1 border border-[#E5E2DC] object-contain shrink-0"
                  />
                  <div className="space-y-1">
                    <p className="font-bold text-[var(--color-primary)] uppercase">
                      Chuyển khoản nhanh BIDV VietQR
                    </p>
                    <p>Ngân hàng: <strong>{foundOrder.vietqr_info.bank_name}</strong></p>
                    <p>
                      STK:{' '}
                      <strong className="font-mono text-[var(--color-primary)]">
                        {foundOrder.vietqr_info.account_no}
                      </strong>{' '}
                      ({foundOrder.vietqr_info.account_name})
                    </p>
                    <p>
                      Nội dung: <strong className="font-mono">{foundOrder.vietqr_info.transfer_content}</strong>
                    </p>
                  </div>
                </div>
              )}

            {/* Items */}
            <div className="divide-y divide-[#EFECE4] border border-[#EFECE4] text-xs">
              {foundOrder.items.map((it) => (
                <div key={it.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#22252A]">
                      {it.title_snapshot} {it.is_gift === 1 ? '(Quà tặng)' : ''}
                    </p>
                    <p className="text-[#5C646D]">
                      {it.variant_title_snapshot} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-[var(--color-primary)] tabular-nums">
                    {(it.unit_price * it.quantity).toLocaleString('vi-VN')}₫
                  </span>
                </div>
              ))}
            </div>

            {reorderInfo && (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-[#22252A]">
                  <CalendarClock className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                  <span>
                    Chu kỳ dùng dự kiến: <strong>{reorderInfo.reorderCycleDays} ngày</strong>
                    {reorderInfo.nextReorderDisplay && (
                      <>
                        {' '}· Gợi ý tái đặt:{' '}
                        <strong className="text-[var(--color-primary)]">
                          {reorderInfo.nextReorderDisplay}
                        </strong>
                      </>
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(reorderInfo.reorderPath)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Đặt lại đơn này 1 chạm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyReorderUrl(reorderInfo.reorderPath)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--color-primary)] text-xs font-semibold text-[#1A2420] cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                        <span>Đã sao chép link Zalo/Email</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép link mua lại</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
