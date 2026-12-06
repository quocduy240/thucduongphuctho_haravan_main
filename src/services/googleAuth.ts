import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_AUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

// Keep OAuth access token strictly in JS memory (never localStorage or sessionStorage)
let cachedGoogleAccessToken: string | null = null;
let isSigningIn = false;

onAuthStateChanged(auth, (user) => {
  if (!user && !isSigningIn) {
    cachedGoogleAccessToken = null;
  }
});

export class GoogleUnauthorizedDomainError extends Error {
  readonly hostname: string;
  readonly origin: string;
  readonly projectId: string;
  readonly consoleUrl: string;

  constructor(hostname: string, origin: string) {
    super(
      `Tên miền "${hostname}" chưa được cấp phép trong Firebase Authentication (auth/unauthorized-domain).`
    );
    this.name = 'GoogleUnauthorizedDomainError';
    this.hostname = hostname;
    this.origin = origin;
    this.projectId = firebaseConfig.projectId;
    this.consoleUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
  }
}

export async function signInSuperAdminWithGoogle(): Promise<{
  user: User;
  accessToken: string;
  idToken?: string;
}> {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_AUTH_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });

  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken || '';
    const idToken = credential?.idToken || undefined;
    if (!accessToken && !idToken) {
      throw new Error('Không lấy được mã xác thực Google. Vui lòng thử lại.');
    }

    cachedGoogleAccessToken = accessToken || null;
    return {
      user: result.user,
      accessToken,
      idToken,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const rawMsg = err instanceof Error ? err.message : '';

    if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
      throw new GoogleUnauthorizedDomainError(hostname, origin);
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Cửa sổ đăng nhập Google đã bị đóng trước khi hoàn tất. Vui lòng thử lại.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'Trình duyệt đang chặn cửa sổ bật lên (popup). Vui lòng cho phép popup cho trang này rồi thử lại.'
      );
    }
    throw err instanceof Error
      ? err
      : new Error('Không thể đăng nhập bằng Google. Vui lòng thử lại.');
  } finally {
    isSigningIn = false;
  }
}

export function getCachedGoogleAccessToken(): string | null {
  return cachedGoogleAccessToken;
}

export async function logoutGoogleAccount(): Promise<void> {
  cachedGoogleAccessToken = null;
  try {
    await signOut(auth);
  } catch {
    // ignore sign-out error if not signed into Firebase Auth
  }
}
