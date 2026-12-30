import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Boxes,
  Tag,
  Users,
  FileText,
  Palette,
  Settings,
  ArrowLeft,
  Lock,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  ExternalLink,
  Copy,
  Menu,
  X,
  ScanBarcode,
  RefreshCw,
  MessagesSquare,
  KeyRound,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import type {
  Product,
  Order,
  Promotion,
  Lead,
  Customer,
  ProductReview,
  Article,
  StaticPage,
  SiteMediaRecord,
  StoreSettings,
  Collection,
  AdminUser,
  AdminAuditLog,
  AdminAnalyticsOverview,
  InventoryLog,
} from '../types/commerce';
import { canAccessAdminModule, isFullPrivilegedRole, type AdminModuleKey } from '../data/adminUsers';
import { PhucThoApi } from '../services/api';
import { AdminDashboardTab } from '../components/admin/AdminDashboardTab';
import type { InventorySkuItem } from '../components/admin/AdminCollectionsInventoryTab';
import { ChangePasswordModal } from '../components/admin/ChangePasswordModal';
import type { ThemeId } from '../data/themes';

const AdminThemeScheduler = lazy(() =>
  import('../components/AdminThemeScheduler').then((m) => ({ default: m.AdminThemeScheduler }))
);
const AdminProductsTab = lazy(() =>
  import('../components/admin/AdminProductsTab').then((m) => ({ default: m.AdminProductsTab }))
);
const AdminOrdersTab = lazy(() =>
  import('../components/admin/AdminOrdersTab').then((m) => ({ default: m.AdminOrdersTab }))
);
const AdminCollectionsTab = lazy(() =>
  import('../components/admin/AdminCollectionsInventoryTab').then((m) => ({
    default: m.AdminCollectionsTab,
  }))
);
const AdminInventoryTab = lazy(() =>
  import('../components/admin/AdminCollectionsInventoryTab').then((m) => ({
    default: m.AdminInventoryTab,
  }))
);
const AdminPromotionsTab = lazy(() =>
  import('../components/admin/AdminPromosCrmTab').then((m) => ({ default: m.AdminPromotionsTab }))
);
const AdminCrmTab = lazy(() =>
  import('../components/admin/AdminPromosCrmTab').then((m) => ({ default: m.AdminCrmTab }))
);
const AdminCmsTab = lazy(() =>
  import('../components/admin/AdminCmsSettingsTab').then((m) => ({ default: m.AdminCmsTab }))
);
const AdminSettingsTab = lazy(() =>
  import('../components/admin/AdminCmsSettingsTab').then((m) => ({ default: m.AdminSettingsTab }))
);
const AdminPosTab = lazy(() =>
  import('../components/admin/AdminPosTab').then((m) => ({ default: m.AdminPosTab }))
);
const AdminKiotVietTab = lazy(() =>
  import('../components/admin/AdminKiotVietTab').then((m) => ({ default: m.AdminKiotVietTab }))
);
const AdminOmnichannelSettingsTab = lazy(() =>
  import('../components/admin/AdminOmnichannelSettingsTab').then((m) => ({
    default: m.AdminOmnichannelSettingsTab,
  }))
);
const AdminBookLibraryTab = lazy(() =>
  import('../components/admin/AdminBookLibraryTab').then((m) => ({
    default: m.AdminBookLibraryTab,
  }))
);
const AdminQuickQaTab = lazy(() =>
  import('../components/admin/AdminQuickQaTab').then((m) => ({
    default: m.AdminQuickQaTab,
  }))
);

export type AdminTabKey = AdminModuleKey | 'themes' | 'leads' | 'admins' | 'cloudflare';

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

function normalizeInitialTab(tab?: AdminTabKey): AdminModuleKey {
  if (!tab) return 'dashboard';
  if (tab === 'themes') return 'theme-scheduler';
  if (tab === 'leads') return 'crm';
  if (tab === 'admins' || tab === 'cloudflare') return 'settings';
  return tab;
}

class AdminWorkspaceErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị trong khu vực quản trị.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white border border-[#FCA5A5] p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#991B1B]">
            Không thể hiển thị phân hệ này do dữ liệu chưa đồng bộ
          </h3>
          <p className="text-xs text-[#57534E]">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              this.props.onReset();
            }}
            className="px-4 py-2 bg-[#2D4A3E] text-white text-xs font-bold cursor-pointer"
          >
            Tải lại dữ liệu quản trị
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const AdminPage: React.FC<AdminPageProps> = ({
  adminToken,
  adminUser,
  initialTab,
  activePreviewTheme,
  onPreviewTheme,
  onSetAdminSession,
  collections: fallbackCollections,
  onStorefrontRefresh,
  onNavigate,
}) => {
  // Login state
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

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<AdminModuleKey>(normalizeInitialTab(initialTab));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [highlightVariantId, setHighlightVariantId] = useState<number | null>(null);

  // Enterprise datasets
  const [analytics, setAnalytics] = useState<AdminAnalyticsOverview | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>(fallbackCollections);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventorySkuItem[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const [inventorySummary, setInventorySummary] = useState({
    total_skus: 0,
    total_units: 0,
    low_stock_count: 0,
    total_retail_value: 0,
    total_cost_value: 0,
  });
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [pages, setPages] = useState<StaticPage[]>([]);
  const [mediaSlots, setMediaSlots] = useState<SiteMediaRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [cfBlueprint, setCfBlueprint] = useState<{
    project_dir: string;
    d1: { binding: string; database_name: string; database_id: string; tables_count: number };
    kv: { binding: string; namespace_name: string; id: string };
    r2: { binding: string; bucket_name: string };
    live_sql_dump: string;
  } | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(normalizeInitialTab(initialTab));
    }
  }, [initialTab]);

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage((prev) => (prev === msg ? null : prev)), 4500);
  };

  const fallbackCollectionsRef = useRef<Collection[]>(fallbackCollections);
  fallbackCollectionsRef.current = fallbackCollections;

  const loadAdminData = useCallback(
    async (token: string, role?: AdminUser['role']) => {
      setLoadingData(true);
      try {
        const [
          analyticsRes,
          prodRes,
          colRes,
          ordRes,
          invRes,
          promoRes,
          custRes,
          leadRes,
          revRes,
          artRes,
          pageRes,
          mediaRes,
          homeData,
        ] = await Promise.all([
          PhucThoApi.getAdminAnalytics(token).catch(() => null),
          PhucThoApi.getAdminProducts(token).catch(() => ({ products: [] as Product[] })),
          PhucThoApi.getAdminCollections(token).catch(() => ({ collections: fallbackCollectionsRef.current })),
          PhucThoApi.getAdminOrders(token).catch(() => ({ orders: [] as Order[] })),
          PhucThoApi.getAdminInventory(token).catch(() => ({
            items: [] as InventorySkuItem[],
            logs: [] as InventoryLog[],
            summary: {
              total_skus: 0,
              total_units: 0,
              low_stock_count: 0,
              total_retail_value: 0,
              total_cost_value: 0,
            },
          })),
          PhucThoApi.getAdminPromotions(token).catch(() => ({ promotions: [] as Promotion[] })),
          PhucThoApi.getAdminCustomers(token).catch(() => ({ customers: [] as Customer[] })),
          PhucThoApi.getAdminLeads(token).catch(() => ({ leads: [] as Lead[] })),
          PhucThoApi.getAdminReviews(token).catch(() => ({ reviews: [] as ProductReview[] })),
          PhucThoApi.getAdminArticles(token).catch(() => ({ articles: [] as Article[] })),
          PhucThoApi.getAdminPages(token).catch(() => ({ pages: [] as StaticPage[] })),
          PhucThoApi.getAdminMediaSlots(token).catch(() => ({ items: [] as SiteMediaRecord[] })),
          PhucThoApi.getHomeData().catch(() => null),
        ]);

        const safeProducts = Array.isArray(prodRes?.products) ? prodRes.products : [];
        const safeCols =
          Array.isArray(colRes?.collections) && colRes.collections.length > 0
            ? colRes.collections
            : Array.isArray(homeData?.collections)
              ? homeData.collections
              : fallbackCollectionsRef.current;
        const safeOrders = Array.isArray(ordRes?.orders) ? ordRes.orders : [];
        const safeInvItems: InventorySkuItem[] = (Array.isArray(invRes?.items) ? invRes.items : []).map(
          (item) => {
            const qty = Math.max(0, Number(item.inventory_quantity) || 0);
            const threshold = Math.max(1, Number(item.low_stock_threshold) || 10);
            const price = Math.max(0, Number(item.price) || 0);
            const costPrice = Math.max(0, Number(item.cost_price) || Math.round(price * 0.65));
            return {
              ...item,
              product_handle: item.product_handle || '',
              inventory_quantity: qty,
              low_stock_threshold: threshold,
              price,
              cost_price: costPrice,
              is_low_stock: item.is_low_stock ?? qty <= threshold,
              retail_value: item.retail_value ?? qty * price,
              cost_value: item.cost_value ?? qty * costPrice,
            };
          }
        );
        const safeInvLogs = Array.isArray(invRes?.logs) ? invRes.logs : [];
        const safeInvSummary = invRes?.summary ?? {
          total_skus: safeInvItems.length,
          total_units: safeInvItems.reduce((s, i) => s + i.inventory_quantity, 0),
          low_stock_count: safeInvItems.filter((i) => i.is_low_stock).length,
          total_retail_value: safeInvItems.reduce((s, i) => s + i.retail_value, 0),
          total_cost_value: safeInvItems.reduce((s, i) => s + i.cost_value, 0),
        };

        setAnalytics(analyticsRes || null);
        setProducts(safeProducts);
        setCollections(safeCols);
        setOrders(safeOrders);
        setInventoryItems(safeInvItems);
        setInventoryLogs(safeInvLogs);
        setInventorySummary(safeInvSummary);
        setPromotions(Array.isArray(promoRes?.promotions) ? promoRes.promotions : []);
        setCustomers(Array.isArray(custRes?.customers) ? custRes.customers : []);
        setLeads(Array.isArray(leadRes?.leads) ? leadRes.leads : []);
        setReviews(Array.isArray(revRes?.reviews) ? revRes.reviews : []);
        setArticles(Array.isArray(artRes?.articles) ? artRes.articles : []);
        setPages(Array.isArray(pageRes?.pages) ? pageRes.pages : []);
        setMediaSlots(Array.isArray(mediaRes?.items) ? mediaRes.items : []);
        if (homeData?.settings) {
          setSettings(homeData.settings);
        }

        if (role && isFullPrivilegedRole(role)) {
          const [usersRes, auditRes, cfRes] = await Promise.all([
            PhucThoApi.getAdminUsers(token).catch(() => ({ users: [] as AdminUser[] })),
            PhucThoApi.getAdminAuditLogs(token).catch(() => ({ logs: [] as AdminAuditLog[] })),
            PhucThoApi.getCloudflareBlueprint(token).catch(() => null),
          ]);
          setAdminUsers(Array.isArray(usersRes?.users) ? usersRes.users : []);
          setAuditLogs(Array.isArray(auditRes?.logs) ? auditRes.logs : []);
          setCfBlueprint(cfRes || null);
        } else {
          setAdminUsers([]);
          setAuditLogs([]);
          setCfBlueprint(null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        notify(msg || 'Không thể tải đầy đủ dữ liệu quản trị. Vui lòng thử làm mới.');
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    if (adminToken && adminUser) {
      loadAdminData(adminToken, adminUser.role);
    }
  }, [adminToken, adminUser?.id, adminUser?.role, loadAdminData]);

  const reloadAll = async () => {
    if (!adminToken || !adminUser) return;
    await Promise.all([loadAdminData(adminToken, adminUser.role), onStorefrontRefresh()]);
  };

  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await PhucThoApi.loginAdmin(identifierInput.trim(), passwordInput);
      setIdentifierInput('');
      setPasswordInput('');
      setActiveTab(normalizeInitialTab(initialTab));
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
      const { signInSuperAdminWithGoogle } = await import('../services/googleAuth');
      const { accessToken, idToken } = await signInSuperAdminWithGoogle();
      const res = await PhucThoApi.loginAdminWithGoogle(accessToken, idToken);
      setActiveTab(normalizeInitialTab(initialTab));
      onSetAdminSession(res.token, res.admin);
    } catch (err) {
      const { logoutGoogleAccount, GoogleUnauthorizedDomainError } = await import(
        '../services/googleAuth'
      );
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
      await PhucThoApi.logoutAdmin(adminToken).catch(() => null);
    }
    try {
      const { logoutGoogleAccount } = await import('../services/googleAuth');
      await logoutGoogleAccount();
    } catch {
      // Ignore if Google Auth SDK not initialized
    }
    onSetAdminSession(null, null);
  };

  // ============================================================================
  // UNAUTHENTICATED LOGIN GATE (PRESERVES GOOGLE SUPERADMIN + PBKDF2 EMAIL/PHONE)
  // ============================================================================
  if (!adminToken || !adminUser) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#E5E2DC] p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto bg-[#2D4A3E] text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-extrabold text-[#2D4A3E] uppercase tracking-wide">
              Cổng Quản Trị Thực Dưỡng Phúc Thọ
            </h1>
            <p className="text-xs text-[#6B665F]">
              Đăng nhập bằng Email/Số điện thoại quản trị hoặc tài khoản Google được cấp quyền.
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium">
              {authError}
            </div>
          )}

          {unauthorizedHost && (
            <div className="p-3 bg-[#FEF3C7] border border-[#F59E0B] text-[#78350F] text-xs space-y-2">
              <p className="font-bold">Tên miền chưa được thêm vào Firebase Authorized Domains:</p>
              <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 border border-[#FCD34D]">
                <code className="font-mono text-[11px] truncate">{unauthorizedHost.hostname}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(unauthorizedHost.hostname).catch(() => null);
                    setCopiedHost(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D4A3E] shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedHost ? 'Đã chép' : 'Chép domain'}</span>
                </button>
              </div>
              <a
                href={unauthorizedHost.consoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline text-[#2D4A3E]"
              >
                Mở Firebase Auth Domains ({unauthorizedHost.projectId})
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          <form onSubmit={handlePasswordLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-identifier-input"
                className="block text-xs font-bold uppercase text-[#2D4A3E] mb-1.5"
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
                className="w-full h-10 px-3 text-sm border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-xs font-bold uppercase text-[#2D4A3E] mb-1.5"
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
                  className="w-full h-10 pl-3 pr-10 text-sm border border-[#D8D3C8] focus:outline-none focus:border-[#2D4A3E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B665F] hover:text-[#2D4A3E] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading || googleLoading}
              className="w-full py-3 bg-[#2D4A3E] hover:bg-[#1E332B] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {authLoading ? 'ĐANG XÁC THỰC...' : 'ĐĂNG NHẬP QUẢN LÝ CỬA HÀNG'}
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#E5E2DC]" />
            <span className="shrink-0 mx-3 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              Hoặc Google Mail
            </span>
            <div className="flex-grow border-t border-[#E5E2DC]" />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={authLoading || googleLoading}
              onClick={handleGoogleSuperAdminLogin}
              className="w-full h-11 px-4 bg-white hover:bg-[#FAF7F2] disabled:opacity-60 border border-[#D8D3C8] text-[#2C2A26] text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>
                {googleLoading ? 'Đang kết nối Google Mail...' : 'Đăng nhập bằng Google (Admin / SuperAdmin)'}
              </span>
            </button>
            <p className="text-[11px] text-center text-[#78716C]">
              Dành cho các tài khoản SuperAdmin &amp; Admin được cấp quyền qua Google Mail.
            </p>
          </div>

          <div className="pt-3 border-t border-[#E5E2DC] flex justify-between items-center">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại cửa hàng</span>
            </button>
            <span className="text-[11px] text-[#78716C]">PBKDF2-SHA256 &amp; Google Auth</span>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 10-MODULE ENTERPRISE SAAS SHELL (LEFT SIDEBAR + TOPBAR)
  // ============================================================================
  const allNavItems: Array<{
    key: AdminModuleKey;
    label: string;
    badge?: number;
    icon: React.FC<{ className?: string }>;
  }> = [
    { key: 'dashboard', label: '1. Tổng quan', icon: LayoutDashboard },
    { key: 'pos', label: 'POS Bán hàng tại quầy', icon: ScanBarcode },
    { key: 'products', label: '2. Sản phẩm (PIM)', badge: products.length, icon: Package },
    { key: 'collections', label: '3. Danh mục & Bộ lọc', badge: collections.length, icon: FolderTree },
    {
      key: 'orders',
      label: '4. Đơn hàng & Vận đơn',
      badge: orders.filter((o) => o.fulfillment_status === 'unfulfilled').length || undefined,
      icon: ShoppingCart,
    },
    {
      key: 'inventory',
      label: '5. Kho FEFO (WMS)',
      badge: inventorySummary?.low_stock_count || undefined,
      icon: Boxes,
    },
    { key: 'promotions', label: '6. Khuyến mãi', badge: promotions.length, icon: Tag },
    {
      key: 'crm',
      label: '7. CRM & Công nợ',
      badge:
        leads.filter((l) => (l.status || 'new') === 'new').length +
          reviews.filter((r) => r.is_approved === 0).length || undefined,
      icon: Users,
    },
    { key: 'cms', label: '8. Nội dung & Ảnh R2', icon: FileText },
    { key: 'library', label: 'Thư viện Sách PDF', icon: BookOpen },
    { key: 'quick-qa', label: 'Hỏi nhanh (Sheets/KV)', icon: Sparkles },
    { key: 'theme-scheduler', label: '9. 14 Chủ đề động', icon: Palette },
    { key: 'kiotviet', label: 'Đồng bộ KiotViet', icon: RefreshCw },
    { key: 'omnichannel', label: 'Kết nối Đa kênh', icon: MessagesSquare },
    { key: 'settings', label: '10. Cấu hình & RBAC', icon: Settings },
  ];
  const navItems = allNavItems.filter((item) => canAccessAdminModule(adminUser.role, item.key));

  const safeActiveTab = canAccessAdminModule(adminUser.role, activeTab)
    ? activeTab
    : navItems[0]?.key || 'dashboard';

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Left Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#1E332B] text-[#E7E5E4] border-r border-[#2D4A3E] print:hidden">
        <div className="px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#E6C98B] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wider text-white truncate">
                Phúc Thọ Enterprise
              </p>
              <p className="text-[10px] text-[#B8C5BE] truncate">Quản trị Storefront &amp; D1/R2</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = safeActiveTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2D4A3E] text-white border-l-3 border-[#E6C98B]'
                    : 'text-[#C8D3CD] hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active ? 'bg-[#B8863B] text-white' : 'bg-white/10 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-[11px] text-[#B8C5BE] space-y-2">
          <div className="space-y-0.5">
            <p className="font-bold text-white truncate">{adminUser.full_name}</p>
            <p className="truncate">{adminUser.role_label}</p>
            <p className="truncate text-[10px] opacity-80">{adminUser.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setChangePasswordOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div className="w-64 bg-[#1E332B] text-white flex flex-col h-full">
            <div className="p-4 flex items-center justify-between border-b border-white/10">
              <span className="text-xs font-extrabold uppercase">Phúc Thọ Admin</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-white/80"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-2 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold ${
                      safeActiveTab === item.key
                        ? 'bg-[#2D4A3E] text-white'
                        : 'text-[#C8D3CD]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] bg-white/10">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setChangePasswordOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Đổi mật khẩu</span>
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-[#E5E2DC] px-4 md:px-6 h-14 flex items-center justify-between gap-3 sticky top-0 z-30 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 border border-[#D8D3C8] text-[#2C2A26]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#2C2A26] truncate">
                Xin chào, <span className="text-[#2D4A3E]">{adminUser.full_name}</span> —{' '}
                <span className="text-[#B8863B]">{adminUser.role_label}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canAccessAdminModule(adminUser.role, 'omnichannel') && (
              <button
                type="button"
                onClick={() => onNavigate('/')}
                title="Mở Storefront giữ nguyên phiên Admin để dùng Hộp thư Đa kênh nổi"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF3EE] border border-[#2D4A3E]/30 hover:bg-[#DCECE3] text-xs font-semibold text-[#1E332B] cursor-pointer"
              >
                <MessagesSquare className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Storefront + Hộp thư</span>
              </button>
            )}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              title="Mở trang bán hàng (Frontend) ở tab mới"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Xem Storefront</span>
            </a>
            <button
              type="button"
              onClick={() => setChangePasswordOpen(true)}
              title="Đổi mật khẩu tài khoản quản trị"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D8D3C8] hover:border-[#1E4D3B] hover:bg-[#FAF7F2] text-xs font-semibold text-[#2C2A26] cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#1E4D3B]" />
              <span className="hidden sm:inline">Đổi mật khẩu</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Inline Toast Banner */}
        {statusMessage && (
          <div className="mx-4 md:mx-6 mt-4 px-4 py-2.5 bg-[#EAF3EE] border border-[#2D4A3E] text-[#1E332B] text-xs font-semibold flex items-center justify-between gap-2 print:hidden">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2D4A3E] shrink-0" />
              <span>{statusMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-[#2D4A3E] hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Module Workspace */}
        <main className="p-4 md:p-6 flex-1 max-w-[1440px] w-full mx-auto">
          <AdminWorkspaceErrorBoundary onReset={reloadAll}>
            <Suspense
              fallback={
                <div className="bg-white border border-[#E5E2DC] p-8 text-center text-xs text-[#6B665F]">
                  Đang tải phân hệ quản trị...
                </div>
              }
            >
            {safeActiveTab === 'dashboard' && (
              <AdminDashboardTab
                analytics={analytics}
                loading={loadingData}
                onRefresh={reloadAll}
                onGoToOrders={() => setActiveTab('orders')}
                onGoToInventory={(variantId) => {
                  setHighlightVariantId(variantId || null);
                  setActiveTab('inventory');
                }}
                onGoToCrm={() => setActiveTab('crm')}
              />
            )}

            {safeActiveTab === 'pos' && (
              <AdminPosTab
                adminToken={adminToken}
                settings={settings}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'products' && (
              <AdminProductsTab
                adminToken={adminToken}
                products={products}
                collections={collections}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'collections' && (
              <AdminCollectionsTab
                adminToken={adminToken}
                collections={collections}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'orders' && (
              <AdminOrdersTab
                adminToken={adminToken}
                orders={orders}
                settings={settings}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'inventory' && (
              <AdminInventoryTab
                adminToken={adminToken}
                items={inventoryItems}
                logs={inventoryLogs}
                summary={inventorySummary}
                highlightVariantId={highlightVariantId}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'promotions' && (
              <AdminPromotionsTab
                adminToken={adminToken}
                promotions={promotions}
                products={products}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'crm' && (
              <AdminCrmTab
                adminToken={adminToken}
                customers={customers}
                leads={leads}
                reviews={reviews}
                products={products}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'cms' && (
              <AdminCmsTab
                adminToken={adminToken}
                articles={articles}
                pages={pages}
                mediaSlots={mediaSlots}
                settings={settings}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'library' && (
              <AdminBookLibraryTab adminToken={adminToken} />
            )}

            {safeActiveTab === 'quick-qa' && (
              <AdminQuickQaTab adminToken={adminToken} onNotify={notify} />
            )}

            {safeActiveTab === 'theme-scheduler' && (
              <AdminThemeScheduler
                adminToken={adminToken}
                activePreviewTheme={activePreviewTheme}
                onPreviewTheme={onPreviewTheme}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'kiotviet' && (
              <AdminKiotVietTab
                adminToken={adminToken}
                currentAdmin={adminUser}
                onReload={reloadAll}
                onNotify={notify}
              />
            )}

            {safeActiveTab === 'omnichannel' && (
              <AdminOmnichannelSettingsTab
                adminToken={adminToken}
                currentAdmin={adminUser}
                onNotify={notify}
                onOpenStorefrontWithDrawer={() => onNavigate('/')}
              />
            )}

            {safeActiveTab === 'settings' && (
              <AdminSettingsTab
                adminToken={adminToken}
                currentAdmin={adminUser}
                settings={settings}
                adminUsers={adminUsers}
                auditLogs={auditLogs}
                cfBlueprint={cfBlueprint}
                onReload={reloadAll}
                onNotify={notify}
                onOpenSelfPasswordModal={() => setChangePasswordOpen(true)}
              />
            )}
            </Suspense>
          </AdminWorkspaceErrorBoundary>
        </main>
      </div>

      <ChangePasswordModal
        open={changePasswordOpen}
        mode="self"
        adminToken={adminToken}
        targetUser={adminUser}
        onClose={() => setChangePasswordOpen(false)}
        onSuccess={(msg, updatedAdmin) => {
          if (updatedAdmin) {
            onSetAdminSession(adminToken, updatedAdmin);
          }
          notify(msg);
          reloadAll();
        }}
      />
    </div>
  );
};
