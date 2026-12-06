/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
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
import { validateProductPromoRequirement } from './utils/commerceRules';
import { HaravanApi } from './services/api';
import { Header } from './components/Header';
import { Footer, FloatingWidgets, PromoWarningModal } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CollectionPage } from './pages/CollectionPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages';
import { BlogPage, PolicyAndContactPage } from './pages/ContentPages';
import { AdminPage } from './pages/AdminPage';

const INITIAL_HOMEPAGE_HYDRATED = applyHomepageMedia(
  INITIAL_STORE_SETTINGS,
  CATALOG_COLLECTIONS,
  HOMEPAGE_MEDIA_LIST
);

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    const hash = window.location.hash.replace(/^#/, '');
    return hash || '/';
  });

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
  // Session tokens & active admin profile held exclusively in React memory (never localStorage)
  const [_customerToken, setCustomerToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  // Toast notification for adding to cart
  const [cartToast, setCartToast] = useState<string | null>(null);

  // Haravan Promotion Engine Warning Modal state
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

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '');
      setCurrentRoute(hash || '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    window.location.hash = normalized;
    setCurrentRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const commitAddToCart = (product: Product, quantity: number, variantId?: number) => {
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

    setCartToast(`Đã thêm "${product.title}" vào giỏ hàng!`);
    setTimeout(() => setCartToast(null), 3000);
  };

  const handleRequestAddToCart = (product: Product, quantity: number, variantId?: number) => {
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
  };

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

  // Parse current route path & query
  const [pathname, queryString] = currentRoute.split('?');
  const searchParams = new URLSearchParams(queryString || '');

  const isAdminRoute = pathname.startsWith('/admin');

  const renderMainContent = () => {
    if (isAdminRoute) {
      return (
        <AdminPage
          adminToken={adminToken}
          adminUser={adminUser}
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
          onNavigate={navigate}
          onRequestAddToCart={handleRequestAddToCart}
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
        newProducts={newProducts}
        bestSellingProducts={bestSellingProducts}
        onNavigate={navigate}
        onRequestAddToCart={handleRequestAddToCart}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#252A2B]">
      {!isAdminRoute && (
        <Header
          settings={settings}
          collections={collections}
          cart={cart}
          customer={customer}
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

      {/* Cart Feedback Toast */}
      {cartToast && (
        <div
          role="status"
          className="fixed top-20 right-4 z-50 bg-[#00A63F] text-white text-xs font-bold px-4 py-3 shadow-lg border border-white/20"
        >
          {cartToast}
        </div>
      )}

      <main className="flex-1">{renderMainContent()}</main>

      {!isAdminRoute && (
        <>
          <Footer
            settings={settings}
            pages={pages}
            collections={collections}
            onNavigate={navigate}
          />
          <FloatingWidgets settings={settings} />
        </>
      )}

      {/* Haravan Promotion Engine Warning Modal */}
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
