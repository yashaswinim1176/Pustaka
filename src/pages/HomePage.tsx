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
import { ScrollReveal } from '../components/ScrollReveal';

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
          <ScrollReveal immediate className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63] drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
              Community Digital Public Library · India
            </p>
            <h1 className="mt-4 font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#F7F4EB] leading-[1.1] tracking-tight drop-shadow-[0_2px_16px_rgba(0,0,0,0.6)]">
              Every Book Deserves Another Reader.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#E8DCC7]/90 leading-relaxed max-w-xl drop-shadow-[0_1px_8px_rgba(0,0,0,0.55)]">
              Discover, borrow, donate, and exchange books with readers across your community.
              Share knowledge and make learning accessible to everyone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/explore"
                className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3.5 text-sm font-semibold text-[#16120D] shadow-lg shadow-black/30 hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
              >
                Explore Books
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center justify-center rounded-[14px] border border-[#E8DCC7]/55 bg-[#16120D]/50 backdrop-blur-md px-6 py-3.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors whitespace-nowrap"
              >
                Share a Book
              </Link>
            </div>

            <p className="mt-8 pt-6 border-t border-[#E8DCC7]/20 text-sm text-[#E8DCC7]/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
              Free to join · Zero rental fees (₹0) · Safe local handovers across all Indian states
            </p>
          </ScrollReveal>

          <ScrollReveal immediate delay={0.1} className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-[18px] border border-[#E8DCC7]/25 bg-[#1B1611] shadow-2xl shadow-black/40">
              <img
                src={EDITORIAL_IMAGES.heroLibrary}
                alt="Readers in a sunlit Indian community reading room surrounded by stacked books on a wooden table"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. HOW PUSTAKA WORKS */}
      <section className="border-y border-[#E8DCC7]/15 bg-[#14100B]/28 backdrop-blur-[2px]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
              Simple by Design
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              How Pustaka Works
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <ScrollReveal key={step.number} delay={index * 0.08}>
                <div className="h-full rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/58 backdrop-blur-md p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#D99A63]/55">
                  <div>
                    <span className="font-editorial text-3xl font-semibold text-[#D99A63] tabular-nums">
                      {step.number}
                    </span>
                    <h3 className="mt-3 font-editorial text-xl font-semibold text-[#F7F4EB]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#E8DCC7]/80 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED BOOKS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
        <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
              Community Shelf
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              Recently Shared Books
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E8DCC7] hover:text-[#F7F4EB] hover:underline whitespace-nowrap"
          >
            Browse full catalogue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </ScrollReveal>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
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
        ) : featuredBooks.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredBooks.map((book, index) => (
              <ScrollReveal key={book.bookId} delay={index * 0.07}>
                <BookCard book={book} currentUserId={user?.uid} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <ScrollReveal className="mt-10 rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md px-6 py-14 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-[#D99A63]" aria-hidden="true" />
            <h3 className="mt-4 font-editorial text-2xl font-semibold text-[#F7F4EB]">
              The community shelf is waiting for its first books
            </h3>
            <p className="mt-2 text-sm text-[#E8DCC7]/80 max-w-md mx-auto leading-relaxed">
              Be the first reader to list a book for borrowing, donation, or exchange—or visit the
              Explore page to load the sample testing catalogue.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/donate"
                className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors"
              >
                Share the First Book
              </Link>
              <Link
                to="/explore"
                className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/50 px-5 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors"
              >
                Open Catalogue
              </Link>
            </div>
          </ScrollReveal>
        )}
      </section>

      {/* 4. EXPLORE CATEGORIES */}
      <section className="border-t border-[#E8DCC7]/15 bg-[#14100B]/24 backdrop-blur-[2px]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
              Curated Subjects
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              Explore Categories
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BOOK_CATEGORIES.map((category, index) => (
              <ScrollReveal key={category} delay={index * 0.04}>
                <Link
                  to={`/explore?category=${encodeURIComponent(category)}`}
                  className="group block h-full rounded-[14px] border border-[#E8DCC7]/20 bg-[#16120D]/58 backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D99A63]/65 hover:bg-[#1C1610]/74"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-editorial text-lg font-semibold text-[#F7F4EB] group-hover:text-[#D99A63] transition-colors">
                      {category}
                    </h3>
                    <ArrowRight
                      className="h-4 w-4 text-[#E8DCC7]/70 group-hover:text-[#D99A63] group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#E8DCC7]/75 leading-relaxed">
                    {CATEGORY_SUBTITLES[category]}
                  </p>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. COMMUNITY IMPACT (Real Firestore Counts Only) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
        <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E8DCC7]/20">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
              Live Community Ledger
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              Community Impact
            </h2>
          </div>
          <p className="text-sm text-[#E8DCC7]/80 max-w-md drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
            Real counts from community members and verified listings in Firestore. Sample demo
            books are excluded from these totals.
          </p>
        </ScrollReveal>

        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Books Shared', value: stats.totalBooksShared },
            { label: 'Active Readers', value: stats.activeReaders },
            { label: 'Books Donated', value: stats.booksDonated },
            { label: 'Successful Exchanges', value: stats.successfulExchanges },
          ].map((metric, index) => (
            <ScrollReveal key={metric.label} delay={index * 0.06}>
              <div className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/60 backdrop-blur-md p-6 transition-all duration-300 hover:border-[#D99A63]/55">
                <p className="font-editorial text-4xl sm:text-5xl font-semibold text-[#D99A63] tabular-nums">
                  {metric.value.toLocaleString('en-IN')}
                </p>
                <p className="mt-2 text-sm text-[#E8DCC7]/85">{metric.label}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* 6. BECOME A BOOK DONOR */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-8">
        <ScrollReveal>
          <div className="overflow-hidden rounded-[18px] bg-[#16120D]/68 backdrop-blur-md border border-[#E8DCC7]/22 text-[#F7F4EB] shadow-2xl shadow-black/35">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
                <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
                  Become a Book Donor
                </p>
                <h2 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-[#F7F4EB]">
                  Don’t let a good book sit unused. Pass the knowledge forward.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[#E8DCC7]/85 leading-relaxed">
                  A textbook from last semester or a novel on your shelf can save a student hundreds
                  of rupees and open new doors. List a book in under two minutes.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    to="/donate"
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-6 py-3 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
                  >
                    Donate or List a Book
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/about"
                    className="inline-flex items-center justify-center rounded-[12px] border border-[#E8DCC7]/50 bg-[#14100B]/45 px-5 py-3 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors whitespace-nowrap"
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
        </ScrollReveal>
      </section>
    </div>
  );
}
