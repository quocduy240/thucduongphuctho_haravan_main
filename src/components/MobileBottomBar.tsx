import React, { useState, useMemo } from 'react';
import { Home, LayoutGrid, MessageCircle, ShoppingBag, X, ArrowRight } from 'lucide-react';
import type { Collection, StoreSettings } from '../types/commerce';
import { cleanNavCollections } from '../utils/commerceRules';
import { V2_HEALTH_GOALS } from '../data/v2Catalog';
import { track } from '../utils/analytics';

interface MobileBottomBarProps {
  currentPath: string;
  cartCount: number;
  collections: Collection[];
  settings: StoreSettings;
  hidden?: boolean;
  onNavigate: (path: string) => void;
  onOpenCartDrawer: () => void;
}

/**
 * Sticky Mobile Bottom Navigation Bar (< 640px)
 * 4 thumb-zone actions (>= 44x44px touch targets) with iOS/Android safe-area padding.
 */
export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  currentPath,
  cartCount,
  collections,
  settings,
  hidden = false,
  onNavigate,
  onOpenCartDrawer,
}) => {
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const navCollections = useMemo(() => cleanNavCollections(collections), [collections]);

  if (hidden) return null;

  const isHome = currentPath === '/';
  const isCollections = currentPath.startsWith('/collections');
  const isCart = currentPath === '/cart' || currentPath === '/checkout';

  const handleGo = (path: string) => {
    setCategorySheetOpen(false);
    onNavigate(path);
  };

  return (
    <>
      {/* Slide-up Category Sheet for 1-hand mobile browsing */}
      {categorySheetOpen && (
        <div className="fixed inset-0 z-50 sm:hidden flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setCategorySheetOpen(false)}
          />
          <div className="relative bg-white rounded-t-2xl shadow-2xl max-h-[82vh] flex flex-col overflow-hidden border-t border-[var(--border-subtle)]">
            <div className="px-4 py-3.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between">
              <span className="font-serif-display font-bold text-base text-[var(--color-primary)]">
                Danh Mục Thực Dưỡng
              </span>
              <button
                type="button"
                onClick={() => setCategorySheetOpen(false)}
                aria-label="Đóng danh mục"
                className="w-9 h-9 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-5 pb-8">
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleGo('/collections/all')}
                  className="w-full min-h-[44px] px-3.5 bg-[var(--color-primary)] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
                >
                  <span>Tất cả sản phẩm thực dưỡng</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleGo('/collections/combo-lieu-trinh')}
                  className="w-full min-h-[44px] px-3.5 bg-[var(--bg-surface)] text-[var(--color-accent)] border border-[var(--border-subtle)] text-sm font-semibold flex items-center justify-between cursor-pointer"
                >
                  <span>Combo Liệu Trình Tiết Kiệm</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
                  Nhóm thực phẩm
                </p>
                <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)]">
                  {navCollections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleGo(`/collections/${col.handle}`)}
                      className="w-full min-h-[44px] px-3.5 text-left text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-page)] flex items-center justify-between cursor-pointer"
                    >
                      <span>{col.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] px-1">
                  6 Mục tiêu sức khỏe (Ưu tiên)
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {V2_HEALTH_GOALS.map((goal) => (
                    <button
                      key={goal.slug}
                      type="button"
                      onClick={() => handleGo(`/collections/all?goal=${goal.slug}`)}
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[var(--bg-page)] border border-[var(--border-subtle)] text-left cursor-pointer"
                    >
                      <span className="block text-[13px] font-bold text-[var(--color-primary)]">
                        {goal.name}
                      </span>
                      <span className="block text-[11px] text-[var(--text-muted)] line-clamp-1">
                        {goal.highlight} · Chu kỳ {goal.reorder_cycle_days} ngày
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky 4-Button Bottom Bar (< 640px) */}
      <nav
        aria-label="Thanh điều hướng nhanh di động"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[var(--border-subtle)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-4 h-[60px]">
          <button
            type="button"
            onClick={() => handleGo('/')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              isHome ? 'text-[var(--color-primary)] font-bold' : 'text-[var(--text-muted)]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Trang chủ</span>
          </button>

          <button
            type="button"
            onClick={() => setCategorySheetOpen((prev) => !prev)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              isCollections || categorySheetOpen
                ? 'text-[var(--color-primary)] font-bold'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>Danh mục</span>
          </button>

          <a
            href={settings.zalo_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('generate_lead', { lead_source: 'mobile_bottom_zalo' })}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--color-primary)] transition-colors"
          >
            <MessageCircle className="w-5 h-5 text-[var(--color-accent)]" />
            <span>Chat Zalo</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setCategorySheetOpen(false);
              onOpenCartDrawer();
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              isCart ? 'text-[var(--color-primary)] font-bold' : 'text-[var(--text-muted)]'
            }`}
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--color-accent)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Giỏ hàng</span>
          </button>
        </div>
      </nav>
    </>
  );
};
