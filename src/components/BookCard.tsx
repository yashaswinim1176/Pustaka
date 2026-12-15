import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Book } from '../types';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  currentUserId?: string | null;
}

export function BookCard({ book, currentUserId }: BookCardProps) {
  const isOwnBook = Boolean(currentUserId && book.ownerId === currentUserId);
  const isAvailable = book.availabilityStatus === 'Available';

  const actionLabel = isOwnBook
    ? 'Manage Listing'
    : !isAvailable
      ? book.availabilityStatus
      : book.sharingType === 'Free Donation'
        ? 'Request Donation'
        : book.sharingType === 'Exchange'
          ? 'Propose Exchange'
          : 'Borrow Book';

  return (
    <article className="group flex flex-col bg-[#16120D]/62 backdrop-blur-md rounded-[16px] border border-[#E8DCC7]/20 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#D99A63]/60 hover:bg-[#1C1610]/74 hover:shadow-xl hover:shadow-black/35">
      <Link to={`/books/${book.bookId}`} className="block focus:outline-none">
        <BookCover
          title={book.title}
          author={book.author}
          category={book.category}
          coverImageUrl={book.coverImageUrl}
        />
      </Link>

      <div className="mt-4 flex flex-col flex-1">
        {/* Zero-pill quiet metadata line */}
        <div className="flex items-center gap-1.5 text-xs text-[#E8DCC7]/75 truncate">
          <span className="truncate">{book.category}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{book.condition}</span>
          {book.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 text-[#D99A63] font-medium">Sample</span>
            </>
          )}
        </div>

        <Link
          to={`/books/${book.bookId}`}
          className="mt-1.5 font-editorial text-lg font-semibold text-[#F7F4EB] leading-snug line-clamp-2 group-hover:text-[#D99A63] transition-colors"
        >
          {book.title}
        </Link>

        <p className="mt-1 text-sm text-[#E8DCC7]/75 truncate">by {book.author}</p>

        <div className="mt-3 pt-3 border-t border-[#E8DCC7]/15 flex items-center justify-between gap-2 text-xs text-[#E8DCC7]/75">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A7C9B0]" aria-hidden="true" />
            <span className="truncate">
              {book.city}, {book.state}
            </span>
          </span>
          <span
            className={`shrink-0 font-medium ${
              isAvailable ? 'text-[#A7C9B0]' : 'text-[#D99A63]'
            }`}
          >
            {book.availabilityStatus}
          </span>
        </div>

        <p className="mt-1 text-xs text-[#E8DCC7]/70">{book.sharingType}</p>

        <div className="mt-4 pt-1">
          <Link
            to={`/books/${book.bookId}`}
            className={`w-full inline-flex items-center justify-center rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              isOwnBook
                ? 'border border-[#E8DCC7]/50 bg-[#14100B]/40 text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]'
                : isAvailable
                  ? 'bg-[#D99A63] text-[#16120D] hover:bg-[#E6AE7B] border border-[#F7F4EB]/25'
                  : 'bg-white/10 text-[#E8DCC7]/80 border border-[#E8DCC7]/20 hover:text-[#F7F4EB]'
            }`}
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
