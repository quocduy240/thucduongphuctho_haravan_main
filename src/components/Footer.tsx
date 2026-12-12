import React, { useState, useMemo } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  X,
  CheckCircle2,
  ArrowUp,
  Headphones,
  Leaf,
} from 'lucide-react';
import type { StoreSettings, StaticPage, Collection } from '../types/commerce';
import { cleanNavCollections } from '../utils/commerceRules';
import { PhucThoApi } from '../services/api';
import { track } from '../utils/analytics';

interface FooterProps {
  settings: StoreSettings;
  pages: StaticPage[];
  collections: Collection[];
  themeBadge?: React.ReactNode;
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  pages,
  collections,
  themeBadge,
  onNavigate,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'submitting' | 'done'>('idle');

  const navCollections = useMemo(() => cleanNavCollections(collections), [collections]);
  const policyPages = useMemo(
    () => pages.filter((p) => p.is_published === 1 && p.handle !== 've-chung-toi'),
    [pages]
  );

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterStatus('submitting');
    try {
      await PhucThoApi.submitLead({
        lead_type: 'NEWSLETTER',
        email: newsletterEmail.trim(),
        interests: ['Thực đơn thực dưỡng 7 ngày', 'Cẩm nang sức khỏe', 'Ưu đãi thành viên'],
      });
      track('generate_lead', { lead_source: 'footer_newsletter' });
      setNewsletterStatus('done');
      setNewsletterEmail('');
    } catch {
      setNewsletterStatus('idle');
    }
  };

  return (
    <footer className="w-full mt-14">
      {/* Khối 10A: Newsletter Bar on dynamic themed surface */}
      <div className="w-full bg-[var(--bg-surface)] pt-ambient-motif border-t border-b border-[var(--border-subtle)] pt-themed">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-1">
            <h3 className="font-serif-display text-lg md:text-xl font-bold text-[var(--color-primary)]">
              Tặng thực đơn thực dưỡng 7 ngày
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Kèm bí quyết nấu gạo lứt mềm dẻo và phối gia vị lành gửi qua email.
            </p>
          </div>

          <div className="lg:col-span-4">
            {newsletterStatus === 'done' ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-primary)] bg-white border border-[var(--color-primary)]/30 px-4 py-3">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Đã đăng ký thành công! Phúc Thọ sẽ gửi thực đơn qua email của bạn.</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="flex w-full">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Nhập email của bạn..."
                  aria-label="Email nhận thực đơn thực dưỡng"
                  className="flex-1 h-11 px-3.5 text-sm bg-white border border-[var(--border-subtle)] text-[var(--text-main)] focus:outline-none focus:border-[var(--color-primary)]"
                />
                <button
                  type="submit"
                  disabled={newsletterStatus === 'submitting'}
                  className="h-11 px-5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  ĐĂNG KÝ
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-3 flex items-center lg:justify-end gap-3">
            <span className="w-10 h-10 bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </span>
            <div className="leading-tight">
              <span className="block text-[11px] text-[var(--text-muted)]">
                Tư vấn trực tiếp (08:00 – 20:00)
              </span>
              <a
                href={`tel:${settings.primary_phone}`}
                onClick={() => track('generate_lead', { lead_source: 'footer_hotline_bar' })}
                className="text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-accent)] tabular-nums"
              >
                {settings.hotlines}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Khối 10B: 4-Column Main Footer (Dynamic Primary Token) — ZERO /admin, ZERO Google+ */}
      <div className="w-full bg-[var(--color-primary)] text-[#E6ECE8] pt-themed">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Column 1: Giới thiệu + GPKD + Bộ Công Thương + Modern Socials */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 bg-white text-[var(--color-primary)] flex items-center justify-center shrink-0">
                <Leaf className="w-4 h-4" />
              </span>
              <span className="font-serif-display text-xl font-bold text-white tracking-wide">
                PHÚC THỌ
              </span>
            </div>

            <div className="space-y-1.5 text-[13px] leading-relaxed text-white/85">
              <p className="font-semibold text-white">{settings.legal_entity}</p>
              <p>{settings.business_license}</p>
              <p className="text-[#E8C9A6] font-medium pt-0.5">
                Phương châm: Ăn Lành – Hưởng Phúc – Sống Thọ
              </p>
            </div>

            {/* Official online.gov.vn "ĐÃ THÔNG BÁO THƯƠNG MẠI ĐIỆN TỬ" Badge */}
            <div className="pt-1">
              <a
                href="https://online.gov.vn/nen-tang/5e13d92f-df58-4984-b86e-dc8265613c3b"
                target="_blank"
                rel="noopener noreferrer"
                title="Đã thông báo Thương mại điện tử — Hộ Kinh Doanh Cửa Hàng Phúc Thọ (online.gov.vn)"
                aria-label="Đã thông báo Thương mại điện tử — Kiểm tra thông tin Hộ Kinh Doanh Cửa Hàng Phúc Thọ trên online.gov.vn"
                className="inline-block bg-white rounded-md px-2 py-1.5 shadow-sm hover:shadow-md hover:opacity-95 transition-all"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 218 66"
                  className="h-[52px] w-auto block"
                  role="img"
                  aria-label="Đã thông báo Thương mại điện tử - online.gov.vn"
                >
                  <defs>
                    <linearGradient id="bctBlueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1B5CB8" />
                      <stop offset="100%" stopColor="#0E4494" />
                    </linearGradient>
                    <path id="bctArcTop" d="M 15.5,33 A 19.5,19.5 0 0,1 54.5,33" />
                    <mask id="bctBannerMask">
                      <rect x="0" y="0" width="218" height="66" fill="white" />
                      <circle cx="35" cy="33" r="30.5" fill="black" />
                    </mask>
                  </defs>

                  {/* Right deep-blue banner contoured around circular seal */}
                  <rect
                    x="53"
                    y="10"
                    width="161"
                    height="46"
                    rx="7"
                    ry="7"
                    fill="url(#bctBlueGrad)"
                    mask="url(#bctBannerMask)"
                  />

                  {/* Left circular online.gov.vn seal */}
                  <circle cx="35" cy="33" r="26" fill="url(#bctBlueGrad)" />

                  {/* Curved ONLINE.GOV.VN text along upper inner arc */}
                  <text
                    fill="#FFFFFF"
                    fontSize="5.4"
                    fontWeight="700"
                    letterSpacing="0.55"
                    fontFamily="Arial, Helvetica, sans-serif"
                  >
                    <textPath href="#bctArcTop" startOffset="50%" textAnchor="middle">
                      ONLINE.GOV.VN
                    </textPath>
                  </text>

                  {/* Signature bold white checkmark cutting cleanly to the right edge */}
                  <path
                    d="M 19.5 34.5 L 30.8 45.8 L 57.5 18.8"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="6.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Official 2-line Vietnamese label */}
                  <text
                    x="138"
                    y="30.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="16.5"
                    fontWeight="800"
                    letterSpacing="0.2"
                    fontFamily="'Be Vietnam Pro', Arial, Helvetica, sans-serif"
                  >
                    ĐÃ THÔNG BÁO
                  </text>
                  <text
                    x="138"
                    y="46.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="10.2"
                    fontWeight="700"
                    letterSpacing="0.35"
                    fontFamily="'Be Vietnam Pro', Arial, Helvetica, sans-serif"
                  >
                    THƯƠNG MẠI ĐIỆN TỬ
                  </text>
                </svg>
              </a>
            </div>

            {/* Modern Social Channels (Facebook, Zalo, TikTok, YouTube — ZERO G+) */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Thực Dưỡng Phúc Thọ"
                className="px-3 py-1.5 bg-white/10 hover:bg-[var(--color-accent)] text-white text-xs font-medium transition-colors"
              >
                Facebook
              </a>
              <a
                href={settings.zalo_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('generate_lead', { lead_source: 'footer_zalo' })}
                aria-label="Chat Zalo Thực Dưỡng Phúc Thọ"
                className="px-3 py-1.5 bg-white/10 hover:bg-[var(--color-accent)] text-white text-xs font-medium transition-colors"
              >
                Chat Zalo
              </a>
              <a
                href="https://www.tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok Thực Dưỡng Phúc Thọ"
                className="px-3 py-1.5 bg-white/10 hover:bg-[var(--color-accent)] text-white text-xs font-medium transition-colors"
              >
                TikTok
              </a>
              <a
                href="https://www.youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube Thực Dưỡng Phúc Thọ"
                className="px-3 py-1.5 bg-white/10 hover:bg-[var(--color-accent)] text-white text-xs font-medium transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>

          {/* Column 2: Thông Tin Liên Hệ */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="font-serif-display text-[15px] font-bold text-white">
              Thông Tin Liên Hệ
            </h4>
            <ul className="space-y-2.5 text-[13px] text-white/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E8C9A6] mt-0.5 shrink-0" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#E8C9A6] mt-0.5 shrink-0" />
                <a
                  href={`tel:${settings.primary_phone}`}
                  onClick={() => track('generate_lead', { lead_source: 'footer_hotline_contact' })}
                  className="hover:text-white font-semibold tabular-nums"
                >
                  {settings.hotlines}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#E8C9A6] mt-0.5 shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-white break-all">
                  {settings.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#E8C9A6] mt-0.5 shrink-0" />
                <span>Giờ mở cửa: 08:00 – 20:00 (Thứ 2 – Chủ Nhật)</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Hỗ Trợ Khách Hàng */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="font-serif-display text-[15px] font-bold text-white">
              Hỗ Trợ Khách Hàng
            </h4>
            <ul className="space-y-2 text-[13px] text-white/85">
              <li>
                <a
                  href="/tra-cuu-don-hang"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/tra-cuu-don-hang');
                  }}
                  className="hover:text-[#F4D9B8] transition-colors"
                >
                  Kiểm tra đơn hàng
                </a>
              </li>
              {policyPages.map((p) => (
                <li key={p.id}>
                  <a
                    href={`/pages/${p.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/pages/${p.handle}`);
                    }}
                    className="hover:text-[#F4D9B8] transition-colors"
                  >
                    {p.title}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="/lien-he"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/lien-he');
                  }}
                  className="hover:text-[#F4D9B8] transition-colors"
                >
                  Liên hệ tư vấn
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Danh Mục Sản Phẩm (ZERO /admin links) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="font-serif-display text-[15px] font-bold text-white">
              Danh Mục Sản Phẩm
            </h4>
            <ul className="space-y-2 text-[13px] text-white/85">
              {navCollections.map((col) => (
                <li key={col.id}>
                  <a
                    href={`/collections/${col.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/collections/${col.handle}`);
                    }}
                    className="hover:text-[#F4D9B8] transition-colors"
                  >
                    {col.title}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="/collections/combo-lieu-trinh"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/collections/combo-lieu-trinh');
                  }}
                  className="hover:text-[#F4D9B8] transition-colors"
                >
                  Combo Liệu Trình Tiết Kiệm
                </a>
              </li>
              <li>
                <a
                  href="/cam-nang-suc-khoe"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/cam-nang-suc-khoe');
                  }}
                  className="hover:text-[#F4D9B8] transition-colors"
                >
                  Cẩm Nang Sức Khỏe (50 bài)
                </a>
              </li>
              <li>
                <a
                  href="/cam-nang-suc-khoe?batch=new"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/cam-nang-suc-khoe?batch=new');
                  }}
                  className="hover:text-[#F4D9B8] transition-colors text-[#F4D9B8]"
                >
                  30 Bài Thực Dưỡng Mới (Bài 21–50)
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Strip + Subtle Theme Picker + Mobile Bottom Clearance */}
        <div className="w-full bg-[var(--color-primary-dark)] border-t border-white/10 pt-themed pb-mobile-nav sm:pb-0">
          <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/80">
            <p className="text-center sm:text-left">
              {settings.copyright_text ||
                'Copyright © 2026 Thực Dưỡng Hiện Đại Phúc Thọ. Bảo lưu mọi quyền.'}
            </p>
            {themeBadge && <div className="shrink-0">{themeBadge}</div>}
          </div>
        </div>
      </div>
    </footer>
  );
};

