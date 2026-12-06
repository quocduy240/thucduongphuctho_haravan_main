import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_AUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GisOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    prompt?: string;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => GisTokenClient;
  revoke?: (token: string, done?: () => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GisOAuth2Namespace;
      };
    };
  }
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

// Keep OAuth access token strictly in JS memory (never localStorage or sessionStorage)
let cachedGoogleAccessToken: string | null = null;
let gisLoadPromise: Promise<boolean> | null = null;

export class GoogleUnauthorizedDomainError extends Error {
  readonly hostname: string;
  readonly origin: string;
  readonly projectId: string;

  constructor(hostname: string, origin: string) {
    super(
      `Tên miền "${hostname}" chưa được cấp phép đăng nhập Google. Vui lòng thêm "${origin}" vào Google Cloud OAuth Client (hoặc "${hostname}" vào Firebase Authorized Domains) của dự án ${firebaseConfig.projectId}.`
    );
    this.name = 'GoogleUnauthorizedDomainError';
    this.hostname = hostname;
    this.origin = origin;
    this.projectId = firebaseConfig.projectId;
  }
}

export function preloadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.oauth2) return Promise.resolve(true);
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      const checkReady = () => {
        if (window.google?.accounts?.oauth2) {
          resolve(true);
          return true;
        }
        return false;
      };
      if (checkReady()) return;
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.oauth2)), {
        once: true,
      });
      existing.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(Boolean(window.google?.accounts?.oauth2)), 3500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.oauth2));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function requestGisAccessToken(clientId: string): Promise<{ accessToken: string }> {
  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('GIS_UNAVAILABLE'));
      return;
    }

    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: `openid ${GOOGLE_AUTH_SCOPES.join(' ')}`,
        prompt: 'select_account',
        callback: (response) => {
          if (response.error) {
            if (response.error === 'access_denied') {
              finish(() => reject(new Error('Bạn đã hủy đăng nhập Google.')));
              return;
            }
            finish(() =>
              reject(new Error(response.error_description || `Lỗi xác thực Google (${response.error}).`))
            );
            return;
          }
          if (!response.access_token) {
            finish(() => reject(new Error('Không lấy được mã xác thực Google. Vui lòng thử lại.')));
            return;
          }
          finish(() => resolve({ accessToken: response.access_token! }));
        },
        error_callback: (err) => {
          const errType = String(err?.type || '');
          if (errType === 'popup_closed') {
            finish(() => reject(new Error('Cửa sổ đăng nhập Google đã đóng. Vui lòng thử lại.')));
            return;
          }
          if (errType === 'popup_failed_to_open') {
            finish(() =>
              reject(
                new Error(
                  'Trình duyệt đang chặn cửa sổ bật lên (popup). Vui lòng cho phép popup rồi thử lại.'
                )
              )
            );
            return;
          }
          finish(() => reject(new Error(`GIS_ERROR:${errType || err?.message || 'unknown'}`)));
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      finish(() => reject(err instanceof Error ? err : new Error('GIS_INIT_FAILED')));
    }
  });
}

async function signInWithFirebasePopupFallback(): Promise<{
  accessToken: string;
  idToken?: string;
}> {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_AUTH_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken || '';
  const idToken = credential?.idToken || undefined;
  if (!accessToken && !idToken) {
    throw new Error('Không lấy được mã xác thực Google. Vui lòng thử lại.');
  }
  return { accessToken, idToken };
}

export async function signInSuperAdminWithGoogle(): Promise<{
  accessToken: string;
  idToken?: string;
}> {
  const oauthClientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId?.trim() || '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  // Primary path: Google Identity Services (direct OAuth2 Client — avoids Firebase auth/unauthorized-domain)
  if (oauthClientId) {
    if (!window.google?.accounts?.oauth2) {
      await preloadGoogleIdentityScript();
    }
    if (window.google?.accounts?.oauth2) {
      try {
        const gisResult = await requestGisAccessToken(oauthClientId);
        cachedGoogleAccessToken = gisResult.accessToken;
        return gisResult;
      } catch (gisErr) {
        const msg = gisErr instanceof Error ? gisErr.message : '';
        // If user cancelled or browser blocked popup, surface that clear message immediately
        if (
          msg.includes('đã đóng') ||
          msg.includes('đã hủy') ||
          msg.includes('chặn cửa sổ bật lên')
        ) {
          throw gisErr;
        }
        // Otherwise fall through to Firebase popup fallback
      }
    }
  }

  // Secondary fallback: Firebase Auth Google popup
  try {
    const fbResult = await signInWithFirebasePopupFallback();
    cachedGoogleAccessToken = fbResult.accessToken || null;
    return fbResult;
  } catch (fbErr) {
    const code = (fbErr as { code?: string })?.code || '';
    const rawMsg = fbErr instanceof Error ? fbErr.message : '';
    if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
      throw new GoogleUnauthorizedDomainError(hostname, origin);
    }
    if (code === 'auth/popup-closed-by-user') {
      throw new Error('Cửa sổ đăng nhập Google đã đóng. Vui lòng thử lại.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'Trình duyệt đang chặn cửa sổ bật lên (popup). Vui lòng cho phép popup rồi thử lại.'
      );
    }
    throw fbErr instanceof Error
      ? fbErr
      : new Error('Không thể đăng nhập bằng Google. Vui lòng thử lại.');
  }
}

export function getCachedGoogleAccessToken(): string | null {
  return cachedGoogleAccessToken;
}

export async function logoutGoogleAccount(): Promise<void> {
  const tokenToRevoke = cachedGoogleAccessToken;
  cachedGoogleAccessToken = null;

  if (tokenToRevoke && typeof window !== 'undefined' && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(tokenToRevoke, () => {});
    } catch {
      // ignore revoke errors
    }
  }

  try {
    await signOut(auth);
  } catch {
    // ignore sign-out error if not signed into Firebase Auth
  }
}
