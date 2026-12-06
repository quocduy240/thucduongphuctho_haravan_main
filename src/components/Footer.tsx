import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  MessageCircle,
  ArrowUp,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { StoreSettings, StaticPage, Collection } from '../types/haravan';
import { HaravanApi } from '../services/api';

interface FooterProps {
  settings: StoreSettings;
  pages: StaticPage[];
  collections: Collection[];
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  pages,
  collections,
  onNavigate,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    setNewsletterError(null);
    try {
      await HaravanApi.submitLead({
        lead_type: 'NEWSLETTER',
        email: newsletterEmail,
        interests: ['Giảm giá sản phẩm', 'Sản phẩm mới', 'Sản phẩm bán chạy'],
      });
      setNewsletterStatus('Đăng ký nhận bản tin khuyến mãi thành công!');
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterError(err instanceof Error ? err.message : 'Lỗi đăng ký nhận tin.');
    }
  };

  const policyPages = pages.filter((p) => p.handle.startsWith('chinh-sach-'));

  return (
    <footer className="w-full bg-white border-t border-[#E5E5E5]">
      {/* 7. Thanh "Đăng ký nhận tin" & Hotline */}
      <div className="w-full bg-[#F2F2F2] py-4 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Left: Envelope icon + label */}
          <div className="flex items-center gap-2.5 text-[#1E3A5F] font-bold text-[15px] shrink-0">
            <Mail className="w-5 h-5 text-[#00A63F]" />
            <span>Đăng ký nhận tin</span>
          </div>

          {/* Center: Email input + ĐĂNG KÝ button */}
          <div className="w-full lg:max-w-[520px]">
            <form onSubmit={handleNewsletterSubmit} className="flex items-stretch w-full">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Nhập email của bạn"
                aria-label="Nhập email của bạn để đăng ký nhận tin"
                className="flex-1 h-[40px] px-4 bg-white text-[14px] text-[#252A2B] placeholder-[#939393] border border-r-0 border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
              />
              <button
                type="submit"
                className="h-[40px] px-6 bg-[#00A63F] hover:bg-[#008A34] text-white text-[13px] font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                ĐĂNG KÝ
              </button>
            </form>
            {newsletterStatus && (
              <p className="text-xs font-semibold text-[#00A63F] mt-1">{newsletterStatus}</p>
            )}
            {newsletterError && (
              <p className="text-xs font-semibold text-[#F94C43] mt-1">{newsletterError}</p>
            )}
          </div>

          {/* Right: Phone icon in black circle + Hỗ trợ / Mua hàng + Red Hotline */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-full bg-[#252A2B] text-white flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </span>
            <span className="text-[14px] text-[#252A2B]">Hỗ trợ / Mua hàng:</span>
            <a
              href={`tel:${settings.primary_phone}`}
              className="text-[15px] font-extrabold text-[#F94C43] hover:underline tabular-nums"
            >
              {settings.hotlines}
            </a>
          </div>
        </div>
      </div>

      {/* 8. Footer (4 Columns) */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Giới thiệu */}
          <div className="space-y-3">
            <h3 className="text-[16px] font-bold text-[#1E3A5F] uppercase">Giới thiệu</h3>
            <p className="text-[14px] font-bold text-[#252A2B]">{settings.legal_entity}</p>
            <p className="text-[13px] text-[#252A2B] leading-relaxed">
              {settings.business_license}
            </p>
            <p className="text-[13px] text-[#252A2B] leading-relaxed">
              Cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ chuyên cung cấp các sản phẩm thực dưỡng, thảo dược, thức ăn, thức uống, gia vị sạch hữu cơ chất lượng uy tín.
            </p>

            {/* Badge ĐÃ THÔNG BÁO BỘ CÔNG THƯƠNG */}
            <div className="pt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#0284C7] text-white rounded">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <div className="leading-none">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider">
                    ĐÃ THÔNG BÁO
                  </p>
                  <p className="text-[11px] font-bold uppercase">BỘ CÔNG THƯƠNG</p>
                </div>
              </div>
            </div>

            {/* 5 Square Social Icons */}
            <div className="pt-2 flex items-center gap-2">
              {['Facebook', 'Twitter', 'Instagram', 'Google+', 'YouTube'].map((net, idx) => (
                <a
                  key={net}
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/lien-he');
                  }}
                  aria-label={net}
                  className="w-8 h-8 border border-[#E5E5E5] hover:border-[#00A63F] hover:text-[#00A63F] text-[#1E3A5F] text-xs font-bold flex items-center justify-center transition-colors"
                >
                  {['f', 'X', 'In', 'G+', 'YT'][idx]}
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: Thông tin liên hệ */}
          <div className="space-y-3">
            <h3 className="text-[16px] font-bold text-[#1E3A5F] uppercase">Thông tin liên hệ</h3>
            <ul className="space-y-2.5 text-[14px] text-[#252A2B]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#00A63F] mt-1 shrink-0" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#00A63F] mt-1 shrink-0" />
                <span className="tabular-nums">{settings.hotlines}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#00A63F] mt-1 shrink-0" />
                <span className="break-all">{settings.email}</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Hỗ trợ (5 Policy Links) */}
          <div className="space-y-3">
            <h3 className="text-[16px] font-bold text-[#1E3A5F] uppercase">Hỗ trợ</h3>
            <ul className="space-y-2 text-[14px] text-[#252A2B]">
              {policyPages.map((page) => (
                <li key={page.id}>
                  <a
                    href={`#/pages/${page.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/pages/${page.handle}`);
                    }}
                    className="hover:text-[#00A63F] transition-colors"
                  >
                    {page.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Liên kết */}
          <div className="space-y-3">
            <h3 className="text-[16px] font-bold text-[#1E3A5F] uppercase">Liên kết</h3>
            <ul className="space-y-2 text-[14px] text-[#252A2B]">
              {collections.slice(0, 4).map((col) => (
                <li key={col.id}>
                  <a
                    href={`#/collections/${col.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/collections/${col.handle}`);
                    }}
                    className="hover:text-[#00A63F] transition-colors"
                  >
                    {col.title}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#/pages/ve-chung-toi"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/pages/ve-chung-toi');
                  }}
                  className="hover:text-[#00A63F] transition-colors"
                >
                  Về chúng tôi
                </a>
              </li>
              <li>
                <a
                  href="#/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/admin');
                  }}
                  className="text-[#00A63F] font-semibold hover:underline"
                >
                  Quản trị Haravan (/admin)
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Line */}
      <div className="border-t border-[#EDEDED] py-4 text-center text-[13px] text-[#939393]">
        {settings.copyright_text}
      </div>
    </footer>
  );
};

