import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  User,
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
  Phone,
  Trash2,
  LogOut,
  Truck,
  PackageSearch,
  Leaf,
  ArrowRight,
} from 'lucide-react';
import type { StoreSettings, Collection, CartItem, Customer, Product } from '../types/haravan';
import {
  formatVND,
  cleanNavCollections,
  formatProductTitle,
  normalizeVietnamese,
} from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalog';
import { HEALTH_NEED_SOLUTIONS } from '../data/upgradeContent';
import { HaravanApi } from '../services/api';

interface HeaderProps {
  settings: StoreSettings;
  collections: Collection[];
  allProducts: Product[];
  cart: CartItem[];
  customer: Customer | null;
  currentPath: string;
  onNavigate: (path: string) => void;
  onRemoveCartItem: (variantId: number) => void;
  onUpdateCartQty: (variantId: number, qty: number) => void;
  onCustomerAuthSuccess: (customer: Customer, token: string) => void;
  onCustomerLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  collections,
  allProducts,
  cart,
  customer,
  currentPath,
  onNavigate,
  onRemoveCartItem,
  onUpdateCartQty,
  onCustomerAuthSuccess,
  onCustomerLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [cartDropdownOpen, setCartDropdownOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const megaMenuRef = useRef<HTMLDivElement>(null);

  const navCollections = useMemo(() => cleanNavCollections(collections), [collections]);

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
      if (cartRef.current && !cartRef.current.contains(target)) setCartDropdownOpen(false);
      if (accountRef.current && !accountRef.current.contains(target)) setAccountDropdownOpen(false);
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) setSearchFocused(false);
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
        const res = await HaravanApi.loginCustomer({
          email: authEmail,
          password: authPassword,
        });
        onCustomerAuthSuccess(res.customer, res.token);
      } else {
        const res = await HaravanApi.registerCustomer({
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

  const handleNavClick = (path: string) => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
    setCartDropdownOpen(false);
    setAccountDropdownOpen(false);
    onNavigate(path);
  };

  const isNavActive = (prefix: string) => {
    if (prefix === '/') return currentPath === '/';
    return currentPath.startsWith(prefix);
  };

  return (
    <header className="w-full bg-white sticky top-0 z-40 shadow-[0_1px_0_#E5E0D5]">
      {/* Khối 1A: Announcement Top Bar (#1E4D3B) — ZERO /admin links */}
      <div className="w-full bg-[#1E4D3B] text-white text-[12px] leading-snug">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 min-h-[36px] py-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Phone className="w-3.5 h-3.5 text-[#E8C9A6] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Tư vấn thực dưỡng miễn phí:{' '}
              <a
                href={`tel:${settings.primary_phone}`}
                className="font-semibold text-white hover:underline tabular-nums"
              >
                {settings.hotlines}
              </a>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0 text-white/90">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Truck className="w-3.5 h-3.5 text-[#E8C9A6]" aria-hidden="true" />
              <span>Miễn phí vận chuyển cho đơn từ 500.000₫</span>
            </span>
            <span className="text-white/35" aria-hidden="true">
              |
            </span>
            <a
              href="/tra-cuu-don-hang"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('/tra-cuu-don-hang');
              }}
              className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#F4D9B8] transition-colors whitespace-nowrap"
            >
              <PackageSearch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kiểm tra đơn hàng</span>
            </a>
          </div>
        </div>
      </div>

      {/* Khối 1B: Main Sticky Header (~72px) */}
      <div className="w-full bg-white">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 h-[70px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Mobile menu button */}
          <button
            type="button"
            aria-label="Mở menu danh mục"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 text-[#1E4D3B] hover:bg-[#F7F4EE] rounded cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Brand Identity */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/');
            }}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <span className="w-9 h-9 bg-[#1E4D3B] text-[#F7F4EE] flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-serif-display text-[21px] sm:text-[23px] font-bold tracking-wide text-[#1E4D3B] group-hover:text-[#15382B] transition-colors">
                PHÚC THỌ
              </span>
              <span className="text-[10px] font-semibold tracking-[0.14em] text-[#5C646D] uppercase mt-0.5">
                Thực Dưỡng Hiện Đại
              </span>
            </div>
          </a>

          {/* Prominent Centered Search Bar with Live Autocomplete */}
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
                className="w-full h-[42px] pl-4 pr-3 text-[13.5px] bg-[#F7F4EE] border border-[#DFD8CA] text-[#22252A] placeholder:text-[#7A8189] focus:outline-none focus:bg-white focus:border-[#1E4D3B] transition-colors"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="h-[42px] px-5 bg-[#1E4D3B] hover:bg-[#15382B] text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
                <span className="text-xs font-semibold hidden xl:inline">Tìm</span>
              </button>
            </form>

            {searchFocused && liveSearchSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E5E0D5] shadow-xl z-50 divide-y divide-[#F0ECE3]">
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
                      className="flex items-center gap-3 p-2.5 hover:bg-[#F7F4EE] transition-colors"
                    >
                      <img
                        src={thumb}
                        alt={formatProductTitle(p.title)}
                        className="w-11 h-11 object-contain bg-white border border-[#EFECE4] p-0.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#22252A] truncate">
                          {formatProductTitle(p.title)}
                        </p>
                        <p className="text-[11px] text-[#5C646D] truncate">
                          {p.vendor || 'Thực Dưỡng Phúc Thọ'}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#C85A32] tabular-nums shrink-0">
                        {formatVND(pPrice)}
                      </span>
                    </a>
                  );
                })}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="w-full py-2.5 text-center text-xs font-semibold text-[#1E4D3B] hover:bg-[#F7F4EE] cursor-pointer"
                >
                  Xem tất cả kết quả cho "{searchQuery.trim()}"
                </button>
              </div>
            )}
          </div>

          {/* Right Utilities: Account + Cart (ZERO /admin links) */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {/* Account */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountDropdownOpen((prev) => !prev);
                  setCartDropdownOpen(false);
                }}
                className="flex items-center gap-2 text-[#22252A] hover:text-[#1E4D3B] transition-colors cursor-pointer py-1"
              >
                <User className="w-5 h-5 text-[#1E4D3B]" />
                <div className="hidden xl:flex flex-col items-start leading-tight">
                  <span className="text-[11px] text-[#5C646D]">
                    {customer ? 'Xin chào,' : 'Tài khoản'}
                  </span>
                  <span className="text-[13px] font-semibold max-w-[110px] truncate">
                    {customer ? customer.full_name : 'Đăng nhập'}
                  </span>
                </div>
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white border border-[#E5E0D5] shadow-xl p-4 z-50">
                  {customer ? (
                    <div className="space-y-3">
                      <div className="pb-2.5 border-b border-[#EFECE4]">
                        <p className="text-sm font-bold text-[#1E4D3B]">{customer.full_name}</p>
                        <p className="text-xs text-[#5C646D] truncate">{customer.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleNavClick('/tra-cuu-don-hang')}
                        className="w-full py-2 text-left text-xs font-medium text-[#22252A] hover:text-[#1E4D3B] cursor-pointer flex items-center gap-2"
                      >
                        <PackageSearch className="w-4 h-4 text-[#1E4D3B]" />
                        <span>Tra cứu đơn hàng của tôi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onCustomerLogout();
                        }}
                        className="w-full py-2 text-left text-xs font-medium text-[#C85A32] hover:underline flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#1E4D3B]">
                        Khách hàng Phúc Thọ
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          setAuthModalMode('login');
                        }}
                        className="w-full py-2.5 bg-[#1E4D3B] hover:bg-[#15382B] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                      >
                        Đăng nhập
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          setAuthModalMode('register');
                        }}
                        className="w-full py-2.5 border border-[#1E4D3B] text-[#1E4D3B] hover:bg-[#F7F4EE] text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                      >
                        Tạo tài khoản mới
                      </button>
                      <div className="pt-2 border-t border-[#EFECE4]">
                        <button
                          type="button"
                          onClick={() => handleNavClick('/tra-cuu-don-hang')}
                          className="w-full text-left text-xs text-[#5C646D] hover:text-[#1E4D3B] flex items-center gap-1.5 cursor-pointer"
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

            {/* Cart + Mini-Cart Dropdown */}
            <div ref={cartRef} className="relative">
              <button
                type="button"
                aria-label="Mở giỏ hàng"
                onClick={() => {
                  setCartDropdownOpen((prev) => !prev);
                  setAccountDropdownOpen(false);
                }}
                className="flex items-center gap-2 text-[#22252A] hover:text-[#1E4D3B] transition-colors cursor-pointer py-1"
              >
                <div className="relative">
                  <ShoppingBag className="w-5 h-5 text-[#1E4D3B]" />
                  <span
                    data-testid="header-cart-badge"
                    className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C85A32] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                  >
                    {totalItems}
                  </span>
                </div>
                <div className="hidden sm:flex flex-col items-start leading-tight">
                  <span className="text-[11px] text-[#5C646D]">Giỏ hàng</span>
                  <span className="text-[13px] font-bold text-[#1E4D3B] tabular-nums">
                    {formatVND(cartSubtotal)}
                  </span>
                </div>
              </button>

              {cartDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-[330px] sm:w-[370px] bg-white border border-[#E5E0D5] shadow-2xl z-50">
                  <div className="px-4 py-3 bg-[#F7F4EE] border-b border-[#E5E0D5] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1E4D3B] uppercase tracking-wider">
                      Giỏ hàng ({totalItems} sản phẩm)
                    </span>
                    <button
                      type="button"
                      onClick={() => setCartDropdownOpen(false)}
                      className="text-[#5C646D] hover:text-[#22252A] cursor-pointer"
                      aria-label="Đóng giỏ hàng"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {cart.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <ShoppingBag className="w-9 h-9 text-[#B9B2A4] mx-auto" />
                      <p className="text-sm text-[#5C646D]">Giỏ hàng của bạn đang trống.</p>
                      <button
                        type="button"
                        onClick={() => handleNavClick('/collections/all')}
                        className="px-5 py-2 bg-[#1E4D3B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Khám phá sản phẩm
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="max-h-[290px] overflow-y-auto divide-y divide-[#EFECE4]">
                        {cart.map((item) => (
                          <div key={item.variant_id} className="p-3.5 flex gap-3 items-start">
                            <img
                              src={item.image_src || resolveProductImageSrc(null)}
                              alt={formatProductTitle(item.title)}
                              className="w-14 h-14 object-contain border border-[#EFECE4] bg-white p-1 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <a
                                href={`/products/${item.handle}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleNavClick(`/products/${item.handle}`);
                                }}
                                className="text-xs font-semibold text-[#22252A] hover:text-[#1E4D3B] line-clamp-2"
                              >
                                {formatProductTitle(item.title)}
                              </a>
                              <p className="text-[11px] text-[#5C646D] mt-0.5">
                                {item.variant_title}
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <div className="inline-flex items-center border border-[#DFD8CA]">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateCartQty(item.variant_id, item.quantity - 1)}
                                    className="w-6 h-6 text-xs text-[#22252A] hover:bg-[#F7F4EE] cursor-pointer"
                                  >
                                    -
                                  </button>
                                  <span className="px-2 text-xs font-semibold tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateCartQty(item.variant_id, item.quantity + 1)}
                                    className="w-6 h-6 text-xs text-[#22252A] hover:bg-[#F7F4EE] cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                                <span className="text-xs font-bold text-[#C85A32] tabular-nums">
                                  {formatVND(item.price * item.quantity)}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Xóa ${item.title}`}
                                  onClick={() => onRemoveCartItem(item.variant_id)}
                                  className="text-[#8A9199] hover:text-[#C85A32] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Freeship nudge */}
                      <div className="px-4 py-2 bg-[#F7F4EE] border-t border-[#E5E0D5] text-[11px] text-[#1E4D3B]">
                        {cartSubtotal >= 500000 ? (
                          <span className="font-semibold">
                            Đơn hàng đã đủ điều kiện Miễn phí vận chuyển!
                          </span>
                        ) : (
                          <span>
                            Mua thêm{' '}
                            <strong className="text-[#C85A32] tabular-nums">
                              {formatVND(500000 - cartSubtotal)}
                            </strong>{' '}
                            để được miễn phí vận chuyển.
                          </span>
                        )}
                      </div>

                      <div className="p-4 border-t border-[#E5E0D5] space-y-3 bg-white">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-[#5C646D]">Tạm tính:</span>
                          <span className="text-base font-bold text-[#C85A32] tabular-nums">
                            {formatVND(cartSubtotal)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleNavClick('/cart')}
                            className="py-2.5 border border-[#1E4D3B] text-[#1E4D3B] hover:bg-[#F7F4EE] text-xs font-semibold cursor-pointer"
                          >
                            Xem giỏ hàng
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNavClick('/checkout')}
                            className="py-2.5 bg-[#C85A32] hover:bg-[#A94724] text-white text-xs font-semibold cursor-pointer"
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
      </div>

      {/* Khối 1C: Clean Single-Row Desktop Navigation (ZERO expired promos, ZERO duplicates) */}
      <nav
        aria-label="Điều hướng chính"
        className="hidden lg:block w-full bg-[#F7F4EE] border-t border-[#E5E0D5]"
      >
        <div className="max-w-[1280px] mx-auto px-6 h-[46px] flex items-center gap-7 text-[13.5px] font-medium text-[#22252A]">
          {/* Sản Phẩm Mega-Menu */}
          <div
            ref={megaMenuRef}
            className="relative h-full flex items-center"
            onMouseEnter={() => setMegaMenuOpen(true)}
            onMouseLeave={() => setMegaMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => setMegaMenuOpen((prev) => !prev)}
              className={`h-full inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isNavActive('/collections') &&
                !currentPath.includes('chon-theo-nhu-cau') &&
                !currentPath.includes('combo-lieu-trinh')
                  ? 'text-[#1E4D3B] font-semibold'
                  : 'hover:text-[#1E4D3B]'
              }`}
            >
              <span>Sản Phẩm</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {megaMenuOpen && (
              <div className="absolute left-0 top-full w-[640px] bg-white border border-[#E5E0D5] shadow-2xl z-50 p-6 grid grid-cols-12 gap-6">
                <div className="col-span-7 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C646D] pb-2 border-b border-[#EFECE4]">
                    Danh mục thực phẩm
                  </p>
                  <ul className="space-y-1">
                    <li>
                      <a
                        href="/collections/all"
                        onClick={(e) => {
                          e.preventDefault();
                          handleNavClick('/collections/all');
                        }}
                        className="flex items-center justify-between py-1.5 text-[13.5px] font-semibold text-[#1E4D3B] hover:text-[#C85A32] transition-colors"
                      >
                        <span>Tất cả sản phẩm thực dưỡng</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </li>
                    {navCollections.map((col) => (
                      <li key={col.id}>
                        <a
                          href={`/collections/${col.handle}`}
                          onClick={(e) => {
                            e.preventDefault();
                            handleNavClick(`/collections/${col.handle}`);
                          }}
                          className="block py-1.5 text-[13.5px] text-[#22252A] hover:text-[#1E4D3B] hover:translate-x-0.5 transition-all"
                        >
                          {col.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="col-span-5 bg-[#F7F4EE] p-4 space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E4D3B]">
                    Chọn nhanh theo nhu cầu
                  </p>
                  <ul className="space-y-2">
                    {HEALTH_NEED_SOLUTIONS.map((item) => (
                      <li key={item.key}>
                        <a
                          href={item.href}
                          onClick={(e) => {
                            e.preventDefault();
                            handleNavClick(item.href);
                          }}
                          className="block group"
                        >
                          <span className="text-xs font-semibold text-[#22252A] group-hover:text-[#C85A32] transition-colors block">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-[#5C646D] line-clamp-1">
                            {item.highlights}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          <a
            href="/collections/chon-theo-nhu-cau"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/collections/chon-theo-nhu-cau');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              currentPath.includes('chon-theo-nhu-cau')
                ? 'text-[#1E4D3B] font-semibold'
                : 'hover:text-[#1E4D3B]'
            }`}
          >
            Chọn Theo Nhu Cầu
          </a>

          <a
            href="/collections/combo-lieu-trinh"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/collections/combo-lieu-trinh');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              currentPath.includes('combo-lieu-trinh')
                ? 'text-[#C85A32] font-semibold'
                : 'hover:text-[#C85A32]'
            }`}
          >
            Combo Liệu Trình
          </a>

          <a
            href="/blogs/cam-nang-suc-khoe"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/blogs/cam-nang-suc-khoe');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              isNavActive('/blogs') ? 'text-[#1E4D3B] font-semibold' : 'hover:text-[#1E4D3B]'
            }`}
          >
            Cẩm Nang Sức Khỏe
          </a>

          <a
            href="/pages/ve-chung-toi"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/pages/ve-chung-toi');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              currentPath === '/pages/ve-chung-toi'
                ? 'text-[#1E4D3B] font-semibold'
                : 'hover:text-[#1E4D3B]'
            }`}
          >
            Về Phúc Thọ
          </a>

          <a
            href="/lien-he"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/lien-he');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              currentPath === '/lien-he' ? 'text-[#1E4D3B] font-semibold' : 'hover:text-[#1E4D3B]'
            }`}
          >
            Liên Hệ
          </a>
        </div>
      </nav>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-3 pt-1 bg-white border-t border-[#F0ECE3]">
        <form onSubmit={handleSearchSubmit} className="flex w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm gạo lứt, tương Tamari, trà dưỡng sinh..."
            className="w-full h-9 px-3 text-xs bg-[#F7F4EE] border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="h-9 px-3.5 bg-[#1E4D3B] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Mobile Navigation Drawer — ZERO /admin, ZERO expired 30/04/2026 */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[300px] max-w-[85vw] bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="p-4 bg-[#1E4D3B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-[#E8C9A6]" />
                <span className="font-serif-display font-bold tracking-wide">PHÚC THỌ</span>
              </div>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-4 flex-1 divide-y divide-[#EFECE4] text-sm">
              <button
                type="button"
                onClick={() => handleNavClick('/')}
                className="w-full py-3 text-left font-semibold text-[#1E4D3B] cursor-pointer"
              >
                Trang chủ
              </button>

              <div className="py-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C646D]">
                  Danh mục sản phẩm
                </p>
                <div className="space-y-1 pl-2">
                  <button
                    type="button"
                    onClick={() => handleNavClick('/collections/all')}
                    className="block w-full py-1.5 text-left text-[13.5px] font-semibold text-[#1E4D3B] cursor-pointer"
                  >
                    Tất cả sản phẩm
                  </button>
                  {navCollections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleNavClick(`/collections/${col.handle}`)}
                      className="block w-full py-1.5 text-left text-[13.5px] text-[#22252A] hover:text-[#1E4D3B] cursor-pointer"
                    >
                      {col.title}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleNavClick('/collections/chon-theo-nhu-cau')}
                className="w-full py-3 text-left font-medium text-[#22252A] cursor-pointer"
              >
                Chọn Theo Nhu Cầu
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/collections/combo-lieu-trinh')}
                className="w-full py-3 text-left font-semibold text-[#C85A32] cursor-pointer"
              >
                Combo Liệu Trình
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/blogs/cam-nang-suc-khoe')}
                className="w-full py-3 text-left font-medium text-[#22252A] cursor-pointer"
              >
                Cẩm Nang Sức Khỏe
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/pages/ve-chung-toi')}
                className="w-full py-3 text-left font-medium text-[#22252A] cursor-pointer"
              >
                Về Phúc Thọ
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/tra-cuu-don-hang')}
                className="w-full py-3 text-left font-medium text-[#1E4D3B] cursor-pointer"
              >
                Kiểm tra đơn hàng
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('/lien-he')}
                className="w-full py-3 text-left font-medium text-[#22252A] cursor-pointer"
              >
                Liên Hệ
              </button>
            </nav>

            <div className="p-4 bg-[#F7F4EE] border-t border-[#E5E0D5] text-xs space-y-1.5">
              <p className="font-semibold text-[#1E4D3B]">Tư vấn thực dưỡng miễn phí</p>
              <a
                href={`tel:${settings.primary_phone}`}
                className="block font-bold text-[#C85A32] tabular-nums"
              >
                {settings.hotlines}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Customer Login / Register Modal */}
      {authModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white w-full max-w-md border border-[#E5E0D5] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[#1E4D3B] text-white flex items-center justify-between">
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
                <div className="p-3 bg-[#C85A32]/10 border border-[#C85A32] text-[#C85A32] text-xs font-medium">
                  {authError}
                </div>
              )}

              {authModalMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#22252A] mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Nguyễn Văn An"
                      className="w-full h-10 px-3 text-sm border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#22252A] mb-1">
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="0908123456"
                      className="w-full h-10 px-3 text-sm border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#22252A] mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="khachhang@example.com"
                  className="w-full h-10 px-3 text-sm border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#22252A] mb-1">
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full h-10 px-3 text-sm border border-[#DFD8CA] focus:outline-none focus:border-[#1E4D3B]"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-[#1E4D3B] hover:bg-[#15382B] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Đang xử lý...'
                  : authModalMode === 'login'
                    ? 'Đăng nhập'
                    : 'Tạo tài khoản'}
              </button>

              <p className="text-center text-xs text-[#5C646D]">
                {authModalMode === 'login' ? (
                  <>
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthModalMode('register');
                        setAuthError(null);
                      }}
                      className="text-[#1E4D3B] font-semibold hover:underline cursor-pointer"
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
                      }}
                      className="text-[#1E4D3B] font-semibold hover:underline cursor-pointer"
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
