/**
 * Legacy product handle 301 redirect map (shared by Cloudflare Worker, Express server, and SPA router).
 * Pure Web Standard TypeScript — zero Node.js dependencies.
 */

export const LEGACY_PRODUCT_REDIRECTS: Readonly<Record<string, string>> = {
  '1071825815': 'canh-rong-bien-1-2-3-ngon-55g',
};

/**
 * Resolves a legacy `/products/<oldHandle>` URL path to its canonical `/products/<newHandle>` path,
 * preserving query strings (e.g. UTM parameters). Returns `null` if no redirect applies.
 */
export function resolveLegacyProductRedirect(pathname: string, search = ''): string | null {
  if (!pathname.startsWith('/products/')) return null;

  const rest = pathname.slice('/products/'.length);
  const trimmed = rest.endsWith('/') ? rest.slice(0, -1) : rest;
  if (!trimmed || trimmed.includes('/')) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }

  const targetHandle = LEGACY_PRODUCT_REDIRECTS[decoded.toLowerCase()];
  if (!targetHandle) return null;

  const normalizedSearch = search && !search.startsWith('?') ? `?${search}` : search;
  return `/products/${targetHandle}${normalizedSearch}`;
}
