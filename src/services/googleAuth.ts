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
  'https://www.googleapis.com/auth/drive.readonly',
];

export const GOOGLE_DRIVE_READONLY_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

// Keep OAuth access token strictly in JS memory (never localStorage or sessionStorage)
let cachedGoogleAccessToken: string | null = null;
let cachedGoogleUser: User | null = null;
let isSigningIn = false;

onAuthStateChanged(auth, (user) => {
  cachedGoogleUser = user;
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

async function performGoogleSignIn(scopes: string[], requireAccessToken: boolean): Promise<{
  user: User;
  accessToken: string;
  idToken?: string;
}> {
  const provider = new GoogleAuthProvider();
  for (const scope of scopes) {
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
    if (requireAccessToken && !accessToken) {
      throw new Error('Không lấy được mã truy cập Google Drive. Vui lòng cấp quyền xem Drive và thử lại.');
    }
    if (!accessToken && !idToken) {
      throw new Error('Không lấy được mã xác thực Google. Vui lòng thử lại.');
    }

    cachedGoogleAccessToken = accessToken || null;
    cachedGoogleUser = result.user;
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

export async function signInSuperAdminWithGoogle(): Promise<{
  user: User;
  accessToken: string;
  idToken?: string;
}> {
  return performGoogleSignIn(GOOGLE_AUTH_SCOPES, false);
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string;
  idToken?: string;
}> {
  return performGoogleSignIn(GOOGLE_AUTH_SCOPES, true);
}

export function getCachedGoogleAccessToken(): string | null {
  return cachedGoogleAccessToken;
}

export function getCachedGoogleUser(): User | null {
  return cachedGoogleUser || auth.currentUser;
}

export function subscribeGoogleAuthUser(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    cachedGoogleUser = user;
    callback(user);
  });
}

export async function logoutGoogleAccount(): Promise<void> {
  cachedGoogleAccessToken = null;
  cachedGoogleUser = null;
  try {
    await signOut(auth);
  } catch {
    // ignore sign-out error if not signed into Firebase Auth
  }
}
