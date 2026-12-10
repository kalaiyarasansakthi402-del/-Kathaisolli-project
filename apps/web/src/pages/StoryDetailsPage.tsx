import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Play, Pause, Heart, Bookmark, Clock, Headphones, AlertCircle, RefreshCw, CheckCircle2, Radio, Circle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDuration, resolveVksbin } from '@kathaisolli/shared-utils';
import { usePlayer, type PlayingTrack } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { AdSenseContainer } from '../components/ads/AdSenseContainer';
import { COMPLETE_LIBRARY_CATALOG, type LibraryBook } from '../data/libraryCatalog';
import {
  isBookSaved,
  toggleSaveBook,
  getChapterStatus,
  getStoryLastListened,
  COMPLETION_THRESHOLD,
} from '../services/userLibrary';

export const StoryDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, api } = useAuth();
  const { currentEpisode, isPlaying, currentTime, duration, playEpisode, pause } = usePlayer();
  const queryClient = useQueryClient();
  const [progressTick, setProgressTick] = useState(0);

  useEffect(() => {
    const onProgress = () => setProgressTick((t) => t + 1);
    window.addEventListener('kathaisolli:progress-updated', onProgress);
    return () => window.removeEventListener('kathaisolli:progress-updated', onProgress);
  }, []);

  // Fallback to static catalog if backend API has no match or is unavailable
  const catalogBook = React.useMemo(() => {
    if (!slug) return null;
    const lower = slug.toLowerCase();
    return (
      COMPLETE_LIBRARY_CATALOG.find(
        (b) =>
          b.slug.toLowerCase() === lower ||
          b.id.toLowerCase() === lower ||
          b.folderName.toLowerCase() === lower,
      ) || null
    );
  }, [slug]);

  // Fetch series details from API (optional)
  const {
    data: apiStory,
    isLoading: storyLoading,
    isError: storyError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['catalog', 'series', slug],
    queryFn: () => api.catalog.getSeries(slug || ''),
    enabled: !!slug,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Fetch episodes list
  const { data: seasons = [] } = useQuery({
    queryKey: ['catalog', 'series', slug, 'episodes'],
    queryFn: () => api.catalog.getEpisodes(slug || ''),
    enabled: !!slug,
  });

  // Fetch user favorites if logged in
  const { data: favorites = [] } = useQuery({
    queryKey: ['library', 'favorites'],
    queryFn: () => api.library.getFavorites(),
    enabled: !!user,
  });

  const isUuid = (val?: string) =>
    Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

  // Fetch DB-persisted story & chapter progress when authenticated with a UUID story
  const { data: apiStoryProgress } = useQuery({
    queryKey: ['library', 'story-progress', apiStory?.id, user?.id],
    queryFn: async () => {
      try {
        return await api.library.getStoryProgress(apiStory!.id);
      } catch {
        return null;
      }
    },
    enabled: Boolean(user && isUuid(apiStory?.id)),
    staleTime: 15 * 1000,
    retry: false,
  });

  const story = React.useMemo(() => {
    if (apiStory) return apiStory;
    if (!catalogBook) return null;
    return {
      id: catalogBook.id,
      slug: catalogBook.slug,
      title: catalogBook.tamilTitle ? `${catalogBook.tamilTitle} (${catalogBook.title})` : catalogBook.title,
      authorName: catalogBook.authorName,
      narratorName: catalogBook.narratorName,
      coverImage: catalogBook.coverImageUrl,
      shortDescription: catalogBook.description,
      fullDescription: catalogBook.description,
      category: { name: catalogBook.category },
      language: {
        name: catalogBook.language === 'Tamil' ? 'தமிழ்' : catalogBook.language,
        nativeName: catalogBook.language === 'Tamil' ? 'தமிழ்' : 'English',
      },
      tags: [catalogBook.category, catalogBook.language] as string[],
      seasons: [
        {
          id: 'season-1',
          number: 1,
          title: 'அத்தியாயங்கள் (Chapters)',
          episodes: catalogBook.chapters.map((ch) => ({
            id: ch.id,
            episodeNumber: ch.number,
            title: ch.tamilTitle ? `${ch.tamilTitle} (${ch.title})` : ch.title,
            durationSec: ch.durationSeconds,
            audioUrl: ch.audioUrl,
          })),
        },
      ],
    };
  }, [apiStory, catalogBook]);

  const isFavorited = !!story && favorites.some((f: any) => f.seriesId === story.id || f.id === story.id);
  const [isSavedLocally, setIsSavedLocally] = useState(() => isBookSaved(slug || '', user?.id));

  useEffect(() => {
    if (story) {
      setIsSavedLocally(isBookSaved(story.id, user?.id) || isBookSaved(story.slug, user?.id));
    }
  }, [story, user?.id]);

  const isSaved = isSavedLocally || isFavorited;

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (!story) return;
      if (isFavorited) {
        await api.library.removeFavorite(story.id);
      } else {
        await api.library.addFavorite(story.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library', 'favorites'] });
    },
  });

  const handleToggleLibrary = () => {
    if (!story) return;
    const res = toggleSaveBook(
      {
        id: story.id,
        slug: story.slug || slug || story.id,
        title: story.title,
        authorName: story.authorName || undefined,
        coverImageUrl: story.coverImage || undefined,
        categoryName: story.category?.name || undefined,
        language: story.language?.name || undefined,
        totalEpisodes: allEpisodes.length,
        totalDurationSeconds: allEpisodes.reduce((acc: number, ep: any) => acc + (ep.durationSec || 0), 0),
      },
      user?.id,
      api,
    );
    setIsSavedLocally(res.isSaved);
    if (user) {
      favoriteMutation.mutate();
    }
  };

  // Flatten all episodes across seasons
  const allEpisodes = story?.seasons
    ? story.seasons.flatMap((s: any) => s.episodes || [])
    : seasons.flatMap((s: any) => s.episodes || []);

  const firstEpisode = allEpisodes[0];
  const isCurrentStoryPlaying = !!story && currentEpisode?.seriesId === story.id && isPlaying;

  // Compute unified per-chapter status & story summary (DB + localStorage + live PlayerContext)
  const storyProgressSummary = React.useMemo(() => {
    const apiEpMap = new Map<string, any>(
      (apiStoryProgress?.episodes || []).map((e: any) => [e.episodeId, e]),
    );

    let completedCount = 0;
    let listeningCount = 0;
    let unlistenedCount = 0;

    const episodesWithStatus = allEpisodes.map((ep: any) => {
      const isLiveActive =
        currentEpisode?.episodeId === ep.id || currentEpisode?.id === ep.id;
      const localStat = getChapterStatus(ep.id, user?.id, isLiveActive);
      const apiStat = apiEpMap.get(ep.id);

      const dur = Math.max(
        0,
        (isLiveActive && duration > 0 ? Math.floor(duration) : 0) ||
          localStat.durationSec ||
          apiStat?.durationSec ||
          ep.durationSec ||
          0,
      );

      const pos = isLiveActive
        ? Math.floor(currentTime)
        : Math.max(localStat.positionSec || 0, apiStat?.positionSec || 0);

      const isCompleted =
        Boolean(localStat.isCompleted) ||
        Boolean(apiStat?.isCompleted) ||
        (dur > 0 && pos >= dur * COMPLETION_THRESHOLD);

      const hasStarted =
        isLiveActive ||
        localStat.status === 'listening' ||
        apiStat?.status === 'listening' ||
        pos > 0;

      const status: 'listened' | 'listening' | 'unlistened' = isCompleted
        ? 'listened'
        : hasStarted
          ? 'listening'
          : 'unlistened';

      if (status === 'listened') completedCount++;
      else if (status === 'listening') listeningCount++;
      else unlistenedCount++;

      const percent = isCompleted
        ? 100
        : dur > 0
          ? Math.min(99, Math.round((pos / dur) * 100))
          : 0;

      const lastPlayedAt = Math.max(
        localStat.lastPlayedAt || 0,
        apiStat?.lastPlayedAt ? new Date(apiStat.lastPlayedAt).getTime() : 0,
        isLiveActive ? Date.now() : 0,
      );

      return {
        ...ep,
        progressStatus: status,
        positionSec: pos,
        durationSec: dur,
        progressPercent: percent,
        isCompleted,
        lastPlayedAt,
      };
    });

    // Determine latest listened chapter
    const localLast = story ? getStoryLastListened(story.id, user?.id) : null;
    let lastListenedEpisode: any = null;

    if (
      currentEpisode &&
      story &&
      (currentEpisode.seriesId === story.id ||
        episodesWithStatus.some((e: any) => e.id === currentEpisode.episodeId))
    ) {
      lastListenedEpisode =
        episodesWithStatus.find((e: any) => e.id === currentEpisode.episodeId) || null;
    }

    if (!lastListenedEpisode && localLast) {
      lastListenedEpisode =
        episodesWithStatus.find((e: any) => e.id === localLast.episodeId) || null;
    }

    if (!lastListenedEpisode && apiStoryProgress?.lastListenedEpisode) {
      lastListenedEpisode =
        episodesWithStatus.find(
          (e: any) => e.id === apiStoryProgress.lastListenedEpisode?.episodeId,
        ) || null;
    }

    if (!lastListenedEpisode) {
      const sortedPlayed = episodesWithStatus
        .filter((e: any) => e.lastPlayedAt > 0)
        .sort((a: any, b: any) => b.lastPlayedAt - a.lastPlayedAt);
      lastListenedEpisode = sortedPlayed[0] || null;
    }

    const totalChapters = episodesWithStatus.length;
    const overallProgressPercent =
      totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

    const currentlyListeningEp =
      episodesWithStatus.find(
        (e: any) =>
          (currentEpisode?.episodeId === e.id || currentEpisode?.id === e.id) &&
          !e.isCompleted,
      ) ||
      episodesWithStatus.find((e: any) => e.progressStatus === 'listening') ||
      null;

    return {
      episodesWithStatus,
      totalChapters,
      completedCount,
      listeningCount,
      unlistenedCount,
      overallProgressPercent,
      lastListenedEpisode,
      currentlyListeningEp,
    };
  }, [
    allEpisodes,
    apiStoryProgress,
    currentEpisode,
    currentTime,
    duration,
    story,
    user?.id,
    progressTick,
  ]);

  const buildStoryQueue = (): PlayingTrack[] =>
    allEpisodes.map((item: any) => ({
      id: item.id,
      episodeId: item.id,
      title: item.title,
      seriesId: story!.id,
      seriesTitle: story!.title,
      coverImage: story!.coverImage,
      coverImageUrl: story!.coverImage,
      narratorName: story!.narratorName || undefined,
      durationSec: item.durationSec,
      audioUrl: item.audioUrl,
    }));

  if (storyLoading && !catalogBook) {
    return (
      <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 animate-pulse">
        <div className="h-72 rounded-3xl bg-emerald-100/40 dark:bg-emerald-900/20" />
        <div className="h-48 rounded-3xl bg-emerald-100/40 dark:bg-emerald-900/20" />
      </div>
    );
  }

  if (!story) {
    return (
      <div className="py-20 px-4 text-center max-w-md mx-auto space-y-4">
        <AlertCircle className="h-12 w-12 text-rose-600 mx-auto" />
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
          கதை கண்டறியப்படவில்லை
        </h2>
        <p className="text-xs text-zinc-500">
          {(error as any)?.message || 'கோரப்பட்ட கதை கிடைக்கவில்லை அல்லது நீக்கப்பட்டுள்ளது.'}
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={() => refetch()}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-semibold text-sm hover:bg-emerald-600"
          >
            மீண்டும் முயற்சி செய்
          </button>
          <Link
            to="/categories"
            className="px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            கதைகளை உலாவு
          </Link>
        </div>
      </div>
    );
  }

  const coverUrl = story.coverImage || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Story Hero Header */}
      <div className="bg-white dark:bg-[#14231E] p-6 sm:p-10 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-8">
        {/* Story Cover Art Thumbnail */}
        {coverUrl && (
          <div className="w-52 h-52 sm:w-64 sm:h-64 flex-shrink-0 rounded-2xl overflow-hidden shadow-xl border-2 border-emerald-900/10 bg-emerald-950">
            <img
              src={coverUrl}
              alt={story.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/3.png';
              }}
            />
          </div>
        )}

        <div className="flex-1 space-y-6 w-full">
          {/* Top Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {story.category?.name && (
              <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                {story.category.name}
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-xs font-semibold">
              {story.language?.nativeName || story.language?.name || 'தமிழ்'}
            </span>
          </div>

          {/* Story Metadata */}
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-5xl font-extrabold text-zinc-900 dark:text-zinc-100 font-serif leading-tight">
              {story.title}
            </h1>

            <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm text-zinc-600 dark:text-zinc-300">
              {story.authorName && (
                <div>
                  <span className="text-zinc-400">எழுத்தாளர்:</span>{' '}
                  <strong className="text-zinc-900 dark:text-zinc-100 font-serif">{story.authorName}</strong>
                </div>
              )}
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 font-mono text-xs font-bold text-[#064E3B] dark:text-[#A7F3D0]">
                VKSBIN : {resolveVksbin((story as any).vksbin, story.id || story.slug)}
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="flex items-center gap-1 font-semibold">
                <Headphones className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                {allEpisodes.length} அத்தியாயங்கள்
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                {Math.round(allEpisodes.reduce((acc: number, ep: any) => acc + (ep.durationSec || 0), 0) / 60)} நிமிடங்கள்
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {firstEpisode && (
                <button
                  onClick={() => {
                    if (isCurrentStoryPlaying) {
                      pause();
                    } else {
                      const storyQueue: PlayingTrack[] = allEpisodes.map((ep: any) => ({
                        id: ep.id,
                        episodeId: ep.id,
                        title: ep.title,
                        seriesId: story.id,
                        seriesTitle: story.title,
                        coverImage: story.coverImage,
                        coverImageUrl: story.coverImage,
                        narratorName: story.narratorName || undefined,
                        durationSec: ep.durationSec,
                        audioUrl: ep.audioUrl,
                      }));
                      playEpisode(
                        {
                          episodeId: firstEpisode.id,
                          title: firstEpisode.title,
                          seriesId: story.id,
                          seriesTitle: story.title,
                          coverImage: story.coverImage,
                          narratorName: story.narratorName || undefined,
                          durationSec: firstEpisode.durationSec,
                          audioUrl: firstEpisode.audioUrl,
                        },
                        story.id,
                        storyQueue,
                        0,
                      );
                    }
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-5 sm:px-6 py-3.5 text-sm sm:text-base shadow-lg shadow-emerald-900/20 transition-all hover:scale-[1.02]"
                >
                  {isCurrentStoryPlaying ? (
                    <>
                      <Pause className="h-5 w-5 fill-current" />
                      <span>நிறுத்து (Pause)</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 fill-current" />
                      <span>முதல் அத்தியாயம் கேள் (Play Ep 1)</span>
                    </>
                  )}
                </button>
              )}

              {/* Save to My Library Button */}
              <button
                onClick={handleToggleLibrary}
                aria-label={isSaved ? 'Remove from My Library' : 'Save to My Library'}
                title={isSaved ? 'சேமிக்கப்பட்டது (Saved to My Library)' : 'நூலகத்தில் சேமி (Save to My Library)'}
                className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border font-bold text-sm transition-all shadow-sm active:scale-95 ${
                  isSaved
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Bookmark className={`h-5 w-5 ${isSaved ? 'fill-current text-emerald-600 dark:text-emerald-400' : ''}`} />
                <span>{isSaved ? 'சேமிக்கப்பட்டது (Saved)' : 'நூலகத்தில் சேமி (Save)'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Story Synopsis */}
      <div className="bg-white dark:bg-[#14231E] p-6 sm:p-8 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 font-serif">
          கதைச் சுருக்கம் (About This Story)
        </h2>
        <p className="text-zinc-700 dark:text-zinc-300 text-base leading-relaxed">
          {story.fullDescription || story.shortDescription || 'தமிழ் ஆடியோ கதை அனுபவம்.'}
        </p>

        {story.tags && story.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {story.tags.map((tag: string) => (
              <span
                key={tag}
                className="text-xs px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/50"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Episodes List & Listening Progress Summary */}
      <div className="bg-white dark:bg-[#14231E] p-5 sm:p-8 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 font-serif">
            அத்தியாயங்கள் ({allEpisodes.length} Episodes)
          </h2>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full shrink-0">
            {storyProgressSummary.completedCount} / {storyProgressSummary.totalChapters} கேட்டது ({storyProgressSummary.overallProgressPercent}%)
          </span>
        </div>

        {/* Last Listened / Continue Listening Summary Card */}
        {storyProgressSummary.totalChapters > 0 && (
          <div className="rounded-2xl bg-[#FAF7EE] dark:bg-[#083325] border border-[#E3DCBA] dark:border-[#124835] p-4 sm:p-5 space-y-4">
            {storyProgressSummary.lastListenedEpisode && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E3DCBA]/70 dark:border-[#124835]">
                <div className="space-y-1 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#064E3B] dark:text-[#A7F3D0]">
                    கடைசியாகக் கேட்ட அத்தியாயம் (Last Listened)
                  </span>
                  <p className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white truncate font-tamil">
                    {storyProgressSummary.lastListenedEpisode.title}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-300 font-mono">
                    {formatDuration(storyProgressSummary.lastListenedEpisode.positionSec)} /{' '}
                    {formatDuration(storyProgressSummary.lastListenedEpisode.durationSec || 0)} (
                    {storyProgressSummary.lastListenedEpisode.progressPercent}%)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const targetEp = storyProgressSummary.lastListenedEpisode;
                    const idx = allEpisodes.findIndex((e: any) => e.id === targetEp.id);
                    const queue = buildStoryQueue();
                    playEpisode(
                      queue[idx >= 0 ? idx : 0],
                      story.id,
                      queue,
                      idx >= 0 ? idx : 0,
                    );
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#166534] text-white text-xs font-bold shadow-sm transition-all shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>தொடர்ந்து கேள் (Resume from saved position)</span>
                </button>
              </div>
            )}

            {/* 3 Status Counters + Currently Listening */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
              <div className="rounded-xl bg-emerald-50 dark:bg-[#04261B] border border-emerald-200/70 dark:border-[#145642] p-2.5">
                <p className="text-base sm:text-lg font-black text-[#064E3B] dark:text-[#00C878]">
                  {storyProgressSummary.completedCount}
                </p>
                <p className="text-[11px] font-bold text-emerald-800 dark:text-[#A7F3D0]">
                  கேட்டது (Listened)
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50/60 dark:bg-[#04261B] border border-emerald-200/50 dark:border-[#145642] p-2.5">
                <p className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-300">
                  {storyProgressSummary.listeningCount}
                </p>
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  தொடர்கிறது (Listening)
                </p>
              </div>
              <div className="rounded-xl bg-zinc-100/80 dark:bg-[#04261B] border border-zinc-200/80 dark:border-[#145642] p-2.5">
                <p className="text-base sm:text-lg font-black text-zinc-600 dark:text-zinc-300">
                  {storyProgressSummary.unlistenedCount}
                </p>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                  கேட்காதது (Unlistened)
                </p>
              </div>
            </div>

            {storyProgressSummary.currentlyListeningEp && (
              <p className="text-xs font-medium text-[#064E3B] dark:text-[#A7F3D0] font-tamil">
                தற்போது கேட்பது (Currently Listening):{' '}
                <strong className="font-bold">{storyProgressSummary.currentlyListeningEp.title}</strong>
              </p>
            )}

            {/* Overall Story Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                <span>
                  {storyProgressSummary.completedCount} of {storyProgressSummary.totalChapters} chapters completed
                </span>
                <span className="font-bold text-[#064E3B] dark:text-[#00C878]">
                  {storyProgressSummary.overallProgressPercent}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-emerald-100 dark:bg-[#032419] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#064E3B] dark:bg-[#00C878] transition-all duration-300"
                  style={{ width: `${storyProgressSummary.overallProgressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        <div className="divide-y divide-emerald-50 dark:divide-emerald-900/30">
          {storyProgressSummary.episodesWithStatus.map((ep: any, epIndex: number) => {
            const isThisEpisodePlaying = (currentEpisode?.episodeId === ep.id || currentEpisode?.id === ep.id) && isPlaying;

            return (
              <div
                key={ep.id}
                className="py-4 flex items-center justify-between gap-3 sm:gap-4 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 px-2 sm:px-3 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <button
                    onClick={() => {
                      if (isThisEpisodePlaying) {
                        pause();
                      } else {
                        const storyQueue = buildStoryQueue();
                        playEpisode(
                          storyQueue[epIndex],
                          story.id,
                          storyQueue,
                          epIndex,
                        );
                      }
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white hover:bg-emerald-600 transition-colors shadow-sm"
                    aria-label={
                      isThisEpisodePlaying
                        ? `Pause ${ep.title}`
                        : ep.progressStatus === 'listening'
                          ? `Resume ${ep.title}`
                          : `Play ${ep.title}`
                    }
                  >
                    {isThisEpisodePlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        பகுதி {ep.episodeNumber}
                      </span>
                      {ep.progressStatus === 'listened' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/60 text-[#064E3B] dark:text-[#A7F3D0]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-[#00C878]" />
                          கேட்டது (Listened)
                        </span>
                      ) : ep.progressStatus === 'listening' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300">
                          <Radio className="w-3 h-3 text-emerald-600 dark:text-[#00C878]" />
                          தொடர்கிறது (Listening) · {ep.progressPercent}%
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                          <Circle className="w-2.5 h-2.5" />
                          கேட்காதது (Unlistened)
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base truncate">
                      {ep.title}
                    </h3>
                    {ep.progressStatus === 'listening' && ep.durationSec > 0 && (
                      <div className="max-w-xs space-y-0.5">
                        <div className="w-full h-1 rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#064E3B] dark:bg-[#00C878]"
                            style={{ width: `${Math.max(2, ep.progressPercent)}%` }}
                          />
                        </div>
                        <p className="text-[10px] font-mono text-zinc-400">
                          {formatDuration(ep.positionSec)} / {formatDuration(ep.durationSec)}
                        </p>
                      </div>
                    )}
                    {ep.description && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                        {ep.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-zinc-400 shrink-0 font-mono">
                  <span>{formatDuration(ep.durationSec || 0)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AdSenseContainer placement="storyDetails" />
    </div>
  );
};
