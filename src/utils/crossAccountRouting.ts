/**
 * Pure Web Standard Cross-Account Domain Routing & Proxy Context Utilities
 * Designed for Cloudflare Worker (Account B) fronted by CNAME Proxied / Custom Hostname (Account A).
 * Zero Node.js built-ins; 100% safe for Cloudflare Workers & browser/unit test runtimes.
 */

export interface CrossAccountEnv {
  CANONICAL_ORIGIN?: string;
  ALLOWED_PUBLIC_HOSTS?: string;
  ENFORCE_CANONICAL_HOST?: string;
}

export interface PublicOriginContext {
  publicOrigin: string;
  publicHost: string;
  workerHost: string;
  canonicalOrigin: string;
  canonicalHost: string;
  isCrossAccountProxy: boolean;
  isHttps: boolean;
  shouldRedirectToCanonical: boolean;
  redirectUrl: string | null;
}

const HOSTNAME_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

/**
 * Validates a bare hostname (no scheme, no path, no userinfo, no port).
 */
export function isValidHostname(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const host = raw.trim().toLowerCase();
  if (!host || host.length > 253) return false;
  if (host === 'localhost' || host === '127.0.0.1') return true;
  if (host.includes('..') || host.startsWith('.') || host.endsWith('.')) return false;
  if (!host.includes('.')) return false;
  const labels = host.split('.');
  return labels.every((label) => HOSTNAME_LABEL_RE.test(label));
}

/**
 * Parses a Host / X-Forwarded-Host header value, returning lowercase hostname (and optional port).
 * Takes the first comma-separated entry if multiple proxies appended values.
 */
export function parseHostHeader(
  rawHeader: string | null | undefined
): { hostname: string; hostWithPort: string } | null {
  if (!rawHeader || typeof rawHeader !== 'string') return null;
  const first = rawHeader.split(',')[0]?.trim().toLowerCase() || '';
  if (!first || first.includes('/') || first.includes('@') || first.includes('\\') || /\s/.test(first)) {
    return null;
  }

  let hostname = first;
  let port = '';
  const colonIdx = first.lastIndexOf(':');
  if (colonIdx > 0) {
    const maybePort = first.slice(colonIdx + 1);
    if (!/^\d{1,5}$/.test(maybePort)) return null;
    const portNum = Number(maybePort);
    if (portNum < 1 || portNum > 65535) return null;
    hostname = first.slice(0, colonIdx);
    port = portNum === 80 || portNum === 443 ? '' : `:${portNum}`;
  }

  if (!isValidHostname(hostname)) return null;
  return {
    hostname,
    hostWithPort: `${hostname}${port}`,
  };
}

/**
 * Normalizes a configured canonical origin (e.g. "https://thucduongphuctho.net").
 * Falls back cleanly to defaultCanonicalOrigin if invalid.
 */
export function resolveCanonicalOrigin(
  env: CrossAccountEnv | undefined,
  defaultCanonicalOrigin: string
): { origin: string; hostname: string } {
  const candidates = [env?.CANONICAL_ORIGIN, defaultCanonicalOrigin];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const hostname = parsed.hostname.toLowerCase();
        if (isValidHostname(hostname)) {
          return {
            origin: parsed.origin,
            hostname,
          };
        }
      }
    } catch {
      // Try next candidate
    }
  }
  const fallback = new URL(defaultCanonicalOrigin);
  return { origin: fallback.origin, hostname: fallback.hostname.toLowerCase() };
}

/**
 * Builds the strict allowlist of public hostnames permitted for Cross-Account routing & CORS.
 * Prevents Host/X-Forwarded-Host header poisoning from arbitrary third-party domains.
 */
export function parseAllowedHosts(
  env: CrossAccountEnv | undefined,
  defaultCanonicalOrigin: string
): Set<string> {
  const allowed = new Set<string>();
  const { hostname: canonicalHost } = resolveCanonicalOrigin(env, defaultCanonicalOrigin);

  if (canonicalHost) {
    allowed.add(canonicalHost);
    if (canonicalHost.startsWith('www.')) {
      const apex = canonicalHost.slice(4);
      if (isValidHostname(apex)) allowed.add(apex);
    } else if (canonicalHost !== 'localhost' && canonicalHost !== '127.0.0.1') {
      allowed.add(`www.${canonicalHost}`);
    }
  }

  const rawList = env?.ALLOWED_PUBLIC_HOSTS || '';
  if (rawList) {
    for (const part of rawList.split(/[\s,;]+/)) {
      const cleaned = part
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/.*$/, '');
      const parsed = parseHostHeader(cleaned);
      if (parsed && isValidHostname(parsed.hostname)) {
        allowed.add(parsed.hostname);
      }
    }
  }

  return allowed;
}

