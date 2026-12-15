import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { INDIAN_STATES_AND_UTS, POPULAR_CITIES_BY_STATE } from '../utils/indiaLocations';
import { validateIndianMobile } from '../utils/validation';
import { isFirebaseConfigured } from '../firebase/config';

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

  const { user, signInWithGoogle, loginWithEmail, registerWithEmail, requestPasswordReset } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [city, setCity] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setSearchParams({ mode: next });
    setErrorMessage('');
    setInfoMessage('');
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Welcome to Pustaka!', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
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
        navigate('/dashboard', { replace: true });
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
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const suggestedCities = POPULAR_CITIES_BY_STATE[stateName] || [];

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-16">
      <div className="mx-auto max-w-lg bg-white rounded-[18px] border border-[#E8E7DF] p-6 sm:p-10">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F4EB] text-[#244C3A]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#252B26]">
            {mode === 'login'
              ? 'Welcome back to Pustaka'
              : mode === 'register'
                ? 'Join the Pustaka Community'
                : 'Reset your password'}
          </h1>
          <p className="mt-2 text-sm text-[#777D76]">
            {mode === 'login'
              ? 'Sign in to borrow, donate, and exchange books with readers near you.'
              : mode === 'register'
                ? 'Create your free library account in less than a minute.'
                : 'Enter your email and we will send you a password reset link.'}
          </p>
        </div>

        {/* Mode Switcher */}
        {mode !== 'reset' && (
          <div className="mt-7 grid grid-cols-2 rounded-[12px] bg-[#F7F4EB] p-1 border border-[#E8E7DF]">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-[10px] py-2.5 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#244C3A] shadow-xs'
                  : 'text-[#777D76] hover:text-[#252B26]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-[10px] py-2.5 text-sm font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#244C3A] shadow-xs'
                  : 'text-[#777D76] hover:text-[#252B26]'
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
              className="w-full inline-flex items-center justify-center gap-3 rounded-[12px] border border-[#E8E7DF] bg-white px-4 py-3 text-sm font-medium text-[#252B26] hover:bg-[#F7F4EB] transition-colors disabled:opacity-50"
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

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E8E7DF]" />
              <span className="text-xs text-[#777D76]">or use email and password</span>
              <div className="h-px flex-1 bg-[#E8E7DF]" />
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-[12px] border border-[#E2B5B0] bg-[#FDF5F4] px-4 py-3 text-sm text-[#8F2F25] leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="mb-5 rounded-[12px] border border-[#BFD2C3] bg-[#F2F7F3] px-4 py-3 text-sm text-[#244C3A] leading-relaxed"
          >
            {infoMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-[#252B26] mb-1.5">
                Full Name <span className="text-[#B4463B]">*</span>
              </label>
              <input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Ananya Kulkarni"
                className="w-full rounded-[12px] border border-[#E8E7DF] bg-white px-4 py-3 text-sm text-[#252B26] placeholder:text-[#777D76]/70 focus:border-[#244C3A] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-[#252B26] mb-1.5">
              Email Address <span className="text-[#B4463B]">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@example.com"
              className="w-full rounded-[12px] border border-[#E8E7DF] bg-white px-4 py-3 text-sm text-[#252B26] placeholder:text-[#777D76]/70 focus:border-[#244C3A] focus:outline-none"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="block text-sm font-medium text-[#252B26]">
                  Password <span className="text-[#B4463B]">*</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-medium text-[#244C3A] hover:underline"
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
                  className="w-full rounded-[12px] border border-[#E8E7DF] bg-white pl-4 pr-11 py-3 text-sm text-[#252B26] placeholder:text-[#777D76]/70 focus:border-[#244C3A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-[#777D76] hover:text-[#252B26]"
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
                  className="block text-sm font-medium text-[#252B26] mb-1.5"
                >
                  Confirm Password <span className="text-[#B4463B]">*</span>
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
                    className="w-full rounded-[12px] border border-[#E8E7DF] bg-white pl-4 pr-11 py-3 text-sm text-[#252B26] placeholder:text-[#777D76]/70 focus:border-[#244C3A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-[#777D76] hover:text-[#252B26]"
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
                  className="block text-sm font-medium text-[#252B26] mb-1.5"
                >
                  Indian Mobile Number <span className="text-xs text-[#777D76]">(Optional, kept private)</span>
                </label>
                <input
                  id="auth-mobile"
                  type="tel"
                  autoComplete="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full rounded-[12px] border border-[#E8E7DF] bg-white px-4 py-3 text-sm text-[#252B26] placeholder:text-[#777D76]/70 focus:border-[#244C3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="auth-state"
                    className="block text-sm font-medium text-[#252B26] mb-1.5"
                  >
                    State / UT <span className="text-[#B4463B]">*</span>
                  </label>
                  <select
                    id="auth-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-[12px] border border-[#E8E7DF] bg-white px-3.5 py-3 text-sm text-[#252B26] focus:border-[#244C3A] focus:outline-none"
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
                    className="block text-sm font-medium text-[#252B26] mb-1.5"
                  >
                    City / District <span className="text-[#B4463B]">*</span>
                  </label>
                  <input
                    id="auth-city"
                    type="text"
                    required
                    list="auth-city-suggestions"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru"
                    className="w-full rounded-[12px] border border-[#E8E7DF] bg-white px-4 py-3 text-sm text-[#252B26] placeholder:text-[#777D76]/70 focus:border-[#244C3A] focus:outline-none"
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
            className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#244C3A] px-5 py-3.5 text-sm font-medium text-white hover:bg-[#1B3A2C] transition-colors disabled:opacity-50"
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
              className="text-sm font-medium text-[#244C3A] hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
