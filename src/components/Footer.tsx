import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../utils/i18n';

export function Footer() {
  return (
    <footer className="border-t border-[#E8E7DF] bg-white mt-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5 text-[#244C3A]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              <span className="font-editorial text-xl font-bold text-[#252B26]">Pustaka</span>
            </Link>
            <p className="mt-3 font-editorial italic text-base text-[#244C3A]">
              “Don’t let a good book sit unused. Pass the knowledge forward.”
            </p>
            <p className="mt-2 text-sm text-[#777D76] max-w-md leading-relaxed">
              A community-driven digital public library and book exchange network built to make
              reading and education accessible across India.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-sans text-sm font-semibold text-[#252B26] mb-3">Library</h3>
            <ul className="space-y-2.5 text-sm text-[#777D76]">
              <li>
                <Link to="/explore" className="hover:text-[#244C3A] transition-colors">
                  Explore Books
                </Link>
              </li>
              <li>
                <Link to="/donate" className="hover:text-[#244C3A] transition-colors">
                  Donate or Share
                </Link>
              </li>
              <li>
                <Link to="/exchange" className="hover:text-[#244C3A] transition-colors">
                  Book Exchange
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#244C3A] transition-colors">
                  About Pustaka
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-sans text-sm font-semibold text-[#252B26] mb-3">Account</h3>
            <ul className="space-y-2.5 text-sm text-[#777D76]">
              <li>
                <Link to="/dashboard" className="hover:text-[#244C3A] transition-colors">
                  Member Dashboard
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=register" className="hover:text-[#244C3A] transition-colors">
                  Join Community
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=login" className="hover:text-[#244C3A] transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-sans text-sm font-semibold text-[#252B26] mb-3">
              Languages across India
            </h3>
            <p className="text-xs text-[#777D76] leading-relaxed">
              Currently in English. Prepared for future community translations in{' '}
              {SUPPORTED_LANGUAGES.filter((l) => l.code !== 'en')
                .map((l) => l.label)
                .join(', ')}
              .
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E8E7DF] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#777D76]">
          <p>© {new Date().getFullYear()} Pustaka — Digital Public Library & Book Exchange.</p>
          <p>One Book. Many Readers. Endless Possibilities.</p>
        </div>
      </div>
    </footer>
  );
}
