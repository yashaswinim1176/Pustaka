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
    <article className="group flex flex-col bg-white rounded-[16px] border border-[#E8E7DF] p-4 transition-all duration-200 hover:border-[#6F9277] hover:shadow-sm">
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
        <div className="flex items-center gap-1.5 text-xs text-[#777D76] truncate">
          <span className="truncate">{book.category}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{book.condition}</span>
          {book.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 text-[#9B6334] font-medium">Sample</span>
            </>
          )}
        </div>

        <Link
          to={`/books/${book.bookId}`}
          className="mt-1.5 font-editorial text-lg font-semibold text-[#252B26] leading-snug line-clamp-2 group-hover:text-[#244C3A] transition-colors"
        >
          {book.title}
        </Link>

        <p className="mt-1 text-sm text-[#777D76] truncate">by {book.author}</p>

        <div className="mt-3 pt-3 border-t border-[#E8E7DF] flex items-center justify-between gap-2 text-xs text-[#777D76]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6F9277]" aria-hidden="true" />
            <span className="truncate">
              {book.city}, {book.state}
            </span>
          </span>
          <span
            className={`shrink-0 font-medium ${
              isAvailable ? 'text-[#244C3A]' : 'text-[#9B6334]'
            }`}
          >
            {book.availabilityStatus}
          </span>
        </div>

        <p className="mt-1 text-xs text-[#777D76]">{book.sharingType}</p>

        <div className="mt-4 pt-1">
          <Link
            to={`/books/${book.bookId}`}
            className={`w-full inline-flex items-center justify-center rounded-[12px] px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              isOwnBook
                ? 'border border-[#244C3A] text-[#244C3A] hover:bg-[#F7F4EB]'
                : isAvailable
                  ? 'bg-[#244C3A] text-white hover:bg-[#1B3A2C]'
                  : 'bg-[#F7F4EB] text-[#777D76] border border-[#E8E7DF] hover:text-[#252B26]'
            }`}
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
