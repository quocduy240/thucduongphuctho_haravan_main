import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  User,
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
  Trash2,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import type {
  StoreSettings,
  Collection,
  Product,
  CartItem,
  Customer,
} from '../types/haravan';
import { formatVND } from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalog';
import { HaravanApi } from '../services/api';

interface HeaderProps {
  settings: StoreSettings;
  collections: Collection[];
  cart: CartItem[];
  customer: Customer | null;
  onNavigate: (path: string) => void;
  onRemoveCartItem: (variantId: number) => void;
  onUpdateCartQty: (variantId: number, quantity: number) => void;
  onCustomerAuthSuccess: (customer: Customer, token: string) => void;
  onCustomerLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  collections,
  cart,
  customer,
  onNavigate,
  onRemoveCartItem,
  onUpdateCartQty,
  onCustomerAuthSuccess,
  onCustomerLogout,
}) => {
  const [isSticky, setIsSticky] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showMiniCart, setShowMiniCart] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [mobileSubmenuOpen, setMobileSubmenuOpen] = useState(true);

  // Account Form state
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const accountContainerRef = useRef<HTMLDivElement>(null);
  const cartContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 150);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (accountContainerRef.current && !accountContainerRef.current.contains(e.target as Node)) {
        setShowAccountDropdown(false);
      }
      if (cartContainerRef.current && !cartContainerRef.current.contains(e.target as Node)) {
        setShowMiniCart(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await HaravanApi.searchProducts(q);
        setSearchResults(res);
        setShowSearchDropdown(true);
      } catch {
        setSearchResults([]);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const totalCartQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSearchDropdown(false);
    if (searchQuery.trim()) {
      onNavigate(`/collections/all?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      onNavigate('/collections/all');
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);
    try {
      if (authTab === 'login') {
        const res = await HaravanApi.loginCustomer({
          email: authEmail,
          password: authPassword,
        });
        onCustomerAuthSuccess(res.customer, res.token);
        setShowAccountDropdown(false);
      } else if (authTab === 'register') {
        const res = await HaravanApi.registerCustomer({
          full_name: authFullName,
          email: authEmail,
          phone: authPhone,
          password: authPassword,
        });
        onCustomerAuthSuccess(res.customer, res.token);
        setShowAccountDropdown(false);
      } else {
        const res = await HaravanApi.forgotPassword(authEmail);
        setAuthMessage(res.message);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <>
      {/* 1. Topbar (Announcement Bar) */}
      <div className="w-full bg-[#00A63F] text-white min-h-[36px] px-4 py-1.5 flex items-center justify-between text-[13px]">
        <div className="hidden md:block w-32" />
        <p className="text-center font-medium tracking-wide mx-auto">
          {settings.topbar_text}
        </p>
        <div className="w-auto md:w-32 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold bg-white/15 hover:bg-white/25 px-2.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Quản trị</span>
          </button>
        </div>
      </div>

      {/* 2. Main 2-Tier Header + Sticky Compact Header */}
      <header
        className={`w-full bg-white border-b border-[#E5E5E5] transition-shadow z-40 ${
          isSticky ? 'sticky top-0 shadow-md' : 'relative'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-6">
          {/* Tier 1: Logo - Live Search - Account & Cart */}
          <div className="flex items-center justify-between gap-4 py-3.5 md:py-4">
            {/* Mobile Menu Button & Left Brand Logo */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowMobileMenu(true)}
                className="lg:hidden p-2 text-[#1E3A5F] hover:text-[#00A63F] cursor-pointer"
                aria-label="Mở menu danh mục"
              >
                <Menu className="w-6 h-6" />
              </button>

              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="text-[26px] md:text-[31px] font-extrabold uppercase tracking-[1px] text-[#00A63F] whitespace-nowrap shrink-0 leading-none"
              >
                {settings.brand_name}
              </a>
            </div>

            {/* Center: Search Box (or compact nav when sticky on large desktop) */}
            <div
              ref={searchContainerRef}
              className="hidden md:block relative flex-1 max-w-[580px] mx-4"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-stretch w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchResults.length > 0) setShowSearchDropdown(true);
                  }}
                  placeholder="Tìm kiếm sản phẩm..."
                  aria-label="Tìm kiếm sản phẩm"
                  className="w-full h-[40px] px-4 text-[14px] text-[#252A2B] placeholder-[#939393] bg-white border border-r-0 border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  className="h-[40px] px-5 bg-[#00A63F] hover:bg-[#008A34] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* Live Search Dropdown */}
              {showSearchDropdown && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E5E5E5] shadow-lg z-50 max-h-[380px] overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <div className="p-4 text-sm text-[#939393] text-center">
                      Không tìm thấy sản phẩm phù hợp với &ldquo;{searchQuery}&rdquo;
                    </div>
                  ) : (
                    <div>
                      <div className="px-3 py-2 bg-[#F8F9FA] border-b border-[#EDEDED] text-xs font-bold text-[#1E3A5F] uppercase">
                        Sản phẩm gợi ý ({searchResults.length})
                      </div>
                      {searchResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setShowSearchDropdown(false);
                            onNavigate(`/products/${item.handle}`);
                          }}
                          className="w-full px-3 py-2.5 flex items-center gap-3 hover:bg-[#F8F9FA] border-b border-[#EDEDED] last:border-b-0 text-left cursor-pointer"
                        >
                          {item.images[0] ? (
                            <img
                              src={resolveProductImageSrc(item.images[0])}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const fb = item.images[0]?.fallback_src;
                                if (fb && e.currentTarget.src !== fb) {
                                  e.currentTarget.src = fb;
                                }
                              }}
                              className="w-11 h-11 object-contain border border-[#EDEDED] bg-white shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 border border-[#EDEDED] bg-[#F8F9FA] shrink-0 flex items-center justify-center text-[10px] text-[#939393] font-bold">
                              N/A
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[#252A2B] truncate">
                              {item.title}
                            </p>
                            <p className="text-xs font-bold text-[#F94C43] tabular-nums">
                              {formatVND(item.variants[0]?.price || 0)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Account Cluster & Cart Cluster */}
            <div className="flex items-center gap-5 shrink-0">
              {/* Account Cluster */}
              <div ref={accountContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowAccountDropdown((prev) => !prev);
                    setShowMiniCart(false);
                  }}
                  className="flex items-center gap-2.5 text-left group cursor-pointer"
                  aria-label="Tài khoản của tôi"
                >
                  <span className="w-9 h-9 rounded-full border border-[#00A63F] flex items-center justify-center text-[#00A63F] group-hover:bg-[#00A63F] group-hover:text-white transition-colors shrink-0">
                    <User className="w-4 h-4" />
                  </span>
                  <div className="hidden sm:block leading-tight">
                    <p className="text-[12px] text-[#252A2B]">
                      {customer ? 'Xin chào,' : 'Đăng nhập / Đăng ký'}
                    </p>
                    <p className="text-[13px] font-semibold text-[#1E3A5F] flex items-center gap-1">
                      <span className="truncate max-w-[120px]">
                        {customer ? customer.full_name : 'Tài khoản của tôi'}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </p>
                  </div>
                </button>

                {/* Account Dropdown Modal */}
                {showAccountDropdown && (
                  <div className="absolute right-0 top-full mt-2 w-[320px] bg-white border border-[#E5E5E5] shadow-xl p-5 z-50">
                    {customer ? (
                      <div className="space-y-3">
                        <div className="border-b border-[#EDEDED] pb-3">
                          <p className="text-sm font-bold text-[#1E3A5F]">{customer.full_name}</p>
                          <p className="text-xs text-[#939393]">{customer.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountDropdown(false);
                            onNavigate('/admin');
                          }}
                          className="w-full py-2 px-3 text-xs font-bold text-[#1E3A5F] bg-[#F8F9FA] hover:bg-[#EDEDED] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#00A63F]" />
                          <span>Mở trang Quản trị Haravan (/admin)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onCustomerLogout();
                            setShowAccountDropdown(false);
                          }}
                          className="w-full py-2 px-3 text-xs font-bold text-white bg-[#F94C43] hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex border-b border-[#EDEDED] mb-4 text-xs font-bold uppercase">
                          <button
                            type="button"
                            onClick={() => {
                              setAuthTab('login');
                              setAuthError(null);
                              setAuthMessage(null);
                            }}
                            className={`flex-1 pb-2 text-center cursor-pointer ${
                              authTab === 'login'
                                ? 'text-[#00A63F] border-b-2 border-[#00A63F]'
                                : 'text-[#939393]'
                            }`}
                          >
                            Đăng nhập
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthTab('register');
                              setAuthError(null);
                              setAuthMessage(null);
                            }}
                            className={`flex-1 pb-2 text-center cursor-pointer ${
                              authTab === 'register'
                                ? 'text-[#00A63F] border-b-2 border-[#00A63F]'
                                : 'text-[#939393]'
                            }`}
                          >
                            Tạo tài khoản
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthTab('forgot');
                              setAuthError(null);
                              setAuthMessage(null);
                            }}
                            className={`flex-1 pb-2 text-center cursor-pointer ${
                              authTab === 'forgot'
                                ? 'text-[#00A63F] border-b-2 border-[#00A63F]'
                                : 'text-[#939393]'
                            }`}
                          >
                            Quên MK
                          </button>
                        </div>

                        {authError && (
                          <div className="mb-3 p-2.5 bg-[#F94C43]/10 text-[#F94C43] text-xs font-medium">
                            {authError}
                          </div>
                        )}
                        {authMessage && (
                          <div className="mb-3 p-2.5 bg-[#00A63F]/10 text-[#00A63F] text-xs font-medium">
                            {authMessage}
                          </div>
                        )}

                        <form onSubmit={handleAuthSubmit} className="space-y-3">
                          {authTab === 'register' && (
                            <>
                              <input
                                type="text"
                                required
                                value={authFullName}
                                onChange={(e) => setAuthFullName(e.target.value)}
                                placeholder="Họ và tên của bạn"
                                className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                              />
                              <input
                                type="tel"
                                value={authPhone}
                                onChange={(e) => setAuthPhone(e.target.value)}
                                placeholder="Số điện thoại"
                                className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                              />
                            </>
                          )}
                          <input
                            type="email"
                            required
                            value={authEmail}
                            onChange={(e) => setAuthEmail(e.target.value)}
                            placeholder="Địa chỉ Email"
                            className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                          />
                          {authTab !== 'forgot' && (
                            <input
                              type="password"
                              required
                              value={authPassword}
                              onChange={(e) => setAuthPassword(e.target.value)}
                              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                              className="w-full h-9 px-3 text-xs border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                            />
                          )}
                          <button
                            type="submit"
                            disabled={authLoading}
                            className="w-full py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            {authLoading
                              ? 'Đang xử lý...'
                              : authTab === 'login'
                              ? 'ĐĂNG NHẬP'
                              : authTab === 'register'
                              ? 'TẠO TÀI KHOẢN'
                              : 'KHÔI PHỤC MẬT KHẨU'}
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cart Cluster */}
              <div ref={cartContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowMiniCart((prev) => !prev);
                    setShowAccountDropdown(false);
                  }}
                  className="flex items-center gap-2.5 group cursor-pointer"
                  aria-label={`Giỏ hàng (${totalCartQty} sản phẩm)`}
                >
                  <div className="relative w-9 h-9 rounded-full border border-[#00A63F] flex items-center justify-center text-[#00A63F] group-hover:bg-[#00A63F] group-hover:text-white transition-colors shrink-0">
                    <ShoppingBag className="w-4 h-4" />
                    <span
                      data-testid="cart-badge-count"
                      className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F94C43] text-white text-[11px] font-bold flex items-center justify-center tabular-nums"
                    >
                      {totalCartQty}
                    </span>
                  </div>
                  <span className="hidden sm:inline text-[14px] font-semibold text-[#1E3A5F]">
                    Giỏ hàng
                  </span>
                </button>

                {/* Mini-Cart Dropdown */}
                {showMiniCart && (
                  <div className="absolute right-0 top-full mt-2 w-[340px] sm:w-[370px] bg-white border border-[#E5E5E5] shadow-xl p-4 z-50">
                    <div className="pb-2.5 mb-3 border-b border-[#EDEDED] flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                        GIỎ HÀNG CỦA BẠN ({totalCartQty})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMiniCart(false)}
                        className="text-[#939393] hover:text-[#252A2B] cursor-pointer"
                        aria-label="Đóng giỏ hàng"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {cart.length === 0 ? (
                      <div className="py-8 text-center text-sm text-[#939393]">
                        Hiện chưa có sản phẩm trong giỏ hàng
                      </div>
                    ) : (
                      <>
                        <div className="max-h-[260px] overflow-y-auto divide-y divide-[#EDEDED]">
                          {cart.map((item) => (
                            <div key={item.variant_id} className="py-3 flex items-start gap-3">
                              <img
                                src={item.image_src}
                                alt={item.title}
                                className="w-14 h-14 object-contain border border-[#EDEDED] bg-[#FAFBF9] shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-[#252A2B] truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-[#939393] mt-0.5">
                                  {item.variant_title}
                                </p>
                                <div className="mt-1.5 flex items-center justify-between">
                                  <div className="inline-flex items-center border border-[#E5E5E5]">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateCartQty(item.variant_id, item.quantity - 1)
                                      }
                                      className="w-6 h-6 text-xs font-bold text-[#1E3A5F] hover:bg-[#F2F2F2] cursor-pointer"
                                      aria-label="Giảm số lượng"
                                    >
                                      -
                                    </button>
                                    <span className="px-2 text-xs font-semibold tabular-nums">
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateCartQty(item.variant_id, item.quantity + 1)
                                      }
                                      className="w-6 h-6 text-xs font-bold text-[#1E3A5F] hover:bg-[#F2F2F2] cursor-pointer"
                                      aria-label="Tăng số lượng"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <span className="text-xs font-bold text-[#F94C43] tabular-nums">
                                    {formatVND(item.price * item.quantity)}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveCartItem(item.variant_id)}
                                className="text-[#939393] hover:text-[#F94C43] p-1 cursor-pointer"
                                aria-label={`Xóa ${item.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 mt-2 border-t border-[#EDEDED]">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase text-[#1E3A5F]">
                              TỔNG TIỀN:
                            </span>
                            <span className="text-base font-extrabold text-[#F94C43] tabular-nums">
                              {formatVND(totalCartPrice)}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setShowMiniCart(false);
                                onNavigate('/cart');
                              }}
                              className="py-2.5 px-3 text-xs font-bold uppercase text-[#1E3A5F] border border-[#1E3A5F] hover:bg-[#F8F9FA] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Xem giỏ hàng
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowMiniCart(false);
                                onNavigate('/checkout');
                              }}
                              className="py-2.5 px-3 text-xs font-bold uppercase text-white bg-[#00A63F] hover:bg-[#008A34] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Thanh toán
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Search Box */}
          <div className="md:hidden pb-3">
            <form onSubmit={handleSearchSubmit} className="flex items-stretch w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm sản phẩm..."
                aria-label="Tìm kiếm sản phẩm trên di động"
                className="w-full h-9 px-3 text-xs text-[#252A2B] placeholder-[#939393] bg-white border border-r-0 border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm trên di động"
                className="h-9 px-4 bg-[#00A63F] text-white flex items-center justify-center"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Tier 2: Desktop Horizontal Navigation Bar (5 Main Items) */}
          <nav
            aria-label="Menu chính"
            className="hidden lg:flex items-center gap-8 py-2.5 border-t border-[#EDEDED] text-[14px] md:text-[15px] font-medium text-[#1E3A5F]"
          >
            <a
              href="#/collections/khuyen-mai"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/collections/khuyen-mai');
              }}
              className="hover:text-[#00A63F] transition-colors whitespace-nowrap shrink-0"
            >
              Khuyến Mãi
            </a>

            {/* Dropdown Item: Thực Phẩm Thực Dưỡng v (6 Subcategories) */}
            <div
              className="relative"
              onMouseEnter={() => setShowCategoryDropdown(true)}
              onMouseLeave={() => setShowCategoryDropdown(false)}
            >
              <button
                type="button"
                onClick={() => onNavigate('/collections/all')}
                aria-expanded={showCategoryDropdown}
                className="flex items-center gap-1.5 hover:text-[#00A63F] transition-colors py-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Thực Phẩm Thực Dưỡng</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    showCategoryDropdown ? 'rotate-180 text-[#00A63F]' : ''
                  }`}
                />
              </button>

              {showCategoryDropdown && (
                <div className="absolute left-0 top-full w-[320px] bg-white border border-[#E5E5E5] shadow-lg py-2 z-50">
                  {collections.map((col) => (
                    <a
                      key={col.id}
                      href={`#/collections/${col.handle}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setShowCategoryDropdown(false);
                        onNavigate(`/collections/${col.handle}`);
                      }}
                      className="block px-4 py-2.5 text-[14px] text-[#1E3A5F] hover:text-[#00A63F] hover:bg-[#F8F9FA] border-b border-[#EDEDED] last:border-b-0 transition-colors"
                    >
                      {col.title}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <a
              href="#/blogs/cam-nang-suc-khoe"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/blogs/cam-nang-suc-khoe');
              }}
              className="hover:text-[#00A63F] transition-colors whitespace-nowrap shrink-0"
            >
              Cẩm Nang Sức Khỏe
            </a>

            <a
              href="#/lien-he"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/lien-he');
              }}
              className="hover:text-[#00A63F] transition-colors whitespace-nowrap shrink-0"
            >
              Liên Hệ
            </a>

            <a
              href="#/collections/khuyen-mai-30-04-2026"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/collections/khuyen-mai-30-04-2026');
              }}
              className="text-[#F94C43] font-semibold hover:text-[#00A63F] transition-colors whitespace-nowrap shrink-0"
            >
              Khuyến Mãi 30/04/2026
            </a>
          </nav>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {showMobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setShowMobileMenu(false)}
          />
          <div className="relative w-[290px] max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            <div className="p-4 bg-[#00A63F] text-white flex items-center justify-between">
              <span className="font-extrabold text-lg tracking-wider uppercase">
                {settings.brand_name}
              </span>
              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                aria-label="Đóng menu"
                className="p-1 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="divide-y divide-[#EDEDED] text-[14px] font-medium text-[#1E3A5F]">
              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  onNavigate('/collections/khuyen-mai');
                }}
                className="w-full px-4 py-3 text-left hover:bg-[#F8F9FA]"
              >
                Khuyến Mãi
              </button>

              <div>
                <button
                  type="button"
                  onClick={() => setMobileSubmenuOpen((prev) => !prev)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-[#F8F9FA]"
                >
                  <span>Thực Phẩm Thực Dưỡng</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      mobileSubmenuOpen ? 'rotate-180 text-[#00A63F]' : ''
                    }`}
                  />
                </button>
                {mobileSubmenuOpen && (
                  <div className="bg-[#F8F9FA] pl-6 pr-4 py-1 divide-y divide-[#EDEDED]">
                    {collections.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setShowMobileMenu(false);
                          onNavigate(`/collections/${col.handle}`);
                        }}
                        className="w-full py-2.5 text-left text-[13px] text-[#252A2B] hover:text-[#00A63F]"
                      >
                        {col.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  onNavigate('/blogs/cam-nang-suc-khoe');
                }}
                className="w-full px-4 py-3 text-left hover:bg-[#F8F9FA]"
              >
                Cẩm Nang Sức Khỏe
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  onNavigate('/lien-he');
                }}
                className="w-full px-4 py-3 text-left hover:bg-[#F8F9FA]"
              >
                Liên Hệ
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  onNavigate('/collections/khuyen-mai-30-04-2026');
                }}
                className="w-full px-4 py-3 text-left font-bold text-[#F94C43] hover:bg-[#F8F9FA]"
              >
                Khuyến Mãi 30/04/2026
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  onNavigate('/admin');
                }}
                className="w-full px-4 py-3 text-left font-bold text-[#00A63F] hover:bg-[#F8F9FA]"
              >
                Quản Trị Cửa Hàng (/admin)
              </button>
            </nav>
          </div>
        </div>
      )}
    </>
  );
};
