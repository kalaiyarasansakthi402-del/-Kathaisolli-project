import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Headphones,
  BookOpen,
  ArrowRight,
  Infinity,
  Play,
  Clock,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { AdSenseContainer } from '../components/ads/AdSenseContainer';
import {
  getProgress,
  getSavedBooks,
  type SavedBookItem,
} from '../services/userLibrary';

interface UncompletedBookCard {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  coverImage: string;
  episodeId: string;
  episodeTitle: string;
  positionSec: number;
  durationSec: number;
  progressPercent: number;
  lastPlayedAt: number;
}

function formatRemainingTime(remainingSec: number): string {
  const safe = Math.max(0, Math.round(remainingSec));
  const mins = Math.floor(safe / 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m left`;
  }
  return `${Math.max(1, mins)}m left`;
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, api } = useAuth();
  const [savedBooks, setSavedBooks] = useState<SavedBookItem[]>(() =>
    user ? getSavedBooks(user.id) : [],
  );

  useEffect(() => {
    if (!user) {
      setSavedBooks([]);
      return;
    }
    const refresh = () => setSavedBooks(getSavedBooks(user.id));
    refresh();
    window.addEventListener('kathaisolli:library-updated', refresh);
    return () => window.removeEventListener('kathaisolli:library-updated', refresh);
  }, [user]);

  const { data: apiContinueList = [] } = useQuery({
    queryKey: ['library', 'continue-listening', user?.id],
    queryFn: async () => {
      try {
        return await api.library.getContinueListening();
      } catch {
        return [];
      }
    },
    enabled: !!user,
    staleTime: 60 * 1000,
    retry: false,
  });

  const uncompletedBooks = useMemo<UncompletedBookCard[]>(() => {
    if (!user) return [];

    const merged = new Map<string, UncompletedBookCard>();

    const upsert = (item: UncompletedBookCard) => {
      if (
        item.positionSec <= 0 ||
        item.progressPercent <= 0 ||
        item.progressPercent >= 100
      ) {
        return;
      }
      if (item.durationSec > 0 && item.positionSec >= item.durationSec - 2) {
        return;
      }
      const existing = merged.get(item.id);
      if (!existing || item.lastPlayedAt > existing.lastPlayedAt) {
        merged.set(item.id, item);
      }
    };

    for (const entry of apiContinueList || []) {
      const durationSec = Number(entry.durationSec || 0);
      const positionSec = Number(entry.positionSec || 0);
      const computedPct =
        durationSec > 0
          ? Math.round((positionSec / durationSec) * 100)
          : Math.round(Number(entry.progressPercentage || 0));

      upsert({
        id: entry.series.id,
        slug: entry.series.slug || entry.series.id,
        title: entry.series.title,
        subtitle: entry.series.authorName || entry.series.narratorName || 'கதைசொல்லி',
        coverImage: entry.series.coverImage || '/images/temple-sunset.jpg',
        episodeId: entry.episodeId,
        episodeTitle: entry.episodeTitle || entry.series.title,
        positionSec,
        durationSec,
        progressPercent: computedPct,
        lastPlayedAt: entry.lastPlayedAt ? new Date(entry.lastPlayedAt).getTime() : 0,
      });
    }

    for (const book of savedBooks) {
      const epId = book.lastEpisodeId || book.id;
      const localEpProg = getProgress(epId);
      const positionSec = Number(localEpProg?.positionSec ?? book.progressSec ?? 0);
      const durationSec = Number(
        localEpProg?.durationSec || book.durationSec || book.totalDurationSeconds || 0,
      );
      const progressPercent =
        durationSec > 0
          ? Math.round((positionSec / durationSec) * 100)
          : Number(localEpProg?.percent ?? 0);

      upsert({
        id: book.id,
        slug: book.slug || book.id,
        title: book.tamilTitle ? `${book.tamilTitle} (${book.title})` : book.title,
        subtitle: book.authorName || book.categoryName || 'கதைசொல்லி',
        coverImage: book.coverImageUrl || '/images/temple-sunset.jpg',
        episodeId: epId,
        episodeTitle: book.lastEpisodeTitle || book.title,
        positionSec,
        durationSec,
        progressPercent,
        lastPlayedAt: Number(book.lastPlayedAt || book.savedAt || 0),
      });
    }

    return Array.from(merged.values())
      .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
      .slice(0, 5);
  }, [user, apiContinueList, savedBooks]);

  const handleOpenBook = (_book: UncompletedBookCard) => {
    navigate('/my-library');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        
        {/* ========================================================================= */}
        {/* VIEW 1: FIRST-TIME VISIT (GUEST VIEW) — WHEN USER IS NOT LOGGED IN         */}
        {/* ========================================================================= */}
        {!user ? (
          <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#054433] to-[#02281D] border border-[#166534]/40 shadow-2xl text-white p-6 sm:p-10 lg:p-14">
            {/* Subtle Foliage / Leaves Accent Overlays */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
              
              {/* Left Column: Kathaisolli Branding & Hero Copy */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h1 className="text-4xl sm:text-6xl font-black font-serif tracking-tight text-white leading-tight">
                    Kathaisolli
                  </h1>
                  <p className="text-2xl sm:text-3xl font-bold font-tamil text-[#FDE047] mt-1">
                    கதைசொல்லி
                  </p>
                  <p className="text-base sm:text-xl font-medium text-[#A7F3D0] mt-2 tracking-wide">
                    Tamil Audiobooks for Every Reader
                  </p>
                </div>

                {/* Hero Feature List */}
                <div className="flex flex-col gap-3 pt-1">
                  <div className="flex items-center gap-3 text-sm sm:text-base font-medium text-stone-100">
                    <span
                      className="w-5 h-5 flex items-center justify-center shrink-0 text-[#FACC15]"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-5 h-5"
                      >
                        <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
                        <rect x="2.5" y="12" width="2.75" height="5" rx="1.25" />
                        <rect x="18.75" y="12" width="2.75" height="5" rx="1.25" />
                        <rect x="7.5" y="10.5" width="2.75" height="9.5" rx="0.6" />
                        <rect x="10.625" y="9" width="2.75" height="11" rx="0.6" />
                        <rect x="13.75" y="10.5" width="2.75" height="9.5" rx="0.6" />
                      </svg>
                    </span>
                    <span>It&apos;s the Audiobook Bibliotheca</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm sm:text-base font-medium text-stone-100">
                    <span
                      className="w-5 h-5 flex items-center justify-center shrink-0 text-[#FACC15]"
                      aria-hidden="true"
                    >
                      <Headphones className="w-5 h-5" />
                    </span>
                    <span>Thousands of Tamil Stories</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm sm:text-base font-medium text-stone-100">
                    <span
                      className="w-5 h-5 flex items-center justify-center shrink-0 text-[#FACC15]"
                      aria-hidden="true"
                    >
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <span>Classical to Modern Literature</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm sm:text-base font-medium text-stone-100">
                    <span
                      className="w-5 h-5 flex items-center justify-center shrink-0 text-[#FACC15]"
                      aria-hidden="true"
                    >
                      <Infinity className="w-5 h-5" />
                    </span>
                    <span>Listen Anytime, Anywhere</span>
                  </div>
                </div>

                {/* Guest Action CTA Buttons (Matching View 1) */}
                <div className="pt-3 flex flex-wrap items-center gap-3 sm:gap-4">
                  <Link
                    to="/signup"
                    className="w-full sm:w-auto px-6 sm:px-8 py-3 rounded-full bg-white text-[#064E3B] font-bold text-sm sm:text-base shadow-xl shadow-black/20 hover:bg-[#FAF7EE] hover:scale-[1.02] active:scale-95 transition-all text-center"
                  >
                    Sign Up — Create Free Account
                  </Link>
                  <Link
                    to="/login"
                    className="w-full sm:w-auto px-6 sm:px-8 py-3 rounded-full bg-transparent text-white border-2 border-white/80 hover:bg-white/10 font-bold text-sm sm:text-base hover:scale-[1.02] active:scale-95 transition-all text-center"
                  >
                    Login — Existing User
                  </Link>
                </div>
              </div>

              {/* Right Column: Joyful Mascot & Audio Visual (Matching View 1) */}
              <div className="lg:col-span-5 flex justify-center items-center">
                <div className="relative group">
                  <img
                    src="/3.png"
                    alt="Kathaisolli Storytelling Mascot"
                    className="w-full max-w-[340px] sm:max-w-[420px] h-auto object-contain drop-shadow-2xl rounded-2xl transform group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/mascot.png';
                    }}
                  />
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ========================================================================= */
          /* VIEW 4: AUTHENTICATED USER VIEW — HERO & 5 CATEGORY CARDS                  */
          /* ========================================================================= */
          <div className="space-y-8">
            {/* Authenticated Hero Section */}
            <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#064E3B] via-[#054433] to-[#02281D] border border-[#166534]/40 shadow-xl text-white p-6 sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black font-tamil text-white leading-tight">
                    ஆயிரக்கணக்கான தமிழ் கதைகள் ஒரே இடத்தில்
                  </h1>
                  <p className="text-sm sm:text-base text-[#A7F3D0] font-medium">
                    Explore, Listen and Enjoy Tamil Audiobooks
                  </p>
                  <div className="pt-2">
                    <Link
                      to="/categories"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#064E3B] border border-[#A7F3D0]/40 text-white font-bold text-sm shadow-md hover:bg-[#166534] transition-all hover:scale-[1.02]"
                    >
                      <span>Explore Categories</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 flex justify-center lg:justify-end">
                  <div className="relative w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                    <img
                      src="/images/story-books-stack.jpg"
                      alt="Tamil Audiobooks Stack"
                      className="w-full h-48 sm:h-56 object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/';
                      }}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Continue Listening — Last 5 Unfinished Books */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Link to="/my-library" className="group">
                  <h2 className="text-xl sm:text-2xl font-black font-serif text-[#064E3B] dark:text-[#FAF7EE] group-hover:underline">
                    Continue Listening
                  </h2>
                  <p className="text-xs sm:text-sm font-tamil font-semibold text-[#166534] dark:text-[#A7F3D0]">
                    தொடர்ந்து கேளுங்கள் • Unfinished Books
                  </p>
                </Link>
                <Link
                  to="/my-library"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#064E3B] dark:text-[#A7F3D0] hover:underline shrink-0"
                >
                  <span>Bookshelf (My Library)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {uncompletedBooks.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {uncompletedBooks.map((book) => {
                    const remainingSec = Math.max(0, book.durationSec - book.positionSec);
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => handleOpenBook(book)}
                        className="group text-left rounded-2xl bg-white dark:bg-[#073224] border border-[#E3DCBA] dark:border-[#0F4738] overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col cursor-pointer"
                      >
                        <div className="relative aspect-[16/10] w-full bg-[#064E3B] overflow-hidden">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/images/temple-sunset.jpg';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="w-11 h-11 rounded-full bg-[#064E3B] text-white flex items-center justify-center shadow-lg">
                              <Play className="w-5 h-5 translate-x-0.5 fill-current" />
                            </span>
                          </div>
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3 w-full">
                          <div className="space-y-1">
                            <h3 className="font-bold text-sm text-[#064E3B] dark:text-white line-clamp-2 leading-snug">
                              {book.title}
                            </h3>
                            <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                              {book.subtitle}
                            </p>
                          </div>

                          <div className="space-y-1.5 w-full">
                            <div className="w-full h-1.5 rounded-full bg-[#E8F0E2] dark:bg-[#032419] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#064E3B] dark:bg-[#00C878] transition-all"
                                style={{ width: `${Math.min(99, Math.max(1, book.progressPercent))}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                              <span className="text-[#064E3B] dark:text-[#A7F3D0]">
                                {book.progressPercent}%
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {book.durationSec > 0
                                  ? formatRemainingTime(remainingSec)
                                  : 'Resume'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <Link
                  to="/my-library"
                  className="flex items-center justify-between gap-4 rounded-2xl bg-white dark:bg-[#073224] border border-[#E3DCBA] dark:border-[#0F4738] p-5 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="space-y-1">
                    <p className="text-sm sm:text-base font-bold text-[#064E3B] dark:text-[#FAF7EE]">
                      No unfinished audiobooks right now
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-300 font-tamil">
                      உங்கள் புத்தக அலமாரியைப் பார்க்க இங்கே தட்டவும் (Tap to open your Bookshelf)
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#064E3B] text-white text-xs font-bold shrink-0">
                    <span>Bookshelf</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              )}
            </section>

            <AdSenseContainer placement="home" />
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;
