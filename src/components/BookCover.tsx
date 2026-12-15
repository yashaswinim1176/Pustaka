import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { BookCategory } from '../types';

interface BookCoverProps {
  title: string;
  author: string;
  category: BookCategory | string;
  coverImageUrl?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const COVER_PALETTES: Record<string, { bg: string; fg: string; accent: string; border: string }> = {
  'Computer Science & Technology': {
    bg: '#244C3A',
    fg: '#F7F4EB',
    accent: '#D99A63',
    border: '#34644E',
  },
  'Academic Books': {
    bg: '#55735D',
    fg: '#F7F4EB',
    accent: '#E8DCC7',
    border: '#6F9277',
  },
  'Competitive Examinations': {
    bg: '#34493E',
    fg: '#F7F4EB',
    accent: '#D99A63',
    border: '#4D6759',
  },
  Literature: {
    bg: '#E8DCC7',
    fg: '#252B26',
    accent: '#244C3A',
    border: '#D6C6AA',
  },
  Fiction: {
    bg: '#EFE6D5',
    fg: '#252B26',
    accent: '#8D5524',
    border: '#DDD0B8',
  },
  'Non-Fiction': {
    bg: '#2F463B',
    fg: '#F7F4EB',
    accent: '#D99A63',
    border: '#446254',
  },
  "Children's Books": {
    bg: '#D99A63',
    fg: '#252B26',
    accent: '#244C3A',
    border: '#C48650',
  },
  'Self-Development': {
    bg: '#496352',
    fg: '#F7F4EB',
    accent: '#E8DCC7',
    border: '#627E6C',
  },
};

export function BookCover({
  title,
  author,
  category,
  coverImageUrl,
  className = '',
  size = 'md',
}: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(coverImageUrl && coverImageUrl.trim() && !imgFailed);
  const palette = COVER_PALETTES[category] || COVER_PALETTES['Literature'];

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[12px] border border-[#E8DCC7]/20 bg-[#261E16] select-none ${className}`}
    >
      {showImage ? (
        <>
          <img
            src={coverImageUrl}
            alt={`Cover of ${title} by ${author}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {/* Subtle title scrim on editorial template art so each book feels distinct */}
          {coverImageUrl?.startsWith('/src/assets/images/cover_') && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-4 text-white">
              <p
                className={`font-editorial font-semibold leading-tight line-clamp-2 ${
                  size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-xs' : 'text-sm'
                }`}
              >
                {title}
              </p>
              <p
                className={`text-white/85 truncate mt-1 ${
                  size === 'lg' ? 'text-sm' : 'text-[11px]'
                }`}
              >
                {author}
              </p>
            </div>
          )}
        </>
      ) : (
        <div
          className="relative h-full w-full flex flex-col justify-between p-4"
          style={{ backgroundColor: palette.bg, color: palette.fg }}
        >
          {/* Book spine binding shadow */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/20 via-black/5 to-transparent"
          />
          <div
            className="relative h-full w-full border rounded-[8px] flex flex-col justify-between p-3.5"
            style={{ borderColor: palette.border }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] tracking-wider opacity-80 truncate">{category}</span>
              <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
            </div>

            <div className="my-auto py-2">
              <p
                className={`font-editorial font-semibold leading-snug line-clamp-3 ${
                  size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-xs' : 'text-base'
                }`}
              >
                {title}
              </p>
              <div
                className="mt-3 h-px w-10 opacity-70"
                style={{ backgroundColor: palette.accent }}
              />
            </div>

            <p
              className={`opacity-85 truncate ${
                size === 'lg' ? 'text-sm' : 'text-[11px]'
              }`}
            >
              {author}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
