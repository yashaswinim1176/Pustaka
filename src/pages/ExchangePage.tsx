import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, BookOpen } from 'lucide-react';
import { Book } from '../types';
import { listBooksByOwner, listPublicBooks } from '../services/bookService';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';
import { useAuth } from '../contexts/AuthContext';
import { BookCard } from '../components/BookCard';
import { ScrollReveal } from '../components/ScrollReveal';

export function ExchangePage() {
  const { user } = useAuth();
  const [exchangeBooks, setExchangeBooks] = useState<Book[]>([]);
  const [myAvailableBooks, setMyAvailableBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const allPublic = await listPublicBooks(150);
        if (!active) return;
        setExchangeBooks(allPublic.filter((b) => b.sharingType === 'Exchange'));
        if (user?.uid) {
          const mine = await listBooksByOwner(user.uid);
          if (active) {
            setMyAvailableBooks(mine.filter((b) => b.availabilityStatus === 'Available'));
          }
        }
      } catch (err) {
        if (active) setError(extractFriendlyErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 lg:py-14">
      <ScrollReveal immediate className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E8DCC7]/20">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
            Reader-to-Reader Swap
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Book Exchange
          </h1>
          <p className="mt-2 text-sm text-[#E8DCC7]/85 max-w-2xl">
            Trade a book you have finished for a title another reader is ready to pass along—no
            payments, no shipping fees, just direct community exchange.
          </p>
        </div>

        <Link
          to="/donate"
          className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors whitespace-nowrap"
        >
          List a Book for Exchange
        </Link>
      </ScrollReveal>

      {/* 3-Step Exchange Guide */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            step: '01',
            title: 'Pick a Book You Want',
            desc: 'Open any book below marked for Exchange and click "Request Book Exchange".',
          },
          {
            step: '02',
            title: 'Offer One of Your Books',
            desc: 'Choose an available book from your own Pustaka shelf to propose a fair swap.',
          },
          {
            step: '03',
            title: 'Meet & Confirm Handover',
            desc: 'Once accepted, arrange a safe public handover and mark the exchange completed.',
          },
        ].map((item, idx) => (
          <ScrollReveal key={item.step} delay={idx * 0.06}>
            <div className="h-full rounded-[14px] border border-[#E8DCC7]/20 bg-[#16120D]/60 backdrop-blur-md p-5">
              <span className="font-editorial text-2xl font-semibold text-[#D99A63] tabular-nums">
                {item.step}
              </span>
              <h2 className="mt-2 font-editorial text-lg font-semibold text-[#F7F4EB]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs text-[#E8DCC7]/80 leading-relaxed">{item.desc}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {user && (
        <div className="mt-8 rounded-[14px] border border-[#E8DCC7]/20 bg-[#16120D]/60 backdrop-blur-md px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2.5 text-[#F7F4EB]">
            <ArrowLeftRight className="h-4 w-4 text-[#A7C9B0] shrink-0" aria-hidden="true" />
            <span>
              You currently have{' '}
              <strong className="tabular-nums text-[#D99A63]">{myAvailableBooks.length}</strong> available{' '}
              {myAvailableBooks.length === 1 ? 'book' : 'books'} eligible to offer in exchanges.
            </span>
          </div>
          <Link
            to="/dashboard?tab=exchanges"
            className="text-xs font-medium text-[#A7C9B0] hover:text-[#F7F4EB] hover:underline whitespace-nowrap"
          >
            Manage your exchange requests →
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-8 rounded-[14px] border border-[#F29B92]/40 bg-[#4A1C18]/75 backdrop-blur-md p-5 text-sm text-[#FDE8E6]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-[16px] border border-[#E8DCC7]/18 bg-[#16120D]/58 backdrop-blur-md p-4 animate-pulse"
            >
              <div className="aspect-[3/4] rounded-[12px] bg-[#E8DCC7]/15" />
              <div className="mt-4 h-4 w-3/4 rounded bg-[#E8DCC7]/20" />
            </div>
          ))}
        </div>
      ) : exchangeBooks.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {exchangeBooks.map((book, idx) => (
            <ScrollReveal key={book.bookId} delay={Math.min(idx * 0.04, 0.24)}>
              <BookCard book={book} currentUserId={user?.uid} />
            </ScrollReveal>
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md px-6 py-16 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#D99A63]" aria-hidden="true" />
          <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#F7F4EB]">
            No books listed for exchange yet
          </h2>
          <p className="mt-2 text-sm text-[#E8DCC7]/80 max-w-md mx-auto">
            List one of your finished books with the "Exchange" sharing type to start trading with
            fellow readers.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/donate"
              className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
            >
              List a Book for Exchange
            </Link>
            <Link
              to="/explore"
              className="rounded-[12px] border border-[#E8DCC7]/50 bg-[#16120D]/45 px-5 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]"
            >
              Browse All Books
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