export function isLocalDevHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1';
}

export function isCloudflarePreviewHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h.endsWith('.workers.dev') || h.endsWith('.pages.dev');
}

/**
 * Detects whether the end-user connection reached Cloudflare over HTTPS,
 * accounting for Account A -> Account B proxies via X-Forwarded-Proto and CF-Visitor.
 */
export function isHttpsRequest(request: Request, url?: URL): boolean {
  const parsedUrl = url || new URL(request.url);
  if (parsedUrl.protocol === 'https:') return true;

  const xfProto = request.headers.get('X-Forwarded-Proto') || '';
  const firstProto = xfProto.split(',')[0]?.trim().toLowerCase();
  if (firstProto === 'https') return true;

  const cfVisitor = request.headers.get('CF-Visitor');
  if (cfVisitor) {
    try {
      const parsed = JSON.parse(cfVisitor) as { scheme?: string };
      if (parsed?.scheme?.toLowerCase() === 'https') return true;
    } catch {
      // Ignore malformed CF-Visitor header
    }
  }

  return false;
}

/**
 * Resolves the authoritative public origin & Cross-Account proxy status for an incoming request.
 * Forwarded host headers (X-Forwarded-Host, X-Original-Host) are ONLY accepted when strictly
 * present in the configured allowlist — untrusted spoofed headers are ignored.
 */
export function resolvePublicOriginContext(
  request: Request,
  env: CrossAccountEnv | undefined,
  defaultCanonicalOrigin: string
): PublicOriginContext {
  const url = new URL(request.url);
  const workerHost = url.hostname.toLowerCase();
  const isHttps = isHttpsRequest(request, url);
  const scheme = isHttps ? 'https:' : url.protocol;

  const { origin: canonicalOrigin, hostname: canonicalHost } = resolveCanonicalOrigin(
    env,
    defaultCanonicalOrigin
  );
  const allowedHosts = parseAllowedHosts(env, defaultCanonicalOrigin);

  // Check forwarded host headers strictly against the configured allowlist
  const forwardedCandidates = [
    request.headers.get('X-Forwarded-Host'),
    request.headers.get('X-Original-Host'),
  ];

  let resolvedHost = url.host.toLowerCase();
  let resolvedHostname = workerHost;
  let isCrossAccountProxy = false;

  for (const candidate of forwardedCandidates) {
    const parsed = parseHostHeader(candidate);
    if (parsed && allowedHosts.has(parsed.hostname)) {
      resolvedHostname = parsed.hostname;
      resolvedHost = parsed.hostWithPort;
      isCrossAccountProxy = parsed.hostname !== workerHost;
      break;
    }
  }

  // If no allowlisted forwarded header matched, check the standard Host header
  if (!isCrossAccountProxy) {
    const hostParsed = parseHostHeader(request.headers.get('Host'));
    if (hostParsed && (allowedHosts.has(hostParsed.hostname) || hostParsed.hostname === workerHost)) {
      resolvedHostname = hostParsed.hostname;
      resolvedHost = hostParsed.hostWithPort;
      if (hostParsed.hostname !== workerHost && allowedHosts.has(hostParsed.hostname)) {
        isCrossAccountProxy = true;
      }
    }
  }

  // Also detect CNAME/Custom Hostname proxying when the public host is a custom domain in allowlist
  // while a worker origin header or Account A proxy marker is present.
  if (
    !isCrossAccountProxy &&
    allowedHosts.has(resolvedHostname) &&
    !isLocalDevHost(resolvedHostname) &&
    !isCloudflarePreviewHost(resolvedHostname) &&
    Boolean(request.headers.get('X-Forwarded-Host') || request.headers.get('CF-Connecting-IP'))
  ) {
    // Distinguish direct custom domain vs cross-account proxy only when forwarded host was supplied
    if (request.headers.get('X-Forwarded-Host')) {
      isCrossAccountProxy = true;
    }
  }

  const publicOrigin = `${scheme}//${resolvedHost}`;

  const enforceCanonical =
    String(env?.ENFORCE_CANONICAL_HOST || '')
      .trim()
      .toLowerCase() === 'true';
  const method = request.method.toUpperCase();
  const isNavigableGet =
    (method === 'GET' || method === 'HEAD') &&
    !url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/media/') &&
    !url.pathname.startsWith('/r2/');

  const shouldRedirectToCanonical =
    enforceCanonical &&
    isNavigableGet &&
    !isLocalDevHost(resolvedHostname) &&
    !isCloudflarePreviewHost(resolvedHostname) &&
    allowedHosts.has(resolvedHostname) &&
    resolvedHostname !== canonicalHost;

  const redirectUrl = shouldRedirectToCanonical
    ? `${canonicalOrigin}${url.pathname}${url.search}`
    : null;

  return {
    publicOrigin,
    publicHost: resolvedHostname,
    workerHost,
    canonicalOrigin,
    canonicalHost,
    isCrossAccountProxy,
    isHttps,
    shouldRedirectToCanonical,
    redirectUrl,
  };
}

