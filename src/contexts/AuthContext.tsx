import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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
  authReady: boolean;
  authRedirectError: unknown;
  clearAuthRedirectError: () => void;
  unreadNotificationsCount: number;
  notifications: NotificationItem[];
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: RegisterPayload) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authRedirectError, setAuthRedirectError] = useState<unknown>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [, setAuthRevision] = useState(0);
  const inFlightHydrationRef = useRef<Map<string, Promise<void>>>(new Map());

  const clearAuthRedirectError = useCallback(() => {
    setAuthRedirectError(null);
  }, []);

  const hydrateUserData = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      setNotifications([]);
      return;
    }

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
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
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
      setUser(firebaseUser);
      await hydrateUserData(firebaseUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, [hydrateUserData]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setNotifications([]);
      return;
    }

    const unsubscribe = subscribeUserNotifications(
      user.uid,
      (items) => setNotifications(items),
      () => {
        // Silent listener fallback if unverified user hasn't verified yet
      }
    );
    return unsubscribe;
  }, [authReady, user?.uid]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured.');
    }
    if (redirectLoopbackIpToLocalhost()) {
      return;
    }
    setAuthRedirectError(null);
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

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!isFirebaseConfigured || !auth) {
        throw new Error('Firebase is not configured.');
      }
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
    if (!auth?.currentUser) return;
    const latest = await getUserProfile(auth.currentUser.uid);
    if (latest) setProfile(latest);
  }, []);

  const logout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    setNotifications([]);
  }, []);

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        authReady,
        authRedirectError,
        clearAuthRedirectError,
        unreadNotificationsCount,
        notifications,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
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
