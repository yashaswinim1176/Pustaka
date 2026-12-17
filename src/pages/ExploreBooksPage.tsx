import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Search, SlidersHorizontal, X } from 'lucide-react';
import { Book } from '../types';
import { listPublicBooks, seedDemoBooks } from '../services/bookService';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  INDIAN_STATES_AND_UTS,
  SHARING_TYPES,
} from '../utils/indiaLocations';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BookCard } from '../components/BookCard';
import { ScrollReveal } from '../components/ScrollReveal';

const PAGE_SIZE = 12;

export function ExploreBooksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || 'All');
  const [stateFilter, setStateFilter] = useState(searchParams.get('state') || 'All');
  const [cityFilter, setCityFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('All');
  const [sharingFilter, setSharingFilter] = useState(searchParams.get('sharing') || 'All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'recent' | 'alpha'>('recent');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await listPublicBooks(150);
      setBooks(items);
    } catch (err) {
      setError(extractFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBooks();
  }, [fetchBooks]);

  const filteredBooks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const cityQ = cityFilter.trim().toLowerCase();

    const matched = books.filter((b) => {
      if (q) {
        const hay = `${b.title} ${b.author} ${b.category} ${b.city} ${b.state}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categoryFilter !== 'All' && b.category !== categoryFilter) return false;
      if (stateFilter !== 'All' && b.state !== stateFilter) return false;
      if (cityQ && !b.city.toLowerCase().includes(cityQ)) return false;
      if (conditionFilter !== 'All' && b.condition !== conditionFilter) return false;
      if (sharingFilter !== 'All' && b.sharingType !== sharingFilter) return false;
      if (availabilityFilter !== 'All' && b.availabilityStatus !== availabilityFilter) return false;
      return true;
    });

    if (sortBy === 'alpha') {
      return [...matched].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...matched].sort(
      (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
    );
  }, [
    books,
    searchTerm,
    categoryFilter,
    stateFilter,
    cityFilter,
    conditionFilter,
    sharingFilter,
    availabilityFilter,
    sortBy,
  ]);

  const hasActiveFilters =
    searchTerm !== '' ||
    categoryFilter !== 'All' ||
    stateFilter !== 'All' ||
    cityFilter !== '' ||
    conditionFilter !== 'All' ||
    sharingFilter !== 'All' ||
    availabilityFilter !== 'All';

  const resetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('All');
    setStateFilter('All');
    setCityFilter('');
    setConditionFilter('All');
    setSharingFilter('All');
    setAvailabilityFilter('All');
    setVisibleCount(PAGE_SIZE);
    setSearchParams({});
  };

  const handleSeedDemo = async () => {
    if (!user) {
      showToast('Please sign in to seed sample books for testing.', 'info');
      return;
    }
    if (!user.emailVerified) {
      showToast('Please verify your email address before seeding demo records.', 'error');
      return;
    }
    setSeeding(true);
    try {
      const count = await seedDemoBooks(
        user.uid,
        profile?.fullName || user.displayName || 'Community Tester'
      );
      showToast(
        count > 0
          ? `Added ${count} clearly marked sample books to Firestore.`
          : 'Sample books are already loaded.',
        'success'
      );
      await fetchBooks();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const visibleBooks = filteredBooks.slice(0, visibleCount);
  const demoCount = books.filter((b) => b.isDemo).length;

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 lg:py-14">
      <ScrollReveal immediate className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E8DCC7]/20">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
            Community Catalogue
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Explore Books
          </h1>
          <p className="mt-2 text-sm text-[#E8DCC7]/85">
            Search books available to borrow, claim as a free donation, or exchange across India.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/donate"
            className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
          >
            Share a Book
          </Link>
        </div>
      </ScrollReveal>

      {/* Search & Controls Bar */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E8DCC7]/60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Search books by title, author, or category"
              placeholder="Search by title, author, category, or city..."
              className="w-full rounded-[12px] border border-[#E8DCC7]/20 bg-[#16120D]/68 backdrop-blur-md pl-11 pr-4 py-3 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/50 focus:border-[#A7C9B0] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Sort books"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'alpha')}
              className="rounded-[12px] border border-[#E8DCC7]/20 bg-[#16120D]/75 backdrop-blur-md px-4 py-3 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
            >
              <option value="recent">Recently Added</option>
              <option value="alpha">Alphabetical (A–Z)</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFiltersMobile((v) => !v)}
              className="lg:hidden inline-flex items-center gap-2 rounded-[12px] border border-[#E8DCC7]/20 bg-[#16120D]/68 backdrop-blur-md px-4 py-3 text-sm font-medium text-[#F7F4EB]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div
          className={`${
            showFiltersMobile ? 'grid' : 'hidden lg:grid'
          } grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-[14px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-4`}
        >
          <div>
            <label htmlFor="filter-category" className="block text-xs text-[#E8DCC7]/75 mb-1">
              Category
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-[10px] border border-[#E8DCC7]/20 bg-[#120E0A]/75 px-3 py-2 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
            >
              <option value="All">All Categories</option>
              {BOOK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-state" className="block text-xs text-[#E8DCC7]/75 mb-1">
              State / UT
            </label>
            <select
              id="filter-state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-[10px] border border-[#E8DCC7]/20 bg-[#120E0A]/75 px-3 py-2 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
            >
              <option value="All">All India</option>
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-city" className="block text-xs text-[#E8DCC7]/75 mb-1">
              City
            </label>
            <input
              id="filter-city"
              type="text"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Any city"
              className="w-full rounded-[10px] border border-[#E8DCC7]/20 bg-[#120E0A]/75 px-3 py-2 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-condition" className="block text-xs text-[#E8DCC7]/75 mb-1">
              Condition
            </label>
            <select
              id="filter-condition"
              value={conditionFilter}
              onChange={(e) => {
                setConditionFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-[10px] border border-[#E8DCC7]/20 bg-[#120E0A]/75 px-3 py-2 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
            >
              <option value="All">Any Condition</option>
              {BOOK_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sharing" className="block text-xs text-[#E8DCC7]/75 mb-1">
              Sharing Type
            </label>
            <select
              id="filter-sharing"
              value={sharingFilter}
              onChange={(e) => {
                setSharingFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-[10px] border border-[#E8DCC7]/20 bg-[#120E0A]/75 px-3 py-2 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
            >
              <option value="All">All Types</option>
              {SHARING_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-availability" className="block text-xs text-[#E8DCC7]/75 mb-1">
              Availability
            </label>
            <select
              id="filter-availability"
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-[10px] border border-[#E8DCC7]/20 bg-[#120E0A]/75 px-3 py-2 text-sm text-[#F7F4EB] focus:border-[#A7C9B0] focus:outline-none [color-scheme:dark]"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available Now</option>
              <option value="Reserved">Reserved</option>
              <option value="Borrowed">Borrowed</option>
              <option value="Exchanged">Exchanged</option>
              <option value="Donated">Donated</option>
            </select>
          </div>
        </div>

        {/* Summary & Reset Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E8DCC7]/80">
          <p className="tabular-nums">
            Showing {visibleBooks.length} of {filteredBooks.length}{' '}
            {filteredBooks.length === 1 ? 'book' : 'books'}
            {demoCount > 0 && ` (includes ${demoCount} clearly labelled sample books)`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#D99A63] hover:underline"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mt-8 rounded-[14px] border border-[#F29B92]/40 bg-[#4A1C18]/75 backdrop-blur-md p-5 text-sm text-[#FDE8E6]"
        >
          <p className="font-medium">Could not load catalogue</p>
          <p className="mt-1">{error}</p>
          <button
            type="button"
            onClick={() => void fetchBooks()}
            className="mt-3 rounded-[10px] border border-[#F29B92]/50 px-4 py-1.5 text-xs font-medium hover:bg-white/10 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Grid / Loading / Empty */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="rounded-[16px] border border-[#E8DCC7]/18 bg-[#16120D]/58 backdrop-blur-md p-4 animate-pulse"
            >
              <div className="aspect-[3/4] rounded-[12px] bg-[#E8DCC7]/15" />
              <div className="mt-4 h-3 w-24 rounded bg-[#E8DCC7]/20" />
              <div className="mt-2 h-5 w-3/4 rounded bg-[#E8DCC7]/20" />
              <div className="mt-2 h-3.5 w-1/2 rounded bg-[#E8DCC7]/15" />
            </div>
          ))}
        </div>
      ) : visibleBooks.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleBooks.map((book, idx) => (
              <ScrollReveal key={book.bookId} delay={Math.min((idx % 4) * 0.05, 0.2)}>
                <BookCard book={book} currentUserId={user?.uid} />
              </ScrollReveal>
            ))}
          </div>

          {visibleCount < filteredBooks.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="rounded-[12px] border border-[#E8DCC7]/55 bg-[#16120D]/55 backdrop-blur-md px-6 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors"
              >
                Load More Books ({filteredBooks.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-10 rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md px-6 py-16 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#D99A63]" aria-hidden="true" />
          <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#F7F4EB]">
            {hasActiveFilters ? 'No books match your filters' : 'No books listed yet'}
          </h2>
          <p className="mt-2 text-sm text-[#E8DCC7]/80 max-w-md mx-auto leading-relaxed">
            {hasActiveFilters
              ? 'Try widening your search, clearing a city filter, or browsing all Indian states.'
              : 'Share a book from your own shelf, or seed sample community books across India into Firestore for testing.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors"
              >
                Reset Filters
              </button>
            ) : (
              <>
                <Link
                  to="/donate"
                  className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors"
                >
                  List a Book
                </Link>
                {user ? (
                  <button
                    type="button"
                    onClick={handleSeedDemo}
                    disabled={seeding}
                    className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-5 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors disabled:opacity-50"
                  >
                    {seeding ? 'Seeding Sample Books...' : 'Seed 24 India Sample Books'}
                  </button>
                ) : (
                  <Link
                    to="/auth?mode=login"
                    className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-5 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors"
                  >
                    Sign In to Seed Sample Books
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
