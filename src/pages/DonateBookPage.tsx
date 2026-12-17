import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Mail, Sparkles, Upload } from 'lucide-react';
import { BookCategory, BookCondition, SharingType } from '../types';
import {
  createBookListing,
  getBookById,
  updateBookListing,
} from '../services/bookService';
import { uploadBookCover, validateCoverImageFile } from '../services/storageService';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  INDIAN_STATES_AND_UTS,
  POPULAR_CITIES_BY_STATE,
  SHARING_TYPES,
} from '../utils/indiaLocations';
import {
  DEMO_AUTHORS,
  DEMO_SHARE_BOOK_PRESETS,
  EDITORIAL_IMAGES,
} from '../utils/demoBooks';
import { isDemoId } from '../utils/demoStore';
import { validateIndianPincode } from '../utils/validation';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BookCover } from '../components/BookCover';

const ARCHIVAL_PRESETS = [
  { label: 'Typographic Cloth Cover', url: '' },
  { label: 'Forest Algorithmic', url: EDITORIAL_IMAGES.coverTech },
  { label: 'Botanical Blockprint', url: EDITORIAL_IMAGES.coverLiterature },
  { label: 'Sage Monograph', url: EDITORIAL_IMAGES.coverAcademic },
];

export function DonateBookPage() {
  const [searchParams] = useSearchParams();
  const editBookId = searchParams.get('edit');
  const navigate = useNavigate();
  const { user, profile, authReady, loginAsDemo } = useAuth();
  const { showToast } = useToast();

  const [shareOwnerMode, setShareOwnerMode] = useState<'self' | 'demo_author'>('self');
  const [selectedDemoAuthorUid, setSelectedDemoAuthorUid] = useState(DEMO_AUTHORS[0].uid);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<BookCategory>('Academic Books');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState<BookCondition>('Good');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [isbn, setIsbn] = useState('');
  const [stateName, setStateName] = useState(profile?.state || 'Karnataka');
  const [city, setCity] = useState(profile?.city || '');
  const [pincode, setPincode] = useState(profile?.pincode || '');
  const [sharingType, setSharingType] = useState<SharingType>('Borrowing');
  const [defaultBorrowDays, setDefaultBorrowDays] = useState(14);
  const [existingStatus, setExistingStatus] = useState<
    'Available' | 'Reserved' | 'Borrowed' | 'Exchanged' | 'Donated' | 'Removed'
  >('Available');

  const [uploadingCover, setUploadingCover] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(Boolean(editBookId));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!editBookId && profile) {
      if (profile.state && !city) setStateName(profile.state);
      if (profile.city && !city) setCity(profile.city);
      if (profile.pincode && !pincode) setPincode(profile.pincode);
    }
  }, [profile, editBookId, city, pincode]);

  useEffect(() => {
    if (!editBookId) {
      setLoadingExisting(false);
      return;
    }
    let active = true;
    async function loadExisting() {
      setLoadingExisting(true);
      try {
        const book = await getBookById(editBookId!);
        if (!active) return;
        if (!book) {
          setFormError('Book listing not found.');
          return;
        }
        if (user && book.ownerId !== user.uid) {
          setFormError('You can only edit your own book listings.');
          return;
        }
        setTitle(book.title);
        setAuthor(book.author);
        setCategory(book.category);
        setDescription(book.description);
        setCondition(book.condition);
        setCoverImageUrl(book.coverImageUrl);
        setIsbn(book.isbn);
        setStateName(book.state);
        setCity(book.city);
        setPincode(book.pincode);
        setSharingType(book.sharingType);
        setDefaultBorrowDays(book.defaultBorrowDays || 14);
        setExistingStatus(book.availabilityStatus);
      } catch (err) {
        if (active) setFormError(extractFriendlyErrorMessage(err));
      } finally {
        if (active) setLoadingExisting(false);
      }
    }
    void loadExisting();
    return () => {
      active = false;
    };
  }, [editBookId, user]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setFormError('');

    const validationErr = validateCoverImageFile(file);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setUploadingCover(true);
    try {
      const url = await uploadBookCover(user.uid, file);
      setCoverImageUrl(url);
      showToast('Book cover uploaded to Firebase Storage.', 'success');
    } catch (err) {
      setFormError(extractFriendlyErrorMessage(err));
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    if (!user.emailVerified) {
      setFormError(
        'Please verify your email address from your Dashboard before listing a book.'
      );
      return;
    }
    if (!title.trim()) {
      setFormError('Please enter the book title.');
      return;
    }
    if (!author.trim()) {
      setFormError('Please enter the author name.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setFormError('Please add a brief description (at least 10 characters).');
      return;
    }
    if (!stateName) {
      setFormError('Please select a state or union territory.');
      return;
    }
    if (!city.trim()) {
      setFormError('Please enter your city or district.');
      return;
    }
    const pinErr = validateIndianPincode(pincode);
    if (pinErr) {
      setFormError(pinErr);
      return;
    }

    setSubmitting(true);
    try {
      if (editBookId) {
        await updateBookListing(editBookId, {
          title,
          author,
          description,
          category,
          condition,
          coverImageUrl,
          isbn,
          city,
          state: stateName,
          pincode,
          sharingType,
          availabilityStatus: existingStatus,
          defaultBorrowDays,
        });
        showToast('Book listing updated successfully.', 'success');
        navigate(`/books/${editBookId}`);
      } else {
        const chosenDemoAuthor =
          shareOwnerMode === 'demo_author'
            ? DEMO_AUTHORS.find((a) => a.uid === selectedDemoAuthorUid) || DEMO_AUTHORS[0]
            : null;
        const ownerId = chosenDemoAuthor ? chosenDemoAuthor.uid : user.uid;
        const ownerName = chosenDemoAuthor
          ? chosenDemoAuthor.fullName
          : profile?.fullName || user.displayName || 'Community Reader';
        const ownerEmail = chosenDemoAuthor
          ? chosenDemoAuthor.email
          : user.email || undefined;

        const newBookId = await createBookListing({
          title,
          author,
          description,
          category,
          condition,
          coverImageUrl,
          isbn,
          ownerId,
          ownerName,
          ownerEmail,
          city,
          state: stateName,
          pincode,
          sharingType,
          defaultBorrowDays,
          isDemo: Boolean(chosenDemoAuthor || isDemoId(user.uid)),
        });
        showToast(
          chosenDemoAuthor
            ? `Listed under Demo Author ${chosenDemoAuthor.email}! You can now borrow or explore it.`
            : 'Your book is now live in the Pustaka library!',
          'success'
        );
        navigate(`/books/${newBookId}`);
      }
    } catch (err) {
      setFormError(extractFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loadingExisting) {
    return (
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16 text-center text-sm text-[#E8DCC7]/80">
        Loading form...
      </section>
    );
  }

  if (!user) {
    const selectedDemoAuthor =
      DEMO_AUTHORS.find((a) => a.uid === selectedDemoAuthorUid) || DEMO_AUTHORS[0];

    const handleContinueDemoAuthor = async () => {
      await loginAsDemo(selectedDemoAuthor.uid);
      setShareOwnerMode('self');
      setStateName(selectedDemoAuthor.state);
      setCity(selectedDemoAuthor.city);
      setPincode(selectedDemoAuthor.pincode);
      showToast(
        `Signed in as Demo Author ${selectedDemoAuthor.fullName} (${selectedDemoAuthor.email})`,
        'success'
      );
    };

    return (
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="rounded-[18px] border border-[#E8DCC7]/22 bg-[#16120D]/68 backdrop-blur-md p-8 sm:p-12 text-center shadow-2xl shadow-black/35">
          <h1 className="font-editorial text-3xl font-semibold text-[#F7F4EB]">
            Share a Book with Your Community
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#E8DCC7]/80 max-w-md mx-auto leading-relaxed">
            Sign in with Google or email to donate, lend, or exchange books in real time—or pick a
            Demo Author Gmail below for instant testing.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/auth?mode=register&redirect=/donate"
              className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
            >
              Get Started Free
            </Link>
            <Link
              to="/auth?mode=login&redirect=/donate"
              className="rounded-[12px] border border-[#E8DCC7]/55 bg-[#16120D]/45 px-6 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]"
            >
              Sign In (Google / Demo)
            </Link>
          </div>

          {/* Demo Author Gmail Quick-Start */}
          <div className="mt-8 pt-6 border-t border-[#E8DCC7]/18 text-left max-w-xl mx-auto">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D99A63]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Share Using a Demo Author Gmail
            </p>
            <p className="mt-1 text-xs text-[#E8DCC7]/75 leading-relaxed">
              Pick any preloaded Indian Demo Author Gmail to list a book right away, then sign in
              with Demo User Login (or Google) to test borrowing it.
            </p>
            <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
              <select
                aria-label="Select a Demo Author Gmail"
                value={selectedDemoAuthorUid}
                onChange={(e) => setSelectedDemoAuthorUid(e.target.value)}
                className="flex-1 min-w-0 rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/80 px-3.5 py-2.5 text-xs text-[#F7F4EB] focus:border-[#D99A63] focus:outline-none [color-scheme:dark]"
              >
                {DEMO_AUTHORS.map((a) => (
                  <option key={a.uid} value={a.uid}>
                    {a.fullName} — {a.email} ({a.city}, {a.state})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleContinueDemoAuthor()}
                className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-xs font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap shrink-0"
              >
                Continue as Demo Author
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const suggestedCities = POPULAR_CITIES_BY_STATE[stateName] || [];

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 lg:py-14">
      <div className="pb-8 border-b border-[#E8DCC7]/20">
        {editBookId && (
          <Link
            to={`/books/${editBookId}`}
            className="inline-flex items-center gap-1.5 text-sm text-[#E8DCC7]/75 hover:text-[#F7F4EB] mb-3"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Book Details
          </Link>
        )}
        <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
          {editBookId ? 'Update Listing' : 'Pass Knowledge Forward'}
        </p>
        <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
          {editBookId ? 'Edit Your Book Listing' : 'Donate or Share a Book'}
        </h1>
        <p className="mt-2 text-sm text-[#E8DCC7]/85 max-w-2xl">
          Fill in the book details below. Your phone number and street address are never shown
          publicly—only your city and state appear on the listing.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-[#16120D]/68 backdrop-blur-md rounded-[18px] border border-[#E8DCC7]/22 p-6 sm:p-8 space-y-6 shadow-xl shadow-black/30"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-[12px] border border-[#F29B92]/40 bg-[#4A1C18]/75 px-4 py-3 text-sm text-[#FDE8E6]"
            >
              {formError}
            </div>
          )}

          {!editBookId && (
            <div className="rounded-[14px] border border-[#E8DCC7]/20 bg-[#120E0A]/60 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D99A63]">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Author Account & Demo Gmail Attribution
                  </p>
                  <p className="mt-0.5 text-xs text-[#E8DCC7]/75">
                    List under your own signed-in account (real database), or publish under a Demo
                    Author Gmail so you can immediately borrow it as a reader.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShareOwnerMode('self')}
                  className={`rounded-[10px] border px-3.5 py-2.5 text-left text-xs transition-colors ${
                    shareOwnerMode === 'self'
                      ? 'border-[#D99A63] bg-[#D99A63]/18 text-[#F7F4EB]'
                      : 'border-[#E8DCC7]/20 text-[#E8DCC7]/75 hover:text-[#F7F4EB] hover:bg-white/5'
                  }`}
                >
                  <p className="font-semibold text-[#F7F4EB] truncate">
                    {profile?.fullName || user.displayName || 'Your Account'}
                  </p>
                  <p className="text-[11px] text-[#E8DCC7]/75 truncate">
                    {user.email}
                    {isDemoId(user.uid) ? ' · Active Demo' : ' · Real Firestore'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShareOwnerMode('demo_author');
                    const picked =
                      DEMO_AUTHORS.find((a) => a.uid === selectedDemoAuthorUid) || DEMO_AUTHORS[0];
                    if (!city.trim()) setCity(picked.city);
                    if (!pincode.trim()) setPincode(picked.pincode);
                    setStateName(picked.state);
                  }}
                  className={`rounded-[10px] border px-3.5 py-2.5 text-left text-xs transition-colors ${
                    shareOwnerMode === 'demo_author'
                      ? 'border-[#D99A63] bg-[#D99A63]/18 text-[#F7F4EB]'
                      : 'border-[#E8DCC7]/20 text-[#E8DCC7]/75 hover:text-[#F7F4EB] hover:bg-white/5'
                  }`}
                >
                  <p className="font-semibold text-[#F7F4EB]">Demo Author (Gmail)</p>
                  <p className="text-[11px] text-[#E8DCC7]/75 truncate">
                    List as another Indian demo author so you can borrow it
                  </p>
                </button>
              </div>

              {shareOwnerMode === 'demo_author' && (
                <div className="pt-1 space-y-2.5">
                  <div>
                    <label
                      htmlFor="demo-author-select"
                      className="block text-xs font-medium text-[#E8DCC7]/85 mb-1"
                    >
                      Select Demo Author Gmail
                    </label>
                    <select
                      id="demo-author-select"
                      value={selectedDemoAuthorUid}
                      onChange={(e) => {
                        const nextUid = e.target.value;
                        setSelectedDemoAuthorUid(nextUid);
                        const picked = DEMO_AUTHORS.find((a) => a.uid === nextUid);
                        if (picked) {
                          setStateName(picked.state);
                          setCity(picked.city);
                          setPincode(picked.pincode);
                        }
                      }}
                      className="w-full rounded-[10px] border border-[#E8DCC7]/22 bg-[#16120D]/80 px-3 py-2 text-xs text-[#F7F4EB] focus:border-[#D99A63] focus:outline-none [color-scheme:dark]"
                    >
                      {DEMO_AUTHORS.map((a) => (
                        <option key={a.uid} value={a.uid}>
                          {a.fullName} — {a.email} ({a.city}, {a.state})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#E8DCC7]/70">Quick fill book:</span>
                    {DEMO_SHARE_BOOK_PRESETS.map((preset) => (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() => {
                          setTitle(preset.title);
                          setAuthor(preset.author);
                          setIsbn(preset.isbn);
                          setCategory(preset.category);
                          setCondition(preset.condition);
                          setSharingType(preset.sharingType);
                          setDefaultBorrowDays(preset.borrowDays);
                          setDescription(preset.description);
                          setCity(preset.city);
                          setStateName(preset.state);
                          setPincode(preset.pincode);
                          setCoverImageUrl(preset.coverImageUrl);
                        }}
                        className="rounded-[8px] border border-[#D99A63]/40 bg-[#D99A63]/10 px-2.5 py-1 text-[11px] font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="book-title" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                Book Title <span className="text-[#F29B92]">*</span>
              </label>
              <input
                id="book-title"
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Concepts of Physics — Volume 1"
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-author" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                Author <span className="text-[#F29B92]">*</span>
              </label>
              <input
                id="book-author"
                type="text"
                required
                maxLength={150}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., H. C. Verma"
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-isbn" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                ISBN <span className="text-xs text-[#E8DCC7]/65">(Optional)</span>
              </label>
              <input
                id="book-isbn"
                type="text"
                maxLength={32}
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="e.g., 978-8177091878"
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-category" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                Category <span className="text-[#F29B92]">*</span>
              </label>
              <select
                id="book-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as BookCategory)}
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-3 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
              >
                {BOOK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="book-condition" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                Book Condition <span className="text-[#F29B92]">*</span>
              </label>
              <select
                id="book-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as BookCondition)}
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-3 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
              >
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="book-description"
                className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
              >
                Description <span className="text-[#F29B92]">*</span>
              </label>
              <textarea
                id="book-description"
                rows={4}
                required
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the edition, topics covered, and who would find this book helpful."
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-sharing" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                Sharing Type <span className="text-[#F29B92]">*</span>
              </label>
              <select
                id="book-sharing"
                value={sharingType}
                onChange={(e) => setSharingType(e.target.value as SharingType)}
                className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-3 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
              >
                {SHARING_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {sharingType !== 'Free Donation' && (
              <div>
                <label
                  htmlFor="book-borrow-days"
                  className="block text-sm font-medium text-[#F7F4EB] mb-1.5"
                >
                  Suggested Borrow Period (days)
                </label>
                <select
                  id="book-borrow-days"
                  value={defaultBorrowDays}
                  onChange={(e) => setDefaultBorrowDays(Number(e.target.value))}
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-3.5 py-3 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
                >
                  <option value={7}>7 days</option>
                  <option value={14}>14 days</option>
                  <option value={21}>21 days</option>
                  <option value={30}>30 days</option>
                  <option value={45}>45 days</option>
                  <option value={60}>60 days</option>
                </select>
              </div>
            )}
          </div>

          {/* Location Fields */}
          <div className="pt-4 border-t border-[#E8DCC7]/18">
            <h2 className="font-sans text-sm font-semibold text-[#F7F4EB] mb-4">
              General Handover Location (India)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="book-state" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  State / UT <span className="text-[#F29B92]">*</span>
                </label>
                <select
                  id="book-state"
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
                <label htmlFor="book-city" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  City / District <span className="text-[#F29B92]">*</span>
                </label>
                <input
                  id="book-city"
                  type="text"
                  required
                  list="donate-city-suggestions"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Mysuru"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
                <datalist id="donate-city-suggestions">
                  {suggestedCities.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="book-pincode" className="block text-sm font-medium text-[#F7F4EB] mb-1.5">
                  PIN Code <span className="text-xs text-[#E8DCC7]/65">(Optional)</span>
                </label>
                <input
                  id="book-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="e.g., 560001"
                  className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#120E0A]/75 px-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Cover Upload & Presets */}
          <div className="pt-4 border-t border-[#E8DCC7]/18 space-y-4">
            <h2 className="font-sans text-sm font-semibold text-[#F7F4EB]">Book Cover Image</h2>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-4 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {uploadingCover ? 'Uploading...' : 'Upload Book Cover'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                  className="sr-only"
                />
              </label>
              <span className="text-xs text-[#E8DCC7]/70">JPG, PNG, or WebP · max 2 MB</span>
            </div>

            <div>
              <p className="text-xs text-[#E8DCC7]/75 mb-2">
                Or select an archival cover style:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ARCHIVAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCoverImageUrl(preset.url)}
                    className={`rounded-[10px] border px-3 py-2 text-xs font-medium text-left transition-colors ${
                      coverImageUrl === preset.url
                        ? 'border-[#D99A63] bg-[#D99A63]/20 text-[#F7F4EB]'
                        : 'border-[#E8DCC7]/20 text-[#E8DCC7]/75 hover:text-[#F7F4EB] hover:bg-white/5'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5 mb-1 inline-block mr-1.5" aria-hidden="true" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-end gap-3 border-t border-[#E8DCC7]/18">
            <Link
              to={editBookId ? `/books/${editBookId}` : '/explore'}
              className="rounded-[12px] border border-[#E8DCC7]/25 px-5 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-white/10 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || uploadingCover}
              className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editBookId
                  ? 'Save Changes'
                  : 'List My Book'}
            </button>
          </div>
        </form>

        {/* Live Card Preview */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="rounded-[18px] border border-[#E8DCC7]/20 bg-[#16120D]/68 backdrop-blur-md p-5 shadow-xl shadow-black/30">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63] mb-4">
              Live Shelf Preview
            </p>
            <BookCover
              title={title || 'Your Book Title'}
              author={author || 'Author Name'}
              category={category}
              coverImageUrl={coverImageUrl}
            />
            <div className="mt-4">
              <p className="text-xs text-[#E8DCC7]/75">
                {category} · {condition}
              </p>
              <p className="mt-1 font-editorial text-lg font-semibold text-[#F7F4EB] line-clamp-2">
                {title || 'Your Book Title'}
              </p>
              <p className="mt-0.5 text-sm text-[#E8DCC7]/80">
                by {author || 'Author Name'}
              </p>
              <p className="mt-3 pt-3 border-t border-[#E8DCC7]/15 text-xs text-[#E8DCC7]/75">
                {city || 'City'}, {stateName} · {sharingType}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
