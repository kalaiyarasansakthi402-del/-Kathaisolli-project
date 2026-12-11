import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ChevronDown,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Clock,
  Heart,
  ListMusic,
  X,
  Check,
  CheckCircle2,
  Radio,
  Circle,
} from 'lucide-react';
import { formatDuration } from '@kathaisolli/shared-utils';
import { usePlayer, type PlayingTrack } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { COMPLETE_LIBRARY_CATALOG, type LibraryBook } from '../data/libraryCatalog';
import { isBookSaved, toggleSaveBook, getChapterStatus, COMPLETION_THRESHOLD } from '../services/userLibrary';

interface PremiumFullPlayerProps {
  onMinimize: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SLEEP_TIMER_OPTIONS = [5, 10, 15, 30, 45, 60];

/** Clean 15-second circular rewind icon matching reference design */
const Rewind15Icon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M10.5 7.8A10.5 10.5 0 1 1 5.6 18.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M10.5 4.2L7.2 8.1L11.6 10.1"
      fill="currentColor"
    />
    <text
      x="16"
      y="20"
      textAnchor="middle"
      fill="currentColor"
      fontSize="9.5"
      fontWeight="700"
      fontFamily="Inter, system-ui, sans-serif"
    >
      15
    </text>
  </svg>
);

/** Clean 15-second circular forward icon matching reference design */
const Forward15Icon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M21.5 7.8A10.5 10.5 0 1 0 26.4 18.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M21.5 4.2L24.8 8.1L20.4 10.1"
      fill="currentColor"
    />
    <text
      x="16"
      y="20"
      textAnchor="middle"
      fill="currentColor"
      fontSize="9.5"
      fontWeight="700"
      fontFamily="Inter, system-ui, sans-serif"
    >
      15
    </text>
  </svg>
);