/**
 * Checks whether an HTTP Origin header is permitted for cross-origin API calls.
 */
export function isAllowedCorsOrigin(
  originHeader: string | null | undefined,
  env: CrossAccountEnv | undefined,
  defaultCanonicalOrigin: string,
  workerOrigin?: string
): string | null {
  if (!originHeader || typeof originHeader !== 'string') return null;
  let parsed: URL;
  try {
    parsed = new URL(originHeader.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const hostname = parsed.hostname.toLowerCase();
  if (!isValidHostname(hostname)) return null;

  // Allow same-origin with worker host (including *.workers.dev / localhost)
  if (workerOrigin && parsed.origin === workerOrigin) {
    return parsed.origin;
  }

  const allowedHosts = parseAllowedHosts(env, defaultCanonicalOrigin);
  if (allowedHosts.has(hostname) && parsed.protocol === 'https:') {
    return parsed.origin;
  }
  if (isLocalDevHost(hostname)) {
    return parsed.origin;
  }
  if (isCloudflarePreviewHost(hostname) && parsed.protocol === 'https:') {
    return parsed.origin;
  }

  return null;
}

/**
 * Builds strict allowlist-based CORS headers for Cross-Account requests (never wildcard '*').
 */
export function buildCrossAccountCorsHeaders(
  request: Request,
  env: CrossAccountEnv | undefined,
  defaultCanonicalOrigin: string,
  options?: { isPreflight?: boolean }
): Record<string, string> {
  const originHeader = request.headers.get('Origin');
  if (!originHeader) return {};

  const workerOrigin = new URL(request.url).origin;
  const allowedOrigin = isAllowedCorsOrigin(originHeader, env, defaultCanonicalOrigin, workerOrigin);
  if (!allowedOrigin) return {};

  const headers: Record<string, string> = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    Vary: 'Origin',
  };

  if (options?.isPreflight) {
    headers['Access-Control-Allow-Methods'] = 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] =
      'Content-Type, Authorization, X-Requested-With, If-None-Match';
    headers['Access-Control-Max-Age'] = '86400';
  }

  return headers;
}

/**
 * Merges a Vary token cleanly without overwriting existing Vary header values.
 */
export function mergeVaryHeader(existing: string | null, token: string): string {
  if (!existing || !existing.trim()) return token;
  const parts = existing
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.some((p) => p.toLowerCase() === token.toLowerCase())) {
    parts.push(token);
  }
  return parts.join(', ');
}

/**
 * Attaches allowlisted Cross-Account CORS & proxy diagnostic headers to an outgoing Response.
 */
export function applyCrossAccountResponseHeaders(
  response: Response,
  request: Request,
  env: CrossAccountEnv | undefined,
  defaultCanonicalOrigin: string,
  routingCtx: PublicOriginContext
): Response {
  const corsHeaders = buildCrossAccountCorsHeaders(request, env, defaultCanonicalOrigin);
  const hasCors = Object.keys(corsHeaders).length > 0;

  if (!hasCors && !routingCtx.isCrossAccountProxy) {
    return response;
  }

  const nextHeaders = new Headers(response.headers);
  if (hasCors) {
    nextHeaders.set('Access-Control-Allow-Origin', corsHeaders['Access-Control-Allow-Origin']);
    nextHeaders.set(
      'Access-Control-Allow-Credentials',
      corsHeaders['Access-Control-Allow-Credentials']
    );
    nextHeaders.set('Vary', mergeVaryHeader(nextHeaders.get('Vary'), 'Origin'));
  }
  if (routingCtx.isCrossAccountProxy) {
    nextHeaders.set('X-Served-Host', routingCtx.publicHost);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: nextHeaders,
  });
}
