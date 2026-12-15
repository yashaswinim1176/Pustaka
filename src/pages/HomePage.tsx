import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Book, CommunityStats } from '../types';
import { listPublicBooks } from '../services/bookService';
import { getCommunityStats } from '../services/statsService';
import { BOOK_CATEGORIES } from '../utils/indiaLocations';
import { EDITORIAL_IMAGES } from '../utils/demoBooks';
import { useAuth } from '../contexts/AuthContext';
import { BookCard } from '../components/BookCard';

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Discover a Book',
    description:
      'Browse textbooks, exam guides, literature, and stories shared by readers across your city and state.',
  },
  {
    number: '02',
    title: 'Request or Exchange',
    description:
      'Send a borrow request, claim a free donation, or offer one of your own books for a fair exchange.',
  },
  {
    number: '03',
    title: 'Read and Return',
    description:
      'Coordinate a safe public handover, enjoy your book, and return borrowed titles so another reader can learn.',
  },
];

const CATEGORY_SUBTITLES: Record<string, string> = {
  'Academic Books': 'University textbooks, science, and mathematics',
  'Computer Science & Technology': 'Python, Java, DBMS, algorithms, and systems',
  Fiction: 'Novels, short stories, and contemporary writing',
  'Non-Fiction': 'Biographies, history, essays, and science',
  'Competitive Examinations': 'UPSC, GATE, JEE, NEET, SSC, and state exams',
  "Children's Books": 'Illustrated tales, folktales, and early readers',
  Literature: 'Indian and world classics, poetry, and drama',
  'Self-Development': 'Study habits, communication, and life skills',
};

