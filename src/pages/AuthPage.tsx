import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, Mail, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { DEMO_AUTHORS, DEMO_READER_ACCOUNT } from '../utils/demoBooks';
import { INDIAN_STATES_AND_UTS, POPULAR_CITIES_BY_STATE } from '../utils/indiaLocations';
import { validateIndianMobile } from '../utils/validation';
import {
  auth,
  firebaseConfig,
  isFirebaseConfigured,
  redirectLoopbackIpToLocalhost,
} from '../firebase/config';

type AuthMode = 'login' | 'register' | 'reset';

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please finish or close it and try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Redirecting to Google Sign-In...';
    case 'auth/unauthorized-domain': {
      const currentHost =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      const projectId = firebaseConfig.projectId || 'your Firebase project';
      const loopbackHint =
        currentHost === '127.0.0.1' || currentHost === '[::1]' || currentHost === '::1'
          ? ' Open this app via http://localhost instead, or add '
          : ' Add ';
      return `The domain "${currentHost}" is not yet authorized in Firebase Authentication.${loopbackHint}"${currentHost}" in Firebase Console (Project: ${projectId} → Authentication → Settings → Authorized domains).`;
    }
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using another sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can sign in immediately with Google below, or enable Email/Password in your Firebase project.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    initialMode === 'register' || initialMode === 'reset' ? initialMode : 'login'
  );

  const {
    user,
    authRedirectError,
    clearAuthRedirectError,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    loginAsDemo,
    requestPasswordReset,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const rawRedirect = searchParams.get('redirect');
  const postLoginTarget =
    rawRedirect && rawRedirect.startsWith('/') ? rawRedirect : '/dashboard';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [city, setCity] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedDemoAuthorUid, setSelectedDemoAuthorUid] = useState(DEMO_AUTHORS[0].uid);
  const [suggestDemoFallback, setSuggestDemoFallback] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    redirectLoopbackIpToLocalhost();
  }, []);

  useEffect(() => {
    if (authRedirectError) {
      const code = (authRedirectError as { code?: string })?.code || '';
      if (code === 'auth/network-request-failed' || code === 'auth/internal-error') {
        setSuggestDemoFallback(true);
      }
      setErrorMessage(mapFirebaseAuthError(authRedirectError));
      clearAuthRedirectError();
    }
  }, [authRedirectError, clearAuthRedirectError]);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'login' || paramMode === 'register' || paramMode === 'reset') {
      setMode(paramMode);
      setErrorMessage('');
      setInfoMessage('');
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate(postLoginTarget, { replace: true });
    }
  }, [user, navigate, postLoginTarget]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setSearchParams(
      rawRedirect ? { mode: next, redirect: rawRedirect } : { mode: next }
    );
    setErrorMessage('');
    setInfoMessage('');
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSuggestDemoFallback(false);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      if (auth?.currentUser) {
        showToast('Welcome to Pustaka!', 'success');
        navigate(postLoginTarget, { replace: true });
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/network-request-failed' ||
        code === 'auth/internal-error' ||
        code === 'auth/timeout'
      ) {
        setSuggestDemoFallback(true);
      }
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoUid: string, label: string) => {
    setErrorMessage('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      await loginAsDemo(demoUid);
      showToast(`Signed in as ${label} (Demo Mode)`, 'success');
      navigate(postLoginTarget, { replace: true });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (!isFirebaseConfigured) {
      setErrorMessage('Firebase configuration is missing. Please configure Firebase first.');
      return;
    }

    if (mode === 'reset') {
      if (!email.trim()) {
        setErrorMessage('Please enter your registered email address.');
        return;
      }
      setSubmitting(true);
      try {
        await requestPasswordReset(email);
        setInfoMessage('Password reset instructions have been sent to your email address.');
        showToast('Password reset email sent.', 'success');
      } catch (err) {
        setErrorMessage(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'login') {
      if (!email.trim() || !password) {
        setErrorMessage('Please enter both your email address and password.');
        return;
      }
      setSubmitting(true);
      try {
        await loginWithEmail(email, password);
        showToast('Signed in successfully.', 'success');
        navigate(postLoginTarget, { replace: true });
      } catch (err) {
        setErrorMessage(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Registration validation
    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    const mobileErr = validateIndianMobile(mobileNumber);
    if (mobileErr) {
      setErrorMessage(mobileErr);
      return;
    }
    if (!stateName) {
      setErrorMessage('Please select your state or union territory.');
      return;
    }
    if (!city.trim()) {
      setErrorMessage('Please enter your city or town.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({
        fullName,
        email,
        password,
        mobileNumber,
        state: stateName,
        city,
      });
      showToast(
        'Account created! Please check your inbox to verify your email address.',
        'success'
      );
      navigate(postLoginTarget, { replace: true });
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const suggestedCities = POPULAR_CITIES_BY_STATE[stateName] || [];

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-16">
      <div className="mx-auto max-w-lg bg-[#16120D]/72 backdrop-blur-md rounded-[18px] border border-[#E8DCC7]/22 p-6 sm:p-10 shadow-2xl shadow-black/35">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#D99A63]/15 border border-[#D99A63]/45 text-[#D99A63]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#F7F4EB]">
            {mode === 'login'
              ? 'Welcome back to Pustaka'
              : mode === 'register'
                ? 'Join the Pustaka Community'
                : 'Reset your password'}
          </h1>
          <p className="mt-2 text-sm text-[#E8DCC7]/80">
            {mode === 'login'
              ? 'Sign in to borrow, donate, and exchange books with readers near you.'
              : mode === 'register'
                ? 'Create your free library account in less than a minute.'
                : 'Enter your email and we will send you a password reset link.'}
          </p>
        </div>

        {/* Mode Switcher */}
        {mode !== 'reset' && (
          <div className="mt-7 grid grid-cols-2 rounded-[12px] bg-[#120E0A]/75 p-1 border border-[#E8DCC7]/18">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-[10px] py-2.5 text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#D99A63] text-[#16120D] shadow-xs'
                  : 'text-[#E8DCC7]/75 hover:text-[#F7F4EB]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-[10px] py-2.5 text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#D99A63] text-[#16120D] shadow-xs'
                  : 'text-[#E8DCC7]/75 hover:text-[#F7F4EB]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Google Sign-In (Ready immediately via Firebase Auth) */}
        {mode !== 'reset' && (
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting || !isFirebaseConfigured}
              className="w-full inline-flex items-center justify-center gap-3 rounded-[12px] border border-[#E8DCC7]/25 bg-[#120E0A]/65 px-4 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </button>

            {/* Instant Demo Access right below Google Sign-In (for offline / network fallback & quick borrow testing) */}
            <div
              className={`mt-4 rounded-[14px] border p-4 transition-colors ${
                suggestDemoFallback
                  ? 'border-[#D99A63] bg-[#2B1F14]/85 shadow-lg shadow-[#D99A63]/10'
                  : 'border-[#E8DCC7]/18 bg-[#120E0A]/55'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D99A63]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {suggestDemoFallback
                      ? 'Google Sign-In unreachable? Use Instant Demo Login'
                      : 'Demo Access · Network Fallback & Testing'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#E8DCC7]/75 leading-relaxed">
                    {suggestDemoFallback
                      ? 'If there is a network issue with Google Sign-In, continue below with a preloaded Indian Reader or Demo Author Gmail account.'
                      : 'Explore and borrow books across India right away—even if Google Sign-In has a network issue.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void handleDemoLogin(
                    DEMO_READER_ACCOUNT.uid,
                    `${DEMO_READER_ACCOUNT.fullName} (${DEMO_READER_ACCOUNT.email})`
                  )
                }
                className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#D99A63] border border-[#F7F4EB]/25 px-4 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Demo User Login ({DEMO_READER_ACCOUNT.email})
              </button>

              <div className="mt-2.5 flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Choose a Demo Author Gmail account"
                  value={selectedDemoAuthorUid}
                  onChange={(e) => setSelectedDemoAuthorUid(e.target.value)}
                  className="flex-1 min-w-0 rounded-[10px] border border-[#E8DCC7]/22 bg-[#16120D]/80 px-3 py-2 text-xs text-[#F7F4EB] focus:border-[#D99A63] focus:outline-none [color-scheme:dark]"
                >
                  {DEMO_AUTHORS.map((author) => (
                    <option key={author.uid} value={author.uid}>
                      {author.fullName} ({author.email}) · {author.city}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    const selected =
                      DEMO_AUTHORS.find((a) => a.uid === selectedDemoAuthorUid) || DEMO_AUTHORS[0];
                    void handleDemoLogin(selected.uid, `${selected.fullName} (${selected.email})`);
                  }}
                  className="rounded-[10px] border border-[#E8DCC7]/40 bg-[#16120D]/60 px-3.5 py-2 text-xs font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  Demo Author Login
                </button>
              </div>
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E8DCC7]/18" />
              <span className="text-xs text-[#E8DCC7]/65">or use email and password</span>
              <div className="h-px flex-1 bg-[#E8DCC7]/18" />
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-[12px] border border-[#F29B92]/40 bg-[#4A1C18]/75 px-4 py-3 text-sm text-[#FDE8E6] leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="mb-5 rounded-[12px] border border-[#A7C9B0]/40 bg-[#1B3A2C]/75 px-4 py-3 text-sm text-[#E9F5EC] leading-relaxed"
          >
            {infoMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                Full Name <span className="text-[#F29B92]">*</span>
              </label>
              <input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Ananya Kulkarni"
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
              Email Address <span className="text-[#F29B92]">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@example.com"
              className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="block text-sm font-medium text-[#F7F4EB]">
                  Password <span className="text-[#F29B92]">*</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-medium text-[#D99A63] hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 pl-4 pr-11 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-[#E8DCC7]/70 hover:text-[#F7F4EB]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <>
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                >
                  Confirm Password <span className="text-[#F29B92]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 pl-4 pr-11 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-[#E8DCC7]/70 hover:text-[#F7F4EB]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-mobile"
                  className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                >
                  Indian Mobile Number <span className="text-xs text-[#E8DCC7]/65">(Optional, kept private)</span>
                </label>
                <input
                  id="auth-mobile"
                  type="tel"
                  autoComplete="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="auth-state"
                    className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                  >
                    State / UT <span className="text-[#F29B92]">*</span>
                  </label>
                  <select
                    id="auth-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-3 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
                  >
                    {INDIAN_STATES_AND_UTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="auth-city"
                    className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                  >
                    City / District <span className="text-[#F29B92]">*</span>
                  </label>
                  <input
                    id="auth-city"
                    type="text"
                    required
                    list="auth-city-suggestions"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru"
                    className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                  />
                  <datalist id="auth-city-suggestions">
                    {suggestedCities.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting || !isFirebaseConfigured}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-3.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors disabled:opacity-50"
          >
            {mode === 'reset' && <Mail className="h-4 w-4" aria-hidden="true" />}
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Free Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        {mode === 'reset' && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="text-sm font-medium text-[#D99A63] hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
