/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  INITIAL_STORE_SETTINGS,
  INITIAL_PROMOTIONS,
  INITIAL_ARTICLES,
  INITIAL_PAGES,
} from './data/mockDb';
import {
  CATALOG_COLLECTIONS,
  CATALOG_PRODUCTS,
  resolveProductImageSrc,
} from './data/catalog';
import {
  HOMEPAGE_MEDIA_LIST,
  applyHomepageMedia,
} from './data/homepageMedia';
import type {
  StoreSettings,
  Collection,
  Product,
  Promotion,
  Article,
  StaticPage,
  CartItem,
  Customer,
  AdminUser,
} from './types/haravan';
import {
  validateProductPromoRequirement,
  formatProductTitle,
} from './utils/commerceRules';
import { updatePageSeo } from './utils/seo';
import { BRAND_IMAGES } from './data/upgradeContent';
import { HaravanApi } from './services/api';
import { Header } from './components/Header';
import { Footer, FloatingWidgets, PromoWarningModal } from './components/Footer';
import { useDynamicTheme, ThemeBadgePicker } from './components/ThemeSwitcher';
import { MobileBottomBar } from './components/MobileBottomBar';
import { THEME_BY_ID } from './data/themes';
import { HomePage } from './pages/HomePage';
import { CollectionPage } from './pages/CollectionPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages';
import { BlogPage, PolicyAndContactPage, OrderTrackingPage } from './pages/ContentPages';
import { AdminPage } from './pages/AdminPage';

const INITIAL_HOMEPAGE_HYDRATED = applyHomepageMedia(
  INITIAL_STORE_SETTINGS,
  CATALOG_COLLECTIONS,
  HOMEPAGE_MEDIA_LIST
);

