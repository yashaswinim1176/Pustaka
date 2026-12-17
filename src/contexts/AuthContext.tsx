import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  redirectLoopbackIpToLocalhost,
} from '../firebase/config';
import { checkIsAdmin, ensureUserProfile, getUserProfile } from '../services/userService';
import { subscribeUserNotifications } from '../services/notificationService';
import { DEMO_ACCOUNTS_BY_UID, DEMO_READER_ACCOUNT } from '../utils/demoBooks';
import {
  DEMO_STORE_EVENT,
  getDemoUserProfile,
  getStoredDemoSessionUid,
  isDemoId,
  listDemoNotifications,
  setStoredDemoSessionUid,
} from '../utils/demoStore';
import { NotificationItem, UserProfile } from '../types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  mobileNumber?: string;
  state: string;
  city: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isDemoSession: boolean;
  authReady: boolean;
  authRedirectError: unknown;
  clearAuthRedirectError: () => void;
  unreadNotificationsCount: number;
  notifications: NotificationItem[];
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: RegisterPayload) => Promise<void>;
  loginAsDemo: (demoUid?: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function createSyntheticDemoUser(uid: string): User | null {
  const persona = DEMO_ACCOUNTS_BY_UID[uid];
  if (!persona) return null;
  const profile = getDemoUserProfile(uid);
  return {
    uid: persona.uid,
    email: persona.email,
    displayName: profile?.fullName || persona.fullName,
    photoURL: profile?.profileImage || null,
    emailVerified: true,
    isAnonymous: false,
    providerId: 'demo',
    phoneNumber: profile?.mobileNumber || persona.mobileNumber,
    tenantId: null,
    providerData: [],
    metadata: {},
    refreshToken: '',
    delete: async () => {},
    getIdToken: async () => `demo-token-${uid}`,
    getIdTokenResult: async () => ({} as Awaited<ReturnType<User['getIdTokenResult']>>),
    reload: async () => {},
    toJSON: () => ({ uid: persona.uid, email: persona.email }),
  } as unknown as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authRedirectError, setAuthRedirectError] = useState<unknown>(null);
  const [firestoreNotifications, setFirestoreNotifications] = useState<NotificationItem[]>([]);
  const [demoNotifications, setDemoNotifications] = useState<NotificationItem[]>([]);
  const [, setAuthRevision] = useState(0);
  const inFlightHydrationRef = useRef<Map<string, Promise<void>>>(new Map());

  const clearAuthRedirectError = useCallback(() => {
    setAuthRedirectError(null);
  }, []);

  const activateDemoState = useCallback((demoUid: string) => {
    const syntheticUser = createSyntheticDemoUser(demoUid);
    if (!syntheticUser) return false;
    setUser(syntheticUser);
    setProfile(getDemoUserProfile(demoUid));
    setIsAdmin(false);
    setIsDemoSession(true);
    setFirestoreNotifications([]);
    setDemoNotifications(listDemoNotifications(demoUid));
    return true;
  }, []);

  const hydrateUserData = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      const storedDemoUid = getStoredDemoSessionUid();
      if (storedDemoUid && activateDemoState(storedDemoUid)) {
        return;
      }
      setProfile(null);
      setIsAdmin(false);
      setIsDemoSession(false);
      setFirestoreNotifications([]);
      setDemoNotifications([]);
      return;
    }

    if (isDemoId(firebaseUser.uid)) {
      activateDemoState(firebaseUser.uid);
      return;
    }

    setStoredDemoSessionUid(null);
    setIsDemoSession(false);

    const existingPromise = inFlightHydrationRef.current.get(firebaseUser.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const work = (async () => {
      const adminStatus = await checkIsAdmin(
        firebaseUser.uid,
        firebaseUser.email,
        firebaseUser.emailVerified
      );
      setIsAdmin(adminStatus);

      try {
        const existing = await getUserProfile(firebaseUser.uid);
        if (existing) {
          setProfile(existing);
        } else if (firebaseUser.emailVerified && firebaseUser.email) {
          const pendingMetaRaw = sessionStorage.getItem(`pustaka_reg_${firebaseUser.uid}`);
          let pendingMeta: Partial<RegisterPayload> = {};
          if (pendingMetaRaw) {
            try {
              pendingMeta = JSON.parse(pendingMetaRaw) as Partial<RegisterPayload>;
              sessionStorage.removeItem(`pustaka_reg_${firebaseUser.uid}`);
            } catch {
              // ignore parse error
            }
          }
          const created = await ensureUserProfile({
            uid: firebaseUser.uid,
            fullName: pendingMeta.fullName || firebaseUser.displayName || 'Community Reader',
            email: firebaseUser.email,
            mobileNumber: pendingMeta.mobileNumber || '',
            city: pendingMeta.city || '',
            state: pendingMeta.state || '',
            profileImage: firebaseUser.photoURL || '',
          });
          setProfile(created);
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error('Error hydrating user profile:', err);
      } finally {
        inFlightHydrationRef.current.delete(firebaseUser.uid);
      }
    })();

    inFlightHydrationRef.current.set(firebaseUser.uid, work);
    return work;
  }, [activateDemoState]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const storedDemoUid = getStoredDemoSessionUid();
      if (storedDemoUid) {
        activateDemoState(storedDemoUid);
      }
      setAuthReady(true);
      return;
    }

    void getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          setAuthRedirectError(null);
          return hydrateUserData(res.user);
        }
      })
      .catch((err) => {
        console.error('Google redirect sign-in error:', err);
        setAuthRedirectError(err);
      });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        await hydrateUserData(firebaseUser);
      } else {
        const storedDemoUid = getStoredDemoSessionUid();
        if (storedDemoUid && activateDemoState(storedDemoUid)) {
          setAuthReady(true);
          return;
        }
        setUser(null);
        await hydrateUserData(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [hydrateUserData, activateDemoState]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setFirestoreNotifications([]);
      setDemoNotifications([]);
      return;
    }

    setDemoNotifications(listDemoNotifications(user.uid));
    const handleDemoUpdate = () => {
      setDemoNotifications(listDemoNotifications(user.uid));
      if (isDemoId(user.uid)) {
        setProfile(getDemoUserProfile(user.uid));
      }
    };
    window.addEventListener(DEMO_STORE_EVENT, handleDemoUpdate);

    let unsubscribeFirestore: () => void = () => {};
    if (!isDemoSession && !isDemoId(user.uid)) {
      unsubscribeFirestore = subscribeUserNotifications(
        user.uid,
        (items) => setFirestoreNotifications(items),
        () => {
          // Silent listener fallback if unverified user or temporary network error
        }
      );
    }

    return () => {
      window.removeEventListener(DEMO_STORE_EVENT, handleDemoUpdate);
      unsubscribeFirestore();
    };
  }, [authReady, user?.uid, isDemoSession]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured.');
    }
    if (redirectLoopbackIpToLocalhost()) {
      return;
    }
    setAuthRedirectError(null);
    setStoredDemoSessionUid(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await hydrateUserData(result.user);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      throw error;
    }
  }, [hydrateUserData]);

  const loginAsDemo = useCallback(
    async (demoUid = DEMO_READER_ACCOUNT.uid) => {
      if (auth?.currentUser) {
        try {
          await signOut(auth);
        } catch {
          // Ignore offline sign-out errors during demo fallback
        }
      }
      setAuthRedirectError(null);
      setStoredDemoSessionUid(demoUid);
      activateDemoState(demoUid);
      setAuthReady(true);
    },
    [activateDemoState]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!isFirebaseConfigured || !auth) {
        throw new Error('Firebase is not configured.');
      }
      setStoredDemoSessionUid(null);
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      await hydrateUserData(result.user);
    },
    [hydrateUserData]
  );

  const registerWithEmail = useCallback(
    async (payload: RegisterPayload) => {
      if (!isFirebaseConfigured || !auth) {
        throw new Error('Firebase is not configured.');
      }
      setStoredDemoSessionUid(null);
      const result = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password
      );
      await updateProfile(result.user, { displayName: payload.fullName.trim() });
      sessionStorage.setItem(
        `pustaka_reg_${result.user.uid}`,
        JSON.stringify({
          fullName: payload.fullName.trim(),
          mobileNumber: payload.mobileNumber?.trim() || '',
          state: payload.state,
          city: payload.city.trim(),
        })
      );
      try {
        await sendEmailVerification(result.user);
      } catch {
        // Verification email may be rate-limited; user can retry from dashboard
      }
      await hydrateUserData(result.user);
    },
    [hydrateUserData]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth?.currentUser) return;
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    setAuthRevision((v) => v + 1);
    await hydrateUserData(auth.currentUser);
  }, [hydrateUserData]);

  const refreshProfile = useCallback(async () => {
    if (isDemoId(user?.uid)) {
      const latest = getDemoUserProfile(user!.uid);
      if (latest) setProfile(latest);
      return;
    }
    if (!auth?.currentUser) return;
    const latest = await getUserProfile(auth.currentUser.uid);
    if (latest) setProfile(latest);
  }, [user?.uid]);

  const logout = useCallback(async () => {
    setStoredDemoSessionUid(null);
    setIsDemoSession(false);
    if (auth?.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setFirestoreNotifications([]);
    setDemoNotifications([]);
  }, []);

  const notifications = useMemo(() => {
    if (isDemoSession) return demoNotifications;
    const ids = new Set(firestoreNotifications.map((n) => n.notificationId));
    return [...firestoreNotifications, ...demoNotifications.filter((n) => !ids.has(n.notificationId))].sort(
      (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
    );
  }, [isDemoSession, firestoreNotifications, demoNotifications]);

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        isDemoSession,
        authReady,
        authRedirectError,
        clearAuthRedirectError,
        unreadNotificationsCount,
        notifications,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        loginAsDemo,
        requestPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
