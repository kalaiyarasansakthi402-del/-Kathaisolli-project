import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Headphones,
  Volume2,
  VolumeX,
  Maximize2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gauge,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { formatDuration } from '@kathaisolli/shared-utils';
import { usePlayer } from '../context/PlayerContext';
import { PremiumFullPlayer } from './PremiumFullPlayer';

export const AudioPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    playbackError,
    currentTime,
    duration,
    playbackRate,
    sleepTimer,
    isFullPlayerOpen,
    isPlayerCollapsed,
    volume,
    isMuted,
    togglePlay,
    seek,
    skipForward,
    skipBackward,
    setSpeed,
    setPlayerVolume,
    toggleMute,
    setSleepTimerMinutes,
    closeFullPlayer,
    toggleCollapse,
    clearError,
    stop,
    // Queue & Audio Navigation Controls
    playNext,
    playPrevious,
    queue,
    queueIndex,
  } = usePlayer();

  const navigate = useNavigate();
  const location = useLocation();
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showTimerMenu, setShowTimerMenu] = useState(false);

  // Guarantee player is never rendered on Home page
  if (location.pathname === '/' || location.pathname === '/home' || !currentTrack) return null;

  const hasPrevious = queueIndex > 0;
  const hasNext = queueIndex < queue.length - 1;

  const validDuration = isFinite(duration) && duration > 0 ? duration : (currentTrack.durationSec || 0);
  const progressPercent = validDuration > 0 ? Math.min(100, Math.max(0, (currentTime / validDuration) * 100)) : 0;

  const handleOpenPlayer = () => {
    navigate('/player');
  };

  const cycleSpeed = () => {
    const speeds = [1.0, 1.25, 1.5, 2.0, 0.75];
    const currentIndex = speeds.indexOf(playbackRate);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setSpeed(nextSpeed);
  };

  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(pct * validDuration);
  };

  return (
    <>
      {/* 1. Collapsed Compact Mini Bar (Sits fixed at bottom) */}
      {!isFullPlayerOpen && isPlayerCollapsed && (
        <aside
          aria-label="Audio player mini bar"
          className="fixed bottom-0 left-0 right-0 z-40 bg-[#073224]/95 backdrop-blur-md text-white border-t border-[#0F4738] shadow-2xl transition-all"
        >
          {/* Progress bar line along top edge with click-to-seek */}
          <div
            className="w-full h-1 bg-[#144738] cursor-pointer group"
            onClick={handleScrubberClick}
            title="தேட கிளிக் செய்க (Click to seek)"
          >
            <div
              className="h-full bg-[#10B981] group-hover:bg-[#34D399] transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-3">
            {/* Left: Thumbnail & Title */}
            <div
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
              onClick={toggleCollapse}
              title="பிளேயரை விரிவாக்கு (Click to expand)"
            >
              <div className="w-8 h-8 rounded-lg bg-[#0A261D] flex items-center justify-center flex-shrink-0 border border-[#145642] overflow-hidden">
                {currentTrack.coverImage || currentTrack.coverImageUrl ? (
                  <img
                    src={(currentTrack.coverImage || currentTrack.coverImageUrl) ?? undefined}
                    alt={currentTrack.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Headphones className="w-4 h-4 text-[#A7F3D0]" />
                )}
              </div>
              <div className="min-w-0 flex items-center gap-2">
                <span className="text-xs font-semibold truncate font-tamil text-white group-hover:text-[#A7F3D0]">
                  {currentTrack.title}
                </span>
                <span className="hidden sm:inline text-[11px] font-mono text-[#86EFAC]/70 shrink-0">
                  {formatDuration(currentTime)} / {formatDuration(validDuration)}
                </span>
              </div>
            </div>

            {/* Right: Quick Controls & Expand Button */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={togglePlay}
                className="w-7 h-7 rounded-full bg-[#A7F3D0] hover:bg-[#6EE7B7] text-[#064E3B] flex items-center justify-center shadow transition-transform hover:scale-105 active:scale-95"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isBuffering ? (
                  <div className="w-3 h-3 border-2 border-[#064E3B] border-t-transparent rounded-full animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>

              <button
                onClick={playNext}
                disabled={!hasNext}
                className={`p-1.5 rounded-full transition-colors ${
                  hasNext ? 'text-[#86EFAC] hover:text-white hover:bg-white/10' : 'text-stone-500 opacity-40 cursor-not-allowed'
                }`}
                title="அடுத்த ஆடியோ (Next Audio)"
                aria-label="Next Audio"
              >
                <SkipForward className="w-3.5 h-3.5 fill-current" />
              </button>

              <button
                onClick={toggleCollapse}
                className="p-1.5 rounded-full text-[#86EFAC] hover:text-white hover:bg-white/10 transition-colors"
                title="பிளேயரை விரிவாக்கு (Expand player)"
              >
                <ChevronUp className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={stop}
                className="w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow transition-colors"
                title="பிளேயரை மூடு (Close player)"
                aria-label="Close player"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* 2. Mini Player (Fixed Bottom Dock with Mobile-Optimized Layout) */}
      {!isFullPlayerOpen && !isPlayerCollapsed && (
        <aside
          aria-label="Audio player dock"
          className="fixed bottom-0 left-0 right-0 z-40 bg-[#073224] text-white border-t border-[#0F4738] shadow-2xl transition-all"
        >
          {/* Floating Red Close Button at Top-Right Corner */}
          <button
            type="button"
            onClick={stop}
            aria-label="Close audio player"
            title="பிளேயரை மூடு (Close player)"
            className="absolute -top-2.5 right-2.5 z-50 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-md border border-[#FAF7EE] dark:border-[#03261C] flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
          >
            <X className="w-3 h-3 stroke-[2.5]" />
          </button>
          {/* Top edge scrubber progress bar - always interactive */}
          <div
            className="w-full h-1 bg-[#144738] cursor-pointer group"
            onClick={handleScrubberClick}
            title="தேட கிளிக் செய்க (Click to seek)"
          >
            <div
              className="h-full bg-[#10B981] group-hover:bg-[#34D399] transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {playbackError && (
            <div className="bg-amber-600 text-white text-xs px-4 py-1.5 flex items-center justify-between font-tamil shadow-inner">
              <span className="truncate">{playbackError}</span>
              <button onClick={clearError} className="ml-2 font-bold px-1.5 hover:bg-black/20 rounded">✕</button>
            </div>
          )}

          <div className="max-w-7xl mx-auto px-2.5 min-[375px]:px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 min-[375px]:gap-2 sm:gap-4">
            {/* Left: Book Cover & Metadata (Scales gracefully on mobile) */}
            <div
              className="flex items-center gap-2 sm:gap-3 min-w-0 cursor-pointer flex-1 sm:flex-initial group sm:max-w-[240px] lg:max-w-xs"
              onClick={handleOpenPlayer}
              title="முழு பிளேயரைத் திறக்க கிளிக் செய்க (Click to open full player)"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#0A261D] flex items-center justify-center flex-shrink-0 shadow-md border border-[#145642] group-hover:scale-105 transition-transform overflow-hidden">
                {currentTrack.coverImage || currentTrack.coverImageUrl ? (
                  <img
                    src={(currentTrack.coverImage || currentTrack.coverImageUrl) ?? undefined}
                    alt={currentTrack.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Headphones className="w-5 h-5 sm:w-6 sm:h-6 text-[#A7F3D0]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold truncate font-tamil text-white group-hover:text-[#A7F3D0] transition-colors">
                  {currentTrack.title}
                </p>
                <p className="text-[10px] sm:text-xs text-[#86EFAC]/80 truncate font-tamil">
                  {currentTrack.seriesTitle || currentTrack.narratorName || 'பாக்கியம் ராமசாமி'}
                  <span className="sm:hidden font-mono ml-1.5 text-[#A7F3D0]/80">
                    · {formatDuration(currentTime)}/{formatDuration(validDuration)}
                  </span>
                </p>
              </div>
            </div>

            {/* Center: Playback Controls & Scrubber (Desktop & Tablet only) */}
            <div className="hidden sm:flex flex-1 max-w-xl flex-col items-center justify-center gap-1.5">
              {/* Controls Top Row: [Previous] [-10s] [Play/Pause] [+10s] [Next] */}
              <div className="flex items-center gap-4 sm:gap-5">
                <button
                  onClick={playPrevious}
                  disabled={!hasPrevious}
                  className={`p-1.5 transition-colors active:scale-95 ${
                    hasPrevious
                      ? 'text-white hover:text-[#A7F3D0]'
                      : 'text-stone-500 opacity-40 cursor-not-allowed'
                  }`}
                  title={hasPrevious ? 'முந்தைய அத்தியாயம் (Previous Chapter)' : 'முதல் அத்தியாயம் (First Chapter)'}
                  aria-label="Previous Chapter"
                >
                  <SkipBack className="w-4 h-4 fill-current" />
                </button>

                <button
                  onClick={() => skipBackward(10)}
                  className="p-1.5 text-stone-300 hover:text-white transition-colors active:scale-95"
                  title="10 விநாடிகள் பின்னே (10s Backward)"
                  aria-label="10s Backward"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={togglePlay}
                  className="w-8 h-8 rounded-full bg-[#A7F3D0] hover:bg-[#6EE7B7] text-[#064E3B] flex items-center justify-center shadow-md transition-transform hover:scale-105 active:scale-95 flex-shrink-0"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isBuffering ? (
                    <div className="w-3.5 h-3.5 border-2 border-[#064E3B] border-t-transparent rounded-full animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  onClick={() => skipForward(10)}
                  className="p-1.5 text-stone-300 hover:text-white transition-colors active:scale-95"
                  title="10 விநாடிகள் முன்னே (10s Forward)"
                  aria-label="10s Forward"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={playNext}
                  disabled={!hasNext}
                  className={`p-1.5 transition-colors active:scale-95 ${
                    hasNext
                      ? 'text-white hover:text-[#A7F3D0]'
                      : 'text-stone-500 opacity-40 cursor-not-allowed'
                  }`}
                  title={hasNext ? 'அடுத்த அத்தியாயம் (Next Chapter)' : 'கடைசி அத்தியாயம் (Last Chapter)'}
                  aria-label="Next Chapter"
                >
                  <SkipForward className="w-4 h-4 fill-current" />
                </button>
              </div>

              {/* Scrubber Bottom Row */}
              <div className="w-full flex items-center gap-3">
                <span className="text-[11px] font-mono text-[#86EFAC]/70 w-9 text-right flex-shrink-0">
                  {formatDuration(currentTime)}
                </span>

                <div
                  className="relative flex-1 h-1.5 bg-[#144738] rounded-full cursor-pointer group flex items-center"
                  onClick={handleScrubberClick}
                >
                  <div
                    className="h-full bg-[#10B981] rounded-full relative transition-all"
                    style={{ width: `${progressPercent}%` }}
                  >
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-[#A7F3D0] border border-[#064E3B] rounded-full shadow-md transition-transform scale-100 group-hover:scale-125" />
                  </div>
                </div>

                <span className="text-[11px] font-mono text-[#86EFAC]/70 w-9 text-left flex-shrink-0">
                  {formatDuration(validDuration)}
                </span>
              </div>
            </div>

            {/* Mobile Controls Right: Compact, touch-friendly, no overflow */}
            <div className="flex sm:hidden items-center gap-0.5 min-[375px]:gap-1 flex-shrink-0">
              <button
                onClick={playPrevious}
                disabled={!hasPrevious}
                className={`p-1.5 rounded-full transition-colors ${
                  hasPrevious ? 'text-white active:bg-white/10' : 'text-stone-500 opacity-40 cursor-not-allowed'
                }`}
                title="முந்தையது"
                aria-label="Previous"
              >
                <SkipBack className="w-3.5 h-3.5 fill-current" />
              </button>

              <button
                onClick={togglePlay}
                className="w-8 h-8 rounded-full bg-[#A7F3D0] active:bg-[#6EE7B7] text-[#064E3B] flex items-center justify-center shadow-md active:scale-95 transition-transform"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isBuffering ? (
                  <div className="w-3 h-3 border-2 border-[#064E3B] border-t-transparent rounded-full animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>

              <button
                onClick={playNext}
                disabled={!hasNext}
                className={`p-1.5 rounded-full transition-colors ${
                  hasNext ? 'text-white active:bg-white/10' : 'text-stone-500 opacity-40 cursor-not-allowed'
                }`}
                title="அடுத்தது"
                aria-label="Next"
              >
                <SkipForward className="w-3.5 h-3.5 fill-current" />
              </button>

              <button
                onClick={handleOpenPlayer}
                className="p-1.5 rounded-full text-[#86EFAC] active:text-white"
                title="முழு பிளேயர்"
                aria-label="Open full player"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={toggleCollapse}
                className="p-1 rounded-full text-[#86EFAC] active:text-white"
                title="சுருக்கு"
                aria-label="Collapse"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Desktop / Tablet Right Controls: Speed, Volume, Maximize, Collapse */}
            <div className="hidden sm:flex items-center gap-3.5 flex-shrink-0">
              {/* Speed Pill */}
              <button
                onClick={cycleSpeed}
                className="px-2.5 py-1 rounded-full bg-[#0B3D2E] hover:bg-[#104D3A] border border-[#145842] hover:border-[#10B981] text-xs font-mono font-semibold text-white transition-all shadow-inner"
                title="இயக்க வேகம் மாற்ற (Change Speed)"
              >
                {playbackRate.toFixed(1)}x
              </button>

              {/* Volume */}
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleMute}
                  className="text-[#86EFAC] hover:text-white transition-colors"
                  title={isMuted ? 'ஒலியை இயக்கு (Unmute)' : 'ஒலியை நிறுத்து (Mute)'}
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setPlayerVolume(parseFloat(e.target.value))}
                  className="w-16 lg:w-20 h-1 bg-[#144738] rounded-full appearance-none cursor-pointer accent-[#10B981]"
                  title="ஒலியளவு (Volume)"
                />
              </div>

              {/* Expand Full Player Button */}
              <button
                onClick={handleOpenPlayer}
                className="p-1.5 text-[#86EFAC] hover:text-white transition-colors"
                title="முழுத்திரை பிளேயர் (Full Player)"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Collapse Mini-Player Bar Button */}
              <button
                onClick={toggleCollapse}
                className="p-1.5 text-[#86EFAC] hover:text-white transition-colors"
                title="பிளேயரைச் சுருக்கு (Collapse Player)"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* 3. Full Screen Player Modal (z-50) */}
      {isFullPlayerOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <PremiumFullPlayer onMinimize={closeFullPlayer} />
        </div>
      )}
    </>
  );
};

export default AudioPlayer;