export function HomePage() {
  const { user } = useAuth();
  const [featuredBooks, setFeaturedBooks] = useState<Book[]>([]);
  const [stats, setStats] = useState<CommunityStats>({
    totalBooksShared: 0,
    activeReaders: 0,
    booksDonated: 0,
    successfulExchanges: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [books, liveStats] = await Promise.all([
          listPublicBooks(8).catch(() => []),
          getCommunityStats().catch(() => ({
            totalBooksShared: 0,
            activeReaders: 0,
            booksDonated: 0,
            successfulExchanges: 0,
          })),
        ]);
        if (!active) return;
        setFeaturedBooks(books.slice(0, 4));
        setStats(liveStats);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">
              Community Digital Public Library · India
            </p>
            <h1 className="mt-4 font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#252B26] leading-[1.1] tracking-tight">
              Every Book Deserves Another Reader.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#777D76] leading-relaxed max-w-xl">
              Discover, borrow, donate, and exchange books with readers across your community.
              Share knowledge and make learning accessible to everyone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/explore"
                className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#244C3A] px-6 py-3.5 text-sm font-medium text-white hover:bg-[#1B3A2C] transition-colors whitespace-nowrap"
              >
                Explore Books
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center justify-center rounded-[14px] border border-[#244C3A] bg-transparent px-6 py-3.5 text-sm font-medium text-[#244C3A] hover:bg-[#244C3A] hover:text-white transition-colors whitespace-nowrap"
              >
                Share a Book
              </Link>
            </div>

            <p className="mt-8 pt-6 border-t border-[#E8E7DF] text-sm text-[#777D76]">
              Free to join · Zero rental fees (₹0) · Safe local handovers across all Indian states
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-[18px] border border-[#E8E7DF] bg-[#E8DCC7]">
              <img
                src={EDITORIAL_IMAGES.heroLibrary}
                alt="Readers in a sunlit Indian community reading room surrounded by stacked books on a wooden table"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW PUSTAKA WORKS */}
      <section className="border-y border-[#E8E7DF] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">
              Simple by Design
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#252B26]">
              How Pustaka Works
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.number}
                className="pt-6 border-t border-[#E8E7DF] flex flex-col justify-between"
              >
                <div>
                  <span className="font-editorial text-3xl font-semibold text-[#D99A63] tabular-nums">
                    {step.number}
                  </span>
                  <h3 className="mt-3 font-editorial text-xl font-semibold text-[#252B26]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#777D76] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED BOOKS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">
              Community Shelf
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#252B26]">
              Recently Shared Books
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#244C3A] hover:underline whitespace-nowrap"
          >
            Browse full catalogue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="rounded-[16px] border border-[#E8E7DF] bg-white p-4 animate-pulse"
              >
                <div className="aspect-[3/4] rounded-[12px] bg-[#E8DCC7]/60" />
                <div className="mt-4 h-3 w-24 rounded bg-[#E8E7DF]" />
                <div className="mt-2 h-5 w-3/4 rounded bg-[#E8E7DF]" />
                <div className="mt-2 h-3.5 w-1/2 rounded bg-[#E8E7DF]" />
              </div>
            ))}
          </div>
        ) : featuredBooks.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredBooks.map((book) => (
              <BookCard key={book.bookId} book={book} currentUserId={user?.uid} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-[16px] border border-[#E8E7DF] bg-white px-6 py-14 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-[#6F9277]" aria-hidden="true" />
            <h3 className="mt-4 font-editorial text-2xl font-semibold text-[#252B26]">
              The community shelf is waiting for its first books
            </h3>
            <p className="mt-2 text-sm text-[#777D76] max-w-md mx-auto leading-relaxed">
              Be the first reader to list a book for borrowing, donation, or exchange—or visit the
              Explore page to load the sample testing catalogue.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/donate"
                className="rounded-[12px] bg-[#244C3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1B3A2C] transition-colors"
              >
                Share the First Book
              </Link>
              <Link
                to="/explore"
                className="rounded-[12px] border border-[#244C3A] px-5 py-2.5 text-sm font-medium text-[#244C3A] hover:bg-[#F7F4EB] transition-colors"
              >
                Open Catalogue
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 4. EXPLORE CATEGORIES */}
      <section className="border-t border-[#E8E7DF] bg-[#EFEADF]/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">
              Curated Subjects
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#252B26]">
              Explore Categories
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BOOK_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/explore?category=${encodeURIComponent(category)}`}
                className="group rounded-[14px] border border-[#E8E7DF] bg-white p-5 transition-colors hover:border-[#244C3A]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-editorial text-lg font-semibold text-[#252B26] group-hover:text-[#244C3A] transition-colors">
                    {category}
                  </h3>
                  <ArrowRight
                    className="h-4 w-4 text-[#777D76] group-hover:text-[#244C3A] group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-xs text-[#777D76] leading-relaxed">
                  {CATEGORY_SUBTITLES[category]}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. COMMUNITY IMPACT (Real Firestore Counts Only) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E8E7DF]">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">
              Live Community Ledger
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#252B26]">
              Community Impact
            </h2>
          </div>
          <p className="text-sm text-[#777D76] max-w-md">
            Real counts from community members and verified listings in Firestore. Sample demo
            books are excluded from these totals.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Books Shared', value: stats.totalBooksShared },
            { label: 'Active Readers', value: stats.activeReaders },
            { label: 'Books Donated', value: stats.booksDonated },
            { label: 'Successful Exchanges', value: stats.successfulExchanges },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-[16px] border border-[#E8E7DF] bg-white p-6"
            >
              <p className="font-editorial text-4xl sm:text-5xl font-semibold text-[#244C3A] tabular-nums">
                {metric.value.toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-sm text-[#777D76]">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. BECOME A BOOK DONOR */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-8">
        <div className="overflow-hidden rounded-[18px] bg-[#244C3A] text-[#F7F4EB]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-widest uppercase text-[#E8DCC7]">
                Become a Book Donor
              </p>
              <h2 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-white">
                Don’t let a good book sit unused. Pass the knowledge forward.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#E8DCC7]/90 leading-relaxed">
                A textbook from last semester or a novel on your shelf can save a student hundreds
                of rupees and open new doors. List a book in under two minutes.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/donate"
                  className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#F7F4EB] px-6 py-3 text-sm font-medium text-[#244C3A] hover:bg-[#E8DCC7] transition-colors whitespace-nowrap"
                >
                  Donate or List a Book
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center justify-center rounded-[12px] border border-[#E8DCC7]/50 px-5 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Read Our Mission
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 min-h-[260px]">
              <img
                src={EDITORIAL_IMAGES.communityHandover}
                alt="Two community members exchanging a hardcover book across a wooden reading table"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
