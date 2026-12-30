/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { INITIAL_STORE_SETTINGS } from './data/defaultStoreSettings';
import { TOTAL_HEALTH_ARTICLES } from './data/homeFeaturedArticles';
import { resolveProductImageSrc } from './data/catalogMedia';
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
  OmniThreadChannel,
} from './types/commerce';
import { formatProductTitle, formatVND } from './utils/commerceRules';
import { getFreeshipThreshold } from './utils/rewardText';
import { LEGACY_PRODUCT_REDIRECTS } from './utils/legacyRedirects';
import { updatePageSeo } from './utils/seo';
import {
  buildCollectionJsonLd,
  buildHomeJsonLd,
  buildVideoLibraryJsonLd,
  buildWebPageJsonLd,
} from './seo/edgeSeo';
import {
  trackProductInteraction,
  trackRouteInteraction,
} from './utils/reviewPersonalization';
import { BRAND_IMAGES } from './data/upgradeContent';
import { PhucThoApi } from './services/api';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { OmniConsultationDock } from './components/OmniConsultationDock';
import { useDynamicTheme, ThemeBadgePicker } from './components/ThemeSwitcher';
import { MobileBottomBar } from './components/MobileBottomBar';
import { ConsentBanner } from './components/ConsentBanner';
import { PageSkeleton } from './components/PageSkeleton';
import { initAnalytics, track } from './utils/analytics';
import { THEME_BY_ID } from './data/themes';
import { HomePage } from './pages/HomePage';
import { buildContextualZaloUrl } from './utils/zaloUrl';