// ============================================================================
// 9. Tiện ích nổi (Floating Widgets), Newsletter Popup & Promo Warning Modal
// ============================================================================

export const FloatingWidgets: React.FC<{ settings: StoreSettings }> = ({ settings }) => {
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await HaravanApi.submitLead({
        lead_type: 'CONTACT_MESSAGE',
        full_name: fullName,
        phone,
        email,
        message,
      });
      setSentSuccess(true);
      setFullName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setTimeout(() => {
        setSentSuccess(false);
        setShowMessageModal(false);
      }, 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi lời nhắn.');
    }
  };

  return (
    <>
      <div className="fixed right-4 bottom-5 z-40 flex flex-col items-center gap-2.5">
        {showBackToTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Lên đầu trang"
            className="w-10 h-10 rounded-full bg-white border border-[#E5E5E5] text-[#1E3A5F] hover:border-[#00A63F] hover:text-[#00A63F] shadow-md flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        {/* 1. Nút Gọi điện (tròn đỏ #E53935) */}
        <a
          href={`tel:${settings.primary_phone}`}
          title={`Gọi ngay: ${settings.hotlines}`}
          aria-label="Gọi điện tư vấn"
          className="w-11 h-11 rounded-full bg-[#E53935] text-white shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
        >
          <Phone className="w-5 h-5" />
        </a>

        {/* 2. Nút Zalo (tròn xanh dương #0068FF) */}
        <a
          href={settings.zalo_url}
          target="_blank"
          rel="noopener noreferrer"
          title="Chat Zalo cùng Thực Dưỡng Phúc Thọ"
          aria-label="Chat Zalo"
          className="w-11 h-11 rounded-full bg-[#0068FF] text-white text-[11px] font-extrabold shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
        >
          Zalo
        </a>

        {/* 3. Nút Để lại lời nhắn (tròn xanh ngọc #00BFA5) */}
        <button
          type="button"
          onClick={() => setShowMessageModal(true)}
          title="Để lại lời nhắn cho cửa hàng"
          aria-label="Để lại lời nhắn"
          className="w-11 h-11 rounded-full bg-[#00BFA5] text-white shadow-lg hover:scale-105 transition-transform flex items-center justify-center cursor-pointer"
        >
          <Mail className="w-5 h-5" />
        </button>

        {/* 4. Nút Messenger (tròn xanh dương lớn hơn ở vị trí thấp nhất) */}
        <a
          href={settings.messenger_url}
          target="_blank"
          rel="noopener noreferrer"
          title="Chat Messenger"
          aria-label="Chat Messenger"
          className="w-12 h-12 rounded-full bg-[#0084FF] text-white shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
      </div>

      {/* Modal Để lại lời nhắn */}
      {showMessageModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-message-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="bg-white w-full max-w-[420px] shadow-2xl border border-[#E5E5E5] overflow-hidden">
            <div className="bg-[#00A63F] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 id="leave-message-title" className="text-sm font-bold uppercase tracking-wider">
                Để lại lời nhắn cho Phúc Thọ
              </h3>
              <button
                type="button"
                onClick={() => setShowMessageModal(false)}
                aria-label="Đóng hộp thoại lời nhắn"
                className="text-white hover:opacity-80 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              {sentSuccess ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-[#00A63F] mx-auto" />
                  <p className="text-base font-bold text-[#1E3A5F]">
                    Cảm ơn Quý khách đã gửi lời nhắn!
                  </p>
                  <p className="text-xs text-[#252A2B]">
                    Tư vấn viên Thực Dưỡng Phúc Thọ sẽ liên hệ lại sớm nhất. Cửa sổ sẽ tự đóng sau 5 giây.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="space-y-3">
                  {errorMsg && (
                    <div className="p-2.5 bg-[#F94C43]/10 text-[#F94C43] text-xs font-medium">
                      {errorMsg}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nhập họ tên của bạn"
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Nhập số điện thoại"
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Nhập email (không bắt buộc)"
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1">
                      Lời nhắn cần tư vấn *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ví dụ: Tư vấn Gạo lứt ST25 hoặc Canh dưỡng sinh..."
                      className="w-full p-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    GỬI LỜI NHẮN
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface PromoWarningModalProps {
  isOpen: boolean;
  message: string;
  giftDescription?: string;
  onStayOnPage: () => void;
  onProceedAddToCart: () => void;
}

export const PromoWarningModal: React.FC<PromoWarningModalProps> = ({
  isOpen,
  message,
  giftDescription,
  onStayOnPage,
  onProceedAddToCart,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="bg-white w-full max-w-[440px] border border-[#E5E5E5] shadow-2xl p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#F94C43]/10 text-[#F94C43] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 id="promo-warning-title" className="text-base font-bold text-[#1E3A5F]">
          Thông báo khuyến mãi
        </h3>
        <p className="text-sm font-medium text-[#252A2B]">{message}</p>
        {giftDescription && (
          <p className="text-xs text-[#00A63F] bg-[#00A63F]/10 p-2.5 font-medium">
            {giftDescription}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onStayOnPage}
            className="py-2.5 px-4 border border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#F8F9FA] text-xs font-bold uppercase cursor-pointer"
          >
            Ở lại trang
          </button>
          <button
            type="button"
            onClick={onProceedAddToCart}
            className="py-2.5 px-4 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase cursor-pointer"
          >
            Vẫn thêm vào giỏ hàng
          </button>
        </div>
      </div>
    </div>
  );
};
