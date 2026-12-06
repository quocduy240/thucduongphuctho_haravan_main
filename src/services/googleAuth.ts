import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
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

export async function signInSuperAdminWithGoogle(): Promise<{
  user: User;
  accessToken: string;
  idToken?: string;
}> {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_AUTH_SCOPES) {
    provider.addScope(scope);
  }
  // Always let the user choose the exact Google account (Admin / SuperAdmin)
  provider.setCustomParameters({ prompt: 'select_account' });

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
