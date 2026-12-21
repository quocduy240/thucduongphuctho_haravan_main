// Pure Web Standard HTTP caching, ETag & security header helpers shared by worker.ts and server.ts.

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export const HTML_SECURITY_HEADERS: Record<string, string> = {
  ...SECURITY_HEADERS,
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/**
 * Fast, deterministic weak ETag computed via 32-bit FNV-1a over UTF-16 code units + length.
 * Runs synchronously in sub-millisecond time in Cloudflare Workers and Node.js with zero deps.
 */
export function computeWeakEtag(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return `W/"${payload.length.toString(16)}-${hex}"`;
}

function normalizeEtagValue(raw: string): string {
  const trimmed = raw.trim();
  const withoutWeak = trimmed.startsWith('W/') || trimmed.startsWith('w/')
    ? trimmed.slice(2).trim()
    : trimmed;
  return withoutWeak.replace(/^"+|"+$/g, '');
}

/**
 * RFC 9110 weak comparison for If-None-Match against a current ETag.
 * Supports single tags, comma-separated lists, weak prefixes (W/), and wildcard (*).
 */
export function isEtagMatch(ifNoneMatchHeader: string | null | undefined, currentEtag: string): boolean {
  if (!ifNoneMatchHeader || !currentEtag) return false;
  const trimmed = ifNoneMatchHeader.trim();
  if (!trimmed) return false;
  if (trimmed === '*') return true;

  const target = normalizeEtagValue(currentEtag);
  if (!target) return false;

  return trimmed
    .split(',')
    .some((part) => normalizeEtagValue(part) === target);
}
