import React, { useState } from 'react';
import { MapPin, Phone, Mail, CheckCircle2, BookOpen } from 'lucide-react';
import type { Article, StaticPage, StoreSettings } from '../types/haravan';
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
  const activeArticle = selectedArticleHandle
    ? articles.find((a) => a.handle === selectedArticleHandle) || null
    : null;

  return (
    <div className="w-full bg-white pb-14">
      <div className="w-full bg-[#F2F2F2] py-2.5 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-[13px] flex items-center gap-2 flex-wrap">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Trang chủ
          </a>
          <span className="text-[#939393]">/</span>
          <a
            href="#/blogs/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/blogs/cam-nang-suc-khoe');
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Cẩm Nang Sức Khỏe
          </a>
          {activeArticle && (
            <>
              <span className="text-[#939393]">/</span>
              <span className="text-[#939393] font-medium">{activeArticle.title}</span>
            </>
          )}
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        {activeArticle ? (
          <article className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#939393]">
                <span>{activeArticle.author || 'Thực Dưỡng Phúc Thọ'}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArticle.read_time || '4 phút đọc'}</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#1E3A5F] leading-snug">
                {activeArticle.title}
              </h1>
            </div>
            <img
              src={activeArticle.cover_image}
              alt={activeArticle.title}
              className="w-full h-[260px] object-cover border border-[#EDEDED]"
            />
            <div
              className="text-[15px] text-[#252A2B] leading-relaxed space-y-4"
              dangerouslySetInnerHTML={{ __html: activeArticle.body_html }}
            />
            <div className="pt-6 border-t border-[#EDEDED]">
              <button
                type="button"
                onClick={() => onNavigate('/blogs/cam-nang-suc-khoe')}
                className="px-5 py-2 bg-[#00A63F] text-white text-xs font-bold uppercase cursor-pointer"
              >
                Xem tất cả bài viết Cẩm Nang Sức Khỏe
              </button>
            </div>
          </article>
        ) : (
          <>
            <div className="text-center mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-[#1E3A5F]">
                Cẩm Nang Sức Khỏe Thực Dưỡng
              </h1>
              <p className="text-sm text-[#939393] mt-1">
                Kiến thức ăn lành, hướng dẫn sử dụng gạo lứt ST25, canh dưỡng sinh & gia vị tự nhiên
              </p>
              <div className="w-16 h-0.5 bg-[#00A63F] mx-auto mt-2" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((article) => (
                <div
                  key={article.id}
                  className="border border-[#E5E5E5] bg-white flex flex-col justify-between hover:border-[#00A63F] transition-colors"
                >
                  <div>
                    <img
                      src={article.cover_image}
                      alt={article.title}
                      className="w-full aspect-[16/9] object-cover border-b border-[#EDEDED]"
                    />
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-[#939393]">
                        <span>{article.author || 'Thực Dưỡng Phúc Thọ'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.read_time || '4 phút đọc'}</span>
                      </div>
                      <h2 className="text-base font-bold text-[#1E3A5F] leading-snug">
                        {article.title}
                      </h2>
                      <p className="text-xs text-[#252A2B] leading-relaxed">{article.excerpt}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`/blogs/cam-nang-suc-khoe/${article.handle}`)
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#00A63F] hover:underline cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Đọc chi tiết</span>
                    </button>
                  </div>
                </div>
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
    <div className="w-full bg-white pb-14">
      <div className="w-full bg-[#F2F2F2] py-2.5 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 text-[13px] flex items-center gap-2">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-[#252A2B] hover:text-[#00A63F]"
          >
            Trang chủ
          </a>
          <span className="text-[#939393]">/</span>
          <span className="text-[#939393] font-medium">
            {isContactPage ? 'Liên Hệ' : activePage?.title}
          </span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8">
        {isContactPage ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-4">
              <h1 className="text-2xl font-bold text-[#1E3A5F]">
                Liên hệ Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ
              </h1>
              <p className="text-sm text-[#252A2B] leading-relaxed">
                Quý khách cần tư vấn sản phẩm thực dưỡng, đặt hàng số lượng lớn hoặc hỗ trợ đơn hàng vui lòng liên hệ trực tiếp hoặc gửi tin nhắn cho chúng tôi:
              </p>
              <div className="p-5 bg-[#F8F9FA] border border-[#E5E5E5] space-y-3 text-sm">
                <p className="font-bold text-[#00A63F] uppercase">{settings.legal_entity}</p>
                <p className="text-xs text-[#252A2B]">{settings.business_license}</p>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#00A63F] mt-1 shrink-0" />
                  <span>Địa chỉ: {settings.address}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#00A63F] mt-1 shrink-0" />
                  <span className="font-bold text-[#F94C43] tabular-nums">
                    Hotline: {settings.hotlines}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#00A63F] mt-1 shrink-0" />
                  <span>Email: {settings.email}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 border border-[#E5E5E5] p-6">
              <h2 className="text-base font-bold uppercase text-[#1E3A5F] mb-4">
                Gửi tin nhắn tư vấn miễn phí
              </h2>
              {submitted ? (
                <div className="py-8 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-[#00A63F] mx-auto" />
                  <p className="font-bold text-[#1E3A5F]">Đã gửi thông tin liên hệ thành công!</p>
                  <p className="text-xs text-[#252A2B]">
                    Cửa hàng Thực Dưỡng Phúc Thọ sẽ phản hồi Quý khách trong thời gian sớm nhất.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Họ và tên của bạn *"
                    className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Số điện thoại liên hệ *"
                    className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email của bạn"
                    className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                  <textarea
                    rows={4}
                    required
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    placeholder="Nội dung cần tư vấn..."
                    className="w-full p-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    GỬI LIÊN HỆ
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <aside className="lg:col-span-3 border border-[#E5E5E5] h-fit">
              <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#E5E5E5] text-xs font-bold uppercase text-[#1E3A5F]">
                DANH MỤC HỖ TRỢ & CHÍNH SÁCH
              </div>
              <ul className="divide-y divide-[#EDEDED] text-xs">
                {pages.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/pages/${p.handle}`)}
                      className={`w-full px-4 py-2.5 text-left hover:text-[#00A63F] cursor-pointer ${
                        p.handle === activePage?.handle
                          ? 'font-bold text-[#00A63F] bg-[#F8F9FA]'
                          : 'text-[#252A2B]'
                      }`}
                    >
                      {p.title}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            <div className="lg:col-span-9 border border-[#E5E5E5] p-6 md:p-8 space-y-4">
              <h1 className="text-2xl font-bold text-[#1E3A5F] border-b border-[#EDEDED] pb-3">
                {activePage?.title}
              </h1>
              <div
                className="text-sm text-[#252A2B] leading-relaxed space-y-3"
                dangerouslySetInnerHTML={{ __html: activePage?.body_html || '' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
