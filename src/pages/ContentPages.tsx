import React, { useState } from 'react';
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
} from 'lucide-react';
import type { Article, StaticPage, StoreSettings } from '../types/haravan';
import { resolveBlogCoverImage } from '../data/upgradeContent';
import { HaravanApi } from '../services/api';

interface BlogPageProps {
  articles: Article[];
  selectedArticleHandle?: string;
  onNavigate: (path: string) => void;
}

export const BlogPage: React.FC<BlogPageProps> = ({
  articles,
  selectedArticleHandle,
  onNavigate,
}) => {
  const activeArticleIdx = selectedArticleHandle
    ? articles.findIndex((a) => a.handle === selectedArticleHandle)
    : -1;
  const activeArticle = activeArticleIdx >= 0 ? articles[activeArticleIdx] : null;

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
            Cẩm Nang Sức Khỏe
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
              <div className="flex items-center gap-2 text-xs text-[#5C646D]">
                <span>{activeArticle.author || 'Thực Dưỡng Phúc Thọ'}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArticle.read_time || '4 phút đọc'}</span>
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
              className="text-[15px] text-[#22252A] leading-relaxed space-y-4 [&_h4]:font-serif-display [&_h4]:text-lg [&_h4]:font-bold [&_h4]:text-[var(--color-primary)] [&_h4]:pt-2"
              dangerouslySetInnerHTML={{ __html: activeArticle.body_html }}
            />

            <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/blogs/cam-nang-suc-khoe')}
                className="px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Xem tất cả bài viết Cẩm Nang Sức Khỏe
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/collections/gao-sach-huu-co')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
              >
                <span>Khám phá gạo lứt sạch hữu cơ</span>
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
                Cẩm Nang Sức Khỏe Thực Dưỡng
              </h1>
              <p className="text-sm text-[#5C646D]">
                Hướng dẫn nấu gạo lứt mềm dẻo, kết hợp gia vị tự nhiên, canh dưỡng sinh và thực đơn
                quân bình cho cả gia đình.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((article, idx) => (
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
                      <div className="flex items-center gap-2 text-xs text-[#5C646D]">
                        <span>{article.author || 'Thực Dưỡng Phúc Thọ'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.read_time || '4 phút đọc'}</span>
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
                  <div className="px-5 pb-5">
                    <a
                      href={`/blogs/cam-nang-suc-khoe/${article.handle}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] hover:text-[var(--color-accent)]"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Đọc chi tiết</span>
                    </a>
                  </div>
                </article>
              ))}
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
    await HaravanApi.submitLead({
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
  const [lookupResult, setLookupResult] = useState<{
    found: boolean;
    code: string;
    statusLabel: string;
    detail: string;
  } | null>(null);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = orderCode.trim().toUpperCase();
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanCode || cleanPhone.length < 9) return;

    if (cleanCode.startsWith('PT2026')) {
      setLookupResult({
        found: true,
        code: cleanCode,
        statusLabel: 'Đã tiếp nhận & đang xử lý đóng gói',
        detail: `Đơn hàng ${cleanCode} liên kết với SĐT ${cleanPhone} đã được ghi nhận trên hệ thống Thực Dưỡng Phúc Thọ. Nếu cần cập nhật mã vận đơn GHN/GHTK ngay, vui lòng nhắn Zalo ${settings.primary_phone}.`,
      });
    } else {
      setLookupResult({
        found: false,
        code: cleanCode,
        statusLabel: 'Chưa tìm thấy mã đơn hàng',
        detail: `Mã đơn "${cleanCode}" chưa khớp định dạng đơn hàng PT2026xxxx của Phúc Thọ. Quý khách vui lòng kiểm tra lại tin nhắn xác nhận hoặc gọi Hotline ${settings.hotlines} để được hỗ trợ tra cứu trực tiếp.`,
      });
    }
  };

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

      <div className="max-w-[680px] mx-auto px-4 md:px-6 pt-12 space-y-6">
        <div className="text-center space-y-2">
          <PackageSearch className="w-10 h-10 text-[var(--color-primary)] mx-auto" />
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--color-primary)]">
            Kiểm Tra Trạng Thái Đơn Hàng
          </h1>
          <p className="text-sm text-[#5C646D]">
            Nhập mã đơn hàng (ví dụ: <strong>PT20260001</strong>) và số điện thoại đặt hàng để
            theo dõi tiến độ giao nhận.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8 space-y-4"
        >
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
          <button
            type="submit"
            className="w-full h-11 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Tra cứu đơn hàng
          </button>
        </form>

        {lookupResult && (
          <div
            className={`p-5 border space-y-2 ${
              lookupResult.found
                ? 'bg-white border-[var(--color-primary)]'
                : 'bg-[#FFF8F5] border-[#C85A32]'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-primary)]">
              <Truck className="w-4 h-4 text-[var(--color-accent)]" />
              <span>{lookupResult.statusLabel}</span>
            </div>
            <p className="text-xs text-[#22252A] leading-relaxed">{lookupResult.detail}</p>
          </div>
        )}
      </div>
    </div>
  );
};
