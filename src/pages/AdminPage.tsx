import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Package,
  ShoppingCart,
  Tag,
  Users,
  Settings,
  Plus,
  Trash2,
  ArrowLeft,
  Lock,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  HardDrive,
  Zap,
  UserCog,
  Mail,
  Phone,
  Eye,
  EyeOff,
  KeyRound,
  Palette,
} from 'lucide-react';
import type {
  Product,
  Order,
  Promotion,
  Lead,
  StoreSettings,
  Collection,
  AdminUser,
} from '../types/haravan';
import { formatVND } from '../utils/commerceRules';
import { resolveProductImageSrc } from '../data/catalog';
import { HaravanApi } from '../services/api';
import {
  signInSuperAdminWithGoogle,
  logoutGoogleAccount,
  GoogleUnauthorizedDomainError,
} from '../services/googleAuth';
import { AdminThemeScheduler } from '../components/AdminThemeScheduler';
import type { ThemeId } from '../data/themes';

type AdminTabKey =
  | 'products'
  | 'orders'
  | 'promotions'
  | 'leads'
  | 'themes'
  | 'settings'
  | 'admins'
  | 'cloudflare';

interface AdminPageProps {
  adminToken: string | null;
  adminUser: AdminUser | null;
  initialTab?: AdminTabKey;
  activePreviewTheme: ThemeId | null;
  onPreviewTheme: (id: ThemeId | null) => void;
  onSetAdminSession: (token: string | null, user: AdminUser | null) => void;
  collections: Collection[];
  onStorefrontRefresh: () => Promise<void>;
  onNavigate: (path: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  adminToken,
  adminUser,
  initialTab,
  activePreviewTheme,
  onPreviewTheme,
  onSetAdminSession,
  collections,
  onStorefrontRefresh,
  onNavigate,
}) => {
  const [identifierInput, setIdentifierInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<{
    hostname: string;
    origin: string;
    projectId: string;
    consoleUrl: string;
  } | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTabKey>(initialTab || 'products');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const isSuperAdmin = adminUser?.role === 'superadmin';

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [cfBlueprint, setCfBlueprint] = useState<{
    project_dir: string;
    d1: { binding: string; database_name: string; database_id: string; tables_count: number };
    kv: { binding: string; namespace_name: string; id: string };
    r2: { binding: string; bucket_name: string };
    live_sql_dump: string;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // New Product Form State
  const [showNewProductForm, setShowNewProductForm] = useState(false);
  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdVendor, setNewProdVendor] = useState('Phúc Thọ');
  const [newProdPrice, setNewProdPrice] = useState('125000');
  const [newProdComparePrice, setNewProdComparePrice] = useState('');
  const [newProdWeight, setNewProdWeight] = useState('500');
  const [newProdInventory, setNewProdInventory] = useState('40');
  const [newProdCollection, setNewProdCollection] = useState('gao-sach-huu-co');
  const [newProdGiftPromo, setNewProdGiftPromo] = useState(false);

  // New Promotion Form State
  const [newPromoName, setNewPromoName] = useState('');
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState('PERCENT');
  const [newPromoDiscount, setNewPromoDiscount] = useState('10');
  const [newPromoMinOrder, setNewPromoMinOrder] = useState('200000');

  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPhone, setNewAdminPhone] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [resetPwdUserId, setResetPwdUserId] = useState<number | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);

  const loadAdminData = async (token: string, role?: AdminUser['role']) => {
    try {
      const [prodRes, ordRes, promoRes, leadRes] = await Promise.all([
        HaravanApi.getAdminProducts(token),
        HaravanApi.getAdminOrders(token),
        HaravanApi.getAdminPromotions(token),
        HaravanApi.getAdminLeads(token),
      ]);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
      setPromotions(promoRes.promotions);
      setLeads(leadRes.leads);

      if (role === 'superadmin') {
        const [usersRes, cfRes] = await Promise.all([
          HaravanApi.getAdminUsers(token),
          HaravanApi.getCloudflareBlueprint(token),
        ]);
        setAdminUsers(usersRes.users);
        setCfBlueprint(cfRes);
      } else {
        setAdminUsers([]);
        setCfBlueprint(null);
      }

      const homeData = await HaravanApi.getHomeData();
      setSettings(homeData.settings);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('không hợp lệ') || msg.includes('hết hạn') || msg.includes('401')) {
        onSetAdminSession(null, null);
      } else {
        setStatusMessage(msg || 'Không thể tải đầy đủ dữ liệu quản trị. Vui lòng thử lại.');
      }
    }
  };

  useEffect(() => {
    if (adminToken && adminUser) {
      loadAdminData(adminToken, adminUser.role);
    }
  }, [adminToken, adminUser?.id, adminUser?.role]);

  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await HaravanApi.loginAdmin(identifierInput.trim(), passwordInput);
      setIdentifierInput('');
      setPasswordInput('');
      setActiveTab(initialTab || 'products');
      onSetAdminSession(res.token, res.admin);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xác thực thất bại.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSuperAdminLogin = async () => {
    setAuthError(null);
    setUnauthorizedHost(null);
    setCopiedHost(false);
    setGoogleLoading(true);
    try {
      const { accessToken, idToken } = await signInSuperAdminWithGoogle();
      const res = await HaravanApi.loginAdminWithGoogle(accessToken, idToken);
      setActiveTab(initialTab || 'products');
      onSetAdminSession(res.token, res.admin);
    } catch (err) {
      await logoutGoogleAccount();
      if (err instanceof GoogleUnauthorizedDomainError) {
        setUnauthorizedHost({
          hostname: err.hostname,
          origin: err.origin,
          projectId: err.projectId,
          consoleUrl: err.consoleUrl,
        });
      }
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Không thể đăng nhập bằng Google. Vui lòng kiểm tra tài khoản quản trị.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await HaravanApi.logoutAdmin(adminToken).catch(() => null);
    }
    await logoutGoogleAccount();
    onSetAdminSession(null, null);
  };

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      await HaravanApi.createAdminProduct(adminToken, {
        title: newProdTitle,
        vendor: newProdVendor,
        price: Number(newProdPrice),
        compare_at_price: newProdComparePrice ? Number(newProdComparePrice) : null,
        weight_grams: Number(newProdWeight),
        inventory_quantity: Number(newProdInventory),
        collection_handle: newProdCollection,
        has_gift_promo: newProdGiftPromo,
        is_new: true,
        is_best_seller: false,
      });
      setNewProdTitle('');
      setShowNewProductForm(false);
      await loadAdminData(adminToken, adminUser?.role);
      await onStorefrontRefresh();
      notify('Đã thêm sản phẩm mới vào hệ thống Haravan!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Lỗi tạo sản phẩm.');
    }
  };

  const handleUpdateProductStockOrPrice = async (
    product: Product,
    newPrice: number,
    newInventory: number,
    hasGiftPromo: boolean
  ) => {
    if (!adminToken) return;
    await HaravanApi.updateAdminProduct(adminToken, product.id, {
      price: newPrice,
      inventory_quantity: newInventory,
      has_gift_promo: hasGiftPromo,
    });
    await loadAdminData(adminToken, adminUser?.role);
    await onStorefrontRefresh();
    notify(`Đã cập nhật "${product.title}"`);
  };

  const handleDeleteProduct = async (id: number, title: string) => {
    if (!adminToken) return;
    await HaravanApi.deleteAdminProduct(adminToken, id);
    await loadAdminData(adminToken, adminUser?.role);
    await onStorefrontRefresh();
    notify(`Đã xóa sản phẩm "${title}"`);
  };

  const handleUpdateOrder = async (
    orderId: number,
    updates: Partial<{
      financial_status: string;
      fulfillment_status: string;
      shipping_carrier: string | null;
      tracking_code: string | null;
    }>
  ) => {
    if (!adminToken) return;
    await HaravanApi.updateAdminOrder(adminToken, orderId, updates);
    await loadAdminData(adminToken, adminUser?.role);
    notify('Đã cập nhật trạng thái đơn hàng & vận đơn!');
  };

  const handleCreatePromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    await HaravanApi.createAdminPromotion(adminToken, {
      name: newPromoName,
      code: newPromoCode,
      promo_type: newPromoType,
      discount_value: Number(newPromoDiscount),
      min_order_amount: Number(newPromoMinOrder),
      min_quantity: 1,
    });
    setNewPromoName('');
    setNewPromoCode('');
    await loadAdminData(adminToken, adminUser?.role);
    await onStorefrontRefresh();
    notify('Đã tạo chương trình khuyến mãi mới!');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !settings) return;
    await HaravanApi.updateAdminSettings(adminToken, settings);
    await onStorefrontRefresh();
    notify('Đã lưu cấu hình giao diện & thông tin cửa hàng!');
  };

  const handleCreateAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !isSuperAdmin) return;
    try {
      await HaravanApi.createAdminUser(adminToken, {
        full_name: newAdminName.trim(),
        email: newAdminEmail.trim(),
        phone: newAdminPhone.trim() || undefined,
        password: newAdminPassword,
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPhone('');
      setNewAdminPassword('');
      await loadAdminData(adminToken, adminUser?.role);
      notify('Đã tạo tài khoản Quản lý cửa hàng mới!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Không thể tạo tài khoản quản trị.');
    }
  };

  const handleToggleAdminUserActive = async (target: AdminUser) => {
    if (!adminToken || !isSuperAdmin) return;
    try {
      await HaravanApi.updateAdminUser(adminToken, target.id, {
        is_active: target.is_active !== 1,
      });
      await loadAdminData(adminToken, adminUser?.role);
      notify(
        target.is_active === 1
          ? `Đã tạm khóa tài khoản ${target.full_name}.`
          : `Đã kích hoạt lại tài khoản ${target.full_name}.`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái tài khoản.');
    }
  };

  const handleResetAdminPassword = async (targetId: number) => {
    if (!adminToken || !isSuperAdmin) return;
    try {
      await HaravanApi.updateAdminUser(adminToken, targetId, { password: resetPwdValue });
      setResetPwdUserId(null);
      setResetPwdValue('');
      notify('Đã đặt lại mật khẩu mới thành công!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Không thể đặt lại mật khẩu.');
    }
  };

  const handleDeleteAdminUser = async (target: AdminUser) => {
    if (!adminToken || !isSuperAdmin) return;
    try {
      await HaravanApi.deleteAdminUser(adminToken, target.id);
      setConfirmDeleteUserId(null);
      await loadAdminData(adminToken, adminUser?.role);
      notify(`Đã xóa tài khoản ${target.full_name}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Không thể xóa tài khoản.');
    }
  };

  if (!adminToken || !adminUser) {
    return (
      <div className="min-h-[80vh] bg-[#F8F9FA] flex items-center justify-center px-4 py-12">
        <div className="bg-white w-full max-w-[460px] border border-[#E5E5E5] shadow-lg p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-[#00A63F] text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#00A63F]">
                HARAVAN COMMERCE CORE
              </p>
              <h1 className="text-lg font-extrabold text-[#1E3A5F]">
                Đăng nhập Quản trị Phúc Thọ
              </h1>
            </div>
          </div>

          <p className="text-xs text-[#252A2B] leading-relaxed">
            Quản lý cửa hàng đăng nhập bằng <strong>Email hoặc Số điện thoại</strong> cùng mật khẩu,
            hoặc nhấn <strong>Đăng nhập bằng Google</strong> đối với tài khoản quản trị được cấp quyền Google Mail.
          </p>

          {authError && (
            <div className="p-3 bg-[#F94C43]/10 border border-[#F94C43] text-[#B91C1C] text-xs space-y-2">
              <p className="font-bold">{authError}</p>
              {unauthorizedHost && (
                <div className="pt-2 border-t border-[#F94C43]/30 space-y-2 text-[11px] text-[#7F1D1D]">
                  <p>
                    Mở <strong>Firebase Console → Authentication → Settings → Authorized domains</strong> (dự án{' '}
                    <code className="bg-white/80 px-1 py-0.5 font-mono">{unauthorizedHost.projectId}</code>) và thêm tên miền bên dưới:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-white px-2 py-1 border border-[#F94C43]/40 font-mono text-[11px] truncate">
                      {unauthorizedHost.hostname}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(unauthorizedHost.hostname).catch(() => {});
                        setCopiedHost(true);
                      }}
                      className="px-2.5 py-1 bg-[#1E3A5F] text-white font-semibold hover:bg-[#162C47] shrink-0 cursor-pointer"
                    >
                      {copiedHost ? 'Đã chép' : 'Sao chép'}
                    </button>
                  </div>
                  <p className="break-all">
                    Đường dẫn cài đặt:{' '}
                    <a
                      href={unauthorizedHost.consoleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-[#1E3A5F] hover:text-[#00A63F]"
                    >
                      {unauthorizedHost.consoleUrl}
                    </a>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Store Admin Login (Email or Phone + Password) */}
          <form onSubmit={handlePasswordLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-identifier-input"
                className="block text-xs font-bold uppercase text-[#1E3A5F] mb-1.5"
              >
                Email hoặc Số điện thoại *
              </label>
              <input
                id="admin-identifier-input"
                type="text"
                required
                autoComplete="username"
                value={identifierInput}
                onChange={(e) => setIdentifierInput(e.target.value)}
                placeholder="VD: email@gmail.com hoặc 0767518592"
                className="w-full h-10 px-3 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-xs font-bold uppercase text-[#1E3A5F] mb-1.5"
              >
                Mật khẩu *
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu quản lý cửa hàng..."
                  className="w-full h-10 pl-3 pr-10 text-sm border border-[#E5E5E5] focus:outline-none focus:border-[#00A63F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#1E3A5F] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading || googleLoading}
              className="w-full py-3 bg-[#00A63F] hover:bg-[#008A34] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {authLoading ? 'ĐANG XÁC THỰC...' : 'ĐĂNG NHẬP QUẢN LÝ CỬA HÀNG'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#E5E5E5]" />
            <span className="shrink-0 mx-3 text-[11px] font-bold uppercase tracking-wider text-[#939393]">
              Hoặc Google Mail
            </span>
            <div className="flex-grow border-t border-[#E5E5E5]" />
          </div>

          {/* Official Google Sign-In Button for Google-Authorized Admins & SuperAdmin */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={authLoading || googleLoading}
              onClick={handleGoogleSuperAdminLogin}
              className="w-full h-11 px-4 bg-white hover:bg-[#F8F9FA] disabled:opacity-60 border border-[#DADCE0] text-[#3C4043] text-sm font-semibold flex items-center justify-center gap-3 shadow-xs transition-colors cursor-pointer"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-5 h-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
              <span>
                {googleLoading ? 'Đang kết nối Google Mail...' : 'Đăng nhập bằng Google (Admin / SuperAdmin)'}
              </span>
            </button>
            <p className="text-[11px] text-center text-[#777777]">
              Dành cho các tài khoản SuperAdmin &amp; Admin được cấp quyền qua Google Mail.
            </p>
          </div>

          <div className="pt-3 border-t border-[#EDEDED] flex justify-between items-center">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] hover:text-[#00A63F] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại cửa hàng</span>
            </button>
            <span className="text-[11px] text-[#939393]">PBKDF2-SHA256 &amp; Google Auth</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-16">
      {/* Top Admin Header */}
      <div className="bg-[#1E3A5F] text-white py-4 px-4 md:px-6 border-b border-white/10">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-[#00A63F] shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base md:text-lg font-extrabold tracking-wide uppercase">
                  Haravan Admin Portal — Thực Dưỡng Phúc Thọ
                </h1>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isSuperAdmin
                      ? 'bg-[#F59E0B] text-[#111827]'
                      : 'bg-[#00A63F] text-white'
                  }`}
                >
                  {isSuperAdmin ? 'SUPERADMIN' : 'ADMIN · QUẢN LÝ CỬA HÀNG'}
                </span>
              </div>
              <p className="text-xs text-white/80 mt-0.5">
                Đang đăng nhập: <strong>{adminUser.full_name}</strong> ({adminUser.email}
                {adminUser.phone ? ` · ${adminUser.phone}` : ''})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-3.5 py-1.5 bg-white text-[#1E3A5F] hover:bg-[#00A63F] hover:text-white text-xs font-bold uppercase transition-colors cursor-pointer whitespace-nowrap"
            >
              Xem Storefront
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-1.5 bg-[#F94C43] hover:bg-[#DC2626] text-white text-xs font-bold uppercase cursor-pointer whitespace-nowrap"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex items-center gap-2 overflow-x-auto py-2.5">
          {[
            { key: 'products', label: `Sản phẩm (${products.length})`, icon: Package },
            { key: 'orders', label: `Đơn hàng (${orders.length})`, icon: ShoppingCart },
            { key: 'promotions', label: `Khuyến mãi (${promotions.length})`, icon: Tag },
            { key: 'leads', label: `Leads & Nhận tin (${leads.length})`, icon: Users },
            { key: 'themes', label: 'Giao Diện Động (14 Chủ Đề)', icon: Palette },
            { key: 'settings', label: 'Cấu hình cửa hàng', icon: Settings },
            ...(isSuperAdmin
              ? [
                  {
                    key: 'admins',
                    label: `Tài khoản quản trị (${adminUsers.length})`,
                    icon: UserCog,
                  },
                  {
                    key: 'cloudflare',
                    label: 'Hạ tầng Cloudflare (D1/KV/R2)',
                    icon: Cloud,
                  },
                ]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`px-4 py-2 text-xs font-bold uppercase flex items-center gap-2 border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#00A63F] text-white border-[#00A63F]'
                    : 'bg-white text-[#1E3A5F] border-[#E5E5E5] hover:border-[#00A63F]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 space-y-6">
        {statusMessage && (
          <div className="p-3 bg-[#00A63F] text-white text-xs font-bold flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* TAB 1: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1E3A5F]">
                Danh sách sản phẩm ({products.length} mặt hàng)
              </h2>
              <button
                type="button"
                onClick={() => setShowNewProductForm((prev) => !prev)}
                className="px-4 py-2 bg-[#00A63F] hover:bg-[#008A34] text-white text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm sản phẩm mới</span>
              </button>
            </div>

            {showNewProductForm && (
              <form
                onSubmit={handleCreateProduct}
                className="bg-white border border-[#00A63F] p-5 space-y-4"
              >
                <h3 className="text-sm font-bold uppercase text-[#1E3A5F]">
                  Tạo sản phẩm thực dưỡng mới
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Tên sản phẩm *
                    </label>
                    <input
                      type="text"
                      required
                      value={newProdTitle}
                      onChange={(e) => setNewProdTitle(e.target.value)}
                      placeholder="Ví dụ: Trà Gạo Lứt Đậu Đen Xanh Lòng 500g"
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Thương hiệu
                    </label>
                    <input
                      type="text"
                      value={newProdVendor}
                      onChange={(e) => setNewProdVendor(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Giá bán (VNĐ) *
                    </label>
                    <input
                      type="number"
                      required
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Giá gốc trước giảm (VNĐ)
                    </label>
                    <input
                      type="number"
                      value={newProdComparePrice}
                      onChange={(e) => setNewProdComparePrice(e.target.value)}
                      placeholder="Để trống nếu không giảm"
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Danh mục
                    </label>
                    <select
                      value={newProdCollection}
                      onChange={(e) => setNewProdCollection(e.target.value)}
                      className="w-full h-9 px-2 text-xs border border-[#E5E5E5] bg-white"
                    >
                      {collections.map((c) => (
                        <option key={c.id} value={c.handle}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Khối lượng (gram)
                    </label>
                    <input
                      type="number"
                      value={newProdWeight}
                      onChange={(e) => setNewProdWeight(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3A5F] mb-1">
                      Tồn kho ban đầu
                    </label>
                    <input
                      type="number"
                      value={newProdInventory}
                      onChange={(e) => setNewProdInventory(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[#E5E5E5]"
                    />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#1E3A5F] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProdGiftPromo}
                        onChange={(e) => setNewProdGiftPromo(e.target.checked)}
                        className="accent-[#00A63F]"
                      />
                      <span>Áp dụng chương trình tặng quà (Mua &ge; 2)</span>
                    </label>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#00A63F] text-white text-xs font-bold uppercase cursor-pointer"
                  >
                    Lưu sản phẩm
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewProductForm(false)}
                    className="px-4 py-2 border border-[#E5E5E5] text-xs font-bold uppercase cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-[#E5E5E5] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F9FA] border-b border-[#E5E5E5] text-[#1E3A5F] uppercase">
                    <th className="p-3">Sản phẩm</th>
                    <th className="p-3">SKU / Thương hiệu</th>
                    <th className="p-3">Giá bán</th>
                    <th className="p-3">Tồn kho</th>
                    <th className="p-3">Quà tặng</th>
                    <th className="p-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDEDED]">
                  {products.map((p) => {
                    const v = p.variants[0];
                    return (
                      <tr key={p.id} className="hover:bg-[#F8F9FA]">
                        <td className="p-3 flex items-center gap-3 min-w-[260px]">
                          <img
                            src={resolveProductImageSrc(p.images[0])}
                            alt={p.title}
                            className="w-11 h-11 object-contain border border-[#EDEDED] bg-white shrink-0"
                          />
                          <div>
                            <p className="font-bold text-[#1E3A5F]">{p.title}</p>
                            <p className="text-[11px] text-[#939393]">/{p.handle}</p>
                          </div>
                        </td>
                        <td className="p-3 tabular-nums">
                          <p className="font-semibold">{v?.sku}</p>
                          <p className="text-[#939393]">{p.vendor}</p>
                        </td>
                        <td className="p-3 tabular-nums">
                          <span className="font-bold text-[#F94C43]">
                            {formatVND(v?.price || 0)}
                          </span>
                          {v?.compare_at_price && (
                            <p className="text-[11px] text-[#939393] line-through">
                              {formatVND(v.compare_at_price)}
                            </p>
                          )}
                        </td>
                        <td className="p-3 tabular-nums">
                          <span className="font-bold text-[#1E3A5F]">
                            {v?.inventory_quantity ?? 0}
                          </span>
                        </td>
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={p.has_gift_promo === 1}
                            onChange={(e) =>
                              handleUpdateProductStockOrPrice(
                                p,
                                v?.price || 0,
                                v?.inventory_quantity || 0,
                                e.target.checked
                              )
                            }
                            aria-label={`Bật quà tặng cho ${p.title}`}
                            className="accent-[#00A63F] cursor-pointer"
                          />
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateProductStockOrPrice(
                                  p,
                                  v?.price || 0,
                                  (v?.inventory_quantity || 0) + 10,
                                  p.has_gift_promo === 1
                                )
                              }
                              className="px-2.5 py-1 border border-[#00A63F] text-[#00A63F] hover:bg-[#00A63F] hover:text-white font-bold cursor-pointer"
                            >
                              +10 Kho
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id, p.title)}
                              aria-label={`Xóa sản phẩm ${p.title}`}
                              className="p-1.5 text-[#939393] hover:text-[#F94C43] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#1E3A5F]">
              Quản lý Đơn hàng & Vận đơn ({orders.length} đơn)
            </h2>

            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E5E5E5] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDEDED] pb-3">
                    <div>
                      <span className="text-sm font-extrabold text-[#00A63F]">
                        #{order.order_code}
                      </span>
                      <span className="mx-2 text-[#939393]">·</span>
                      <span className="text-sm font-bold text-[#1E3A5F]">
                        {order.customer_name} ({order.customer_phone})
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-[#F94C43] tabular-nums">
                      Tổng đơn: {formatVND(order.total_price)} ({order.payment_method})
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-bold text-[#1E3A5F] mb-1">
                        Trạng thái thanh toán
                      </label>
                      <select
                        value={order.financial_status}
                        onChange={(e) =>
                          handleUpdateOrder(order.id, { financial_status: e.target.value })
                        }
                        className="w-full h-9 px-2 border border-[#E5E5E5] bg-white"
                      >
                        <option value="pending">Chờ thanh toán (pending)</option>
                        <option value="paid">Đã thanh toán (paid)</option>
                        <option value="refunded">Đã hoàn tiền (refunded)</option>
                        <option value="cancelled">Đã hủy (cancelled)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#1E3A5F] mb-1">
                        Trạng thái giao nhận
                      </label>
                      <select
                        value={order.fulfillment_status}
                        onChange={(e) =>
                          handleUpdateOrder(order.id, { fulfillment_status: e.target.value })
                        }
                        className="w-full h-9 px-2 border border-[#E5E5E5] bg-white"
                      >
                        <option value="unfulfilled">Chưa xử lý (unfulfilled)</option>
                        <option value="packing">Đang đóng gói (packing)</option>
                        <option value="shipping">Đang vận chuyển (shipping)</option>
                        <option value="delivered">Đã giao thành công (delivered)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#1E3A5F] mb-1">
                        Đơn vị vận chuyển
                      </label>
                      <select
                        value={order.shipping_carrier || ''}
                        onChange={(e) =>
                          handleUpdateOrder(order.id, {
                            shipping_carrier: e.target.value || null,
                          })
                        }
                        className="w-full h-9 px-2 border border-[#E5E5E5] bg-white"
                      >
                        <option value="">-- Chọn nhà vận chuyển --</option>
                        <option value="GHN">Giao Hàng Nhanh (GHN)</option>
                        <option value="GHTK">Giao Hàng Tiết Kiệm (GHTK)</option>
                        <option value="VIETTEL_POST">Viettel Post</option>
                        <option value="AHAMOVE">AhaMove Nội thành</option>
                        <option value="SELF_DELIVERY">Cửa hàng tự giao</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PROMOTIONS */}
        {activeTab === 'promotions' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-[#E5E5E5] p-5 space-y-3 h-fit">
              <h2 className="text-sm font-bold uppercase text-[#1E3A5F]">
                Tạo mã khuyến mãi mới
              </h2>
              <form onSubmit={handleCreatePromotion} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={newPromoName}
                  onChange={(e) => setNewPromoName(e.target.value)}
                  placeholder="Tên chương trình (VD: Thực Dưỡng An Lành)"
                  className="w-full h-9 px-3 border border-[#E5E5E5]"
                />
                <input
                  type="text"
                  required
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                  placeholder="Mã coupon (VD: PHUCTHO50K)"
                  className="w-full h-9 px-3 border border-[#E5E5E5] uppercase"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newPromoType}
                    onChange={(e) => setNewPromoType(e.target.value)}
                    className="h-9 px-2 border border-[#E5E5E5] bg-white"
                  >
                    <option value="PERCENT">Giảm theo %</option>
                    <option value="FIXED_AMOUNT">Giảm số tiền (VNĐ)</option>
                    <option value="FREE_SHIPPING">Miễn phí vận chuyển</option>
                  </select>
                  <input
                    type="number"
                    value={newPromoDiscount}
                    onChange={(e) => setNewPromoDiscount(e.target.value)}
                    placeholder="Giá trị giảm"
                    className="h-9 px-3 border border-[#E5E5E5]"
                  />
                </div>
                <input
                  type="number"
                  value={newPromoMinOrder}
                  onChange={(e) => setNewPromoMinOrder(e.target.value)}
                  placeholder="Đơn tối thiểu (VNĐ)"
                  className="w-full h-9 px-3 border border-[#E5E5E5]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#00A63F] text-white font-bold uppercase cursor-pointer"
                >
                  Thêm khuyến mãi
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E5E5E5] divide-y divide-[#EDEDED]">
              {promotions.map((pr) => (
                <div key={pr.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#1E3A5F]">{pr.name}</p>
                    <p className="text-xs text-[#939393] mt-0.5 tabular-nums">
                      Mã: <strong>{pr.code || 'Tự động'}</strong> · Loại: {pr.promo_type} · Đơn tối
                      thiểu: {formatVND(pr.min_order_amount)} · Đã dùng: {pr.usage_count}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!adminToken) return;
                      await HaravanApi.toggleAdminPromotion(
                        adminToken,
                        pr.id,
                        pr.is_active !== 1
                      );
                      await loadAdminData(adminToken, adminUser?.role);
                      await onStorefrontRefresh();
                    }}
                    className={`px-3 py-1 text-xs font-bold uppercase cursor-pointer ${
                      pr.is_active === 1
                        ? 'bg-[#00A63F] text-white'
                        : 'bg-[#EDEDED] text-[#939393]'
                    }`}
                  >
                    {pr.is_active === 1 ? 'Đang bật' : 'Đã tắt'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: LEADS */}
        {activeTab === 'leads' && (
          <div className="bg-white border border-[#E5E5E5] divide-y divide-[#EDEDED]">
            {leads.map((l) => (
              <div key={l.id} className="p-4 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#00A63F] uppercase">{l.lead_type}</span>
                  <span className="text-[#939393] tabular-nums">{l.created_at}</span>
                </div>
                <p className="font-bold text-[#1E3A5F]">
                  {l.full_name || 'Khách đăng ký nhận bản tin'} — {l.email || l.phone}
                </p>
                {l.message && <p className="text-[#252A2B]">{l.message}</p>}
              </div>
            ))}
          </div>
        )}

        {/* TAB 4B: DYNAMIC MULTI-THEME SCHEDULER */}
        {activeTab === 'themes' && (
          <AdminThemeScheduler
            adminToken={adminToken}
            activePreviewTheme={activePreviewTheme}
            onPreviewTheme={onPreviewTheme}
            onNotify={notify}
          />
        )}

        {/* TAB 5: STORE SETTINGS */}
        {activeTab === 'settings' && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-[#E5E5E5] p-6 space-y-4 max-w-2xl text-xs"
          >
            <h2 className="text-base font-bold uppercase text-[#1E3A5F] border-b border-[#EDEDED] pb-2">
              Cấu hình thông tin cửa hàng Thực Dưỡng Phúc Thọ
            </h2>
            <div>
              <label className="block font-bold text-[#1E3A5F] mb-1">
                Thông điệp Topbar
              </label>
              <input
                type="text"
                value={settings.topbar_text}
                onChange={(e) => setSettings({ ...settings, topbar_text: e.target.value })}
                className="w-full h-9 px-3 border border-[#E5E5E5]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E3A5F] mb-1">
                Số Hotline hiển thị
              </label>
              <input
                type="text"
                value={settings.hotlines}
                onChange={(e) => setSettings({ ...settings, hotlines: e.target.value })}
                className="w-full h-9 px-3 border border-[#E5E5E5]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E3A5F] mb-1">
                Địa chỉ cửa hàng
              </label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full h-9 px-3 border border-[#E5E5E5]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E3A5F] mb-1">
                Email liên hệ
              </label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full h-9 px-3 border border-[#E5E5E5]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white font-bold uppercase cursor-pointer"
            >
              Lưu cấu hình cửa hàng
            </button>
          </form>
        )}

        {/* TAB 5B: SUPERADMIN — ADMIN ACCOUNTS MANAGEMENT */}
        {activeTab === 'admins' && isSuperAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white border border-[#E5E5E5] p-5 space-y-3 h-fit">
              <h2 className="text-sm font-bold uppercase text-[#1E3A5F] flex items-center gap-2">
                <UserCog className="w-4 h-4 text-[#00A63F]" />
                <span>Thêm Quản lý cửa hàng (Admin)</span>
              </h2>
              <form onSubmit={handleCreateAdminUser} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">Họ tên *</label>
                  <input
                    type="text"
                    required
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="VD: Mrs.Lan"
                    className="w-full h-9 px-3 border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">Email đăng nhập *</label>
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="quanly@gmail.com"
                    className="w-full h-9 px-3 border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">
                    Số điện thoại đăng nhập
                  </label>
                  <input
                    type="tel"
                    value={newAdminPhone}
                    onChange={(e) => setNewAdminPhone(e.target.value)}
                    placeholder="VD: 0901234567"
                    className="w-full h-9 px-3 border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1E3A5F] mb-1">
                    Mật khẩu (tối thiểu 8 ký tự) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mạnh..."
                    className="w-full h-9 px-3 border border-[#E5E5E5]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#00A63F] hover:bg-[#008A34] text-white font-bold uppercase cursor-pointer"
                >
                  Tạo tài khoản Admin
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 bg-white border border-[#E5E5E5] divide-y divide-[#EDEDED]">
              <div className="p-4 bg-[#F8F9FA] flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase text-[#1E3A5F]">
                  Danh sách tài khoản phân quyền ({adminUsers.length})
                </h3>
                <span className="text-[11px] text-[#666666]">
                  Mật khẩu được mã hóa một chiều PBKDF2-SHA256
                </span>
              </div>

              {adminUsers.map((acc) => (
                <div key={acc.id} className="p-4 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[#939393]">#{acc.id}</span>
                        <span className="text-sm font-extrabold text-[#1E3A5F]">
                          {acc.full_name}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            acc.role === 'superadmin'
                              ? 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]'
                              : 'bg-[#E6F6EC] text-[#00A63F] border border-[#00A63F]'
                          }`}
                        >
                          {acc.role_label}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            acc.is_active === 1
                              ? 'bg-[#F0FDF4] text-[#15803D]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {acc.is_active === 1 ? 'Đang hoạt động' : 'Đã tạm khóa'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#555555]">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-[#00A63F]" />
                          <span>{acc.email}</span>
                        </span>
                        {acc.phone && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-[#1E3A5F]" />
                            <span>{acc.phone}</span>
                          </span>
                        )}
                        <span className="text-[11px] text-[#777777]">
                          Phương thức:{' '}
                          <strong>
                            {acc.auth_method === 'google'
                              ? 'Google Mail'
                              : 'Email / SĐT + Mật khẩu'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {acc.role !== 'superadmin' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResetPwdUserId(resetPwdUserId === acc.id ? null : acc.id);
                            setResetPwdValue('');
                          }}
                          className="px-2.5 py-1 border border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Đổi mật khẩu</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAdminUserActive(acc)}
                          className="px-2.5 py-1 border border-[#E5E5E5] text-[#252A2B] hover:border-[#00A63F] font-bold cursor-pointer"
                        >
                          {acc.is_active === 1 ? 'Tạm khóa' : 'Mở khóa'}
                        </button>
                        {confirmDeleteUserId === acc.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteAdminUser(acc)}
                              className="px-2.5 py-1 bg-[#F94C43] text-white font-bold cursor-pointer"
                            >
                              Xác nhận xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUserId(null)}
                              className="px-2 py-1 border border-[#E5E5E5] text-[#555555] cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUserId(acc.id)}
                            aria-label={`Xóa tài khoản ${acc.full_name}`}
                            className="p-1.5 text-[#939393] hover:text-[#F94C43] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {resetPwdUserId === acc.id && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F0F0F0]">
                      <input
                        type="password"
                        minLength={8}
                        value={resetPwdValue}
                        onChange={(e) => setResetPwdValue(e.target.value)}
                        placeholder="Nhập mật khẩu mới (tối thiểu 8 ký tự)..."
                        className="h-8 px-3 border border-[#E5E5E5] flex-1 min-w-[200px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleResetAdminPassword(acc.id)}
                        className="px-3 py-1.5 bg-[#00A63F] text-white font-bold uppercase cursor-pointer"
                      >
                        Lưu mật khẩu
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetPwdUserId(null);
                          setResetPwdValue('');
                        }}
                        className="px-3 py-1.5 border border-[#E5E5E5] text-[#555555] cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: CLOUDFLARE INFRASTRUCTURE (D1 / KV / R2) — SUPERADMIN ONLY */}
        {activeTab === 'cloudflare' && isSuperAdmin && cfBlueprint && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E5E5E5] p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#EDEDED] pb-4 mb-5">
                <div>
                  <h2 className="text-base font-bold uppercase text-[#1E3A5F] flex items-center gap-2">
                    <Cloud className="w-5 h-5 text-[#F6821F]" />
                    <span>Hạ tầng Cloudflare Edge (D1 + KV + R2) — Đã khởi tạo</span>
                  </h2>
                  <p className="text-xs text-[#666666] mt-1">
                    Thư mục dự án: <code className="font-mono font-bold text-[#1E3A5F]">{cfBlueprint.project_dir}</code> • Blueprint: <code className="font-mono text-[#00A63F]">CLOUDFLARE_BLUEPRINT.md</code>
                  </p>
                </div>
                <span className="px-3 py-1 bg-[#E6F6EC] text-[#00A63F] border border-[#00A63F] text-xs font-bold uppercase self-start md:self-auto">
                  ACTIVE • ZERO-LLM DETERMINISTIC EDGE
                </span>
              </div>

              {/* 3 Resource Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#1E3A5F] flex items-center gap-1.5">
                      <Database className="w-4 h-4 text-[#00A63F]" />
                      <span>[1/3] Cloudflare D1 Database</span>
                    </span>
                    <span className="px-2 py-0.5 bg-[#1E3A5F] text-white text-[10px] font-mono font-bold">
                      Binding: {cfBlueprint.d1.binding}
                    </span>
                  </div>
                  <div className="text-xs text-[#333333] space-y-1 pt-1">
                    <div>
                      <span className="text-[#777777]">Tên DB:</span>{' '}
                      <code className="font-mono font-bold text-[#1E3A5F]">{cfBlueprint.d1.database_name}</code>
                    </div>
                    <div>
                      <span className="text-[#777777]">D1 ID:</span>{' '}
                      <code className="font-mono font-bold text-[#00A63F]">{cfBlueprint.d1.database_id}</code>
                    </div>
                    <div>
                      <span className="text-[#777777]">Schema:</span>{' '}
                      <span className="font-semibold">{cfBlueprint.d1.tables_count} bảng chuẩn Haravan (SQLite)</span>
                    </div>
                  </div>
                </div>

                <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#1E3A5F] flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-[#F39C12]" />
                      <span>[2/3] Cloudflare KV Namespace</span>
                    </span>
                    <span className="px-2 py-0.5 bg-[#1E3A5F] text-white text-[10px] font-mono font-bold">
                      Binding: {cfBlueprint.kv.binding}
                    </span>
                  </div>
                  <div className="text-xs text-[#333333] space-y-1 pt-1">
                    <div>
                      <span className="text-[#777777]">Namespace:</span>{' '}
                      <code className="font-mono font-bold text-[#1E3A5F]">{cfBlueprint.kv.namespace_name}</code>
                    </div>
                    <div>
                      <span className="text-[#777777]">KV ID:</span>{' '}
                      <code className="font-mono font-bold text-[#00A63F]">{cfBlueprint.kv.id}</code>
                    </div>
                    <div>
                      <span className="text-[#777777]">Vai trò:</span>{' '}
                      <span className="font-semibold">Cache trang chủ &amp; Phiên giỏ hàng (Cart Token)</span>
                    </div>
                  </div>
                </div>

                <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#1E3A5F] flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-[#2C7BE5]" />
                      <span>[3/3] Cloudflare R2 Bucket</span>
                    </span>
                    <span className="px-2 py-0.5 bg-[#1E3A5F] text-white text-[10px] font-mono font-bold">
                      Binding: {cfBlueprint.r2.binding}
                    </span>
                  </div>
                  <div className="text-xs text-[#333333] space-y-1 pt-1">
                    <div>
                      <span className="text-[#777777]">Bucket:</span>{' '}
                      <code className="font-mono font-bold text-[#00A63F]">{cfBlueprint.r2.bucket_name}</code>
                    </div>
                    <div>
                      <span className="text-[#777777]">Endpoint:</span>{' '}
                      <code className="font-mono text-[#1E3A5F]">/api/r2/assets/*</code>
                    </div>
                    <div>
                      <span className="text-[#777777]">Vai trò:</span>{' '}
                      <span className="font-semibold">Lưu trữ ảnh sản phẩm, banner &amp; chứng nhận hữu cơ</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Wrangler CLI Commands & Files */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5E5E5] p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#EDEDED] pb-2">
                  <h3 className="text-xs font-bold uppercase text-[#1E3A5F]">
                    Lệnh triển khai Wrangler CLI (D1 Migrations &amp; Deploy)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `npx wrangler d1 migrations apply ${cfBlueprint.d1.database_name} --remote\nnpx wrangler deploy`
                      );
                      notify('Đã sao chép lệnh Wrangler CLI vào Clipboard.');
                    }}
                    className="px-2.5 py-1 bg-[#1E3A5F] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy CLI</span>
                  </button>
                </div>
                <pre className="bg-[#111827] text-[#E5E7EB] p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed">
{`# 1. Áp dụng 12 bảng Haravan + Seed dữ liệu lên D1 Remote
npx wrangler d1 migrations apply ${cfBlueprint.d1.database_name} --remote

# 2. Chạy thử nghiệm Local với D1 + KV + R2 (.dev.vars)
npx wrangler dev

# 3. Deploy Worker lên Cloudflare Edge Production
npx wrangler deploy`}
                </pre>
                <div className="text-xs text-[#555555] space-y-1">
                  <div>• Cấu hình hạ tầng: <code className="font-mono font-bold text-[#1E3A5F]">/wrangler.toml</code></div>
                  <div>• Worker Edge Handler: <code className="font-mono font-bold text-[#1E3A5F]">/worker.ts</code></div>
                  <div>• Schema D1 (12 bảng): <code className="font-mono font-bold text-[#1E3A5F]">/migrations/0001_initial_haravan_schema.sql</code></div>
                  <div>• Dữ liệu gốc Phúc Thọ: <code className="font-mono font-bold text-[#1E3A5F]">/migrations/0002_seed_phuctho_data.sql</code></div>
                </div>
              </div>

              <div className="bg-white border border-[#E5E5E5] p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#EDEDED] pb-2">
                  <h3 className="text-xs font-bold uppercase text-[#1E3A5F]">
                    Bản kết xuất SQL trực tiếp (Live D1 SQL Dump)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(cfBlueprint.live_sql_dump);
                      notify('Đã sao chép bản kết xuất D1 SQL Dump vào Clipboard.');
                    }}
                    className="px-2.5 py-1 bg-[#00A63F] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy SQL Dump</span>
                  </button>
                </div>
                <pre className="bg-[#111827] text-[#A7F3D0] p-3.5 text-[11px] font-mono overflow-x-auto max-h-60 leading-relaxed">
                  {cfBlueprint.live_sql_dump}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
