import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../utils/demoBooks';
import { ScrollReveal } from '../components/ScrollReveal';

export function AboutPage() {
  return (
    <article className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-16">
      {/* Header */}
      <ScrollReveal immediate>
        <header className="max-w-3xl">
          <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">
            About Pustaka
          </p>
          <h1 className="mt-3 font-editorial text-4xl sm:text-5xl font-semibold text-[#F7F4EB] leading-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
            One Book. Many Readers. Endless Possibilities.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[#E8DCC7]/85 leading-relaxed">
            Pustaka is a community-driven digital public library and book exchange network designed
            to make books accessible to students, educators, exam aspirants, and everyday readers
            across India.
          </p>
        </header>
      </ScrollReveal>

      {/* Editorial Photograph */}
      <ScrollReveal delay={0.08}>
        <figure className="mt-10">
          <div className="overflow-hidden rounded-[18px] border border-[#E8DCC7]/25 bg-[#1B1611] aspect-[16/9] shadow-2xl shadow-black/40">
            <img
              src={EDITORIAL_IMAGES.communityHandover}
              alt="Community readers exchanging a book across a sunlit wooden reading table"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="mt-3 text-xs font-editorial italic text-[#E8DCC7]/75">
            Every shared copy reduces textbook costs for students and extends the life of printed
            knowledge across neighbourhoods and towns.
          </figcaption>
        </figure>
      </ScrollReveal>

      {/* Mission & Vision */}
      <ScrollReveal>
        <section className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-8 py-10 border-y border-[#E8DCC7]/20">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">Our Mission</p>
            <blockquote className="mt-3 font-editorial text-2xl font-medium text-[#F7F4EB] leading-snug">
              “To make knowledge accessible to everyone by connecting readers and encouraging a
              culture of sharing.”
            </blockquote>
          </div>
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#D99A63]">Our Vision</p>
            <blockquote className="mt-3 font-editorial text-2xl font-medium text-[#F7F4EB] leading-snug">
              “A community where every unused book finds a new reader.”
            </blockquote>
          </div>
        </section>
      </ScrollReveal>

      {/* Editorial Narrative */}
      <section className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <ScrollReveal className="lg:col-span-7 rounded-[16px] border border-[#E8DCC7]/18 bg-[#16120D]/55 backdrop-blur-md p-6 sm:p-8 space-y-6 text-base text-[#E8DCC7]/90 leading-relaxed">
          <h2 className="font-editorial text-3xl font-semibold text-[#F7F4EB]">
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
        </ScrollReveal>

        <ScrollReveal delay={0.08} className="lg:col-span-5 space-y-6">
          <div className="rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-6">
            <h3 className="font-editorial text-xl font-semibold text-[#F7F4EB]">
              Community & Sustainability
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#E8DCC7]/80 leading-relaxed">
              <li>
                <strong className="text-[#F7F4EB]">Affordable Education:</strong> Zero-rupee
                borrowing and free donations help students save on academic and exam books.
              </li>
              <li>
                <strong className="text-[#F7F4EB]">Book Reuse:</strong> Passing a single hardcover
                or textbook to five readers saves paper, ink, and household shelf waste.
              </li>
              <li>
                <strong className="text-[#F7F4EB]">Privacy & Safety First:</strong> Exact street
                addresses and mobile numbers are never published on public book listings.
              </li>
              <li>
                <strong className="text-[#F7F4EB]">Built for All of India:</strong> Supports every
                Indian state and union territory, optional PIN codes, and a clean architecture ready
                for regional Indian languages.
              </li>
            </ul>
          </div>

          <div className="rounded-[16px] bg-[#16120D]/68 backdrop-blur-md border border-[#E8DCC7]/22 p-6 text-[#F7F4EB]">
            <p className="font-editorial text-xl font-semibold text-[#F7F4EB]">
              “Don’t let a good book sit unused. Pass the knowledge forward.”
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-4 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B] transition-colors"
              >
                Explore Books
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center rounded-[12px] border border-[#E8DCC7]/50 bg-[#14100B]/45 px-4 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63] transition-colors"
              >
                Share a Book
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </article>
  );
}
