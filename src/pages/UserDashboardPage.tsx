import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Check,
  Edit3,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Book,
  BorrowRequest,
  ContactPreference,
  ExchangeRequest,
  SupportedLanguage,
} from '../types';
import {
  deleteBookListing,
  listBooksByOwner,
  removeDemoBooks,
  seedDemoBooks,
} from '../services/bookService';
import {
  approveBorrowRequest,
  cancelBorrowRequest,
  confirmBookReturn,
  confirmBorrowHandover,
  getBorrowerContactPhone,
  getVisibleBorrowNote,
  isBorrowOverdueOrUnreturned,
  listBorrowerRequests,
  listOwnerBorrowRequests,
  markBorrowOverdue,
  rejectBorrowRequest,
  syncBorrowerPhoneToOpenRequests,
} from '../services/borrowService';
import {
  acceptExchangeRequest,
  cancelExchangeRequest,
  completeExchangeRequest,
  listIncomingExchanges,
  listOutgoingExchanges,
  rejectExchangeRequest,
} from '../services/exchangeService';
import { deleteNotification, markNotificationRead } from '../services/notificationService';
import { getUserProfile, updateUserProfile } from '../services/userService';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';
import {
  formatDateIN,
  INDIAN_STATES_AND_UTS,
  POPULAR_CITIES_BY_STATE,
} from '../utils/indiaLocations';
import { DEMO_ACCOUNTS } from '../utils/demoBooks';
import { SUPPORTED_LANGUAGES } from '../utils/i18n';
import { validateIndianMobile, validateIndianPincode } from '../utils/validation';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BookCover } from '../components/BookCover';
import { ConfirmDialog } from '../components/ConfirmDialog';

type DashboardTab = 'books' | 'borrowed' | 'requests' | 'exchanges' | 'notifications' | 'profile';

const VALID_TABS: DashboardTab[] = [
  'books',
  'borrowed',
  'requests',
  'exchanges',
  'notifications',
  'profile',
];

