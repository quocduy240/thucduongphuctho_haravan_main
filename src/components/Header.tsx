import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  User,
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
  Phone,
  LogOut,
  Truck,
  PackageSearch,
  Leaf,
  ArrowRight,
  Lock,
} from 'lucide-react';
import type { StoreSettings, Collection, CartItem, Customer, Product } from '../types/commerce';
import {
  formatVND,
  cleanNavCollections,
  formatProductTitle,
  normalizeVietnamese,
} from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalogMedia';
import { getHealthGoalStats } from '../data/v2Catalog';
import { PhucThoApi } from '../services/api';
import { track } from '../utils/analytics';
import { getFreeshipThreshold } from '../utils/rewardText';

interface HeaderProps {
  variant?: 'default' | 'checkout';
  settings: StoreSettings;
  collections: Collection[];
  allProducts: Product[];
  cart: CartItem[];
  customer: Customer | null;
  currentPath: string;
  themeBadge?: React.ReactNode;
  onNavigate: (path: string) => void;
  onOpenCartDrawer: () => void;
  onCustomerAuthSuccess: (customer: Customer, token: string) => void;
  onCustomerLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  variant = 'default',
  settings,
  collections,
  allProducts,
  cart,
  customer,
  currentPath,
  themeBadge,
  onNavigate,
  onOpenCartDrawer,
  onCustomerAuthSuccess,
  onCustomerLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [goalMenuOpen, setGoalMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [forgotInfo, setForgotInfo] = useState<{ message: string; zalo_url?: string } | null>(null);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const goalMenuRef = useRef<HTMLDivElement>(null);
  const megaMenuRef = useRef<HTMLDivElement>(null);

  const navCollections = useMemo(() => cleanNavCollections(collections), [collections]);
  const healthGoalStats = useMemo(() => getHealthGoalStats(allProducts), [allProducts]);
  const primaryHotlineDisplay = useMemo(() => {
    const first = (settings.hotlines || '').split(/\s*[-–|/]\s*/)[0]?.trim();
    return first || settings.primary_phone;
  }, [settings.hotlines, settings.primary_phone]);

  const liveSearchSuggestions = useMemo(() => {
    const q = normalizeVietnamese(searchQuery);
    if (q.length < 2) return [];
    return allProducts
      .filter((p) => {
        if (p.status !== 'active') return false;
        const hay = normalizeVietnamese(`${p.title} ${p.vendor} ${p.product_type} ${p.tags}`);
        return hay.includes(q);
      })
      .slice(0, 5);
  }, [allProducts, searchQuery]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (accountRef.current && !accountRef.current.contains(target)) setAccountDropdownOpen(false);
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(target))
      ) {
        setSearchFocused(false);
      }
      if (goalMenuRef.current && !goalMenuRef.current.contains(target)) setGoalMenuOpen(false);
      if (megaMenuRef.current && !megaMenuRef.current.contains(target)) setMegaMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    setMobileMenuOpen(false);
    onNavigate(q ? `/collections/all?q=${encodeURIComponent(q)}` : '/collections/all');
  };

  const handleCustomerAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authModalMode === 'login') {
        const res = await PhucThoApi.loginCustomer({
          email: authEmail,
          password: authPassword,
        });
        onCustomerAuthSuccess(res.customer, res.token);
      } else {
        const res = await PhucThoApi.registerCustomer({
          full_name: authName,
          email: authEmail,
          phone: authPhone,
          password: authPassword,
        });
        onCustomerAuthSuccess(res.customer, res.token);
      }
      setAuthModalMode(null);
      setAuthEmail('');
      setAuthPassword('');
      setAuthName('');
      setAuthPhone('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Không thể xác thực tài khoản.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setForgotInfo(null);
    const trimmed = authEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setForgotInfo({
        message:
          'Hiện hệ thống chưa gửi email tự động. Quý khách vui lòng nhắn Zalo hoặc gọi Hotline 0767.518.592 kèm SĐT đặt hàng để cửa hàng cấp lại mật khẩu trong 5 phút.',
        zalo_url: settings.zalo_url || 'https://zalo.me/0767518592',
      });
      return;
    }
    try {
      const res = await PhucThoApi.forgotPassword(trimmed);
      setForgotInfo(res);
    } catch {
      setForgotInfo({
        message:
          'Hiện hệ thống chưa gửi email tự động. Quý khách vui lòng nhắn Zalo hoặc gọi Hotline 0767.518.592 để được cấp lại mật khẩu ngay.',
        zalo_url: settings.zalo_url || 'https://zalo.me/0767518592',
      });
    }
  };

  const handleNavClick = (path: string) => {
    setGoalMenuOpen(false);
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
    setAccountDropdownOpen(false);
    setSearchFocused(false);
    onNavigate(path);
  };

  const isNavActive = (prefix: string) => {
    if (prefix === '/') return currentPath === '/';
    return currentPath.startsWith(prefix);
  };

  if (variant === 'checkout') {
    return (
      <header className="w-full bg-white sticky top-0 z-40 border-b border-[var(--border-subtle)] overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 h-[56px] flex items-center justify-between gap-2">
          <a
            href="/cart"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/cart');
            }}
            aria-label="Quay lại giỏ hàng Phúc Thọ"
            className="flex items-center gap-1.5 sm:gap-2 shrink-0 group min-h-[44px]"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </span>
            <span className="font-serif-display text-[16px] sm:text-[20px] font-bold tracking-wide text-[var(--color-primary)] whitespace-nowrap">
              PHÚC THỌ
            </span>
          </a>

          <div
            aria-label="Thanh toán an toàn"
            title="Thanh toán an toàn"
            className="min-w-0 overflow-hidden inline-flex items-center justify-center gap-1.5 text-[13px] sm:text-sm font-semibold text-[var(--color-primary)]"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden min-[400px]:inline truncate">Thanh toán an toàn</span>
          </div>

          <a
            href={`tel:${settings.primary_phone}`}
            onClick={() => track('generate_lead', { lead_source: 'checkout_header_hotline' })}
            aria-label="Gọi hotline hỗ trợ thanh toán"
            className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] min-h-[44px] px-1 whitespace-nowrap shrink-0"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="min-[400px]:hidden">Gọi</span>
            <span className="hidden min-[400px]:inline">Cần hỗ trợ?</span>
          </a>
        </div>
      </header>
    );
  }

  return (
    <header className="w-full bg-white sticky top-0 z-40 shadow-[0_1px_0_var(--border-subtle)]">
      {/* Khối 1A: Announcement Top Bar — Dynamic Primary Theme + Optional Theme Picker (ZERO /admin links) */}
      <div className="w-full bg-[var(--color-primary)] text-white text-[12px] leading-snug pt-themed">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 min-h-[36px] py-1.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Phone className="w-3.5 h-3.5 text-[#E8C9A6] shrink-0" aria-hidden="true" />
            <span className="truncate">
              <span className="hidden sm:inline">Tư vấn thực dưỡng miễn phí: </span>
              <a
                href={`tel:${settings.primary_phone}`}
                onClick={() => track('generate_lead', { lead_source: 'header_topbar_hotline' })}
                className="font-semibold text-white hover:underline tabular-nums"
              >
                <span className="sm:hidden">{primaryHotlineDisplay}</span>
                <span className="hidden sm:inline">{settings.hotlines}</span>
              </a>
            </span>
          </div>

          <div className="flex items-center gap-2.5 md:gap-4 shrink-0 text-white/90">
            {(() => {
              const freeshipThreshold = getFreeshipThreshold(settings);
              if (freeshipThreshold === null || freeshipThreshold <= 0) return null;
              return (
                <>
                  <span className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Truck className="w-3.5 h-3.5 text-[#E8C9A6]" aria-hidden="true" />
                    <span>Miễn phí vận chuyển cho đơn từ {formatVND(freeshipThreshold)}</span>
                  </span>
                  <span className="hidden lg:inline text-white/35" aria-hidden="true">
                    |
                  </span>
                </>
              );
            })()}
            <a
              href="/tra-cuu-don-hang"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('/tra-cuu-don-hang');
              }}
              className="hidden md:inline-flex items-center gap-1.5 font-medium text-white hover:text-[#F4D9B8] transition-colors whitespace-nowrap"
            >
              <PackageSearch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kiểm tra đơn hàng</span>
            </a>
            {themeBadge && (
              <span className="hidden md:inline-flex items-center gap-2.5">
                <span className="text-white/35" aria-hidden="true">
                  |
                </span>
                {themeBadge}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Khối 1B: Main Sticky Header */}
      <div className="w-full bg-white">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 h-[62px] sm:h-[70px] flex items-center justify-between gap-3 lg:gap-8">
          {/* Mobile menu button + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Mở menu danh mục"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-[var(--color-primary)] hover:bg-[var(--bg-surface)] rounded cursor-pointer shrink-0"
            >
              <Menu className="w-6 h-6" />
            </button>

            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('/');
              }}
              className="flex items-center gap-2 sm:gap-2.5 shrink-0 group"
            >
              <span className="w-8 h-8 sm:w-9 sm:h-9 bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0 pt-themed">
                <Leaf className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="font-serif-display text-[19px] sm:text-[23px] font-bold tracking-wide text-[var(--color-primary)] group-hover:text-[var(--color-primary-dark)] transition-colors">
                  PHÚC THỌ
                </span>
                <span className="text-[9.5px] sm:text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase mt-0.5">
                  Thực Dưỡng Hiện Đại
                </span>
              </div>
            </a>
          </div>

          {/* Desktop/Tablet Prominent Centered Search Bar with Live Autocomplete */}
          <div ref={searchBoxRef} className="hidden md:block flex-1 max-w-[540px] relative">
            <form onSubmit={handleSearchSubmit} className="flex w-full">
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Tìm gạo lứt, tương Tamari, trà dưỡng sinh hoặc theo nhu cầu..."
                aria-label="Tìm kiếm sản phẩm thực dưỡng"
                className="w-full h-[42px] pl-4 pr-3 text-[13.5px] bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-main)] placeholder:text-[var(--text-muted)]/75 focus:outline-none focus:bg-white focus:border-[var(--color-primary)] transition-colors"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="h-[42px] px-5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
                <span className="text-xs font-semibold hidden xl:inline">Tìm</span>
              </button>
            </form>

            {searchFocused && liveSearchSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[var(--border-subtle)] shadow-xl z-50 divide-y divide-[var(--border-subtle)]/60">
                {liveSearchSuggestions.map((p) => {
                  const thumb = resolveProductImageSrc(p.images[0]);
                  const pPrice = p.variants[0]?.price ?? 0;
                  return (
                    <a
                      key={p.id}
                      href={`/products/${p.handle}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        setSearchQuery('');
                        handleNavClick(`/products/${p.handle}`);
                      }}
                      className="flex items-center gap-3 p-2.5 hover:bg-[var(--bg-page)] transition-colors"
                    >
                      <img
                        src={thumb}
                        alt={formatProductTitle(p.title)}
                        className="w-11 h-11 object-contain bg-white border border-[var(--border-subtle)]/60 p-0.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                          {formatProductTitle(p.title)}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {p.vendor || 'Thực Dưỡng Phúc Thọ'}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[var(--color-accent)] tabular-nums shrink-0">
                        {formatVND(pPrice)}
                      </span>
                    </a>
                  );
                })}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="w-full py-2.5 text-center text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--bg-page)] cursor-pointer"
                >
                  Xem tất cả kết quả cho "{searchQuery.trim()}"
                </button>
              </div>
            )}
          </div>

          {/* Right Utilities: Account + Cart (ZERO /admin links) */}
          <div className="flex items-center gap-1.5 sm:gap-5 shrink-0">
            {/* Account */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                aria-label="Tài khoản khách hàng"
                onClick={() => {
                  setAccountDropdownOpen((prev) => !prev);
                }}
                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center sm:justify-start gap-2 text-[var(--text-main)] hover:text-[var(--color-primary)] transition-colors cursor-pointer py-1"
              >
                <User className="w-5 h-5 text-[var(--color-primary)]" />
                <div className="hidden xl:flex flex-col items-start leading-tight">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {customer ? 'Xin chào,' : 'Tài khoản'}
                  </span>
                  <span className="text-[13px] font-semibold max-w-[110px] truncate">
                    {customer ? customer.full_name : 'Đăng nhập'}
                  </span>
                </div>
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white border border-[var(--border-subtle)] shadow-xl p-4 z-50">
                  {customer ? (
                    <div className="space-y-3">
                      <div className="pb-2.5 border-b border-[var(--border-subtle)]">
                        <p className="text-sm font-bold text-[var(--color-primary)]">
                          {customer.full_name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {customer.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleNavClick('/tra-cuu-don-hang')}
                        className="w-full py-2 text-left text-xs font-medium text-[var(--text-main)] hover:text-[var(--color-primary)] cursor-pointer flex items-center gap-2"
                      >
                        <PackageSearch className="w-4 h-4 text-[var(--color-primary)]" />
                        <span>Tra cứu đơn hàng của tôi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onCustomerLogout();
                        }}
                        className="w-full py-2 text-left text-xs font-medium text-[var(--color-accent)] hover:underline flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[var(--color-primary)]">
                        Khách hàng Phúc Thọ
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          setAuthModalMode('login');
                        }}
                        className="w-full min-h-[40px] py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                      >
                        Đăng nhập
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          setAuthModalMode('register');
                        }}
                        className="w-full min-h-[40px] py-2 border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--bg-surface)] text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                      >
                        Tạo tài khoản mới
                      </button>
                      <div className="pt-2 border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          onClick={() => handleNavClick('/tra-cuu-don-hang')}
                          className="w-full text-left text-xs text-[var(--text-muted)] hover:text-[var(--color-primary)] flex items-center gap-1.5 cursor-pointer"
                        >
                          <PackageSearch className="w-3.5 h-3.5" />
                          <span>Kiểm tra đơn hàng không cần đăng nhập</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Cart — Opens Slide-out Cart Drawer */}
            <button
              type="button"
              aria-label="Mở giỏ hàng"
              onClick={() => {
                setAccountDropdownOpen(false);
                onOpenCartDrawer();
              }}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center sm:justify-start gap-2.5 text-[var(--text-main)] hover:text-[var(--color-primary)] transition-colors cursor-pointer py-1"
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5 text-[var(--color-primary)]" />
                <span
                  data-testid="header-cart-badge"
                  className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-accent)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                >
                  {totalItems}
                </span>
              </div>
              <div className="hidden sm:flex flex-col items-start leading-tight">
                <span className="text-[11px] text-[var(--text-muted)]">Giỏ hàng</span>
                <span className="text-[13px] font-bold text-[var(--color-primary)] tabular-nums">
                  {formatVND(cartSubtotal)}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Khối 1C: Streamlined 5-Item Desktop Navigation (Upgrade Plan v2) */}
      <nav
        aria-label="Điều hướng chính"
        className="hidden lg:block w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)]"
      >
        <div className="max-w-[1280px] mx-auto px-6 h-[48px] flex items-center gap-8 text-[14px] font-medium text-[var(--text-main)]">
          {/* 1. Mục tiêu sức khỏe (Dropdown 6 health_goal) */}
          <div
            ref={goalMenuRef}
            className="relative h-full flex items-center"
            onMouseEnter={() => {
              setGoalMenuOpen(true);
              setMegaMenuOpen(false);
            }}
            onMouseLeave={() => setGoalMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => setGoalMenuOpen((prev) => !prev)}
              className="h-full inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer font-semibold text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors"
            >
              <span>Mục tiêu sức khỏe</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${goalMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {goalMenuOpen && (
              <div className="absolute left-0 top-full w-[680px] bg-white border border-[var(--border-subtle)] shadow-2xl z-50 p-5">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    6 Nhóm Thực Dưỡng Theo Thể Trạng
                  </span>
                  <a
                    href="/collections/all"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick('/collections/all');
                    }}
                    className="text-xs font-semibold text-[var(--color-accent)] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Xem tất cả sản phẩm</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {healthGoalStats.map((g) => (
                    <a
                      key={g.slug}
                      href={`/collections/all?goal=${g.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavClick(`/collections/all?goal=${g.slug}`);
                      }}
                      className="p-3 border border-[var(--border-subtle)] hover:border-[var(--color-primary)] hover:bg-[var(--bg-page)] transition-colors group"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-[var(--color-primary)] group-hover:text-[var(--color-accent)] leading-snug">
                          {g.name}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums shrink-0">
                          {g.active_sku_count} món
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[var(--text-muted)] mt-1 line-clamp-1">
                        {g.highlight} · Chu kỳ {g.reorder_cycle_days} ngày
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Sản phẩm (Dropdown Tất cả sản phẩm & danh mục) */}
          <div
            ref={megaMenuRef}
            className="relative h-full flex items-center"
            onMouseEnter={() => {
              setMegaMenuOpen(true);
              setGoalMenuOpen(false);
            }}
            onMouseLeave={() => setMegaMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => handleNavClick('/collections/all')}
              className={`h-full inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isNavActive('/collections') && !currentPath.includes('combo-lieu-trinh')
                  ? 'text-[var(--color-primary)] font-semibold'
                  : 'hover:text-[var(--color-primary)]'
              }`}
            >
              <span>Sản phẩm</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {megaMenuOpen && (
              <div className="absolute left-0 top-full w-[320px] bg-white border border-[var(--border-subtle)] shadow-2xl z-50 p-4 space-y-1">
                <a
                  href="/collections/all"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick('/collections/all');
                  }}
                  className="flex items-center justify-between py-2 px-2.5 text-[13.5px] font-bold text-[var(--color-primary)] bg-[var(--bg-page)] hover:text-[var(--color-accent)] transition-colors"
                >
                  <span>Tất cả sản phẩm ({allProducts.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                {navCollections.map((col) => (
                  <a
                    key={col.id}
                    href={`/collections/${col.handle}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(`/collections/${col.handle}`);
                    }}
                    className="block py-2 px-2.5 text-[13.5px] text-[var(--text-main)] hover:bg-[var(--bg-page)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {col.title}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* 3. Combo Liệu Trình */}
          <a
            href="/collections/combo-lieu-trinh"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/collections/combo-lieu-trinh');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              currentPath.includes('combo-lieu-trinh')
                ? 'text-[var(--color-accent)] font-semibold'
                : 'hover:text-[var(--color-accent)]'
            }`}
          >
            Combo Liệu Trình
          </a>

          {/* 4. Cẩm Nang Thực Dưỡng */}
          <a
            href="/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/cam-nang-suc-khoe');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              isNavActive('/cam-nang-suc-khoe') || isNavActive('/blogs')
                ? 'text-[var(--color-primary)] font-semibold'
                : 'hover:text-[var(--color-primary)]'
            }`}
          >
            Cẩm Nang Sức Khỏe
          </a>

          {/* 4b. Thư Viện Video Thực Dưỡng */}
          <a
            href="/thu-vien-video-thuc-duong"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/thu-vien-video-thuc-duong');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              isNavActive('/thu-vien-video-thuc-duong') || isNavActive('/pages/thu-vien-video-thuc-duong')
                ? 'text-[var(--color-primary)] font-semibold'
                : 'hover:text-[var(--color-primary)]'
            }`}
          >
            Thư Viện Video
          </a>

          {/* 4c. Thư Viện Sách PDF Miễn Phí */}
          <a
            href="/thu-vien-sach-thuc-duong"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/thu-vien-sach-thuc-duong');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              isNavActive('/thu-vien-sach')
                ? 'text-[var(--color-primary)] font-semibold'
                : 'hover:text-[var(--color-primary)]'
            }`}
          >
            Thư Viện Sách
          </a>

          {/* 4d. Hỏi Nhanh Thực Dưỡng */}
          <a
            href="/hoi-nhanh"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/hoi-nhanh');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              isNavActive('/hoi-nhanh')
                ? 'text-[var(--color-primary)] font-semibold'
                : 'hover:text-[var(--color-primary)]'
            }`}
          >
            Hỏi Nhanh
          </a>

          {/* 5. Liên Hệ */}
          <a
            href="/lien-he"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/lien-he');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              currentPath === '/lien-he'
                ? 'text-[var(--color-primary)] font-semibold'
                : 'hover:text-[var(--color-primary)]'
            }`}
          >
            Liên Hệ
          </a>
        </div>
      </nav>

      {/* Mobile-First Thumb-Friendly Pill Search Bar (< 768px) */}
      <div
        ref={mobileSearchRef}
        className="md:hidden px-3.5 pb-3 pt-1 bg-white border-t border-[var(--border-subtle)]/60 relative"
      >
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center w-full rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)] focus-within:border-[var(--color-primary)] focus-within:bg-white overflow-hidden transition-colors"
        >
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Tìm gạo lứt, tương Tamari, trà dưỡng sinh..."
            aria-label="Tìm kiếm sản phẩm trên di động"
            className="w-full h-[40px] pl-4 pr-2 text-[13px] bg-transparent text-[var(--text-main)] placeholder:text-[var(--text-muted)]/75 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="h-[40px] px-4 bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {searchFocused && liveSearchSuggestions.length > 0 && (
          <div className="absolute left-3.5 right-3.5 top-full mt-1 bg-white border border-[var(--border-subtle)] shadow-xl z-50 divide-y divide-[var(--border-subtle)]/60 rounded-lg overflow-hidden">
            {liveSearchSuggestions.map((p) => {
              const thumb = resolveProductImageSrc(p.images[0]);
              const pPrice = p.variants[0]?.price ?? 0;
              return (
                <a
                  key={p.id}
                  href={`/products/${p.handle}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setSearchFocused(false);
                    setSearchQuery('');
                    handleNavClick(`/products/${p.handle}`);
                  }}
                  className="flex items-center gap-3 p-2.5 hover:bg-[var(--bg-page)] transition-colors"
                >
                  <img
                    src={thumb}
                    alt={formatProductTitle(p.title)}
                    className="w-10 h-10 object-contain bg-white border border-[var(--border-subtle)]/60 p-0.5 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                      {formatProductTitle(p.title)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[var(--color-accent)] tabular-nums shrink-0">
                    {formatVND(pPrice)}
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Navigation Drawer — ZERO /admin, ZERO expired promos */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[300px] max-w-[85vw] bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="p-4 bg-[var(--color-primary)] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-[#E8C9A6]" />
                <span className="font-serif-display font-bold tracking-wide">PHÚC THỌ</span>
              </div>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileMenuOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-4 flex-1 divide-y divide-[var(--border-subtle)]/70 text-sm">
              <button
                type="button"
                onClick={() => handleNavClick('/')}
                className="w-full min-h-[44px] py-2.5 text-left font-semibold text-[var(--color-primary)] cursor-pointer"
              >
                Trang chủ
              </button>

              <div className="py-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  Mục tiêu sức khỏe (6 nhóm)
                </p>
                <div className="space-y-1 pl-1">
                  {healthGoalStats.map((g) => (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => handleNavClick(`/collections/all?goal=${g.slug}`)}
                      className="flex items-center justify-between w-full min-h-[42px] py-1.5 text-left text-[13.5px] text-[var(--text-main)] hover:text-[var(--color-primary)] cursor-pointer"
                    >
                      <span className="font-medium pr-2">{g.shortName}</span>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                        {g.active_sku_count} món
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleNavClick('/collections/all')}
                className="w-full min-h-[44px] py-2.5 text-left font-semibold text-[var(--color-primary)] cursor-pointer"
              >
                Tất cả sản phẩm
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/collections/combo-lieu-trinh')}
                className="w-full min-h-[44px] py-2.5 text-left font-semibold text-[var(--color-accent)] cursor-pointer"
              >
                Combo Liệu Trình
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/cam-nang-suc-khoe')}
                className="w-full min-h-[44px] py-2.5 text-left font-medium text-[var(--text-main)] cursor-pointer"
              >
                Cẩm Nang Sức Khỏe
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/thu-vien-video-thuc-duong')}
                className="w-full min-h-[44px] py-2.5 text-left font-medium text-[var(--text-main)] cursor-pointer"
              >
                Thư Viện Video Thực Dưỡng
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/thu-vien-sach-thuc-duong')}
                className="w-full min-h-[44px] py-2.5 text-left font-medium text-[var(--text-main)] cursor-pointer"
              >
                Thư Viện Sách Thực Dưỡng (PDF)
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/hoi-nhanh')}
                className="w-full min-h-[44px] py-2.5 text-left font-semibold text-[var(--color-primary)] cursor-pointer"
              >
                Hỏi Nhanh Thực Dưỡng
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/tra-cuu-don-hang')}
                className="w-full min-h-[44px] py-2.5 text-left font-medium text-[var(--color-primary)] cursor-pointer"
              >
                Kiểm tra đơn hàng
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/lien-he')}
                className="w-full min-h-[44px] py-2.5 text-left font-medium text-[var(--text-main)] cursor-pointer"
              >
                Liên Hệ
              </button>
            </nav>

            <div className="p-4 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] text-xs space-y-1.5">
              <p className="font-semibold text-[var(--color-primary)]">
                Tư vấn thực dưỡng miễn phí
              </p>
              <a
                href={`tel:${settings.primary_phone}`}
                onClick={() => track('generate_lead', { lead_source: 'mobile_menu_hotline' })}
                className="block font-bold text-[var(--color-accent)] tabular-nums"
              >
                Gọi ngay: {settings.hotlines}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Customer Login / Register Modal */}
      {authModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white w-full max-w-md border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[var(--color-primary)] text-white flex items-center justify-between">
              <h3 className="font-serif-display font-bold text-base">
                {authModalMode === 'login' ? 'Đăng nhập tài khoản' : 'Đăng ký thành viên Phúc Thọ'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode(null);
                  setAuthError(null);
                }}
                className="cursor-pointer"
                aria-label="Đóng hộp thoại"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCustomerAuthSubmit} className="p-6 space-y-4">
              {authError && (
                <div className="p-3 bg-[var(--color-accent)]/10 border border-[var(--color-accent)] text-[var(--color-accent)] text-xs font-medium">
                  {authError}
                </div>
              )}

              {authModalMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Nguyễn Văn An"
                      className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="0908123456"
                      className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="khachhang@example.com"
                  className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)] mb-1">
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full h-11 px-3 text-sm border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              {authModalMode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleForgotPassword()}
                    className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              )}

              {forgotInfo && (
                <div className="p-3 bg-[#FAF8F4] border border-[#E5DEC9] text-xs text-[#2C2A26] space-y-2">
                  <p className="leading-relaxed">{forgotInfo.message}</p>
                  <a
                    href={forgotInfo.zalo_url || settings.zalo_url || 'https://zalo.me/0767518592'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[38px] px-3.5 bg-[#1E4D3B] hover:bg-[#163B2D] text-white font-bold"
                  >
                    Nhắn Zalo ngay
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[44px] py-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Đang xử lý...'
                  : authModalMode === 'login'
                    ? 'Đăng nhập'
                    : 'Tạo tài khoản'}
              </button>

              <p className="text-center text-xs text-[var(--text-muted)]">
                {authModalMode === 'login' ? (
                  <>
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthModalMode('register');
                        setAuthError(null);
                        setForgotInfo(null);
                      }}
                      className="text-[var(--color-primary)] font-semibold hover:underline cursor-pointer"
                    >
                      Đăng ký ngay
                    </button>
                  </>
                ) : (
                  <>
                    Đã có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthModalMode('login');
                        setAuthError(null);
                        setForgotInfo(null);
                      }}
                      className="text-[var(--color-primary)] font-semibold hover:underline cursor-pointer"
                    >
                      Đăng nhập
                    </button>
                  </>
                )}
              </p>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
