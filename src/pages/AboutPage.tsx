import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../utils/demoBooks';

export function AboutPage() {
  return (
    <article className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-16">
      {/* Header */}
      <header className="max-w-3xl">
        <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">
          About Pustaka
        </p>
        <h1 className="mt-3 font-editorial text-4xl sm:text-5xl font-semibold text-[#252B26] leading-tight">
          One Book. Many Readers. Endless Possibilities.
        </h1>
        <p className="mt-5 text-base sm:text-lg text-[#777D76] leading-relaxed">
          Pustaka is a community-driven digital public library and book exchange network designed
          to make books accessible to students, educators, exam aspirants, and everyday readers
          across India.
        </p>
      </header>

      {/* Editorial Photograph */}
      <figure className="mt-10">
        <div className="overflow-hidden rounded-[18px] border border-[#E8E7DF] bg-[#E8DCC7] aspect-[16/9]">
          <img
            src={EDITORIAL_IMAGES.communityHandover}
            alt="Community readers exchanging a book across a sunlit wooden reading table"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
        <figcaption className="mt-3 text-xs font-editorial italic text-[#777D76]">
          Every shared copy reduces textbook costs for students and extends the life of printed
          knowledge across neighbourhoods and towns.
        </figcaption>
      </figure>

      {/* Mission & Vision */}
      <section className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-8 py-10 border-y border-[#E8E7DF]">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">Our Mission</p>
          <blockquote className="mt-3 font-editorial text-2xl font-medium text-[#252B26] leading-snug">
            “To make knowledge accessible to everyone by connecting readers and encouraging a
            culture of sharing.”
          </blockquote>
        </div>
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#6F9277]">Our Vision</p>
          <blockquote className="mt-3 font-editorial text-2xl font-medium text-[#252B26] leading-snug">
            “A community where every unused book finds a new reader.”
          </blockquote>
        </div>
      </section>

      {/* Editorial Narrative */}
      <section className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-6 text-base text-[#252B26] leading-relaxed">
          <h2 className="font-editorial text-3xl font-semibold text-[#252B26]">
            Why Pustaka Was Created
          </h2>
          <p>
            Across India—from metropolitan campuses to tier-2 towns and rural study circles—buying
            new textbooks, competitive examination guides, and reference volumes every semester
            places a heavy financial burden on students and families. A single semester’s books can
            easily cost ₹2,500 to ₹6,000, yet many of those volumes sit untouched on shelves once
            exams conclude.
          </p>
          <p>
            At the same time, millions of households hold well-cared-for novels, children’s
            storybooks, technical manuals, and study guides that owners would gladly lend, donate,
            or trade if there were a simple, trustworthy place to connect with neighbours who need
            them.
          </p>
          <p>
            Pustaka bridges that gap without rental fees, middlemen, or mandatory courier charges.
            Readers discover books by city and state, request a borrow, claim a free donation, or
            propose an exchange, and arrange safe physical handovers at public libraries, schools,
            colleges, or community spaces.
          </p>
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-[16px] border border-[#E8E7DF] bg-white p-6">
            <h3 className="font-editorial text-xl font-semibold text-[#252B26]">
              Community & Sustainability
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#777D76] leading-relaxed">
              <li>
                <strong className="text-[#252B26]">Affordable Education:</strong> Zero-rupee
                borrowing and free donations help students save on academic and exam books.
              </li>
              <li>
                <strong className="text-[#252B26]">Book Reuse:</strong> Passing a single hardcover
                or textbook to five readers saves paper, ink, and household shelf waste.
              </li>
              <li>
                <strong className="text-[#252B26]">Privacy & Safety First:</strong> Exact street
                addresses and mobile numbers are never published on public book listings.
              </li>
              <li>
                <strong className="text-[#252B26]">Built for All of India:</strong> Supports every
                Indian state and union territory, optional PIN codes, and a clean architecture ready
                for regional Indian languages.
              </li>
            </ul>
          </div>

          <div className="rounded-[16px] bg-[#244C3A] p-6 text-[#F7F4EB]">
            <p className="font-editorial text-xl font-semibold text-white">
              “Don’t let a good book sit unused. Pass the knowledge forward.”
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#F7F4EB] px-4 py-2.5 text-sm font-medium text-[#244C3A] hover:bg-[#E8DCC7] transition-colors"
              >
                Explore Books
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center rounded-[12px] border border-[#E8DCC7]/50 px-4 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-white/10 transition-colors"
              >
                Share a Book
              </Link>
            </div>
          </div>
        </aside>
      </section>
    </article>
  );
}
