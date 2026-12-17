import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, Firestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

function resolveFirebaseConfig(): FirebaseRuntimeConfig {
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;

  if (envApiKey && envProjectId && envApiKey !== 'YOUR_FIREBASE_API_KEY') {
    return {
      apiKey: envApiKey,
      authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string) || `${envProjectId}.firebaseapp.com`,
      projectId: envProjectId,
      storageBucket:
        (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string) || `${envProjectId}.firebasestorage.app`,
      messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || '',
      appId: (import.meta.env.VITE_FIREBASE_APP_ID as string) || '',
      firestoreDatabaseId: (import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID as string) || '(default)',
    };
  }

  return {
    apiKey: appletConfig.apiKey || '',
    authDomain: appletConfig.authDomain || '',
    projectId: appletConfig.projectId || '',
    storageBucket: appletConfig.storageBucket || '',
    messagingSenderId: appletConfig.messagingSenderId || '',
    appId: appletConfig.appId || '',
    firestoreDatabaseId: appletConfig.firestoreDatabaseId || '(default)',
  };
}

export const firebaseConfig = resolveFirebaseConfig();

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'remixed-project-id' &&
    firebaseConfig.appId
);

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let storageInstance: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  appInstance = initializeApp(firebaseConfig);
  dbInstance = firebaseConfig.firestoreDatabaseId
    ? getFirestore(appInstance, firebaseConfig.firestoreDatabaseId)
    : getFirestore(appInstance);
  authInstance = getAuth(appInstance);
  storageInstance = getStorage(appInstance);
  storageInstance.maxUploadRetryTime = 8000;
}

export const app = appInstance as FirebaseApp;
export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;
export const storage = storageInstance as FirebaseStorage;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'yashaswinim1176@gmail.com';

const LOOPBACK_IP_HOSTS = new Set(['127.0.0.1', '[::1]', '::1', '0.0.0.0']);

/**
 * Firebase Auth authorizes `localhost` by default, not raw loopback IPs.
 * Redirects local IP access to `localhost` so Google Sign-In works seamlessly.
 */
export function redirectLoopbackIpToLocalhost(): boolean {
  if (typeof window === 'undefined') return false;
  if (!LOOPBACK_IP_HOSTS.has(window.location.hostname)) return false;
  const target = new URL(window.location.href);
  target.hostname = 'localhost';
  window.location.replace(target.toString());
  return true;
}

async function testConnection() {
  if (!isFirebaseConfigured || !dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'communityStats', 'summary'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
    }
  }
}

void testConnection();