/** Small decorative botanical leaf accent */
const LeafAccent: React.FC<{ className?: string; flip?: boolean }> = ({ className = 'w-4 h-4', flip = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} ${flip ? '-scale-x-100' : ''}`}
    aria-hidden="true"
  >
    <path
      d="M4 19C4 12 9 6 19 5C18 14 13 19 4 19Z"
      fill="url(#leafGrad)"
    />
    <path
      d="M4 19C9 14 13.5 10 18.5 5.5"
      stroke="#A7F3D0"
      strokeOpacity="0.6"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <defs>
      <linearGradient id="leafGrad" x1="4" y1="19" x2="19" y2="5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#064E3B" />
        <stop offset="1" stopColor="#00C878" />
      </linearGradient>
    </defs>
  </svg>
);

/** Open book emblem for Kathaisolli top header */
const OpenBookMark: React.FC = () => (
  <svg viewBox="0 0 36 26" fill="none" className="w-8 h-6" aria-hidden="true">
    <path
      d="M18 5.5C14 3.2 7.5 3.2 3 5V21C7.5 19.2 14 19.2 18 21.5C22 19.2 28.5 19.2 33 21V5C28.5 3.2 22 3.2 18 5.5Z"
      fill="#064E3B"
      stroke="#00C878"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M18 5.5V21.5" stroke="#A7F3D0" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M7 9.5C10 8.8 13 9 15 9.8" stroke="#A7F3D0" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M7 13.5C10 12.8 13 13 15 13.8" stroke="#A7F3D0" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M29 9.5C26 8.8 23 9 21 9.8" stroke="#A7F3D0" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M29 13.5C26 12.8 23 13 21 13.8" stroke="#A7F3D0" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
  </svg>
);

/** Mini equalizer bars flanking Kathaisolli branding */
const MiniWaveBars: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => {
  const heights = [45, 85, 60, 100, 50, 75, 40];
  return (
    <div className="flex items-center gap-[2.5px] h-4" aria-hidden="true">
      {heights.map((h, idx) => (
        <span
          key={idx}
          className={`w-[2px] rounded-full bg-[#00C878] transition-opacity ${
            isPlaying ? 'animate-eq-bar opacity-90' : 'opacity-45'
          }`}
          style={{
            height: `${h}%`,
            animationDelay: `${idx * 0.11}s`,
          }}
        />
      ))}
    </div>
  );
};

export const PremiumFullPlayer: React.FC<PremiumFullPlayerProps> = ({ onMinimize }) => {
  const { user, api } = useAuth();
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    playbackError,
    currentTime,
    duration,
    playbackRate,
    sleepTimerMinutes,
    queue,
    queueIndex,
    playEpisode,
    playNext,
    playPrevious,
    togglePlay,
    seek,
    skipForward,
    skipBackward,
    setSpeed,
    setSleepTimerMinutes,
    clearError,
  } = usePlayer();

  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const [showChapterDrawer, setShowChapterDrawer] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragTime, setDragTime] = useState<number | null>(null);

  const sliderRef = useRef<HTMLDivElement | null>(null);
  const speedMenuRef = useRef<HTMLDivElement | null>(null);
  const timerMenuRef = useRef<HTMLDivElement | null>(null);

  // Resolve matching book & chapter from COMPLETE_LIBRARY_CATALOG for rich metadata
  const matchedBook: LibraryBook | undefined = useMemo(() => {
    if (!currentTrack) return COMPLETE_LIBRARY_CATALOG[0];
    return COMPLETE_LIBRARY_CATALOG.find((b) => {
      if (b.id === currentTrack.seriesId || b.slug === currentTrack.seriesId) return true;
      if (b.chapters.some((c) => c.id === currentTrack.episodeId || c.id === currentTrack.id)) return true;
      if (
        currentTrack.seriesTitle &&
        (b.title.toLowerCase() === currentTrack.seriesTitle.toLowerCase() ||
          b.tamilTitle === currentTrack.seriesTitle)
      ) {
        return true;
      }
      if (
        currentTrack.title &&
        (currentTrack.title.includes(b.tamilTitle) || currentTrack.title.includes(b.title))
      ) {
        return true;
      }
      return false;
    });
  }, [currentTrack]);

  const matchedChapter = useMemo(() => {
    if (!matchedBook || !currentTrack) return undefined;
    return matchedBook.chapters.find(
      (c) => c.id === currentTrack.episodeId || c.id === currentTrack.id,
    );
  }, [matchedBook, currentTrack]);

  // Derive clean display strings
  const bookIdForLibrary = matchedBook?.id || currentTrack?.seriesId || currentTrack?.episodeId || '';
  const bookTitle =
    matchedBook?.tamilTitle ||
    matchedBook?.title ||
    currentTrack?.seriesTitle ||
    'Kathaisolli Audiobook';

  const chapterTitle = useMemo(() => {
    if (matchedChapter) {
      return matchedChapter.tamilTitle || matchedChapter.title;
    }
    if (!currentTrack?.title) return 'Chapter 1';
    if (matchedBook?.tamilTitle && currentTrack.title.startsWith(`${matchedBook.tamilTitle} - `)) {
      return currentTrack.title.slice(matchedBook.tamilTitle.length + 3);
    }
    if (currentTrack.title.includes(' - ')) {
      const parts = currentTrack.title.split(' - ');
      return parts.slice(1).join(' - ');
    }
    return currentTrack.title;
  }, [matchedChapter, matchedBook, currentTrack]);

  const authorDisplay = useMemo(() => {
    const raw =
      matchedBook?.authorName ||
      currentTrack?.narratorName ||
      'Kathaisolli Studio';
    return raw.replace(/^By\s+/i, '').trim() || 'Kathaisolli Studio';
  }, [matchedBook, currentTrack]);

  const coverImage =
    currentTrack?.coverImageUrl ||
    currentTrack?.coverImage ||
    matchedBook?.coverImageUrl ||
    '/images/story-books-stack.jpg';

  // Favorite state synced with userLibrary.ts
  const [isFavorited, setIsFavorited] = useState<boolean>(() =>
    bookIdForLibrary ? isBookSaved(bookIdForLibrary, user?.id) : false,
  );

  useEffect(() => {
    if (bookIdForLibrary) {
      setIsFavorited(isBookSaved(bookIdForLibrary, user?.id));
    }
  }, [bookIdForLibrary, user?.id]);

  useEffect(() => {
    const handleLibraryUpdate = () => {
      if (bookIdForLibrary) {
        setIsFavorited(isBookSaved(bookIdForLibrary, user?.id));
      }
    };
    window.addEventListener('kathaisolli:library-updated', handleLibraryUpdate);
    return () => window.removeEventListener('kathaisolli:library-updated', handleLibraryUpdate);
  }, [bookIdForLibrary, user?.id]);

  const handleToggleFavorite = () => {
    if (!bookIdForLibrary) return;
    const result = toggleSaveBook(
      {
        id: bookIdForLibrary,
        slug: matchedBook?.slug || bookIdForLibrary,
        title: matchedBook?.title || bookTitle,
        tamilTitle: matchedBook?.tamilTitle || bookTitle,
        authorName: matchedBook?.authorName || currentTrack?.narratorName,
        coverImageUrl: coverImage,
        categoryName: matchedBook?.category || 'General',
        language: matchedBook?.language || 'Tamil',
        totalEpisodes: matchedBook?.totalEpisodes || queue.length || 1,
        totalDurationSeconds: matchedBook?.totalDurationSeconds || currentTrack?.durationSec || 0,
      },
      user?.id,
      api,
    );
    setIsFavorited(result.isSaved);
  };

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (showSpeedMenu && speedMenuRef.current && !speedMenuRef.current.contains(target)) {
        setShowSpeedMenu(false);
      }
      if (showTimerMenu && timerMenuRef.current && !timerMenuRef.current.contains(target)) {
        setShowTimerMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSpeedMenu, showTimerMenu]);

  // Progress calculations
  const effectiveDuration =
    isFinite(duration) && duration > 0 ? duration : currentTrack?.durationSec || 0;
  const displayedTime = isDragging && dragTime !== null ? dragTime : currentTime;
  const progressPercent =
    effectiveDuration > 0
      ? Math.min(100, Math.max(0, (displayedTime / effectiveDuration) * 100))
      : 0;

  // Pointer-based seek dragging
  const calcTimeFromClientX = useCallback(
    (clientX: number): number => {
      if (!sliderRef.current || effectiveDuration <= 0) return 0;
      const rect = sliderRef.current.getBoundingClientRect();
      const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return pct * effectiveDuration;
    },
    [effectiveDuration],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (effectiveDuration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const nextTime = calcTimeFromClientX(e.clientX);
    setIsDragging(true);
    setDragTime(nextTime);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setDragTime(calcTimeFromClientX(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const finalTime = calcTimeFromClientX(e.clientX);
    setIsDragging(false);
    setDragTime(null);
    seek(finalTime);
  };

  // Chapter list for the drawer (prefer current queue; fallback to matchedBook chapters)
  const chapterList: PlayingTrack[] = useMemo(() => {
    if (queue.length > 0) return queue;
    if (matchedBook && matchedBook.chapters.length > 0) {
      return matchedBook.chapters.map((ch) => ({
        id: ch.id,
        episodeId: ch.id,
        title: `${matchedBook.tamilTitle} - ${ch.title}`,
        seriesId: matchedBook.id,
        seriesTitle: matchedBook.title,
        coverImage: matchedBook.coverImageUrl,
        coverImageUrl: matchedBook.coverImageUrl,
        narratorName: matchedBook.authorName || matchedBook.narratorName || 'By Anzles Studio',
        durationSec: ch.durationSeconds,
        audioUrl: ch.audioUrl,
      }));
    }
    return currentTrack ? [currentTrack] : [];
  }, [queue, matchedBook, currentTrack]);

  const hasPrevious = queueIndex > 0 || currentTime > 3;
  const hasNext = queueIndex < chapterList.length - 1;

  const handleSelectChapter = async (track: PlayingTrack, idx: number) => {
    setShowChapterDrawer(false);
    await playEpisode(track, track.seriesId, chapterList, idx);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onMinimize();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onMinimize]);

  return (
    <div
      className="relative min-h-[100dvh] w-full bg-[#020A06] text-white flex flex-col justify-between overflow-x-hidden select-none"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 55% at 50% 42%, #071B12 0%, #03100A 55%, #020A06 100%)',
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Subtle Botanical Corner Leaf Accents (Pointer-events-none) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {/* Top-left subtle leaves */}
        <svg
          viewBox="0 0 120 140"
          fill="none"
          className="absolute -left-5 top-[18%] w-20 sm:w-28 opacity-45"
          aria-hidden="true"
        >
          <path d="M0 40C28 20 65 25 82 52C52 65 20 62 0 40Z" fill="#064E3B" />
          <path d="M5 78C35 58 75 62 96 86C66 102 32 98 5 78Z" fill="#0A5C43" fillOpacity="0.85" />
          <path d="M0 105C22 92 48 96 62 115C40 126 16 122 0 105Z" fill="#043A2B" />
        </svg>

        {/* Bottom-left subtle leaves */}
        <svg
          viewBox="0 0 120 100"
          fill="none"
          className="absolute -left-4 -bottom-2 w-24 sm:w-32 opacity-40"
          aria-hidden="true"
        >
          <path d="M0 95C15 55 52 38 88 45C70 78 36 95 0 95Z" fill="#064E3B" />
          <path d="M12 100C28 72 58 62 82 70C62 92 35 100 12 100Z" fill="#00C878" fillOpacity="0.28" />
        </svg>

        {/* Bottom-right subtle leaves */}
        <svg
          viewBox="0 0 120 100"
          fill="none"
          className="absolute -right-4 -bottom-2 w-24 sm:w-32 opacity-40 -scale-x-100"
          aria-hidden="true"
        >
          <path d="M0 95C15 55 52 38 88 45C70 78 36 95 0 95Z" fill="#064E3B" />
          <path d="M12 100C28 72 58 62 82 70C62 92 35 100 12 100Z" fill="#00C878" fillOpacity="0.28" />
        </svg>

        {/* Bottom center subtle emerald waveform glow */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-64 sm:w-80 h-12 flex items-end justify-center gap-[3px] pb-1 opacity-55">
          {[22, 36, 18, 48, 65, 40, 82, 55, 95, 70, 100, 74, 88, 52, 76, 42, 60, 32, 46, 20, 34].map(
            (pct, i) => (
              <span
                key={i}
                className={`w-[2px] rounded-t-full bg-gradient-to-t from-[#00C878]/0 via-[#00C878]/70 to-[#00C878] ${
                  isPlaying ? 'animate-eq-bar' : 'opacity-40'
                }`}
                style={{
                  height: `${pct * 0.42}px`,
                  animationDelay: `${(i % 7) * 0.12}s`,
                }}
              />
            ),
          )}
        </div>
      </div>

      {/* Main Centered Container */}
      <div className="relative z-10 w-full max-w-md sm:max-w-lg mx-auto px-5 sm:px-6 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
        {/* ============================================================ */}
        {/* 1. TOP HEADER: Minimize + Chapter Title + Book Title         */}
        {/* ============================================================ */}
        <header className="relative flex flex-col items-center text-center pt-1 pb-1">
          {/* Top-left downward arrow to minimize */}
          <button
            type="button"
            onClick={onMinimize}
            className="absolute left-0 top-0.5 p-2 -ml-2 rounded-full text-white/90 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
            aria-label="Minimize player"
            title="சிறிதாக்கு (Minimize)"
          >
            <ChevronDown className="w-6 h-6 stroke-[2.2]" />
          </button>

          {/* Dynamic Chapter Title & Audiobook Title */}
          <div className="w-full px-9 space-y-0.5">
            <h1 className="text-base sm:text-xl font-bold font-serif text-white leading-snug line-clamp-1">
              {chapterTitle}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#C8D8CE] font-tamil truncate mx-auto max-w-[260px] sm:max-w-sm">
              {bookTitle}
            </p>
          </div>
        </header>

        {/* ============================================================ */}
        {/* 2. VINYL RECORD WITH EMERALD GLOW & SILVER TONEARM           */}
        {/* ============================================================ */}
        <section className="flex flex-col items-center justify-center my-auto py-1">
          <div className="relative w-[248px] h-[248px] min-[375px]:w-[272px] min-[375px]:h-[272px] sm:w-[308px] sm:h-[308px] flex items-center justify-center">
            {/* Emerald Green Glowing Outer Border */}
            <div
              className={`relative w-full h-full rounded-full border-[2.5px] border-[#00C878] p-[3px] transition-shadow duration-500 ${
                isPlaying
                  ? 'animate-emerald-glow'
                  : 'shadow-[0_0_20px_rgba(0,200,120,0.28)]'
              }`}
            >
              {/* Rotating Black Vinyl Disc */}
              <div
                className="relative w-full h-full rounded-full flex items-center justify-center overflow-hidden animate-vinyl-spin"
                style={{
                  animationPlayState: isPlaying ? 'running' : 'paused',
                  background:
                    'radial-gradient(circle at center, #121212 0%, #070707 52%, #151515 74%, #060606 100%)',
                }}
              >
                {/* Realistic Concentric Vinyl Grooves */}
                <div
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{
                    backgroundImage:
                      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.045) 0px, rgba(255,255,255,0.045) 1px, transparent 1px, transparent 3.5px)',
                  }}
                />

                {/* Subtle Specular Vinyl Reflection Sheen */}
                <div
                  className="absolute inset-0 rounded-full pointer-events-none opacity-40"
                  style={{
                    background:
                      'conic-gradient(from 25deg, transparent 0deg, rgba(255,255,255,0.16) 28deg, transparent 58deg, transparent 180deg, rgba(255,255,255,0.12) 208deg, transparent 238deg, transparent 360deg)',
                  }}
                />

                {/* Inner Ring Separator */}
                <div className="absolute w-[61%] h-[61%] rounded-full border border-white/10 pointer-events-none" />

                {/* Center Audiobook Cover Image */}
                <div className="relative z-10 w-[56%] h-[56%] rounded-full overflow-hidden border-[3px] border-[#0A0A0A] shadow-[0_0_20px_rgba(0,0,0,0.85)] bg-[#071B12] flex items-center justify-center">
                  <img
                    src={coverImage}
                    alt={bookTitle}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/story-books-stack.jpg';
                    }}
                  />
                  {/* Subtle Center Spindle */}
                  <div className="absolute w-3 h-3 rounded-full bg-[#020A06]/85 border border-white/25 shadow-inner pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Realistic Silver Tonearm (Positioned Upper-Right, Does Not Spin) */}
            <div
              className={`pointer-events-none absolute -top-5 -right-1 sm:-top-6 sm:-right-2 w-24 h-28 sm:w-28 sm:h-32 transition-transform duration-700 ease-in-out origin-[72%_18%] z-20 ${
                isPlaying ? 'rotate-[4deg]' : '-rotate-[10deg]'
              }`}
              aria-hidden="true"
            >
              <svg viewBox="0 0 120 150" fill="none" className="w-full h-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]">
                <defs>
                  <radialGradient id="pivotSilver" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="45%" stopColor="#CBD5E1" />
                    <stop offset="80%" stopColor="#64748B" />
                    <stop offset="100%" stopColor="#E2E8F0" />
                  </radialGradient>
                  <linearGradient id="armSilver" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F8FAFC" />
                    <stop offset="50%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#E2E8F0" />
                  </linearGradient>
                </defs>
                {/* Pivot Base */}
                <circle cx="86" cy="26" r="14" fill="url(#pivotSilver)" stroke="#475569" strokeWidth="1.5" />
                <circle cx="86" cy="26" r="7" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
                {/* Curved Silver Arm Tube */}
                <path
                  d="M84 30 L56 88 L46 112"
                  stroke="url(#armSilver)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Cartridge / Headshell */}
                <g transform="translate(46 112) rotate(24)">
                  <rect x="-5" y="0" width="10" height="17" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
                  <rect x="-2.5" y="13" width="5" height="6" rx="1" fill="#0F172A" />
                </g>
              </svg>
            </div>
          </div>

          {/* Author Section Directly Below Vinyl */}
          <div className="mt-4 sm:mt-5 flex items-center justify-center px-4">
            <p className="text-sm sm:text-base font-medium text-[#C8D8CE] font-tamil text-center truncate max-w-[260px] sm:max-w-sm">
              {authorDisplay}
            </p>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 3. AUDIO PROGRESS, MAIN CONTROLS & BOTTOM BAR                */}
        {/* ============================================================ */}
        <section className="w-full space-y-4 sm:space-y-5 pb-3">
          {/* Playback Error Banner */}
          {playbackError && (
            <div className="px-3 py-2 rounded-xl bg-amber-950/80 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-2">
              <span className="truncate font-tamil">{playbackError}</span>
              <button
                type="button"
                onClick={clearError}
                className="p-1 rounded hover:bg-white/10 shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Audio Progress Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-[#C8D8CE]">
              <span>{formatDuration(displayedTime)}</span>
              <span>{formatDuration(effectiveDuration)}</span>
            </div>

            <div
              ref={sliderRef}
              role="slider"
              tabIndex={0}
              aria-label="Audio progress"
              aria-valuemin={0}
              aria-valuemax={Math.floor(effectiveDuration)}
              aria-valuenow={Math.floor(displayedTime)}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') seek(Math.min(effectiveDuration, currentTime + 5));
                if (e.key === 'ArrowLeft') seek(Math.max(0, currentTime - 5));
              }}
              className="relative w-full h-6 flex items-center cursor-pointer touch-none group"
            >
              {/* Track */}
              <div className="w-full h-[5px] rounded-full bg-[#33483D] overflow-visible relative">
                {/* Active Emerald Fill */}
                <div
                  className="h-full rounded-full bg-[#00C878] transition-[width] duration-75"
                  style={{ width: `${progressPercent}%` }}
                />
                {/* Circular Emerald Thumb */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#00C878] shadow-[0_0_12px_rgba(0,200,120,0.85)] ring-2 ring-[#020A06]/50 transition-transform group-hover:scale-110"
                  style={{ left: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Main Playback Controls: Prev | -15s | Play/Pause | +15s | Next */}
          <div className="flex items-center justify-between px-1 sm:px-3">
            {/* 1. Previous Chapter */}
            <button
              type="button"
              onClick={playPrevious}
              disabled={!hasPrevious}
              className={`p-2 rounded-full transition-all active:scale-90 ${
                hasPrevious
                  ? 'text-white hover:text-[#00C878]'
                  : 'text-white/30 cursor-not-allowed'
              }`}
              aria-label="Previous Chapter"
              title="முந்தைய அத்தியாயம் (Previous Chapter)"
            >
              <SkipBack className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
            </button>

            {/* 2. Rewind 15 Seconds */}
            <button
              type="button"
              onClick={() => skipBackward(15)}
              className="p-2 rounded-full text-white hover:text-[#00C878] active:scale-90 transition-all"
              aria-label="Rewind 15 seconds"
              title="15 விநாடிகள் பின்னே (Rewind 15s)"
            >
              <Rewind15Icon className="w-7 h-7 sm:w-8 sm:h-8" />
            </button>

            {/* 3. Large Circular Glowing Emerald Play/Pause Button */}
            <button
              type="button"
              onClick={togglePlay}
              className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-[#071B12] border-[2.5px] border-[#00C878] text-white flex items-center justify-center active:scale-95 transition-all ${
                isPlaying
                  ? 'shadow-[0_0_26px_rgba(0,200,120,0.55)]'
                  : 'shadow-[0_0_16px_rgba(0,200,120,0.3)] hover:shadow-[0_0_24px_rgba(0,200,120,0.5)]'
              }`}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title={isPlaying ? 'நிறுத்து (Pause)' : 'இயக்கு (Play)'}
            >
              {isBuffering && !isPlaying ? (
                <div className="w-6 h-6 border-2 border-[#00C878] border-t-transparent rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-7 h-7 sm:w-8 sm:h-8 fill-current" />
              ) : (
                <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
              )}
            </button>

            {/* 4. Forward 15 Seconds */}
            <button
              type="button"
              onClick={() => skipForward(15)}
              className="p-2 rounded-full text-white hover:text-[#00C878] active:scale-90 transition-all"
              aria-label="Forward 15 seconds"
              title="15 விநாடிகள் முன்னே (Forward 15s)"
            >
              <Forward15Icon className="w-7 h-7 sm:w-8 sm:h-8" />
            </button>

            {/* 5. Next Chapter */}
            <button
              type="button"
              onClick={playNext}
              disabled={!hasNext}
              className={`p-2 rounded-full transition-all active:scale-90 ${
                hasNext
                  ? 'text-white hover:text-[#00C878]'
                  : 'text-white/30 cursor-not-allowed'
              }`}
              aria-label="Next Chapter"
              title="அடுத்த அத்தியாயம் (Next Chapter)"
            >
              <SkipForward className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
            </button>
          </div>

          {/* Bottom Control Bar: Speed | Sleep Timer | Favorite | Playlist | பிற அத்தியாயங்கள் */}
          <div className="flex items-center justify-between gap-2 pt-1 pb-2">
            {/* Playback Speed */}
            <div className="relative" ref={speedMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setShowSpeedMenu((v) => !v);
                  setShowTimerMenu(false);
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#064E3B] hover:bg-[#08634B] border border-[#00C878]/30 text-white text-xs sm:text-sm font-semibold flex items-center gap-1 active:scale-95 transition-all"
                aria-label="Playback speed"
              >
                <span>{playbackRate}x</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#C8D8CE]" />
              </button>

              {showSpeedMenu && (
                <div className="absolute bottom-full left-0 mb-2 w-28 rounded-2xl bg-[#071B12] border border-[#00C878]/40 shadow-2xl p-1.5 z-40">
                  {SPEED_OPTIONS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        setSpeed(rate);
                        setShowSpeedMenu(false);
                      }}
                      className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-colors ${
                        playbackRate === rate
                          ? 'bg-[#064E3B] text-[#00C878]'
                          : 'text-[#C8D8CE] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span>{rate}x</span>
                      {playbackRate === rate && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sleep Timer */}
            <div className="relative flex flex-col items-center" ref={timerMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setShowTimerMenu((v) => !v);
                  setShowSpeedMenu(false);
                }}
                className={`p-1.5 rounded-full transition-all active:scale-90 flex flex-col items-center ${
                  sleepTimerMinutes ? 'text-[#00C878]' : 'text-white hover:text-[#00C878]'
                }`}
                aria-label="Sleep timer"
                title="ஸ்லீப் டைமர் (Sleep Timer)"
              >
                <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
                {sleepTimerMinutes ? (
                  <span className="text-[10px] font-medium text-[#C8D8CE] leading-tight mt-0.5">
                    {sleepTimerMinutes} min
                  </span>
                ) : null}
              </button>

              {showTimerMenu && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-36 rounded-2xl bg-[#071B12] border border-[#00C878]/40 shadow-2xl p-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setSleepTimerMinutes(null);
                      setShowTimerMenu(false);
                    }}
                    className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-medium flex items-center justify-between ${
                      !sleepTimerMinutes
                        ? 'bg-[#064E3B] text-[#00C878]'
                        : 'text-[#C8D8CE] hover:bg-white/5'
                    }`}
                  >
                    <span>Off (நிறுத்து)</span>
                    {!sleepTimerMinutes && <Check className="w-3.5 h-3.5" />}
                  </button>
                  {SLEEP_TIMER_OPTIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setSleepTimerMinutes(mins);
                        setShowTimerMenu(false);
                      }}
                      className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-medium flex items-center justify-between ${
                        sleepTimerMinutes === mins
                          ? 'bg-[#064E3B] text-[#00C878]'
                          : 'text-[#C8D8CE] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span>{mins} min</span>
                      {sleepTimerMinutes === mins && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Favorite Heart */}
            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`p-2 rounded-full transition-all active:scale-90 ${
                isFavorited
                  ? 'text-[#00C878] drop-shadow-[0_0_8px_rgba(0,200,120,0.6)]'
                  : 'text-white hover:text-[#00C878]'
              }`}
              aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
              title={isFavorited ? 'பிடித்ததிலிருந்து நீக்கு' : 'பிடித்ததில் சேர்'}
            >
              <Heart className={`w-5 h-5 sm:w-6 sm:h-6 ${isFavorited ? 'fill-current' : ''}`} />
            </button>

            {/* Tamil Chapter Playlist Pill Button */}
            <button
              type="button"
              onClick={() => setShowChapterDrawer(true)}
              className="px-3 sm:px-3.5 py-1.5 rounded-full bg-[#071B12] hover:bg-[#064E3B]/70 border border-[#00C878]/80 text-white text-[11px] sm:text-xs font-tamil font-semibold flex items-center gap-1.5 active:scale-95 transition-all shrink-0"
              aria-label="பிற அத்தியாயங்கள்"
            >
              <ListMusic className="w-3.5 h-3.5 text-white shrink-0" />
              <span>பிற அத்தியாயங்கள்</span>
            </button>
          </div>
        </section>
      </div>

      {/* ============================================================== */}
      {/* CHAPTER PLAYLIST MODAL / BOTTOM SHEET                          */}
      {/* ============================================================== */}
      {showChapterDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowChapterDrawer(false)}
        >
          <div
            className="w-full max-w-lg max-h-[78vh] bg-[#071B12] border-t sm:border border-[#00C878]/40 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-[#33483D]/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold font-tamil text-white truncate">
                  பிற அத்தியாயங்கள்
                </h2>
                <p className="text-xs text-[#C8D8CE] truncate font-tamil">{bookTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowChapterDrawer(false)}
                className="p-2 rounded-full bg-[#064E3B]/60 text-white hover:bg-[#064E3B] transition-colors"
                aria-label="Close chapters"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chapter List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 overscroll-contain">
              {chapterList.map((ch, idx) => {
                const isCurrent =
                  ch.episodeId === currentTrack?.episodeId ||
                  (ch.id && ch.id === currentTrack?.id) ||
                  idx === queueIndex;
                const localStat = getChapterStatus(ch.episodeId, user?.id, isCurrent);
                const effDur =
                  (isCurrent && duration > 0 ? Math.floor(duration) : 0) ||
                  localStat.durationSec ||
                  ch.durationSec ||
                  0;
                const effPos = isCurrent ? Math.floor(currentTime) : localStat.positionSec;
                const isCompleted =
                  localStat.isCompleted ||
                  (effDur > 0 && effPos >= effDur * COMPLETION_THRESHOLD);
                const status: 'listened' | 'listening' | 'unlistened' = isCompleted
                  ? 'listened'
                  : isCurrent || localStat.status === 'listening'
                    ? 'listening'
                    : 'unlistened';
                const pct = isCompleted
                  ? 100
                  : effDur > 0
                    ? Math.min(99, Math.round((effPos / effDur) * 100))
                    : 0;

                return (
                  <button
                    key={`${ch.episodeId}-${idx}`}
                    type="button"
                    onClick={() => handleSelectChapter(ch, idx)}
                    className={`w-full min-h-[58px] p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-all touch-manipulation active:scale-[0.99] ${
                      isCurrent
                        ? 'bg-[#064E3B] border border-[#00C878]/80 text-white shadow-md'
                        : 'bg-[#020A06]/60 hover:bg-[#064E3B]/40 border border-transparent text-[#C8D8CE]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                          status === 'listened'
                            ? 'bg-[#00C878]/20 text-[#00C878] border border-[#00C878]/60'
                            : isCurrent
                              ? 'bg-[#00C878] text-[#020A06]'
                              : 'bg-[#33483D]/60 text-[#C8D8CE]'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : status === 'listened' ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs sm:text-sm font-semibold font-tamil text-white truncate">
                          {ch.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[10px]">
                          {status === 'listened' ? (
                            <span className="inline-flex items-center gap-1 font-bold text-[#00C878]">
                              <CheckCircle2 className="w-3 h-3" />
                              கேட்டது (Listened)
                            </span>
                          ) : status === 'listening' ? (
                            <span className="inline-flex items-center gap-1 font-bold text-[#A7F3D0]">
                              <Radio className="w-3 h-3 text-[#00C878]" />
                              தொடர்கிறது (Listening){effDur > 0 ? ` · ${pct}%` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#C8D8CE]/60">
                              <Circle className="w-2.5 h-2.5" />
                              கேட்காதது (Unlistened)
                            </span>
                          )}
                          <span className="font-mono text-[#C8D8CE]/75">
                            · {formatDuration(effDur)}
                          </span>
                        </div>
                        {status === 'listening' && effDur > 0 && (
                          <div className="w-full h-1 rounded-full bg-[#020A06]/70 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#00C878]"
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PremiumFullPlayer;