// Lazy-loaded route pages, drawers & admin modules (kept strictly out of initial HomePage bundle)
const CollectionPage = lazy(() =>
  import('./pages/CollectionPage').then((m) => ({ default: m.CollectionPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const VideoLibraryPage = lazy(() =>
  import('./pages/VideoLibraryPage').then((m) => ({ default: m.VideoLibraryPage }))
);
const BookLibraryPage = lazy(() =>
  import('./pages/BookLibraryPage').then((m) => ({ default: m.BookLibraryPage }))
);
const QuickQaPage = lazy(() =>
  import('./pages/QuickQaPage').then((m) => ({ default: m.QuickQaPage }))
);
const HealthGuideListPage = lazy(() =>
  import('./pages/HealthGuidePages').then((m) => ({ default: m.HealthGuideListPage }))
);
const HealthArticleDetailPage = lazy(() =>
  import('./pages/HealthGuidePages').then((m) => ({ default: m.HealthArticleDetailPage }))
);
const CartPage = lazy(() =>
  import('./pages/CartAndCheckoutPages').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CartAndCheckoutPages').then((m) => ({ default: m.CheckoutPage }))
);
const PolicyAndContactPage = lazy(() =>
  import('./pages/ContentPages').then((m) => ({ default: m.PolicyAndContactPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./pages/ContentPages').then((m) => ({ default: m.OrderTrackingPage }))
);
const OmniAdminDrawer = lazy(() =>
  import('./components/OmniAdminDrawer').then((m) => ({ default: m.OmniAdminDrawer }))
);

const INITIAL_HOMEPAGE_HYDRATED = applyHomepageMedia(
  INITIAL_STORE_SETTINGS,
  [],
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

  // Hydrate immediately from recent sessionStorage snapshot (SWR) for instant first paint on repeat visits
  const initialCachedHome = useMemo(() => PhucThoApi.loadCachedHomeData(), []);

  const [settings, setSettings] = useState<StoreSettings>(
    initialCachedHome?.settings || INITIAL_HOMEPAGE_HYDRATED.settings
  );
  const [collections, setCollections] = useState<Collection[]>(
    initialCachedHome?.collections || []
  );
  const [featuredBanners, setFeaturedBanners] = useState<Collection[]>(
    initialCachedHome?.featured_banners || []
  );
  const [allProducts, setAllProducts] = useState<Product[]>(
    initialCachedHome?.all_products || []
  );
  const [newProducts, setNewProducts] = useState<Product[]>(
    initialCachedHome?.new_products || []
  );
  const [bestSellingProducts, setBestSellingProducts] = useState<Product[]>(
    initialCachedHome?.best_selling_products || []
  );
  const [isStorefrontLoading, setIsStorefrontLoading] = useState<boolean>(
    !initialCachedHome
  );
  const [promotions, setPromotions] = useState<Promotion[]>(
    initialCachedHome?.promotions || []
  );
  const [articles, setArticles] = useState<Article[]>(
    initialCachedHome?.articles || []
  );
  const [pages, setPages] = useState<StaticPage[]>(
    initialCachedHome?.pages || []
  );

  const [cart, setCart] = useState<CartItem[]>(() => PhucThoApi.loadCart());
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [_customerToken, setCustomerToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const handleSetAdminSession = useCallback((token: string | null, user: AdminUser | null) => {
    setAdminToken(token);
    setAdminUser(user);
  }, []);

  // Defer non-critical Admin session probe until idle so it never competes with LCP / /api/storefront/home
  useEffect(() => {
    let alive = true;
    const probe = () => {
      PhucThoApi.getOmniSessionStatus().then((res) => {
        if (!alive) return;
        if (res.authenticated && res.admin) {
          setAdminUser((prev) => prev || res.admin);
          setAdminToken((prev) => prev || '__cookie_session__');
        }
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(probe, { timeout: 1400 });
      return () => {
        alive = false;
        w.cancelIdleCallback?.(idleId);
      };
    }
    const timer = window.setTimeout(probe, 800);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Toast notification positioned bottom-left so it never covers Header Account/Cart
  const [cartToast, setCartToast] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [omniDrawerOpen, setOmniDrawerOpen] = useState(false);
  const [omniDrawerChannel, setOmniDrawerChannel] = useState<OmniThreadChannel | 'all'>('all');
  const [omniUnreadCount, setOmniUnreadCount] = useState(0);

  const handleOpenOmniDrawer = useCallback((initialChannel?: OmniThreadChannel | 'all') => {
    setOmniDrawerChannel(initialChannel || 'all');
    setOmniDrawerOpen(true);
  }, []);
  const [suggestedPromoCode, setSuggestedPromoCode] = useState<string | null>(() => {
    try {
      return localStorage.getItem('pt_suggested_promo') || null;
    } catch {
      return null;
    }
  });

  const persistSuggestedPromo = useCallback((code: string | null) => {
    setSuggestedPromoCode(code);
    try {
      if (code) {
        localStorage.setItem('pt_suggested_promo', code);
      } else {
        localStorage.removeItem('pt_suggested_promo');
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const refreshStorefrontData = useCallback(async () => {
    try {
      const data = await PhucThoApi.getHomeData();
      setSettings(data.settings);
      setCollections(data.collections);
      setFeaturedBanners(data.featured_banners);
      setAllProducts(data.all_products);
      setNewProducts(data.new_products);
      setBestSellingProducts(data.best_selling_products);
      setPromotions(data.promotions);
      setArticles(data.articles);
      setPages(data.pages);
    } finally {
      setIsStorefrontLoading(false);
    }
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
        PhucThoApi.saveCart(updated);
        return updated;
      });

      trackProductInteraction(product.handle, 8, product.title);
      track('add_to_cart', {
        currency: 'VND',
        value: variant.price * quantity,
        items: [
          {
            item_id: variant.sku || String(variant.id),
            item_name: formatProductTitle(product.title),
            price: variant.price,
            quantity,
          },
        ],
      });

      if (!silentToast) {
        showToast(`Đã thêm "${formatProductTitle(product.title)}" vào giỏ hàng`);
      }
    },
    [showToast]
  );

  const handleRequestAddToCart = useCallback(
    (product: Product, quantity: number, variantId?: number) => {
      commitAddToCart(product, quantity, variantId);
      setCartDrawerOpen(true);
    },
    [commitAddToCart]
  );

  const handleBuyNow = useCallback(
    (product: Product, quantity: number, variantId?: number) => {
      commitAddToCart(product, quantity, variantId, true);
      setCartDrawerOpen(false);
      navigate('/checkout');
    },
    [commitAddToCart, navigate]
  );

  const handleBatchAddToCart = useCallback(
    (items: { product: Product; quantity: number }[], isCombo = false) => {
      items.forEach(({ product, quantity }) => {
        commitAddToCart(product, quantity, product.variants[0]?.id, true);
      });
      if (items.length > 0) {
        if (isCombo) {
          persistSuggestedPromo('COMBO8');
          showToast(`Đã thêm Combo ${items.length} món (giảm 8% với mã COMBO8) vào giỏ hàng`);
        } else {
          showToast(`Đã thêm ${items.length} sản phẩm kết hợp vào giỏ hàng`);
        }
        setCartDrawerOpen(true);
      }
    },
    [commitAddToCart, persistSuggestedPromo, showToast]
  );

  const handleBuyComboCheckout = useCallback(
    (items: { product: Product; quantity: number }[]) => {
      items.forEach(({ product, quantity }) => {
        commitAddToCart(product, quantity, product.variants[0]?.id, true);
      });
      if (items.length > 0) {
        persistSuggestedPromo('COMBO8');
        setCartDrawerOpen(false);
        navigate('/checkout?discount=COMBO8');
      }
    },
    [commitAddToCart, persistSuggestedPromo, navigate]
  );

  const handleUpdateCartQty = (variantId: number, newQty: number) => {
    setCart((prev) => {
      const updated =
        newQty <= 0
          ? prev.filter((item) => item.variant_id !== variantId)
          : prev.map((item) =>
              item.variant_id === variantId ? { ...item, quantity: newQty } : item
            );
      PhucThoApi.saveCart(updated);
      return updated;
    });
  };

  const handleRemoveCartItem = (variantId: number) => {
    setCart((prev) => {
      const updated = prev.filter((item) => item.variant_id !== variantId);
      PhucThoApi.saveCart(updated);
      return updated;
    });
  };

  // Parse current clean URL path & query string
  const [pathname, queryString] = currentRoute.split('?');
  const searchParams = useMemo(() => new URLSearchParams(queryString || ''), [queryString]);
  const isAdminRoute = pathname.startsWith('/admin');
  const isCheckoutRoute = pathname === '/checkout';

  useEffect(() => {
    document.body.classList.toggle('is-admin', isAdminRoute);
    return () => {
      document.body.classList.remove('is-admin');
    };
  }, [isAdminRoute]);
  const isThemeSchedulerRoute = pathname === '/admin/theme-scheduler';
  const isOmnichannelSettingsRoute = pathname === '/admin/omnichannel-settings';
  const isPdpRoute = pathname.startsWith('/products/');
  const isHealthGuideRoute =
    pathname === '/cam-nang-suc-khoe' ||
    pathname.startsWith('/cam-nang-suc-khoe/') ||
    pathname === '/blogs/cam-nang-suc-khoe' ||
    pathname.startsWith('/blogs/cam-nang-suc-khoe/');
  const isVideoLibraryRoute =
    pathname === '/thu-vien-video-thuc-duong' ||
    pathname === '/pages/thu-vien-video-thuc-duong' ||
    pathname === '/video-thuc-duong';
  const isBookLibraryRoute =
    pathname === '/thu-vien-sach-thuc-duong' ||
    pathname === '/thu-vien-sach' ||
    pathname === '/pages/thu-vien-sach-thuc-duong';
  const isQuickQaRoute =
    pathname === '/hoi-nhanh' ||
    pathname === '/hoi-dap' ||
    pathname === '/hoi-nhanh-thuc-duong' ||
    pathname === '/pages/hoi-nhanh';
  const healthArticleSlug = useMemo(() => {
    if (pathname.startsWith('/cam-nang-suc-khoe/')) {
      return decodeURIComponent(pathname.slice('/cam-nang-suc-khoe/'.length).split('/')[0] || '');
    }
    if (pathname.startsWith('/blogs/cam-nang-suc-khoe/')) {
      return decodeURIComponent(
        pathname.slice('/blogs/cam-nang-suc-khoe/'.length).split('/')[0] || ''
      );
    }
    return '';
  }, [pathname]);
  const isArticleDetailRoute = Boolean(healthArticleSlug);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  // Retention v2: 1-Tap Reorder link restoration (/?reorder=PT2026xxxx)
  const reorderQueryParam = searchParams.get('reorder') || '';
  useEffect(() => {
    if (!reorderQueryParam) return;
    let active = true;

    PhucThoApi.getV2OrderReorderLink(reorderQueryParam)
      .then((res) => {
        if (!active || !res.items || res.items.length === 0) return;
        setCart((prev) => {
          const merged = [...prev];
          for (const incoming of res.items) {
            const idx = merged.findIndex((i) => i.variant_id === incoming.variant_id);
            if (idx > -1) {
              merged[idx] = { ...merged[idx], quantity: merged[idx].quantity + incoming.quantity };
            } else {
              merged.push(incoming);
            }
          }
          PhucThoApi.saveCart(merged);
          return merged;
        });
        setCartDrawerOpen(true);
        showToast(
          `Đã khôi phục đơn hàng ${res.order_code} vào giỏ hàng — chỉ cần xác nhận thanh toán!`
        );
      })
      .catch(() => {
        if (active) {
          showToast(`Không tìm thấy đơn hàng ${reorderQueryParam} để khôi phục.`);
        }
      })
      .finally(() => {
        if (!active) return;
        const nextParams = new URLSearchParams(window.location.search);
        nextParams.delete('reorder');
        const nextQuery = nextParams.toString();
        const cleanedUrl = `${window.location.pathname || '/'}${nextQuery ? `?${nextQuery}` : ''}`;
        try {
          window.history.replaceState({}, '', cleanedUrl);
        } catch {
          // Ignore History API restrictions
        }
        setCurrentRoute(cleanedUrl);
      });

    return () => {
      active = false;
    };
  }, [reorderQueryParam, showToast]);

  // Behavioral signal tracking for personalized customer reviews (100% client-side, deterministic)
  useEffect(() => {
    if (isAdminRoute) return;
    if (pathname.startsWith('/cam-nang-suc-khoe/')) {
      import('./data/healthArticlesMeta')
        .then(({ HEALTH_ARTICLE_META }) => {
          trackRouteInteraction(pathname, searchParams, allProducts, HEALTH_ARTICLE_META);
        })
        .catch(() => {
          trackRouteInteraction(pathname, searchParams, allProducts, []);
        });
      return;
    }
    trackRouteInteraction(pathname, searchParams, allProducts, []);
  }, [pathname, searchParams, isAdminRoute, allProducts]);

  // Deferred analytics loader (strictly gated by explicit cookie consent)
  useEffect(() => {
    if (!isAdminRoute) {
      initAnalytics(settings.tracking);
    }
  }, [isAdminRoute, settings.tracking]);

  // Dynamic SEO & Schema.org JSON-LD updater on route changes
  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://thucduongphuctho.net';
    const freeshipThreshold = getFreeshipThreshold(settings) ?? 500000;

    if (isAdminRoute) {
      updatePageSeo({
        title: 'Quản trị nội bộ — Thực Dưỡng Phúc Thọ',
        description: 'Cổng quản trị cửa hàng Thực Dưỡng Hiện Đại Phúc Thọ.',
        canonicalPath: '/admin',
        noindex: true,
      });
      return;
    }

    if (pathname === '/cart' || pathname === '/checkout') {
      updatePageSeo({
        title:
          pathname === '/checkout'
            ? 'Thanh Toán An Toàn | Thực Dưỡng Phúc Thọ'
            : 'Giỏ Hàng | Thực Dưỡng Phúc Thọ',
        description: 'Hoàn tất đặt hàng thực phẩm thực dưỡng chính hãng tại Thực Dưỡng Phúc Thọ.',
        canonicalPath: pathname,
        noindex: true,
      });
      return;
    }

    if (pathname.startsWith('/products/')) {
      const handle = pathname.replace('/products/', '');
      const prod = allProducts.find((p) => p.handle === handle) || null;
      if (prod) {
        const cleanName = formatProductTitle(prod.title);
        const freeshipCopy =
          freeshipThreshold > 0
            ? `, miễn phí vận chuyển đơn từ ${formatVND(freeshipThreshold)}`
            : '';
        updatePageSeo({
          title: `${cleanName} | Thực Dưỡng Phúc Thọ`,
          description: `Mua ${cleanName} chính hãng tại Thực Dưỡng Phúc Thọ. Giao nhanh toàn quốc${freeshipCopy}, tư vấn thực dưỡng 1-1.`,
          canonicalPath: `/products/${prod.handle}`,
          ogType: 'product',
          ogImage: resolveProductImageSrc(prod.images[0]),
          ogImageAlt: cleanName,
          freeshipThreshold,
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
      const colDesc =
        col?.description?.replace(/&nbsp;/g, '').trim() ||
        `${colTitle} — Tuyển chọn sản phẩm hữu cơ thuần tự nhiên tại Thực Dưỡng Phúc Thọ.`;
      const matchedProducts =
        handle === 'all' || handle === 'chon-theo-nhu-cau'
          ? allProducts
          : allProducts.filter((p) => p.collection_handles.includes(handle));
      updatePageSeo({
        title: `${colTitle} | Thực Dưỡng Phúc Thọ`,
        description: colDesc,
        canonicalPath: `/collections/${handle}`,
        ogImage: BRAND_IMAGES.heroBrownRice,
        ogImageAlt: colTitle,
        extraJsonLd: buildCollectionJsonLd(
          {
            handle,
            title: colTitle,
            description: colDesc,
            products: matchedProducts.length > 0 ? matchedProducts : allProducts,
          },
          origin
        ),
      });
      return;
    }

    if (pathname.startsWith('/pages/')) {
      const pageHandle = pathname.replace('/pages/', '');
      const pg = pages.find((item) => item.handle === pageHandle);
      const pageTitle = pg?.title || 'Thông Tin & Chính Sách';
      const pageDesc =
        pg?.body_html?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155) ||
        `${pageTitle} tại Thực Dưỡng Hiện Đại Phúc Thọ.`;
      updatePageSeo({
        title: `${pageTitle} | Thực Dưỡng Phúc Thọ`,
        description: pageDesc,
        canonicalPath: `/pages/${pageHandle}`,
        ogImage: BRAND_IMAGES.blogMeal,
        extraJsonLd: buildWebPageJsonLd(
          {
            path: `/pages/${pageHandle}`,
            title: pageTitle,
            description: pageDesc,
            pageType: pageHandle.includes('gioi-thieu') ? 'AboutPage' : 'WebPage',
          },
          origin
        ),
      });
      return;
    }

    if (isHealthGuideRoute) {
      if (healthArticleSlug) {
        let alive = true;
        import('./data/healthArticlesMeta')
          .then(({ findArticleMetaBySlug }) => {
            if (!alive) return;
            const art = findArticleMetaBySlug(healthArticleSlug);
            if (art) {
              updatePageSeo({
                title: art.meta_title,
                description: art.meta_description,
                canonicalPath: `/cam-nang-suc-khoe/${art.slug}`,
                ogType: 'article',
                ogImage: art.cover_image_url,
                ogImageAlt: art.title,
              });
            }
          })
          .catch(() => null);
        return () => {
          alive = false;
        };
      }
      const guideTitle = `Cẩm Nang Sức Khỏe — ${TOTAL_HEALTH_ARTICLES} Bài Chuẩn Khoa Học | Thực Dưỡng Phúc Thọ`;
      const guideDesc = `Hệ thống ${TOTAL_HEALTH_ARTICLES} bài viết thực dưỡng hiện đại (12 cụm chuyên sâu) có trích dẫn PubMed/WHO/FDA/AHA/NIH/EFSA/KDIGO về tiểu đường, tim mạch, PCOS, nam giới 40+, viêm khớp, đau nửa đầu, du lịch – Lễ Tết, giải ảo detox và lộ trình thực hành.`;
      updatePageSeo({
        title: guideTitle,
        description: guideDesc,
        canonicalPath: '/cam-nang-suc-khoe',
        ogType: 'website',
        ogImage: BRAND_IMAGES.blogMeal,
        ogImageAlt: 'Cẩm Nang Sức Khỏe Thực Dưỡng Hiện Đại Phúc Thọ',
        extraJsonLd: buildWebPageJsonLd(
          {
            path: '/cam-nang-suc-khoe',
            title: `Cẩm Nang Sức Khỏe (${TOTAL_HEALTH_ARTICLES} Bài Chuẩn Khoa Học)`,
            description: guideDesc,
          },
          origin
        ),
      });
      return;
    }

    if (isQuickQaRoute) {
      const qaTitle = 'Hỏi Nhanh Thực Dưỡng Hiện Đại & Bệnh Mạn Tính | Thực Dưỡng Phúc Thọ';
      const qaDesc =
        'Kho hỏi đáp thực dưỡng hiện đại: tiểu đường, dạ dày, huyết áp, mỡ máu, gout, gan thận, cách ăn gạo lứt và dùng gia vị tự nhiên kèm sản phẩm, bài viết & sách PDF miễn phí.';
      updatePageSeo({
        title: qaTitle,
        description: qaDesc,
        canonicalPath: '/hoi-nhanh',
        ogType: 'website',
        ogImage: BRAND_IMAGES.blogMeal,
        ogImageAlt: qaTitle,
        extraJsonLd: buildWebPageJsonLd(
          {
            path: '/hoi-nhanh',
            title: qaTitle,
            description: qaDesc,
          },
          origin
        ),
      });
      return;
    }

    if (isVideoLibraryRoute) {
      let alive = true;
      const videoTitle = 'Thư Viện Video Thực Dưỡng Hiện Đại — Duy Võ | Thực Dưỡng Phúc Thọ';
      const videoDesc =
        '12 chuyên đề video thực dưỡng hiện đại từ kênh Duy Võ (@quocduy2401) kèm chuyên luận 4 lớp Đông – Tây Y, mốc thời gian tua nhanh và combo sản phẩm thực hành.';
      import('./data/videoLibrary12')
        .then(({ VIDEO_LIBRARY_12 }) => {
          if (!alive) return;
          updatePageSeo({
            title: videoTitle,
            description: videoDesc,
            canonicalPath: '/thu-vien-video-thuc-duong',
            ogType: 'website',
            ogImage: BRAND_IMAGES.blogMeal,
            ogImageAlt: videoTitle,
            extraJsonLd: buildVideoLibraryJsonLd(VIDEO_LIBRARY_12, origin),
          });
        })
        .catch(() => {
          if (!alive) return;
          updatePageSeo({
            title: videoTitle,
            description: videoDesc,
            canonicalPath: '/thu-vien-video-thuc-duong',
            ogType: 'website',
            ogImage: BRAND_IMAGES.blogMeal,
          });
        });
      return () => {
        alive = false;
      };
    }

    if (isBookLibraryRoute) {
      const bookTitle = 'Thư Viện Sách Thực Dưỡng Phúc Thọ — Tải Sách PDF Miễn Phí';
      const bookDesc =
        'Kho sách thực dưỡng hiện đại miễn phí định dạng PDF của Thực Dưỡng Phúc Thọ, tự động cập nhật đầu sách mới theo số thứ tự và lưu đầy đủ lịch sử các phiên bản tái bản.';
      updatePageSeo({
        title: bookTitle,
        description: bookDesc,
        canonicalPath: '/thu-vien-sach-thuc-duong',
        ogType: 'website',
        ogImage: BRAND_IMAGES.blogMeal,
        ogImageAlt: bookTitle,
        extraJsonLd: buildWebPageJsonLd(
          {
            path: '/thu-vien-sach-thuc-duong',
            title: bookTitle,
            description: bookDesc,
          },
          origin
        ),
      });
      return;
    }

    if (pathname === '/tra-cuu-don-hang') {
      const desc = 'Tra cứu tình trạng xử lý và vận chuyển đơn hàng tại Thực Dưỡng Phúc Thọ.';
      updatePageSeo({
        title: 'Kiểm Tra Đơn Hàng | Thực Dưỡng Phúc Thọ',
        description: desc,
        canonicalPath: '/tra-cuu-don-hang',
        extraJsonLd: buildWebPageJsonLd(
          { path: '/tra-cuu-don-hang', title: 'Kiểm Tra Đơn Hàng', description: desc },
          origin
        ),
      });
      return;
    }

    if (pathname === '/lien-he') {
      const desc =
        'Liên hệ Cửa Hàng Thực Dưỡng Hiện Đại Phúc Thọ tại Ấp 1, Xã Bình Hưng, TP.HCM. Hotline 0767.518.592 – 0858.816.070.';
      updatePageSeo({
        title: 'Liên Hệ Tư Vấn Thực Dưỡng | Thực Dưỡng Phúc Thọ',
        description: desc,
        canonicalPath: '/lien-he',
        extraJsonLd: buildWebPageJsonLd(
          {
            path: '/lien-he',
            title: 'Liên Hệ Tư Vấn Thực Dưỡng',
            description: desc,
            pageType: 'ContactPage',
          },
          origin
        ),
      });
      return;
    }

    const bestSellers = allProducts.filter((p) => p.is_best_seller === 1);
    updatePageSeo({
      title: 'Thực Dưỡng Phúc Thọ — Gạo Lứt Sạch Hữu Cơ & Thực Phẩm Thực Dưỡng Hiện Đại',
      description:
        'Ăn Lành Từ Tự Nhiên – Nuôi Dưỡng Thân Tâm An Thọ. Gạo lứt sạch hữu cơ, gia vị ủ tự nhiên, trà dưỡng sinh và combo liệu trình thực dưỡng 7 ngày.',
      canonicalPath: '/',
      ogImage: BRAND_IMAGES.blogMeal,
      ogImageAlt: 'Thực Dưỡng Hiện Đại Phúc Thọ — Gạo Lứt Sạch Hữu Cơ & Thực Phẩm Thuận Tự Nhiên',
      extraJsonLd: buildHomeJsonLd(
        bestSellers.length > 0 ? bestSellers : allProducts,
        origin,
        freeshipThreshold
      ),
    });
  }, [
    pathname,
    isAdminRoute,
    isHealthGuideRoute,
    isVideoLibraryRoute,
    isBookLibraryRoute,
    isQuickQaRoute,
    healthArticleSlug,
    allProducts,
    collections,
    pages,
    settings,
  ]);

  const renderMainContent = () => {
    if (isAdminRoute) {
      return (
        <AdminPage
          adminToken={adminToken}
          adminUser={adminUser}
          initialTab={
            isOmnichannelSettingsRoute
              ? 'omnichannel'
              : isThemeSchedulerRoute
                ? 'themes'
                : undefined
          }
          activePreviewTheme={dynamicTheme.adminPreviewTheme}
          onPreviewTheme={dynamicTheme.setAdminPreviewTheme}
          onSetAdminSession={handleSetAdminSession}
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
          goalParam={searchParams.get('goal') || ''}
          dietParam={searchParams.get('diet') || ''}
          maxPrepParam={searchParams.get('max_prep') || ''}
          collections={collections}
          allProducts={allProducts}
          onNavigate={navigate}
          onRequestAddToCart={handleRequestAddToCart}
          onBatchAddToCart={handleBatchAddToCart}
        />
      );
    }

    if (pathname.startsWith('/products/')) {
      const rawHandle = pathname.replace('/products/', '').replace(/\/+$/, '');
      const handle = LEGACY_PRODUCT_REDIRECTS[rawHandle.toLowerCase()] || rawHandle;
      return (
        <ProductDetailPage
          productHandle={handle}
          allProducts={allProducts}
          cartSubtotal={cartSubtotal}
          settings={settings}
          adminToken={adminToken}
          adminUser={adminUser}
          onOpenAdminDrawer={handleOpenOmniDrawer}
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
          allProducts={allProducts}
          settings={settings}
          onNavigate={navigate}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onQuickAddProduct={handleRequestAddToCart}
        />
      );
    }

    if (pathname === '/checkout') {
      const discountFromUrl = (searchParams.get('discount') || '').trim().toUpperCase();
      const effectivePromo = discountFromUrl || suggestedPromoCode;
      return (
        <CheckoutPage
          cart={cart}
          allProducts={allProducts}
          customer={customer}
          promotions={promotions}
          settings={settings}
          suggestedPromoCode={effectivePromo}
          onNavigate={navigate}
          onQuickAddProduct={handleRequestAddToCart}
          onOrderSuccess={() => {
            setCart([]);
            persistSuggestedPromo(null);
            PhucThoApi.saveCart([]);
            refreshStorefrontData();
          }}
        />
      );
    }

    if (pathname === '/tra-cuu-don-hang' || pathname === '/kiem-tra-don-hang') {
      return <OrderTrackingPage settings={settings} onNavigate={navigate} />;
    }

    if (isHealthGuideRoute) {
      if (healthArticleSlug) {
        return (
          <HealthArticleDetailPage
            slug={healthArticleSlug}
            allProducts={allProducts}
            settings={settings}
            onNavigate={navigate}
            onRequestAddToCart={handleRequestAddToCart}
            onBatchAddToCart={handleBatchAddToCart}
            onBuyComboCheckout={handleBuyComboCheckout}
          />
        );
      }
      const clusterParam = Number(searchParams.get('cluster') || '');
      const initialClusterId =
        Number.isInteger(clusterParam) && clusterParam >= 1 && clusterParam <= 12
          ? clusterParam
          : null;
      const initialBatchNew = searchParams.get('batch') === 'new';
      return (
        <HealthGuideListPage
          initialClusterId={initialClusterId}
          initialQuery={searchParams.get('q') || ''}
          initialBatchNew={initialBatchNew}
          onNavigate={navigate}
        />
      );
    }

    if (isVideoLibraryRoute) {
      const vParam = searchParams.get('v') || undefined;
      const tParam = parseInt(searchParams.get('t') || '0', 10) || 0;
      return (
        <VideoLibraryPage
          initialVideoId={vParam}
          initialStartSeconds={tParam}
          allProducts={allProducts}
          cartSubtotal={cartSubtotal}
          settings={settings}
          onNavigate={navigate}
          onRequestAddToCart={handleRequestAddToCart}
          onBatchAddToCart={handleBatchAddToCart}
        />
      );
    }

    if (isBookLibraryRoute) {
      return <BookLibraryPage onNavigate={navigate} />;
    }

    if (isQuickQaRoute) {
      return (
        <QuickQaPage
          allProducts={allProducts}
          settings={settings}
          onNavigate={navigate}
          onQuickAddProduct={(product) => handleRequestAddToCart(product, 1)}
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
        cart={cart}
        isLoading={isStorefrontLoading}
        onNavigate={navigate}
        onRequestAddToCart={handleRequestAddToCart}
        onBatchAddToCart={handleBatchAddToCart}
      />
    );
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-main)] pt-themed ${
        isAdminRoute ? '' : 'pt-bg-motif'
      }`}
    >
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
          variant={isCheckoutRoute ? 'checkout' : 'default'}
          settings={settings}
          collections={collections}
          allProducts={allProducts}
          cart={cart}
          customer={customer}
          currentPath={pathname}
          themeBadge={
            dynamicTheme.serverState.allow_user_override ? (
              <ThemeBadgePicker
                effectiveThemeId={dynamicTheme.effectiveThemeId}
                allowUserOverride={dynamicTheme.serverState.allow_user_override}
                userOverride={dynamicTheme.userOverride}
                onSelectOverride={dynamicTheme.setUserOverride}
                variant="topbar"
              />
            ) : undefined
          }
          onNavigate={navigate}
          onOpenCartDrawer={() => setCartDrawerOpen(true)}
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
              setCartDrawerOpen(true);
            }}
            className="text-[#F4D9B8] font-bold hover:underline shrink-0 cursor-pointer"
          >
            Xem giỏ
          </button>
        </div>
      )}

      <main className="flex-1">
        <Suspense fallback={<PageSkeleton />}>{renderMainContent()}</Suspense>
      </main>

      {!isAdminRoute && (
        <>
          {!isCheckoutRoute && (
            <>
              <Footer
                settings={settings}
                pages={pages}
                collections={collections}
                themeBadge={
                  dynamicTheme.serverState.allow_user_override ? (
                    <ThemeBadgePicker
                      effectiveThemeId={dynamicTheme.effectiveThemeId}
                      allowUserOverride={dynamicTheme.serverState.allow_user_override}
                      userOverride={dynamicTheme.userOverride}
                      onSelectOverride={dynamicTheme.setUserOverride}
                      variant="footer"
                    />
                  ) : undefined
                }
                onNavigate={navigate}
              />
              <OmniConsultationDock
                settings={settings}
                allProducts={allProducts}
                currentPath={pathname}
                zaloUrlOverride={
                  healthArticleSlug
                    ? buildContextualZaloUrl(
                        articles.find((a) => a.handle === healthArticleSlug)?.title ||
                          'Thực đơn thực dưỡng Phúc Thọ'
                      )
                    : undefined
                }
                adminToken={adminToken}
                adminUser={adminUser}
                adminUnreadCount={omniUnreadCount}
                onAdminUnreadUpdate={setOmniUnreadCount}
                onOpenAdminDrawer={() => handleOpenOmniDrawer('all')}
                onNavigate={navigate}
                onQuickAddProduct={(product) => handleRequestAddToCart(product, 1)}
              />
              {adminToken && adminUser && (
                <Suspense fallback={null}>
                  <OmniAdminDrawer
                    isOpen={omniDrawerOpen}
                    initialChannel={omniDrawerChannel}
                    adminToken={adminToken}
                    adminUser={adminUser}
                    onClose={() => setOmniDrawerOpen(false)}
                    onNavigateAdminSettings={() => {
                      setOmniDrawerOpen(false);
                      navigate('/admin/omnichannel-settings');
                    }}
                    onUnreadCountChange={setOmniUnreadCount}
                  />
                </Suspense>
              )}
              <MobileBottomBar
                currentPath={pathname}
                cartCount={totalCartCount}
                collections={collections}
                settings={settings}
                hidden={isPdpRoute || isArticleDetailRoute}
                onNavigate={navigate}
                onOpenCartDrawer={() => setCartDrawerOpen(true)}
              />
            </>
          )}
          <ConsentBanner
            currentPath={pathname}
            onConsentChange={(choice) => {
              if (choice === 'granted') {
                initAnalytics(settings.tracking);
              }
            }}
            onOpenPrivacyPolicy={() => navigate('/pages/chinh-sach-bao-mat')}
          />
        </>
      )}

      {/* Positive Slide-Out Cart Drawer — Lazy loaded only when opened */}
      {cartDrawerOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            isOpen={cartDrawerOpen}
            cart={cart}
            allProducts={allProducts}
            settings={settings}
            onClose={() => setCartDrawerOpen(false)}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onQuickAddProduct={handleRequestAddToCart}
            onNavigate={navigate}
          />
        </Suspense>
      )}
    </div>
  );
}
