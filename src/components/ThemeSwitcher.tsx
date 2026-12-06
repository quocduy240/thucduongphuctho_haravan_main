import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Palette, RotateCcw, Check, Sparkles, X } from 'lucide-react';
import {
  THEME_DEFINITIONS,
  THEME_BY_ID,
  INITIAL_THEME_SCHEDULER_CONFIG,
  computeThemeState,
  isValidThemeId,
  type ThemeId,
  type ComputedThemeState,
  type ThemeGroup,
} from '../data/themes';
import { PhucThoApi } from '../services/api';

const USER_OVERRIDE_KEY = 'phuctho_user_theme_override_v1';

function readStoredUserOverride(): ThemeId | null {
  try {
    const raw = window.localStorage.getItem(USER_OVERRIDE_KEY);
    return isValidThemeId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export interface DynamicThemeController {
  serverState: ComputedThemeState;
  effectiveThemeId: ThemeId;
  userOverride: ThemeId | null;
  adminPreviewTheme: ThemeId | null;
  setUserOverride: (id: ThemeId | null) => void;
  setAdminPreviewTheme: (id: ThemeId | null) => void;
  refreshThemeState: () => Promise<void>;
}

/**
 * Real-time deterministic Theme Runtime:
 * 1. Hydrates from /api/public/theme-state
 * 2. Listens to SSE /api/public/theme-stream for instant Admin broadcasts (no page reload)
 * 3. Schedules a deterministic setTimeout for next_switch_at so minute/hour/day/circadian transitions trigger on time
 * 4. Applies data-theme="..." to document.documentElement for smooth 1.2s CSS transitions
 */
export function useDynamicTheme(): DynamicThemeController {
  const [serverState, setServerState] = useState<ComputedThemeState>(() =>
    computeThemeState(INITIAL_THEME_SCHEDULER_CONFIG, Date.now())
  );
  const [userOverride, setUserOverrideState] = useState<ThemeId | null>(readStoredUserOverride);
  const [adminPreviewTheme, setAdminPreviewTheme] = useState<ThemeId | null>(null);

  const refreshThemeState = useCallback(async () => {
    try {
      const next = await PhucThoApi.getPublicThemeState();
      if (next && isValidThemeId(next.active_theme)) {
        setServerState(next);
      }
    } catch {
      // Keep deterministic local fallback if network is briefly unavailable
    }
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    refreshThemeState();
  }, [refreshThemeState]);

  // Real-time SSE listener for instant Admin updates
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    let source: EventSource | null = null;
    try {
      source = new EventSource('/api/public/theme-stream');
      const handleThemeEvent = (event: MessageEvent) => {
        try {
          const parsed = JSON.parse(event.data) as ComputedThemeState;
          if (parsed && isValidThemeId(parsed.active_theme)) {
            setServerState(parsed);
          }
        } catch {
          // Ignore malformed SSE payload
        }
      };
      source.addEventListener('theme-update', handleThemeEvent as EventListener);
      source.onmessage = handleThemeEvent;
    } catch {
      // EventSource not available; timer polling remains active
    }
    return () => {
      if (source) source.close();
    };
  }, []);

  // Deterministic boundary timer for next_switch_at (no page reload required)
  useEffect(() => {
    if (!serverState.next_switch_at) return;
    const targetMs = Date.parse(serverState.next_switch_at);
    if (!Number.isFinite(targetMs)) return;

    // Add 350ms buffer so server clock has crossed the boundary
    const rawDelay = targetMs - Date.now() + 350;
    const clampedDelay = Math.max(1000, Math.min(rawDelay, 2_000_000_000));

    const timer = window.setTimeout(() => {
      refreshThemeState();
    }, clampedDelay);

    return () => window.clearTimeout(timer);
  }, [serverState.next_switch_at, serverState.active_theme, refreshThemeState]);

  const setUserOverride = useCallback((id: ThemeId | null) => {
    setUserOverrideState(id);
    try {
      if (id) {
        window.localStorage.setItem(USER_OVERRIDE_KEY, id);
      } else {
        window.localStorage.removeItem(USER_OVERRIDE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Effective theme priority: Admin live preview > User override (if allowed) > Server computed theme
  const effectiveThemeId: ThemeId = adminPreviewTheme
    ? adminPreviewTheme
    : serverState.allow_user_override && userOverride
      ? userOverride
      : serverState.active_theme;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', effectiveThemeId);
    }
  }, [effectiveThemeId]);

  return {
    serverState,
    effectiveThemeId,
    userOverride,
    adminPreviewTheme,
    setUserOverride,
    setAdminPreviewTheme,
    refreshThemeState,
  };
}

// ============================================================================
// Compact Storefront Theme Badge & Popover Switcher (Top Bar / Footer)
// ============================================================================

const GROUP_SECTIONS: { key: ThemeGroup; label: string }[] = [
  { key: 'tu-quy', label: 'Tứ Quý (Xuân – Hạ – Thu – Đông)' },
  { key: 'tu-dai', label: 'Tứ Đại (Đất – Nước – Gió – Lửa)' },
  { key: 'ngu-hanh', label: 'Âm Dương – Ngũ Hành' },
];

interface ThemeBadgePickerProps {
  effectiveThemeId: ThemeId;
  allowUserOverride: boolean;
  userOverride: ThemeId | null;
  onSelectOverride: (id: ThemeId | null) => void;
  variant?: 'topbar' | 'footer';
}

export const ThemeBadgePicker: React.FC<ThemeBadgePickerProps> = ({
  effectiveThemeId,
  allowUserOverride,
  userOverride,
  onSelectOverride,
  variant = 'topbar',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeDef = THEME_BY_ID.get(effectiveThemeId) || THEME_DEFINITIONS[8];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  if (!allowUserOverride) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap ${
          variant === 'footer' ? 'text-white/80' : 'text-white/90'
        }`}
      >
        <span
          className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
          style={{ backgroundColor: activeDef.colorAccent }}
          aria-hidden="true"
        />
        <span>Sắc thái: {activeDef.name}</span>
      </span>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Chọn sắc thái giao diện (hiện tại: ${activeDef.name})`}
        className={`inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
          variant === 'footer'
            ? 'px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/15'
            : 'px-2 py-0.5 bg-white/10 hover:bg-white/20 text-white'
        }`}
      >
        <Palette className="w-3.5 h-3.5 text-[#E8C9A6] shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Sắc thái:</span>
        <span className="font-semibold max-w-[130px] truncate">{activeDef.name}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Chọn sắc thái giao diện Thực Dưỡng Phúc Thọ"
          className={`absolute z-50 w-[310px] sm:w-[340px] max-w-[92vw] bg-white border border-[var(--border-subtle)] shadow-2xl text-left text-[var(--text-main)] ${
            variant === 'footer' ? 'bottom-full mb-2 left-0 sm:left-auto sm:right-0' : 'top-full mt-2 right-0'
          }`}
        >
          <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                <span>Sắc Thái Thực Dưỡng</span>
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {userOverride ? 'Bạn đang chọn sắc thái riêng' : 'Đang tự động xoay vòng theo lịch'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng bảng chọn sắc thái"
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 max-h-[360px] overflow-y-auto space-y-3.5">
            {userOverride && (
              <button
                type="button"
                onClick={() => {
                  onSelectOverride(null);
                  setOpen(false);
                }}
                className="w-full py-2 px-3 bg-[var(--bg-surface)] hover:bg-[var(--border-subtle)]/50 text-[var(--color-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Khôi phục tự động theo hệ thống</span>
              </button>
            )}

            {GROUP_SECTIONS.map((group) => {
              const items = THEME_DEFINITIONS.filter((t) => t.group === group.key);
              return (
                <div key={group.key} className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-1 gap-1">
                    {items.map((theme) => {
                      const isSelected = effectiveThemeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => {
                            onSelectOverride(theme.id);
                            setOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer border ${
                            isSelected
                              ? 'border-[var(--color-primary)] bg-[var(--bg-surface)] font-semibold'
                              : 'border-transparent hover:bg-[var(--bg-page)]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="inline-flex items-center -space-x-1 shrink-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: theme.colorPrimary }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: theme.colorAccent }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: theme.bgSurface }}
                              />
                            </span>
                            <span className="truncate text-[var(--text-main)]">{theme.name}</span>
                          </div>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
