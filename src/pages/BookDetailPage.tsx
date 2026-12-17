import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Flag, MapPin, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Book, BorrowRequestType } from '../types';
import { getBookById, listBooksByOwner } from '../services/bookService';
import { createBorrowRequest } from '../services/borrowService';
import { createExchangeRequest } from '../services/exchangeService';
import { createBookReport } from '../services/reportService';
import { updateUserProfile } from '../services/userService';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';
import { formatDateIN } from '../utils/indiaLocations';
import { DEMO_AUTHORS, DEMO_READER_ACCOUNT } from '../utils/demoBooks';
import { getBookOwnerEmail } from '../utils/demoStore';
import { validateIndianMobile } from '../utils/validation';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BookCover } from '../components/BookCover';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function BookDetailPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const { user, profile, isDemoSession, loginAsDemo, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [book, setBook] = useState<Book | null>(null);
  const [myEligibleBooks, setMyEligibleBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Borrow / Donation modal state
  const [requestModalType, setRequestModalType] = useState<BorrowRequestType | null>(null);
  const [borrowDays, setBorrowDays] = useState(14);
  const [borrowerPhone, setBorrowerPhone] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Exchange modal state
  const [exchangeModalOpen, setExchangeModalOpen] = useState(false);
  const [selectedOfferedBookId, setSelectedOfferedBookId] = useState('');
  const [exchangeNote, setExchangeNote] = useState('');
  const [submittingExchange, setSubmittingExchange] = useState(false);

  // Report modal state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadBook = useCallback(async () => {
    if (!bookId) return;
    setLoading(true);
    setError('');
    try {
      const data = await getBookById(bookId);
      setBook(data);
      if (data?.defaultBorrowDays) {
        setBorrowDays(data.defaultBorrowDays);
      }
    } catch (err) {
      setError(extractFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    void loadBook();
  }, [loadBook]);

  useEffect(() => {
    if (profile?.mobileNumber) {
      setBorrowerPhone(profile.mobileNumber);
    }
  }, [profile?.mobileNumber]);

  useEffect(() => {
    if (!user?.uid) {
      setMyEligibleBooks([]);
      return;
    }
    listBooksByOwner(user.uid)
      .then((list) => {
        const eligible = list.filter(
          (b) => b.availabilityStatus === 'Available' && b.isPublic && b.bookId !== bookId
        );
        setMyEligibleBooks(eligible);
        if (eligible.length > 0 && !selectedOfferedBookId) {
          setSelectedOfferedBookId(eligible[0].bookId);
        }
      })
      .catch(() => {
        setMyEligibleBooks([]);
      });
  }, [user?.uid, bookId, selectedOfferedBookId]);

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-4 aspect-[3/4] rounded-[16px] bg-[#16120D]/60 border border-[#E8DCC7]/18" />
          <div className="lg:col-span-8 space-y-4">
            <div className="h-4 w-32 rounded bg-[#E8DCC7]/20" />
            <div className="h-10 w-3/4 rounded bg-[#E8DCC7]/20" />
            <div className="h-5 w-48 rounded bg-[#E8DCC7]/15" />
            <div className="h-32 w-full rounded bg-[#E8DCC7]/15" />
          </div>
        </div>
      </section>
    );
  }

  if (error || !book) {
    return (
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16 text-center">
        <div className="rounded-[18px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-8 sm:p-12">
          <h1 className="font-editorial text-3xl font-semibold text-[#F7F4EB]">
            {error ? 'Unable to load this book' : 'Book not found'}
          </h1>
          <p className="mt-2 text-sm text-[#E8DCC7]/80">
            {error || 'This listing may have been removed by its owner or administrator.'}
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-flex items-center gap-2 rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Catalogue
          </Link>
        </div>
      </section>
    );
  }

  const isOwnBook = Boolean(user && book.ownerId === user.uid);
  const ownerEmail = getBookOwnerEmail(book);
  const isAvailable = book.availabilityStatus === 'Available';
  const canBorrow =
    book.sharingType === 'Borrowing' || book.sharingType === 'Donation or Borrowing';
  const canClaimDonation =
    book.sharingType === 'Free Donation' || book.sharingType === 'Donation or Borrowing';
  const canExchange = book.sharingType === 'Exchange';

  const requireVerifiedUser = (): boolean => {
    if (!user) {
      showToast('Sign in with Google or Demo User Login to submit a request.', 'info');
      navigate(`/auth?mode=login&redirect=${encodeURIComponent(`/books/${book.bookId}`)}`);
      return false;
    }
    if (!user.emailVerified) {
      showToast('Please verify your email address from your Dashboard before requesting books.', 'error');
      return false;
    }
    return true;
  };

  const handleConfirmBorrowOrDonation = async () => {
    if (!user || !requestModalType) return;
    const cleanedPhone = borrowerPhone.trim();
    if (requestModalType === 'borrow' && cleanedPhone) {
      const phoneErr = validateIndianMobile(cleanedPhone);
      if (phoneErr) {
        showToast(phoneErr, 'error');
        return;
      }
    }

    setSubmittingRequest(true);
    try {
      await createBorrowRequest({
        book,
        requestType: requestModalType,
        borrowerId: user.uid,
        borrowerName: profile?.fullName || user.displayName || 'Community Reader',
        borrowerPhone: requestModalType === 'borrow' ? cleanedPhone : '',
        borrowDays: requestModalType === 'donation' ? 0 : borrowDays,
        note: requestNote,
      });

      if (
        requestModalType === 'borrow' &&
        cleanedPhone &&
        profile &&
        cleanedPhone !== profile.mobileNumber
      ) {
        void updateUserProfile(user.uid, {
          fullName: profile.fullName,
          mobileNumber: cleanedPhone,
          city: profile.city,
          state: profile.state,
          pincode: profile.pincode,
          profileImage: profile.profileImage,
          preferredLanguage: profile.preferredLanguage,
          contactPreference: profile.contactPreference,
        })
          .then(() => refreshProfile())
          .catch(() => {});
      }

      setRequestModalType(null);
      setRequestNote('');
      showToast(
        requestModalType === 'donation'
          ? 'Donation request sent! The donor has been notified.'
          : 'Borrow request sent! The owner has been notified.',
        'success'
      );
      navigate('/dashboard?tab=requests');
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleConfirmExchange = async () => {
    if (!user) return;
    const offeredBook = myEligibleBooks.find((b) => b.bookId === selectedOfferedBookId);
    if (!offeredBook) {
      showToast('Please select one of your available books to offer.', 'error');
      return;
    }
    setSubmittingExchange(true);
    try {
      await createExchangeRequest({
        requestedBook: book,
        offeredBook,
        requesterId: user.uid,
        requesterName: profile?.fullName || user.displayName || 'Community Reader',
        note: exchangeNote,
      });
      setExchangeModalOpen(false);
      setExchangeNote('');
      showToast('Exchange proposal sent! The book owner has been notified.', 'success');
      navigate('/dashboard?tab=exchanges');
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setSubmittingExchange(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!user) return;
    setSubmittingReport(true);
    try {
      await createBookReport({
        reportedBy: user.uid,
        reporterName: profile?.fullName || user.displayName || 'Community Member',
        bookId: book.bookId,
        bookTitle: book.title,
        reason: reportReason,
      });
      setReportModalOpen(false);
      setReportReason('');
      showToast('Report submitted for administrator review. Thank you.', 'success');
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 lg:py-14">
      <Link
        to="/explore"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#E8DCC7]/80 hover:text-[#F7F4EB] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Explore Books
      </Link>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Cover Presentation */}
        <div className="lg:col-span-4">
          <div className="rounded-[18px] bg-[#16120D]/62 backdrop-blur-md border border-[#E8DCC7]/20 p-5 shadow-xl shadow-black/30">
            <BookCover
              title={book.title}
              author={book.author}
              category={book.category}
              coverImageUrl={book.coverImageUrl}
              size="lg"
            />
          </div>
        </div>

        {/* Right: Editorial Accession Detail */}
        <div className="lg:col-span-8 rounded-[18px] bg-[#16120D]/58 backdrop-blur-md border border-[#E8DCC7]/20 p-6 sm:p-8 shadow-xl shadow-black/25">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#E8DCC7]/75">
            <span>{book.category}</span>
            <span aria-hidden="true">·</span>
            <span>{book.sharingType}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold ${isAvailable ? 'text-[#A7C9B0]' : 'text-[#D99A63]'}`}
            >
              {book.availabilityStatus}
            </span>
            {book.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#D99A63]">Sample Demo Record</span>
              </>
            )}
          </div>

          <h1 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] leading-tight">
            {book.title}
          </h1>
          <p className="mt-2 text-lg text-[#E8DCC7]/80">by {book.author}</p>

          <p className="mt-6 text-base text-[#E8DCC7]/90 leading-relaxed max-w-2xl">
            {book.description}
          </p>

          {/* Accession Metadata Definition List */}
          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 border-y border-[#E8DCC7]/18 py-6 text-sm">
            <div>
              <dt className="text-xs text-[#E8DCC7]/65">Book Condition</dt>
              <dd className="mt-1 font-medium text-[#F7F4EB]">{book.condition}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#E8DCC7]/65">Location</dt>
              <dd className="mt-1 font-medium text-[#F7F4EB] inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#A7C9B0]" aria-hidden="true" />
                {book.city}, {book.state}
                {book.pincode ? ` (${book.pincode})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#E8DCC7]/65">Shared By</dt>
              <dd className="mt-1 font-medium text-[#F7F4EB]">
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="h-4 w-4 text-[#A7C9B0]" aria-hidden="true" />
                  {book.ownerName}
                </span>
                {ownerEmail && (
                  <span className="block mt-0.5 text-xs text-[#D99A63] break-all">
                    {ownerEmail}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#E8DCC7]/65">ISBN</dt>
              <dd className="mt-1 font-medium text-[#F7F4EB] tabular-nums">
                {book.isbn || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#E8DCC7]/65">Sharing Mode</dt>
              <dd className="mt-1 font-medium text-[#F7F4EB]">
                {book.sharingType}
                {canBorrow && book.defaultBorrowDays > 0
                  ? ` (Suggested ${book.defaultBorrowDays} days)`
                  : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#E8DCC7]/65">Listed On</dt>
              <dd className="mt-1 font-medium text-[#F7F4EB]">
                {formatDateIN(book.createdAt?.toDate())}
              </dd>
            </div>
          </dl>

          {/* Action Block */}
          <div className="mt-8">
            {isOwnBook ? (
              <div className="rounded-[14px] border border-[#E8DCC7]/20 bg-white/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#F7F4EB]">This is your book listing</p>
                  <p className="mt-0.5 text-xs text-[#E8DCC7]/75">
                    You cannot borrow or exchange your own book. Edit details or review incoming
                    requests from your dashboard.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {isDemoSession && isAvailable && (
                    <button
                      type="button"
                      onClick={() => {
                        const switchTarget =
                          book.ownerId === DEMO_READER_ACCOUNT.uid
                            ? DEMO_AUTHORS[0]
                            : DEMO_READER_ACCOUNT;
                        void loginAsDemo(switchTarget.uid).then(() => {
                          showToast(
                            `Switched to ${switchTarget.fullName} (${switchTarget.email}) so you can test borrowing.`,
                            'success'
                          );
                        });
                      }}
                      className="rounded-[12px] border border-[#D99A63]/55 bg-[#D99A63]/15 px-3.5 py-2.5 text-xs font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] transition-colors whitespace-nowrap"
                    >
                      Switch to Demo Reader
                    </button>
                  )}
                  <Link
                    to={`/donate?edit=${book.bookId}`}
                    className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-4 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors whitespace-nowrap"
                  >
                    Edit Listing
                  </Link>
                  <Link
                    to="/dashboard?tab=requests"
                    className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-4 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
                  >
                    View Requests
                  </Link>
                </div>
              </div>
            ) : !isAvailable ? (
              <div className="rounded-[14px] border border-[#D99A63]/35 bg-[#2B2014]/75 p-5">
                <p className="text-sm font-semibold text-[#F7F4EB]">
                  Currently unavailable ({book.availabilityStatus})
                </p>
                <p className="mt-1 text-sm text-[#E8DCC7]/80">
                  This copy is currently {book.availabilityStatus.toLowerCase()}. Check back later
                  or browse similar titles in {book.category}.
                </p>
                <Link
                  to={`/explore?category=${encodeURIComponent(book.category)}`}
                  className="mt-4 inline-flex items-center rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-4 py-2 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors"
                >
                  Explore similar {book.category}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  {canBorrow && (
                    <button
                      type="button"
                      onClick={() => {
                        if (requireVerifiedUser()) setRequestModalType('borrow');
                      }}
                      className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors"
                    >
                      Request to Borrow
                    </button>
                  )}

                  {canClaimDonation && (
                    <button
                      type="button"
                      onClick={() => {
                        if (requireVerifiedUser()) setRequestModalType('donation');
                      }}
                      className={
                        canBorrow
                          ? 'rounded-[12px] border border-[#E8DCC7]/55 bg-[#16120D]/45 px-6 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors'
                          : 'rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors'
                      }
                    >
                      Request Free Donation
                    </button>
                  )}

                  {canExchange && (
                    <button
                      type="button"
                      onClick={() => {
                        if (requireVerifiedUser()) setExchangeModalOpen(true);
                      }}
                      className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors"
                    >
                      Request Book Exchange
                    </button>
                  )}
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#E8DCC7]/75 pt-2">
                  <ShieldCheck className="h-4 w-4 text-[#A7C9B0] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Privacy first: Personal phone numbers and home addresses are never shown on
                    listings. Once approved, coordinate a safe handover at a public library,
                    campus, or community space.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Report Action */}
          {!isOwnBook && (
            <div className="mt-8 pt-6 border-t border-[#E8DCC7]/18">
              <button
                type="button"
                onClick={() => {
                  if (requireVerifiedUser()) setReportModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8DCC7]/70 hover:text-[#F29B92] transition-colors"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                Report an issue with this listing
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Borrow / Donation Confirmation Dialog */}
      <ConfirmDialog
        open={requestModalType !== null}
        title={
          requestModalType === 'donation'
            ? 'Confirm Free Donation Request'
            : 'Confirm Borrow Request'
        }
        description={
          requestModalType === 'donation'
            ? `Request "${book.title}" as a free community donation from ${book.ownerName}. No return is required once the donor approves and hands over the book.`
            : `Request to borrow "${book.title}" from ${book.ownerName}. Once approved, you will coordinate a safe local handover in ${book.city}.`
        }
        confirmLabel={
          requestModalType === 'donation' ? 'Submit Donation Request' : 'Submit Borrow Request'
        }
        busy={submittingRequest}
        onConfirm={handleConfirmBorrowOrDonation}
        onClose={() => setRequestModalType(null)}
      >
        <div className="space-y-4">
          {requestModalType === 'borrow' && (
            <>
              <div>
                <label
                  htmlFor="borrow-duration"
                  className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                >
                  Preferred Borrowing Duration (days)
                </label>
                <select
                  id="borrow-duration"
                  value={borrowDays}
                  onChange={(e) => setBorrowDays(Number(e.target.value))}
                  className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2.5 text-sm text-[#F7F4EB] [color-scheme:dark]"
                >
                  <option value={7}>7 days (1 week)</option>
                  <option value={14}>14 days (2 weeks)</option>
                  <option value={21}>21 days (3 weeks)</option>
                  <option value={30}>30 days (1 month)</option>
                  <option value={45}>45 days</option>
                  <option value={60}>60 days (2 months)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="borrower-phone"
                  className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                >
                  Your Mobile Number (India){' '}
                  <span className="text-xs text-[#E8DCC7]/65">(Shared only if overdue)</span>
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D99A63]"
                    aria-hidden="true"
                  />
                  <input
                    id="borrower-phone"
                    type="tel"
                    value={borrowerPhone}
                    onChange={(e) => setBorrowerPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 pl-10 pr-3.5 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#D99A63] focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#E8DCC7]/65 leading-relaxed">
                  Kept private while your borrow is on time. The book owner can only view and call
                  this number if the book is overdue or not marked returned.
                </p>
              </div>
            </>
          )}
          <div>
            <label htmlFor="request-note" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
              Message for {book.ownerName} <span className="text-xs text-[#E8DCC7]/65">(Optional)</span>
            </label>
            <textarea
              id="request-note"
              rows={3}
              maxLength={450}
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder="e.g., I'm a college student in Indiranagar and can meet near the metro station or public library on Saturday."
              className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
            />
          </div>
        </div>
      </ConfirmDialog>

      {/* Book Exchange Proposal Dialog */}
      <ConfirmDialog
        open={exchangeModalOpen}
        title="Propose a Book Exchange"
        description={`Select one of your available books to offer in exchange for "${book.title}".`}
        confirmLabel="Send Exchange Proposal"
        busy={submittingExchange}
        onConfirm={handleConfirmExchange}
        onClose={() => setExchangeModalOpen(false)}
      >
        {myEligibleBooks.length === 0 ? (
          <div className="rounded-[12px] border border-[#D99A63]/35 bg-[#2B2014]/75 p-4 text-sm text-[#F7F4EB]">
            <p className="font-medium">You don’t have an available book listed yet.</p>
            <p className="mt-1 text-xs text-[#E8DCC7]/80">
              To propose an exchange, first list one of your own books on Pustaka.
            </p>
            <Link
              to="/donate"
              className="mt-3 inline-flex rounded-[10px] bg-[#D99A63] px-4 py-2 text-xs font-semibold text-[#16120D]"
            >
              List a Book Now
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="offered-book"
                className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
              >
                Your Book to Offer
              </label>
              <select
                id="offered-book"
                value={selectedOfferedBookId}
                onChange={(e) => setSelectedOfferedBookId(e.target.value)}
                className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2.5 text-sm text-[#F7F4EB] [color-scheme:dark]"
              >
                {myEligibleBooks.map((myBook) => (
                  <option key={myBook.bookId} value={myBook.bookId}>
                    {myBook.title} — {myBook.author} ({myBook.condition})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="exchange-note"
                className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
              >
                Note for {book.ownerName} <span className="text-xs text-[#E8DCC7]/65">(Optional)</span>
              </label>
              <textarea
                id="exchange-note"
                rows={3}
                maxLength={450}
                value={exchangeNote}
                onChange={(e) => setExchangeNote(e.target.value)}
                placeholder="Share preferred area or weekend availability for the handover."
                className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
              />
            </div>
          </div>
        )}
      </ConfirmDialog>

      {/* Report Listing Dialog */}
      <ConfirmDialog
        open={reportModalOpen}
        title="Report Listing"
        description="Flag inaccurate, inappropriate, or misleading listings for community administrators to review."
        confirmLabel="Submit Report"
        destructive
        busy={submittingReport}
        onConfirm={handleSubmitReport}
        onClose={() => setReportModalOpen(false)}
      >
        <div>
          <label htmlFor="report-reason" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
            Reason for reporting <span className="text-[#F29B92]">*</span>
          </label>
          <textarea
            id="report-reason"
            rows={3}
            maxLength={450}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the issue clearly (minimum 5 characters)..."
            className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
          />
        </div>
      </ConfirmDialog>
    </section>
  );
}