function getInitialRoute(): string {
  // Gracefully migrate any legacy "#/..." hash URL to a clean History API path
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    const migrated = window.location.hash.slice(1) || '/';
    try {
      window.history.replaceState({}, '', migrated);
    } catch {
      // Ignore History API restrictions in sandboxed environments
    }
    return migrated;
  }
  const path = `${window.location.pathname || '/'}${window.location.search || ''}`;
  return path || '/';
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<string>(getInitialRoute);
  const dynamicTheme = useDynamicTheme();

  const [settings, setSettings] = useState<StoreSettings>(INITIAL_HOMEPAGE_HYDRATED.settings);
  const [collections, setCollections] = useState<Collection[]>(
    INITIAL_HOMEPAGE_HYDRATED.collections
  );
  const [featuredBanners, setFeaturedBanners] = useState<Collection[]>(
    INITIAL_HOMEPAGE_HYDRATED.collections.filter((c) => c.is_featured_banner === 1)
  );
  const [allProducts, setAllProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [newProducts, setNewProducts] = useState<Product[]>(
    CATALOG_PRODUCTS.filter((p) => p.is_new === 1).slice(0, 10)
  );
  const [bestSellingProducts, setBestSellingProducts] = useState<Product[]>(
    CATALOG_PRODUCTS.filter((p) => p.is_best_seller === 1).slice(0, 10)
  );
  const [promotions, setPromotions] = useState<Promotion[]>(INITIAL_PROMOTIONS);
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [pages, setPages] = useState<StaticPage[]>(INITIAL_PAGES);

  const [cart, setCart] = useState<CartItem[]>(() => HaravanApi.loadCart());
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [_customerToken, setCustomerToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  // Toast notification positioned bottom-left so it never covers Header Account/Cart
  const [cartToast, setCartToast] = useState<string | null>(null);

  const [pendingPromoAdd, setPendingPromoAdd] = useState<{
    product: Product;
    quantity: number;
    variantId?: number;
    message: string;
    giftDescription?: string;
  } | null>(null);

  const refreshStorefrontData = useCallback(async () => {
    const data = await HaravanApi.getHomeData();
    setSettings(data.settings);
    setCollections(data.collections);
    setFeaturedBanners(data.featured_banners);
    setAllProducts(data.all_products);
    setNewProducts(data.new_products);
    setBestSellingProducts(data.best_selling_products);
    setPromotions(data.promotions);
    setArticles(data.articles);
    setPages(data.pages);
  }, []);

  useEffect(() => {
    refreshStorefrontData();
  }, [refreshStorefrontData]);

  // History API popstate listener for browser Back/Forward buttons
  useEffect(() => {
    const onPopState = () => {
      const next = `${window.location.pathname || '/'}${window.location.search || ''}`;
      setCurrentRoute(next || '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    try {
      if (`${window.location.pathname}${window.location.search}` !== normalized) {
        window.history.pushState({}, '', normalized);
      }
    } catch {
      // Fallback safely if History API is restricted
    }
    setCurrentRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((msg: string) => {
    setCartToast(msg);
  }, []);

  useEffect(() => {
    if (!cartToast) return;
    const timer = window.setTimeout(() => setCartToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [cartToast]);

  const commitAddToCart = useCallback(
    (product: Product, quantity: number, variantId?: number, silentToast = false) => {
      const variant =
        product.variants.find((v) => v.id === variantId) || product.variants[0];
      if (!variant) return;

      setCart((prev) => {
        const existingIdx = prev.findIndex((i) => i.variant_id === variant.id);
        let updated: CartItem[];
        if (existingIdx > -1) {
          updated = prev.map((item, idx) =>
            idx === existingIdx ? { ...item, quantity: item.quantity + quantity } : item
          );
        } else {
          updated = [
            ...prev,
            {
              product_id: product.id,
              variant_id: variant.id,
              handle: product.handle,
              title: product.title,
              variant_title: variant.title,
              sku: variant.sku,
              price: variant.price,
              compare_at_price: variant.compare_at_price,
              quantity,
              image_src: resolveProductImageSrc(product.images[0]),
              weight_grams: variant.weight_grams,
              has_gift_promo: product.has_gift_promo,
              gift_min_quantity: product.gift_min_quantity,
              gift_description: product.gift_description,
            },
          ];
        }
        HaravanApi.saveCart(updated);
        return updated;
      });

      if (!silentToast) {
        showToast(`Đã thêm "${formatProductTitle(product.title)}" vào giỏ hàng`);
      }
    },
    [showToast]
  );

  const handleRequestAddToCart = useCallback(
    (product: Product, quantity: number, variantId?: number) => {
      const variant =
        product.variants.find((v) => v.id === variantId) || product.variants[0];
      const existingQtyInCart =
        cart.find((c) => c.variant_id === variant?.id)?.quantity || 0;
      const totalAfterAdd = existingQtyInCart + quantity;

      const promoCheck = validateProductPromoRequirement(product, totalAfterAdd);
      if (promoCheck.requiresWarningModal) {
        setPendingPromoAdd({
          product,
          quantity,
          variantId,
          message: promoCheck.message,
          giftDescription: promoCheck.giftDescription,
        });
        return;
      }

      commitAddToCart(product, quantity, variantId);
    },
    [cart, commitAddToCart]
  );

  const handleBuyNow = useCallback(
    (product: Product, quantity: number, variantId?: number) => {
      commitAddToCart(product, quantity, variantId, true);
      navigate('/checkout');
    },
    [commitAddToCart, navigate]
  );

  const handleBatchAddToCart = useCallback(
    (items: { product: Product; quantity: number }[]) => {
      items.forEach(({ product, quantity }) => {
        commitAddToCart(product, quantity, product.variants[0]?.id, true);
      });
      if (items.length > 0) {
        showToast(`Đã thêm ${items.length} sản phẩm kết hợp vào giỏ hàng`);
      }
    },
    [commitAddToCart, showToast]
  );

  const handleUpdateCartQty = (variantId: number, newQty: number) => {
    setCart((prev) => {
      const updated =
        newQty <= 0
          ? prev.filter((item) => item.variant_id !== variantId)
          : prev.map((item) =>
              item.variant_id === variantId ? { ...item, quantity: newQty } : item
            );
      HaravanApi.saveCart(updated);
      return updated;
    });
  };

  const handleRemoveCartItem = (variantId: number) => {
    setCart((prev) => {
      const updated = prev.filter((item) => item.variant_id !== variantId);
      HaravanApi.saveCart(updated);
      return updated;
    });
  };

  // Parse current clean URL path & query string
  const [pathname, queryString] = currentRoute.split('?');
  const searchParams = useMemo(() => new URLSearchParams(queryString || ''), [queryString]);
  const isAdminRoute = pathname.startsWith('/admin');
  const isThemeSchedulerRoute = pathname === '/admin/theme-scheduler';
  const isPdpRoute = pathname.startsWith('/products/');
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  // Dynamic SEO & Schema.org JSON-LD updater on route changes
  useEffect(() => {
    if (isAdminRoute) {
      updatePageSeo({
        title: 'Quản trị nội bộ — Thực Dưỡng Phúc Thọ',
        description: 'Cổng quản trị cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ.',
        canonicalPath: '/admin',
      });
      return;
    }

    if (pathname.startsWith('/products/')) {
      const handle = pathname.replace('/products/', '');
      const prod = allProducts.find((p) => p.handle === handle) || null;
      if (prod) {
        const cleanName = formatProductTitle(prod.title);
        updatePageSeo({
          title: `${cleanName} | Thực Dưỡng Phúc Thọ`,
          description: `Mua ${cleanName} chính hãng tại Thực Dưỡng Phúc Thọ. Giao nhanh toàn quốc, miễn phí vận chuyển đơn từ 500.000₫, tư vấn thực dưỡng 1-1.`,
          canonicalPath: `/products/${prod.handle}`,
          ogType: 'product',
          ogImage: resolveProductImageSrc(prod.images[0]),
          productSchema: prod,
        });
        return;
      }
    }

    if (pathname.startsWith('/collections/')) {
      const handle = pathname.replace('/collections/', '') || 'all';
      const col = collections.find((c) => c.handle === handle);
      const colTitle =
        handle === 'combo-lieu-trinh'
          ? 'Combo Liệu Trình Thực Dưỡng Tiết Kiệm'
          : handle === 'chon-theo-nhu-cau'
            ? 'Chọn Sản Phẩm Thực Dưỡng Theo Nhu Cầu Sức Khỏe'
            : col?.title || 'Tất Cả Sản Phẩm Thực Dưỡng';
      updatePageSeo({
        title: `${colTitle} | Thực Dưỡng Phúc Thọ`,
        description:
          col?.description?.replace(/&nbsp;/g, '').trim() ||
          `${colTitle} — Tuyển chọn sản phẩm hữu cơ thuần tự nhiên tại Thực Dưỡng Phúc Thọ.`,
        canonicalPath: `/collections/${handle}`,
        ogImage: BRAND_IMAGES.heroBrownRice,
      });
      return;
    }

    if (pathname.startsWith('/blogs/cam-nang-suc-khoe')) {
      const parts = pathname.split('/').filter(Boolean);
      const art = parts.length >= 3 ? articles.find((a) => a.handle === parts[2]) : null;
      updatePageSeo({
        title: art
          ? `${art.title} | Cẩm Nang Sức Khỏe Phúc Thọ`
          : 'Cẩm Nang Sức Khỏe Thực Dưỡng | Thực Dưỡng Phúc Thọ',
        description:
          art?.excerpt ||
          'Kiến thức ăn lành, hướng dẫn nấu gạo lứt mềm dẻo, kết hợp gia vị tự nhiên và thức uống dưỡng sinh.',
        canonicalPath: pathname,
        ogType: art ? 'article' : 'website',
        ogImage: BRAND_IMAGES.blogMeal,
      });
      return;
    }

    if (pathname === '/tra-cuu-don-hang') {
      updatePageSeo({
        title: 'Kiểm Tra Đơn Hàng | Thực Dưỡng Phúc Thọ',
        description: 'Tra cứu tình trạng xử lý và vận chuyển đơn hàng tại Thực Dưỡng Phúc Thọ.',
        canonicalPath: '/tra-cuu-don-hang',
      });
      return;
    }

    if (pathname === '/lien-he') {
      updatePageSeo({
        title: 'Liên Hệ Tư Vấn Thực Dưỡng | Thực Dưỡng Phúc Thọ',
        description:
          'Liên hệ Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ tại Ấp 1, Xã Bình Hưng, TP.HCM. Hotline 0767.518.592 – 0858.816.070.',
        canonicalPath: '/lien-he',
      });
      return;
    }

    updatePageSeo({
      title: 'Thực Dưỡng Phúc Thọ — Gạo Lứt Sạch Hữu Cơ & Thực Phẩm Thực Dưỡng Hiện Đại',
      description:
        'Ăn Lành Từ Tự Nhiên – Nuôi Dưỡng Thân Tâm An Thọ. Gạo lứt sạch hữu cơ, gia vị ủ tự nhiên, trà dưỡng sinh và combo liệu trình thực dưỡng 7 ngày.',
      canonicalPath: '/',
      ogImage: BRAND_IMAGES.blogMeal,
    });
  }, [pathname, isAdminRoute, allProducts, collections, articles]);

  const renderMainContent = () => {
    if (isAdminRoute) {
      return (
        <AdminPage
          adminToken={adminToken}
          adminUser={adminUser}
          initialTab={isThemeSchedulerRoute ? 'themes' : undefined}
          activePreviewTheme={dynamicTheme.adminPreviewTheme}
          onPreviewTheme={dynamicTheme.setAdminPreviewTheme}
          onSetAdminSession={(token, user) => {
            setAdminToken(token);
            setAdminUser(user);
          }}
          collections={collections}
          onStorefrontRefresh={refreshStorefrontData}
          onNavigate={navigate}
        />
      );
    }

    if (pathname.startsWith('/collections/')) {
      const handle = pathname.replace('/collections/', '') || 'all';
      return (
        <CollectionPage
          collectionHandle={handle}
          searchQueryParam={searchParams.get('q') || ''}
          needParam={searchParams.get('need') || ''}
          collections={collections}
          allProducts={allProducts}
          onNavigate={navigate}
          onRequestAddToCart={handleRequestAddToCart}
        />
      );
    }

    if (pathname.startsWith('/products/')) {
      const handle = pathname.replace('/products/', '');
      return (
        <ProductDetailPage
          productHandle={handle}
          allProducts={allProducts}
          cartSubtotal={cartSubtotal}
          onNavigate={navigate}
          onRequestAddToCart={handleRequestAddToCart}
          onBuyNow={handleBuyNow}
          onBatchAddToCart={handleBatchAddToCart}
        />
      );
    }

    if (pathname === '/cart') {
      return (
        <CartPage
          cart={cart}
          onNavigate={navigate}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
        />
      );
    }

    if (pathname === '/checkout') {
      return (
        <CheckoutPage
          cart={cart}
          customer={customer}
          promotions={promotions}
          onNavigate={navigate}
          onOrderSuccess={() => {
            setCart([]);
            HaravanApi.saveCart([]);
            refreshStorefrontData();
          }}
        />
      );
    }

    if (pathname === '/tra-cuu-don-hang') {
      return <OrderTrackingPage settings={settings} onNavigate={navigate} />;
    }

    if (pathname.startsWith('/blogs/cam-nang-suc-khoe')) {
      const parts = pathname.split('/').filter(Boolean);
      const articleHandle = parts.length >= 3 ? parts[2] : undefined;
      return (
        <BlogPage
          articles={articles}
          selectedArticleHandle={articleHandle}
          onNavigate={navigate}
        />
      );
    }

    if (pathname === '/lien-he' || pathname.startsWith('/pages/')) {
      const pageHandle =
        pathname === '/lien-he' ? 'lien-he' : pathname.replace('/pages/', '');
      return (
        <PolicyAndContactPage
          pageHandle={pageHandle}
          pages={pages}
          settings={settings}
          onNavigate={navigate}
        />
      );
    }

    return (
      <HomePage
        settings={settings}
        featuredBanners={featuredBanners}
        allProducts={allProducts}
        newProducts={newProducts}
        bestSellingProducts={bestSellingProducts}
        articles={articles}
        onNavigate={navigate}
        onRequestAddToCart={handleRequestAddToCart}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-main)] pt-themed">
      {/* Live Admin Theme Preview Banner when inspecting Storefront */}
      {!isAdminRoute && dynamicTheme.adminPreviewTheme && (
        <div className="w-full bg-[#111827] text-white text-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2 z-50">
          <span>
            Chế độ xem trước Admin:{' '}
            <strong className="text-[#FDE68A]">
              {THEME_BY_ID.get(dynamicTheme.adminPreviewTheme)?.name}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin/theme-scheduler')}
              className="px-2.5 py-1 bg-[#00A63F] text-white font-bold cursor-pointer"
            >
              Quay lại Lập Lịch Giao Diện
            </button>
            <button
              type="button"
              onClick={() => dynamicTheme.setAdminPreviewTheme(null)}
              className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
            >
              Tắt xem trước
            </button>
          </div>
        </div>
      )}

      {!isAdminRoute && (
        <Header
          settings={settings}
          collections={collections}
          allProducts={allProducts}
          cart={cart}
          customer={customer}
          currentPath={pathname}
          themeBadge={
            <ThemeBadgePicker
              effectiveThemeId={dynamicTheme.effectiveThemeId}
              allowUserOverride={dynamicTheme.serverState.allow_user_override}
              userOverride={dynamicTheme.userOverride}
              onSelectOverride={dynamicTheme.setUserOverride}
              variant="topbar"
            />
          }
          onNavigate={navigate}
          onRemoveCartItem={handleRemoveCartItem}
          onUpdateCartQty={handleUpdateCartQty}
          onCustomerAuthSuccess={(cust, tok) => {
            setCustomer(cust);
            setCustomerToken(tok);
          }}
          onCustomerLogout={() => {
            setCustomer(null);
            setCustomerToken(null);
          }}
        />
      )}

      {/* Cart Feedback Toast — Relocated to bottom-left above mobile nav so it never covers controls */}
      {cartToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-6 left-4 z-50 max-w-[340px] bg-[var(--color-primary)] text-white text-xs font-medium px-4 py-3 shadow-xl border border-white/15 flex items-center gap-3"
        >
          <span className="flex-1 leading-snug">{cartToast}</span>
          <button
            type="button"
            onClick={() => {
              setCartToast(null);
              navigate('/cart');
            }}
            className="text-[#F4D9B8] font-bold hover:underline shrink-0 cursor-pointer"
          >
            Xem giỏ
          </button>
        </div>
      )}

      <main className="flex-1">{renderMainContent()}</main>

      {!isAdminRoute && (
        <>
          <Footer
            settings={settings}
            pages={pages}
            collections={collections}
            themeBadge={
              <ThemeBadgePicker
                effectiveThemeId={dynamicTheme.effectiveThemeId}
                allowUserOverride={dynamicTheme.serverState.allow_user_override}
                userOverride={dynamicTheme.userOverride}
                onSelectOverride={dynamicTheme.setUserOverride}
                variant="footer"
              />
            }
            onNavigate={navigate}
          />
          <FloatingWidgets settings={settings} />
          <MobileBottomBar
            currentPath={pathname}
            cartCount={totalCartCount}
            collections={collections}
            settings={settings}
            hidden={isPdpRoute}
            onNavigate={navigate}
          />
        </>
      )}

      <PromoWarningModal
        isOpen={Boolean(pendingPromoAdd)}
        message={pendingPromoAdd?.message || ''}
        giftDescription={pendingPromoAdd?.giftDescription}
        onStayOnPage={() => {
          if (pendingPromoAdd) {
            const targetHandle = pendingPromoAdd.product.handle;
            setPendingPromoAdd(null);
            if (!pathname.startsWith('/products/')) {
              navigate(`/products/${targetHandle}`);
            }
          }
        }}
        onProceedAddToCart={() => {
          if (pendingPromoAdd) {
            commitAddToCart(
              pendingPromoAdd.product,
              pendingPromoAdd.quantity,
              pendingPromoAdd.variantId
            );
            setPendingPromoAdd(null);
          }
        }}
      />
    </div>
  );
}