// ============================================================================
// Single Collapsed Floating Action Button (shifted above Mobile Bottom Bar!)
// ============================================================================

interface FloatingWidgetsProps {
  settings: StoreSettings;
  zaloUrlOverride?: string;
}

export const FloatingWidgets: React.FC<FloatingWidgetsProps> = ({
  settings,
  zaloUrlOverride,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() && !name.trim()) return;
    await PhucThoApi.submitLead({
      lead_type: 'CONTACT_MESSAGE',
      full_name: name,
      phone,
      message,
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setContactOpen(false);
      setName('');
      setPhone('');
      setMessage('');
    }, 1800);
  };

  return (
    <>
      <div className="fixed right-4 bottom-20 sm:right-6 sm:bottom-6 z-40 flex flex-col items-end gap-2.5">
        {expanded && (
          <div className="bg-white border border-[var(--border-subtle)] shadow-2xl p-2.5 w-[215px] space-y-1.5 mb-1">
            <a
              href={`tel:${settings.primary_phone}`}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors"
            >
              <Phone className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
              <span className="tabular-nums">Gọi {settings.primary_phone}</span>
            </a>

            <a
              href={zaloUrlOverride || settings.zalo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors"
            >
              <span className="w-4 h-4 rounded bg-[#0068FF] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                Z
              </span>
              <span>Chat Zalo tư vấn 1-1</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                setContactOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors cursor-pointer text-left"
            >
              <MessageCircle className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
              <span>Để lại lời nhắn tư vấn</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] transition-colors cursor-pointer text-left border-t border-[var(--border-subtle)]/70 pt-2"
            >
              <ArrowUp className="w-4 h-4 shrink-0" />
              <span>Lên đầu trang</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Đóng tiện ích hỗ trợ' : 'Mở hỗ trợ tư vấn thực dưỡng'}
          className="h-11 sm:h-12 px-3.5 sm:px-4 rounded-full bg-[var(--color-primary)] hover:bg-[var(--color-accent)] text-white shadow-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          {expanded ? (
            <X className="w-5 h-5" />
          ) : (
            <>
              <Headphones className="w-4 h-4" />
              <span className="text-xs font-semibold hidden sm:inline">Tư vấn</span>
            </>
          )}
        </button>
      </div>

      {/* Contact / Consultation Modal */}
      {contactOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white w-full max-w-md border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[var(--color-primary)] text-white flex items-center justify-between">
              <span className="font-serif-display font-bold text-base">
                Để lại lời nhắn tư vấn thực dưỡng
              </span>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {submitted ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-[var(--color-primary)] mx-auto" />
                  <p className="font-bold text-[var(--color-primary)]">Đã gửi lời nhắn thành công!</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Thực Dưỡng Phúc Thọ sẽ liên hệ tư vấn cho bạn trong thời gian sớm nhất.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Chia sẻ nhu cầu sức khỏe hoặc món bạn đang tìm, Phúc Thọ sẽ gợi ý gạo lứt và
                    gia vị phù hợp nhất.
                  </p>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Họ và tên của bạn *"
                    className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Số điện thoại / Zalo *"
                    className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Nội dung cần tư vấn (VD: Người mới ăn thực dưỡng, kiểm soát đường huyết...)"
                    className="w-full p-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[44px] py-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Gửi yêu cầu tư vấn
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

// ============================================================================
// Promotion Minimum-Quantity Warning Modal
// ============================================================================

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
    >
      <div className="bg-white w-full max-w-md border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[var(--color-primary)] text-white flex items-center justify-between">
          <h3 id="promo-warning-title" className="font-serif-display font-bold text-sm">
            Thông báo ưu đãi tặng kèm
          </h3>
          <button
            type="button"
            onClick={onStayOnPage}
            aria-label="Đóng thông báo"
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm font-semibold text-[var(--text-main)] leading-relaxed">{message}</p>
          {giftDescription && (
            <div className="p-3.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--color-primary)] font-medium">
              Ưu đãi áp dụng: {giftDescription}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onStayOnPage}
              className="min-h-[44px] py-2.5 px-3 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-semibold transition-colors cursor-pointer"
            >
              Xem thêm sản phẩm
            </button>
            <button
              type="button"
              onClick={onProceedAddToCart}
              className="min-h-[44px] py-2.5 px-3 bg-[var(--color-accent)] hover:bg-[var(--color-accent-dark)] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Vẫn thêm vào giỏ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