export function UserDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    user,
    profile,
    isAdmin,
    isDemoSession,
    authReady,
    notifications,
    unreadNotificationsCount,
    loginAsDemo,
    resendVerificationEmail,
    refreshAuthUser,
    refreshProfile,
  } = useAuth();
  const { showToast } = useToast();

  const initialTab = searchParams.get('tab') as DashboardTab | null;
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    initialTab && VALID_TABS.includes(initialTab) ? initialTab : 'books'
  );

  const [myBooks, setMyBooks] = useState<Book[]>([]);
  const [outgoingBorrows, setOutgoingBorrows] = useState<BorrowRequest[]>([]);
  const [incomingBorrows, setIncomingBorrows] = useState<BorrowRequest[]>([]);
  const [outgoingExchanges, setOutgoingExchanges] = useState<ExchangeRequest[]>([]);
  const [incomingExchanges, setIncomingExchanges] = useState<ExchangeRequest[]>([]);
  const [borrowerPhones, setBorrowerPhones] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);

  // Dialog states
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [borrowToApprove, setBorrowToApprove] = useState<BorrowRequest | null>(null);
  const [approveDays, setApproveDays] = useState(14);
  const [approveHandoverNote, setApproveHandoverNote] = useState('');

  const [exchangeToAccept, setExchangeToAccept] = useState<ExchangeRequest | null>(null);
  const [exchangeHandoverNote, setExchangeHandoverNote] = useState('');

  // Profile form state
  const [profName, setProfName] = useState('');
  const [profMobile, setProfMobile] = useState('');
  const [profState, setProfState] = useState('Karnataka');
  const [profCity, setProfCity] = useState('');
  const [profPincode, setProfPincode] = useState('');
  const [profLanguage, setProfLanguage] = useState<SupportedLanguage>('en');
  const [profContactPref, setProfContactPref] = useState<ContactPreference>('in_app');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as DashboardTab | null;
    if (paramTab && VALID_TABS.includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      setProfName(profile.fullName || '');
      setProfMobile(profile.mobileNumber || '');
      setProfState(profile.state || 'Karnataka');
      setProfCity(profile.city || '');
      setProfPincode(profile.pincode || '');
      setProfLanguage(profile.preferredLanguage || 'en');
      setProfContactPref(profile.contactPreference || 'in_app');
    } else if (user) {
      setProfName(user.displayName || '');
    }
  }, [profile, user]);

  const loadDashboardData = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [books, outB, inB, outE, inE] = await Promise.all([
        listBooksByOwner(user.uid),
        listBorrowerRequests(user.uid),
        listOwnerBorrowRequests(user.uid),
        listOutgoingExchanges(user.uid),
        listIncomingExchanges(user.uid),
      ]);
      setMyBooks(books);
      setOutgoingBorrows(outB);
      setIncomingBorrows(inB);
      setOutgoingExchanges(outE);
      setIncomingExchanges(inE);

      const overdueMissingPhone = inB.filter(
        (r) => isBorrowOverdueOrUnreturned(r) && !getBorrowerContactPhone(r)
      );
      if (overdueMissingPhone.length > 0) {
        const uniqueIds = [...new Set(overdueMissingPhone.map((r) => r.borrowerId))];
        const entries = await Promise.all(
          uniqueIds.map(async (uid) => {
            try {
              const p = await getUserProfile(uid);
              return [uid, p?.mobileNumber || ''] as const;
            } catch {
              return [uid, ''] as const;
            }
          })
        );
        setBorrowerPhones((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
      }
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, showToast]);

  useEffect(() => {
    if (authReady && !user) {
      navigate('/auth?mode=login', { replace: true });
      return;
    }
    if (authReady && user) {
      void loadDashboardData();
    }
  }, [authReady, user, navigate, loadDashboardData]);

  const switchTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (!authReady || !user) {
    return (
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 text-center text-sm text-[#E8DCC7]/80">
        Loading your dashboard...
      </section>
    );
  }

  const displayName = profile?.fullName || user.displayName || 'Reader';

  // Summary counts
  const myListedCount = myBooks.length;
  const borrowedBooksList = outgoingBorrows.filter(
    (r) => r.requestType === 'borrow' && ['Approved', 'Active', 'Overdue', 'Returned'].includes(r.requestStatus)
  );
  const pendingRequestsCount =
    incomingBorrows.filter((r) => r.requestStatus === 'Pending').length +
    outgoingBorrows.filter((r) => r.requestStatus === 'Pending').length +
    incomingExchanges.filter((e) => e.status === 'Pending').length +
    outgoingExchanges.filter((e) => e.status === 'Pending').length;
  const myDonationsCount = myBooks.filter(
    (b) => b.sharingType === 'Free Donation' || b.availabilityStatus === 'Donated'
  ).length;
  const myDemoCount = myBooks.filter((b) => b.isDemo).length;

  const handleDeleteBook = async () => {
    if (!bookToDelete) return;
    setActionBusy(true);
    try {
      await deleteBookListing(bookToDelete.bookId);
      setBookToDelete(null);
      showToast('Book listing removed.', 'success');
      await loadDashboardData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleApproveBorrow = async () => {
    if (!borrowToApprove) return;
    setActionBusy(true);
    try {
      await approveBorrowRequest(
        borrowToApprove,
        user.uid,
        approveDays,
        approveHandoverNote
      );
      setBorrowToApprove(null);
      setApproveHandoverNote('');
      showToast('Request approved and book reserved for handover.', 'success');
      await loadDashboardData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const runBorrowAction = async (fn: () => Promise<void>, successMessage: string) => {
    setActionBusy(true);
    try {
      await fn();
      showToast(successMessage, 'success');
      await loadDashboardData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAcceptExchange = async () => {
    if (!exchangeToAccept) return;
    setActionBusy(true);
    try {
      await acceptExchangeRequest(exchangeToAccept, user.uid, exchangeHandoverNote);
      setExchangeToAccept(null);
      setExchangeHandoverNote('');
      showToast('Exchange accepted! Coordinate your book handover.', 'success');
      await loadDashboardData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const mobileErr = validateIndianMobile(profMobile);
    if (mobileErr) {
      showToast(mobileErr, 'error');
      return;
    }
    const pinErr = validateIndianPincode(profPincode);
    if (pinErr) {
      showToast(pinErr, 'error');
      return;
    }
    if (!profName.trim()) {
      showToast('Full name is required.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      await updateUserProfile(user.uid, {
        fullName: profName,
        mobileNumber: profMobile,
        state: profState,
        city: profCity,
        pincode: profPincode,
        profileImage: profile?.profileImage || user.photoURL || '',
        preferredLanguage: profLanguage,
        contactPreference: profContactPref,
      });
      await refreshProfile();
      if (profMobile.trim()) {
        void syncBorrowerPhoneToOpenRequests(user.uid, profMobile.trim());
      }
      showToast('Profile saved.', 'success');
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSeedDemo = async () => {
    setActionBusy(true);
    try {
      const count = await seedDemoBooks(user.uid, displayName);
      showToast(
        count > 0
          ? `Seeded ${count} sample books (marked as Sample).`
          : 'Sample books are already seeded.',
        'success'
      );
      await loadDashboardData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleClearDemo = async () => {
    setActionBusy(true);
    try {
      const removed = await removeDemoBooks(user.uid, false);
      showToast(`Removed ${removed} sample books.`, 'info');
      await loadDashboardData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const suggestedCities = POPULAR_CITIES_BY_STATE[profState] || [];

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 lg:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8DCC7]/20">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
            Member Dashboard
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Welcome back, {displayName}!
          </h1>
          <p className="mt-1 text-sm text-[#E8DCC7]/85">
            Manage your books, borrowing requests, exchanges, and community notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/55 backdrop-blur-md px-4 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors whitespace-nowrap"
            >
              Open Admin Dashboard
            </Link>
          )}
          <Link
            to="/donate"
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add a Book
          </Link>
        </div>
      </div>

      {/* Active Demo Account Switcher (Only visible when signed in with a Demo User / Demo Author) */}
      {isDemoSession && (
        <div className="mt-6 rounded-[14px] border border-[#D99A63]/40 bg-[#2B1F14]/75 backdrop-blur-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-[#D99A63] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F7F4EB]">
                Demo Mode Active · {displayName} ({user.email})
              </p>
              <p className="mt-0.5 text-xs text-[#E8DCC7]/80 leading-relaxed">
                Switch between Demo Reader and Demo Author Gmail personas below to test sharing a
                book, requesting to borrow, approving handover, and unlocking overdue borrower phone
                calls.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Switch active Demo Account"
              value={user.uid}
              onChange={(e) => {
                const targetUid = e.target.value;
                const picked = DEMO_ACCOUNTS.find((a) => a.uid === targetUid);
                void loginAsDemo(targetUid).then(() => {
                  if (picked) {
                    showToast(`Switched to ${picked.fullName} (${picked.email})`, 'success');
                  }
                });
              }}
              className="rounded-[10px] border border-[#E8DCC7]/30 bg-[#120E0A]/80 px-3 py-2 text-xs text-[#F7F4EB] focus:border-[#D99A63] focus:outline-none [color-scheme:dark]"
            >
              {DEMO_ACCOUNTS.map((acc) => (
                <option key={acc.uid} value={acc.uid}>
                  {acc.roleType === 'reader' ? 'Reader' : 'Author'}: {acc.fullName} ({acc.email})
                </option>
              ))}
            </select>
            <Link
              to="/explore"
              className="rounded-[10px] bg-[#D99A63] px-3.5 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
            >
              Explore India Books
            </Link>
          </div>
        </div>
      )}

      {/* Email Verification Prompt for Email/Password accounts */}
      {!user.emailVerified && (
        <div className="mt-6 rounded-[14px] border border-[#D99A63]/35 bg-[#2B2014]/75 backdrop-blur-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#D99A63] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F7F4EB]">Verify your email address</p>
              <p className="mt-0.5 text-xs text-[#E8DCC7]/80 leading-relaxed">
                To protect community members, please click the verification link sent to{' '}
                <strong className="text-[#F7F4EB]">{user.email}</strong> before listing, borrowing, or exchanging books.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                try {
                  await resendVerificationEmail();
                  showToast('Verification email resent.', 'success');
                } catch (err) {
                  showToast(extractFriendlyErrorMessage(err), 'error');
                }
              }}
              className="rounded-[10px] border border-[#E8DCC7]/45 bg-[#16120D]/45 px-3.5 py-2 text-xs font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={async () => {
                await refreshAuthUser();
                await loadDashboardData();
                showToast('Verification status refreshed.', 'info');
              }}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#D99A63] px-3.5 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              I’ve Verified
            </button>
          </div>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'My Listed Books', value: myListedCount, tab: 'books' as DashboardTab },
          { label: 'Books I Borrowed', value: borrowedBooksList.length, tab: 'borrowed' as DashboardTab },
          { label: 'Pending Requests', value: pendingRequestsCount, tab: 'requests' as DashboardTab },
          { label: 'My Donations', value: myDonationsCount, tab: 'books' as DashboardTab },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => switchTab(card.tab)}
            className="text-left rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-5 hover:border-[#D99A63]/60 transition-colors"
          >
            <p className="font-editorial text-3xl sm:text-4xl font-semibold text-[#D99A63] tabular-nums">
              {card.value}
            </p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#E8DCC7]/85">{card.label}</p>
          </button>
        ))}
      </div>

      {/* Tab Bar */}
      <div className="mt-8 border-b border-[#E8DCC7]/20 overflow-x-auto">
        <nav aria-label="Dashboard sections" className="flex items-center gap-1 min-w-max">
          {[
            { id: 'books', label: `My Books (${myListedCount})` },
            { id: 'borrowed', label: `Borrowed Books (${borrowedBooksList.length})` },
            { id: 'requests', label: `My Requests (${incomingBorrows.length + outgoingBorrows.length})` },
            {
              id: 'exchanges',
              label: `Exchanges (${incomingExchanges.length + outgoingExchanges.length})`,
            },
            {
              id: 'notifications',
              label: `Notifications${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}`,
            },
            { id: 'profile', label: 'Profile' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id as DashboardTab)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-[#D99A63] text-[#F7F4EB]'
                  : 'border-transparent text-[#E8DCC7]/70 hover:text-[#F7F4EB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {loading && activeTab !== 'profile' && activeTab !== 'notifications' ? (
          <p className="text-sm text-[#E8DCC7]/80 py-12 text-center">Loading your records...</p>
        ) : null}

        {/* 1. MY BOOKS */}
        {!loading && activeTab === 'books' && (
          <div className="space-y-6">
            {myBooks.length === 0 ? (
              <div className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md px-6 py-14 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[#D99A63]" aria-hidden="true" />
                <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#F7F4EB]">
                  You haven’t listed any books yet
                </h2>
                <p className="mt-2 text-sm text-[#E8DCC7]/80 max-w-md mx-auto">
                  Share textbooks, novels, or exam guides with readers in your city—or seed sample
                  books below to explore how Pustaka works.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/donate"
                    className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
                  >
                    List Your First Book
                  </Link>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleSeedDemo}
                    className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-5 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]"
                  >
                    Seed 24 Sample Books
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {myBooks.map((book) => (
                  <div
                    key={book.bookId}
                    className="flex gap-4 rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-4"
                  >
                    <div className="w-24 shrink-0">
                      <BookCover
                        title={book.title}
                        author={book.author}
                        category={book.category}
                        coverImageUrl={book.coverImageUrl}
                        size="sm"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#E8DCC7]/75">
                          {book.sharingType} ·{' '}
                          <span className="font-medium text-[#A7C9B0]">
                            {book.availabilityStatus}
                          </span>
                          {book.isDemo ? ' · Sample' : ''}
                        </p>
                        <Link
                          to={`/books/${book.bookId}`}
                          className="mt-1 block font-editorial text-lg font-semibold text-[#F7F4EB] hover:text-[#D99A63] truncate"
                        >
                          {book.title}
                        </Link>
                        <p className="text-xs text-[#E8DCC7]/75 truncate">
                          by {book.author} · {book.city}, {book.state}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Link
                          to={`/donate?edit=${book.bookId}`}
                          className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E8DCC7]/25 px-3 py-1.5 text-xs font-medium text-[#F7F4EB] hover:bg-white/10"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setBookToDelete(book)}
                          className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#F29B92]/40 px-3 py-1.5 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/65"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Demo Testing Helper */}
            <div className="rounded-[14px] border border-[#E8DCC7]/20 bg-[#16120D]/55 backdrop-blur-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#F7F4EB]">Testing & Demo Catalogue</p>
                <p className="mt-0.5 text-xs text-[#E8DCC7]/75">
                  Populate 24 India-wide sample books tagged clearly as Sample (excluded from real
                  Community Impact totals), or remove your seeded samples anytime.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleSeedDemo}
                  className="rounded-[10px] border border-[#E8DCC7]/45 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] disabled:opacity-50"
                >
                  Seed Sample Books
                </button>
                {myDemoCount > 0 && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleClearDemo}
                    className="rounded-[10px] border border-[#F29B92]/45 bg-[#4A1C18]/50 px-3.5 py-2 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/80 disabled:opacity-50"
                  >
                    Remove My Samples ({myDemoCount})
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. BORROWED BOOKS */}
        {!loading && activeTab === 'borrowed' && (
          <div>
            {borrowedBooksList.length === 0 ? (
              <div className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md px-6 py-14 text-center">
                <p className="font-editorial text-xl font-semibold text-[#F7F4EB]">
                  No borrowed books right now
                </p>
                <p className="mt-1.5 text-sm text-[#E8DCC7]/80">
                  Once a book owner approves your borrow request, it will appear here with your
                  return date.
                </p>
                <Link
                  to="/explore"
                  className="mt-5 inline-flex rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
                >
                  Explore Available Books
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {borrowedBooksList.map((req) => (
                  <div
                    key={req.requestId}
                    className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-[#E8DCC7]/75">
                        Status:{' '}
                        <span
                          className={`font-semibold ${
                            req.requestStatus === 'Overdue'
                              ? 'text-[#F29B92]'
                              : req.requestStatus === 'Returned'
                                ? 'text-[#A7C9B0]'
                                : 'text-[#D99A63]'
                          }`}
                        >
                          {req.requestStatus}
                        </span>
                        {' · '}Owner: {req.ownerName}
                      </p>
                      <Link
                        to={`/books/${req.bookId}`}
                        className="mt-1 block font-editorial text-xl font-semibold text-[#F7F4EB] hover:text-[#D99A63]"
                      >
                        {req.bookTitle}
                      </Link>
                      <p className="mt-1 text-xs text-[#E8DCC7]/75 tabular-nums">
                        Expected return: {formatDateIN(req.expectedReturnDate?.toDate())}
                        {req.actualReturnDate
                          ? ` · Returned: ${formatDateIN(req.actualReturnDate.toDate())}`
                          : ''}
                      </p>
                      {req.handoverDetails && (
                        <p className="mt-2 text-xs text-[#F7F4EB] bg-white/8 border border-[#E8DCC7]/15 rounded-[10px] px-3 py-2">
                          Handover note: {req.handoverDetails}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. MY REQUESTS (INCOMING & OUTGOING BORROW / DONATION) */}
        {!loading && activeTab === 'requests' && (
          <div className="space-y-10">
            {/* Incoming Requests on My Books */}
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#F7F4EB]">
                Incoming Requests for Your Books ({incomingBorrows.length})
              </h2>
              {incomingBorrows.length === 0 ? (
                <p className="mt-3 text-sm text-[#E8DCC7]/75">
                  No incoming borrow or donation requests yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {incomingBorrows.map((req) => {
                    const visibleNote = getVisibleBorrowNote(req.note);
                    const isOverdueOrUnreturned = isBorrowOverdueOrUnreturned(req);
                    const borrowerPhone = isOverdueOrUnreturned
                      ? getBorrowerContactPhone(req) || borrowerPhones[req.borrowerId] || ''
                      : '';

                    return (
                      <div
                        key={req.requestId}
                        className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 flex-1">
                          <p className="text-xs text-[#E8DCC7]/75">
                            {req.requestType === 'donation' ? 'Free Donation Claim' : 'Borrow Request'}
                            {' · '}
                            <span
                              className={`font-semibold ${
                                isOverdueOrUnreturned ? 'text-[#F29B92]' : 'text-[#D99A63]'
                              }`}
                            >
                              {req.requestStatus}
                              {req.requestStatus === 'Active' && isOverdueOrUnreturned
                                ? ' (Overdue — Not Returned)'
                                : ''}
                            </span>
                            {' · '}Requested {formatDateIN(req.requestDate?.toDate())}
                          </p>
                          <Link
                            to={`/books/${req.bookId}`}
                            className="font-editorial text-lg font-semibold text-[#F7F4EB] hover:text-[#D99A63]"
                          >
                            {req.bookTitle}
                          </Link>
                          <p className="text-sm text-[#E8DCC7]/80">
                            From: <span className="text-[#F7F4EB] font-medium">{req.borrowerName}</span>
                            {req.requestType === 'borrow' ? ` · ${req.borrowDays} days` : ''}
                          </p>
                          {visibleNote && (
                            <p className="text-xs text-[#F7F4EB] bg-white/8 border border-[#E8DCC7]/15 rounded-[10px] px-3 py-2 mt-2">
                              Reader note: “{visibleNote}”
                            </p>
                          )}
                          {req.expectedReturnDate && (
                            <p className="text-xs text-[#E8DCC7]/75 tabular-nums">
                              Due back: {formatDateIN(req.expectedReturnDate.toDate())}
                            </p>
                          )}

                          {isOverdueOrUnreturned && (
                            <div className="mt-3 rounded-[12px] border border-[#D99A63]/45 bg-[#2B1F14]/85 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-start gap-2.5">
                                <Phone
                                  className="h-4 w-4 text-[#D99A63] shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <div>
                                  <p className="text-xs font-semibold text-[#F7F4EB]">
                                    Book not marked returned — Borrower contact unlocked
                                  </p>
                                  <p className="mt-0.5 text-xs text-[#E8DCC7]/85">
                                    {borrowerPhone
                                      ? `Uploaded phone: ${borrowerPhone}`
                                      : 'This borrower has not uploaded a phone number in their profile yet.'}
                                  </p>
                                </div>
                              </div>
                              {borrowerPhone && (
                                <a
                                  href={`tel:${borrowerPhone.replace(/[^+\d]/g, '')}`}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#D99A63] px-3.5 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap shrink-0"
                                >
                                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                                  Call {borrowerPhone}
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {req.requestStatus === 'Pending' && (
                            <>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => {
                                  setBorrowToApprove(req);
                                  setApproveDays(req.borrowDays || 14);
                                  setApproveHandoverNote('');
                                }}
                                className="rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B] disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runBorrowAction(
                                    () => rejectBorrowRequest(req, user.uid),
                                    'Request declined.'
                                  )
                                }
                                className="rounded-[10px] border border-[#F29B92]/45 px-4 py-2 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/65 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {req.requestStatus === 'Approved' && (
                            <>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runBorrowAction(
                                    () => confirmBorrowHandover(req, user.uid),
                                    req.requestType === 'donation'
                                      ? 'Donation handover completed!'
                                      : 'Handover confirmed! Borrowing is now active.'
                                  )
                                }
                                className="rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B] disabled:opacity-50"
                              >
                                {req.requestType === 'donation'
                                  ? 'Confirm Donation Handover'
                                  : 'Confirm Handover (Start Borrow)'}
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runBorrowAction(
                                    () => cancelBorrowRequest(req, user.uid),
                                    'Approval cancelled and book returned to Available.'
                                  )
                                }
                                className="rounded-[10px] border border-[#E8DCC7]/25 px-3.5 py-2 text-xs font-medium text-[#E8DCC7]/80 hover:text-[#F7F4EB]"
                              >
                                Cancel
                              </button>
                            </>
                          )}

                          {(req.requestStatus === 'Active' || req.requestStatus === 'Overdue') && (
                            <>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runBorrowAction(
                                    () => confirmBookReturn(req, user.uid),
                                    'Book return confirmed! Listing is available again.'
                                  )
                                }
                                className="rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B] disabled:opacity-50"
                              >
                                Confirm Book Returned
                              </button>
                              {req.requestStatus === 'Active' && (
                                <button
                                  type="button"
                                  disabled={actionBusy}
                                  onClick={() =>
                                    runBorrowAction(
                                      () => markBorrowOverdue(req, user.uid),
                                      'Marked as overdue, reminder sent, and borrower phone unlocked.'
                                    )
                                  }
                                  className="rounded-[10px] border border-[#F29B92]/45 px-3.5 py-2 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/65"
                                >
                                  Mark Overdue
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Outgoing Requests I Sent */}
            <div className="pt-6 border-t border-[#E8DCC7]/18">
              <h2 className="font-editorial text-2xl font-semibold text-[#F7F4EB]">
                Requests You Sent ({outgoingBorrows.length})
              </h2>
              {outgoingBorrows.length === 0 ? (
                <p className="mt-3 text-sm text-[#E8DCC7]/75">
                  You haven’t requested any books yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {outgoingBorrows.map((req) => (
                    <div
                      key={req.requestId}
                      className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-[#E8DCC7]/75">
                          {req.requestType === 'donation' ? 'Donation Claim' : 'Borrow Request'} ·{' '}
                          <span className="font-semibold text-[#A7C9B0]">{req.requestStatus}</span>
                          {' · '}Owner: {req.ownerName}
                        </p>
                        <Link
                          to={`/books/${req.bookId}`}
                          className="mt-1 block font-editorial text-lg font-semibold text-[#F7F4EB] hover:text-[#D99A63]"
                        >
                          {req.bookTitle}
                        </Link>
                        {req.handoverDetails && (
                          <p className="mt-2 text-xs text-[#F7F4EB] bg-white/8 border border-[#E8DCC7]/15 rounded-[10px] px-3 py-2">
                            Owner note: {req.handoverDetails}
                          </p>
                        )}
                      </div>

                      {req.requestStatus === 'Pending' && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            runBorrowAction(
                              () => cancelBorrowRequest(req, user.uid),
                              'Request cancelled.'
                            )
                          }
                          className="rounded-[10px] border border-[#F29B92]/45 px-4 py-2 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/65 shrink-0"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. EXCHANGE REQUESTS */}
        {!loading && activeTab === 'exchanges' && (
          <div className="space-y-10">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#F7F4EB]">
                Incoming Exchange Proposals ({incomingExchanges.length})
              </h2>
              {incomingExchanges.length === 0 ? (
                <p className="mt-3 text-sm text-[#E8DCC7]/75">
                  No incoming book exchange proposals yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {incomingExchanges.map((ex) => (
                    <div
                      key={ex.exchangeId}
                      className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-xs text-[#E8DCC7]/75">
                          Status: <span className="font-semibold text-[#A7C9B0]">{ex.status}</span>
                          {' · '}From {ex.requesterName} · {formatDateIN(ex.createdAt?.toDate())}
                        </p>
                        <p className="font-editorial text-lg font-semibold text-[#F7F4EB]">
                          Their “{ex.offeredBookTitle}” ↔ Your “{ex.requestedBookTitle}”
                        </p>
                        {ex.note && (
                          <p className="text-xs text-[#F7F4EB] bg-white/8 border border-[#E8DCC7]/15 rounded-[10px] px-3 py-2 mt-1">
                            Note: “{ex.note}”
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ex.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => {
                                setExchangeToAccept(ex);
                                setExchangeHandoverNote('');
                              }}
                              className="rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
                            >
                              Accept Exchange
                            </button>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                runBorrowAction(
                                  () => rejectExchangeRequest(ex, user.uid),
                                  'Exchange proposal declined.'
                                )
                              }
                              className="rounded-[10px] border border-[#F29B92]/45 px-4 py-2 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/65"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {ex.status === 'Accepted' && (
                          <>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                runBorrowAction(
                                  () => completeExchangeRequest(ex, user.uid),
                                  'Exchange marked as completed!'
                                )
                              }
                              className="rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
                            >
                              Confirm Handover Completed
                            </button>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                runBorrowAction(
                                  () => cancelExchangeRequest(ex, user.uid),
                                  'Exchange cancelled.'
                                )
                              }
                              className="rounded-[10px] border border-[#E8DCC7]/25 px-3.5 py-2 text-xs font-medium text-[#E8DCC7]/80"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-[#E8DCC7]/18">
              <h2 className="font-editorial text-2xl font-semibold text-[#F7F4EB]">
                Outgoing Exchange Proposals ({outgoingExchanges.length})
              </h2>
              {outgoingExchanges.length === 0 ? (
                <p className="mt-3 text-sm text-[#E8DCC7]/75">
                  You haven’t proposed any book exchanges yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {outgoingExchanges.map((ex) => (
                    <div
                      key={ex.exchangeId}
                      className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-[#E8DCC7]/75">
                          Status: <span className="font-semibold text-[#A7C9B0]">{ex.status}</span>
                          {' · '}Owner: {ex.ownerName}
                        </p>
                        <p className="mt-1 font-editorial text-lg font-semibold text-[#F7F4EB]">
                          You offered “{ex.offeredBookTitle}” for “{ex.requestedBookTitle}”
                        </p>
                        {ex.handoverDetails && (
                          <p className="mt-2 text-xs text-[#F7F4EB] bg-white/8 border border-[#E8DCC7]/15 rounded-[10px] px-3 py-2">
                            Handover note: {ex.handoverDetails}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ex.status === 'Pending' && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() =>
                              runBorrowAction(
                                () => cancelExchangeRequest(ex, user.uid),
                                'Exchange proposal cancelled.'
                              )
                            }
                            className="rounded-[10px] border border-[#F29B92]/45 px-4 py-2 text-xs font-medium text-[#F29B92]"
                          >
                            Cancel
                          </button>
                        )}
                        {ex.status === 'Accepted' && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() =>
                              runBorrowAction(
                                () => completeExchangeRequest(ex, user.uid),
                                'Exchange completed!'
                              )
                            }
                            className="rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
                          >
                            Confirm Handover Completed
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div>
            {notifications.length === 0 ? (
              <div className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md px-6 py-14 text-center">
                <Bell className="mx-auto h-7 w-7 text-[#D99A63]" aria-hidden="true" />
                <p className="mt-3 font-editorial text-xl font-semibold text-[#F7F4EB]">
                  You’re all caught up
                </p>
                <p className="mt-1 text-sm text-[#E8DCC7]/80">
                  Borrow requests, approvals, handover confirmations, and exchange updates appear
                  here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.notificationId}
                    className={`rounded-[14px] border p-4 flex items-start justify-between gap-4 backdrop-blur-md ${
                      n.isRead
                        ? 'bg-[#16120D]/58 border-[#E8DCC7]/18'
                        : 'bg-[#2B2014]/75 border-[#D99A63]/45'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#F7F4EB]">{n.title}</p>
                      <p className="mt-1 text-sm text-[#E8DCC7]/85">{n.message}</p>
                      <p className="mt-1.5 text-xs text-[#E8DCC7]/65">
                        {formatDateIN(n.createdAt?.toDate())}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await markNotificationRead(n.notificationId);
                            } catch (err) {
                              showToast(extractFriendlyErrorMessage(err), 'error');
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-[#E8DCC7]/45 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Delete notification"
                        onClick={async () => {
                          try {
                            await deleteNotification(n.notificationId);
                          } catch (err) {
                            showToast(extractFriendlyErrorMessage(err), 'error');
                          }
                        }}
                        className="p-2 text-[#E8DCC7]/70 hover:text-[#F29B92]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. PROFILE */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-2xl rounded-[18px] border border-[#E8DCC7]/22 bg-[#16120D]/68 backdrop-blur-md p-6 sm:p-8 space-y-5 shadow-xl shadow-black/30"
          >
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#F7F4EB]">
                Profile & Preferences
              </h2>
              <p className="mt-1 text-xs text-[#E8DCC7]/75">
                Your email, mobile number, and PIN code are stored privately and never shown on
                public listings.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="prof-name" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-2.5 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-email" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  disabled
                  value={user.email || ''}
                  className="w-full rounded-[12px] border border-[#E8DCC7]/18 bg-[#120E0A]/45 px-4 py-2.5 text-sm text-[#E8DCC7]/65"
                />
              </div>

              <div>
                <label htmlFor="prof-mobile" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  Mobile Number (India)
                </label>
                <input
                  id="prof-mobile"
                  type="tel"
                  value={profMobile}
                  onChange={(e) => setProfMobile(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-state" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  State / UT
                </label>
                <select
                  id="prof-state"
                  value={profState}
                  onChange={(e) => setProfState(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-2.5 text-sm text-[#F7F4EB] [color-scheme:dark]"
                >
                  {INDIAN_STATES_AND_UTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-city" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  City / District
                </label>
                <input
                  id="prof-city"
                  type="text"
                  list="prof-city-suggestions"
                  value={profCity}
                  onChange={(e) => setProfCity(e.target.value)}
                  placeholder="e.g., Bengaluru"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
                <datalist id="prof-city-suggestions">
                  {suggestedCities.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="prof-pincode" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  PIN Code
                </label>
                <input
                  id="prof-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={profPincode}
                  onChange={(e) => setProfPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="560001"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-contact" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  Handover Contact Preference
                </label>
                <select
                  id="prof-contact"
                  value={profContactPref}
                  onChange={(e) => setProfContactPref(e.target.value as ContactPreference)}
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-2.5 text-sm text-[#F7F4EB] [color-scheme:dark]"
                >
                  <option value="in_app">In-app notes only</option>
                  <option value="email">Email (shared privately on approval)</option>
                  <option value="phone">Phone (shared privately on approval)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prof-lang" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  Preferred Language
                </label>
                <select
                  id="prof-lang"
                  value={profLanguage}
                  onChange={(e) => setProfLanguage(e.target.value as SupportedLanguage)}
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-2.5 text-sm text-[#F7F4EB] [color-scheme:dark]"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label} ({lang.nativeLabel})
                      {lang.status === 'planned' ? ' — upcoming translation' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile || !user.emailVerified}
                className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Delete Book Confirmation */}
      <ConfirmDialog
        open={bookToDelete !== null}
        title="Remove book listing?"
        description={`Are you sure you want to remove "${bookToDelete?.title}" from the Pustaka catalogue?`}
        confirmLabel="Remove Book"
        destructive
        busy={actionBusy}
        onConfirm={handleDeleteBook}
        onClose={() => setBookToDelete(null)}
      />

      {/* Approve Borrow / Donation Dialog */}
      <ConfirmDialog
        open={borrowToApprove !== null}
        title={
          borrowToApprove?.requestType === 'donation'
            ? 'Approve Free Donation'
            : 'Approve Borrow Request'
        }
        description={`Approving reserves "${borrowToApprove?.bookTitle}" exclusively for ${borrowToApprove?.borrowerName} so no other reader can double-book this copy.`}
        confirmLabel="Approve & Reserve Book"
        busy={actionBusy}
        onConfirm={handleApproveBorrow}
        onClose={() => setBorrowToApprove(null)}
      >
        <div className="space-y-4">
          {borrowToApprove?.requestType === 'borrow' && (
            <div>
              <label
                htmlFor="approve-days"
                className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
              >
                Borrowing Duration (days)
              </label>
              <input
                id="approve-days"
                type="number"
                min={7}
                max={90}
                value={approveDays}
                onChange={(e) => setApproveDays(Number(e.target.value))}
                className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2 text-sm text-[#F7F4EB]"
              />
            </div>
          )}
          <div>
            <label
              htmlFor="approve-handover"
              className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
            >
              Safe Handover Instructions <span className="text-xs text-[#E8DCC7]/65">(Shared only with requester)</span>
            </label>
            <textarea
              id="approve-handover"
              rows={3}
              maxLength={450}
              value={approveHandoverNote}
              onChange={(e) => setApproveHandoverNote(e.target.value)}
              placeholder="e.g., Let's meet at the Central Library main gate on Sunday at 11 AM."
              className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45"
            />
          </div>
        </div>
      </ConfirmDialog>

      {/* Accept Exchange Dialog */}
      <ConfirmDialog
        open={exchangeToAccept !== null}
        title="Accept Book Exchange"
        description={`Accept "${exchangeToAccept?.offeredBookTitle}" from ${exchangeToAccept?.requesterName} in exchange for "${exchangeToAccept?.requestedBookTitle}".`}
        confirmLabel="Accept Exchange"
        busy={actionBusy}
        onConfirm={handleAcceptExchange}
        onClose={() => setExchangeToAccept(null)}
      >
        <div>
          <label
            htmlFor="accept-ex-note"
            className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
          >
            Handover Arrangement Note
          </label>
          <textarea
            id="accept-ex-note"
            rows={3}
            maxLength={450}
            value={exchangeHandoverNote}
            onChange={(e) => setExchangeHandoverNote(e.target.value)}
            placeholder="Suggest a convenient public location and time to swap books."
            className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45"
          />
        </div>
      </ConfirmDialog>
    </section>
  );
}
