import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  BookOpen,
  Layers,
  AlertCircle,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { StoryCard } from '../components/StoryCard';
import { EmptyState } from '../components/EmptyState';
import { StoryGridSkeleton } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { AdSenseContainer } from '../components/ads/AdSenseContainer';

export interface CategoryTab {
  id: string;
  name: string;
  tamilName?: string;
  storyCount?: number;
  icon: React.ReactNode;
}

const INITIAL_VISIBLE_STORIES = 6;
const LOAD_MORE_STEP = 6;

const normalizeWheelDelta = (delta: number, deltaMode: number, pageSize: number): number => {
  if (deltaMode === 1) return delta * 32;
  if (deltaMode === 2) return delta * pageSize;
  return delta;
};

interface CategoryScrollButtonProps {
  direction: 'left' | 'right';
  disabled: boolean;
  onClick: () => void;
}

const CategoryScrollButton: React.FC<CategoryScrollButtonProps> = ({
  direction,
  disabled,
  onClick,
}) => {
  const label = direction === 'left' ? 'Scroll categories left' : 'Scroll categories right';
  const Icon = direction === 'left' ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`shrink-0 flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] dark:focus-visible:ring-[#A7F3D0] ${
        disabled
          ? 'bg-white/60 dark:bg-[#073224]/40 border-[#E3DCBA]/70 dark:border-[#0F4738]/50 text-stone-300 dark:text-stone-600 cursor-not-allowed opacity-50 shadow-none'
          : 'bg-white dark:bg-[#073224] border-[#DDD5C0] dark:border-[#0F4738] text-[#064E3B] dark:text-[#A7F3D0] hover:bg-[#064E3B] hover:text-white hover:border-[#064E3B] dark:hover:bg-[#10B981] dark:hover:text-[#03261C] dark:hover:border-[#10B981] shadow-sm hover:shadow-md hover:scale-105 active:scale-95 cursor-pointer'
      }`}
    >
      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
    </button>
  );
};

export const CategoriesPage: React.FC = () => {
  const { api } = useAuth();
  const { currentTrack } = usePlayer();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategory = searchParams.get('category') || 'all';
  const urlSearch = searchParams.get('q') || '';

  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);
  const [searchQuery, setSearchQuery] = useState<string>(urlSearch);
  const [debouncedQuery, setDebouncedQuery] = useState<string>(urlSearch);
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_STORIES);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const wheelTargetRef = useRef<{ target: number; ts: number } | null>(null);
  const arrowTargetRef = useRef<{ target: number; ts: number } | null>(null);

  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(false);

  useEffect(() => {
    const cat = searchParams.get('category') || 'all';
    const q = searchParams.get('q') || '';
    setSelectedCategory(cat);
    if (q !== searchQuery) {
      setSearchQuery(q);
      setDebouncedQuery(q);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset pagination when filter/search changes
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_STORIES);
  }, [selectedCategory, debouncedQuery]);

  const handleSelectCategory = (catId: string) => {
    setSelectedCategory(catId);
    const newParams: Record<string, string> = {};
    if (catId && catId !== 'all') {
      newParams.category = catId;
    }
    if (debouncedQuery.trim()) {
      newParams.q = debouncedQuery.trim();
    }
    setSearchParams(newParams);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    const newParams: Record<string, string> = {};
    if (selectedCategory && selectedCategory !== 'all') {
      newParams.category = selectedCategory;
    }
    if (value.trim()) {
      newParams.q = value.trim();
    }
    setSearchParams(newParams);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    const newParams: Record<string, string> = {};
    if (selectedCategory && selectedCategory !== 'all') {
      newParams.category = selectedCategory;
    }
    setSearchParams(newParams);
  };

  // Live categories from backend database (active categories only)
  const { data: apiCategories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: async () => {
      const res = await api.catalog.getCategories();
      return Array.isArray(res) ? res : [];
    },
    staleTime: 30 * 1000,
    retry: 1,
  });

  // Live published stories from backend database
  const {
    data: apiStoriesData,
    isLoading: isApiLoading,
    isError: isApiError,
    refetch: refetchApi,
  } = useQuery({
    queryKey: ['catalog', 'categories-stories'],
    queryFn: async () => {
      return await api.catalog.search({
        pageSize: 100,
      });
    },
    staleTime: 30 * 1000,
    retry: 1,
  });

  const liveStories = useMemo(() => {
    return (apiStoriesData?.items || []).map((s: any) => ({
      id: s.id,
      slug: s.slug || s.id,
      title: s.title,
      authorName: s.authorName || 'By Anzles Studio',
      coverImageUrl: s.coverImage || s.coverImageUrl || '/images/hero-art.jpg',
      categoryId: s.category?.id || s.categoryId || '',
      categorySlug: (s.category?.slug || s.categoryName || 'general').toLowerCase(),
      categoryName: s.category?.name || s.categoryName || 'General',
      language: typeof s.language === 'string' ? s.language : s.language?.name || 'Tamil',
      totalEpisodes: s.totalEpisodes || 1,
      totalDurationSeconds: s.totalDurationSeconds || s.durationSec || 600,
      firstEpisodeId: s.firstEpisodeId || s.seasons?.[0]?.episodes?.[0]?.id,
      audioUrl:
        s.audioUrl ||
        (s.seasons?.[0]?.episodes?.[0]?.mediaAsset?.objectKey
          ? `https://firebasestorage.googleapis.com/v0/b/vaagai-audio-books-36a4e.appspot.com/o/${encodeURIComponent(
              s.seasons[0].episodes[0].mediaAsset.objectKey,
            )}?alt=media`
          : undefined),
    }));
  }, [apiStoriesData]);

  const storyMatchesCategory = useCallback((story: any, catKey: string) => {
    const normalizedCat = catKey.trim().toLowerCase();
    if (!normalizedCat || normalizedCat === 'all') return true;
    return (
      story.categorySlug === normalizedCat ||
      story.categoryName.toLowerCase() === normalizedCat ||
      String(story.categoryId).toLowerCase() === normalizedCat
    );
  }, []);

  // Build category tabs from ALL active DB categories (including 0-story active categories)
  const categoryTabs = useMemo<CategoryTab[]>(() => {
    const tabs: CategoryTab[] = [
      {
        id: 'all',
        name: 'All Stories',
        tamilName: 'அனைத்து கதைகள்',
        storyCount: liveStories.length,
        icon: <Layers className="w-4 h-4" />,
      },
    ];

    const seen = new Set<string>(['all']);
    for (const cat of apiCategories) {
      if (cat.isActive === false) continue;
      const catId = (cat.slug || cat.name || '').toLowerCase();
      if (!catId || seen.has(catId)) continue;

      const matchingCount = liveStories.filter(
        (story: any) =>
          storyMatchesCategory(story, catId) ||
          storyMatchesCategory(story, cat.name || '') ||
          storyMatchesCategory(story, cat.id || ''),
      ).length;

      seen.add(catId);
      tabs.push({
        id: cat.slug || cat.name,
        name: cat.name,
        storyCount: typeof cat.storyCount === 'number' ? cat.storyCount : matchingCount,
        icon: <BookOpen className="w-4 h-4" />,
      });
    }

    return tabs;
  }, [apiCategories, liveStories, storyMatchesCategory]);

  // Detect if URL/selected category is disabled or does not exist
  const isSelectedCategoryUnavailable = useMemo(() => {
    if (isCategoriesLoading || isApiLoading) return false;
    const normalized = selectedCategory.trim().toLowerCase();
    if (!normalized || normalized === 'all') return false;
    return !categoryTabs.some(
      (t) => t.id.toLowerCase() === normalized || t.name.toLowerCase() === normalized,
    );
  }, [categoryTabs, selectedCategory, isCategoriesLoading, isApiLoading]);

  const updateScrollButtons = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const tolerance = 2;
    const nextCanScrollLeft = scrollLeft > tolerance;
    const nextCanScrollRight = scrollLeft + clientWidth < scrollWidth - tolerance;

    setCanScrollLeft((prev) => (prev !== nextCanScrollLeft ? nextCanScrollLeft : prev));
    setCanScrollRight((prev) => (prev !== nextCanScrollRight ? nextCanScrollRight : prev));
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    let isMounted = true;
    updateScrollButtons();

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (isMounted) updateScrollButtons();
      });
    }

    const handleWheel = (e: WheelEvent) => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 1) return;

      const dx = normalizeWheelDelta(e.deltaX, e.deltaMode, el.clientWidth);
      const dy = normalizeWheelDelta(e.deltaY, e.deltaMode, el.clientWidth);
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX > 0 && absX >= absY) {
        e.preventDefault();
        arrowTargetRef.current = null;
        wheelTargetRef.current = null;
        el.scrollLeft += dx;
        return;
      }

      if (absY > 0) {
        const hasRight = el.scrollLeft < maxScroll - 2;
        const hasLeft = el.scrollLeft > 2;
        if (!((dy > 0 && hasRight) || (dy < 0 && hasLeft))) return;

        e.preventDefault();
        arrowTargetRef.current = null;

        if (absY < 35) {
          wheelTargetRef.current = null;
          el.scrollLeft += dy;
          return;
        }

        const now = Date.now();
        const baseLeft =
          wheelTargetRef.current && now - wheelTargetRef.current.ts < 200
            ? wheelTargetRef.current.target
            : el.scrollLeft;
        let nextTarget = Math.max(0, Math.min(maxScroll, baseLeft + dy));
        if (nextTarget <= 8) nextTarget = 0;
        if (nextTarget >= maxScroll - 8) nextTarget = maxScroll;
        wheelTargetRef.current = { target: nextTarget, ts: now };
        el.scrollTo({ left: nextTarget, behavior: 'smooth' });
      }
    };

    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    el.addEventListener('wheel', handleWheel, { passive: false });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateScrollButtons);
      resizeObserver.observe(el);
    } else {
      window.addEventListener('resize', updateScrollButtons);
    }

    return () => {
      isMounted = false;
      el.removeEventListener('scroll', updateScrollButtons);
      el.removeEventListener('wheel', handleWheel);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', updateScrollButtons);
      }
    };
  }, [updateScrollButtons]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const step = Math.max(180, Math.round(el.clientWidth * 0.7));
    const now = Date.now();
    const baseLeft =
      arrowTargetRef.current && now - arrowTargetRef.current.ts < 450
        ? arrowTargetRef.current.target
        : el.scrollLeft;

    let targetLeft = direction === 'left' ? baseLeft - step : baseLeft + step;
    if (targetLeft <= 12) targetLeft = 0;
    if (targetLeft >= maxScroll - 12) targetLeft = maxScroll;

    wheelTargetRef.current = null;
    arrowTargetRef.current = { target: targetLeft, ts: now };
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      updateScrollButtons();
    });
    return () => cancelAnimationFrame(rafId);
  }, [categoryTabs, updateScrollButtons]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const activeTab = categoryTabs.find(
      (tab) =>
        selectedCategory.toLowerCase() === tab.id.toLowerCase() ||
        selectedCategory.toLowerCase() === tab.name.toLowerCase() ||
        (tab.id === 'all' && (!selectedCategory || selectedCategory === 'all')),
    );
    if (!activeTab) return;

    const activeEl = tabButtonRefs.current.get(activeTab.id);
    if (!activeEl) return;

    const containerRect = container.getBoundingClientRect();
    const buttonRect = activeEl.getBoundingClientRect();
    const edgePadding = 16;

    if (buttonRect.left < containerRect.left + edgePadding) {
      const nextLeft = Math.max(
        0,
        container.scrollLeft + (buttonRect.left - (containerRect.left + edgePadding)),
      );
      arrowTargetRef.current = null;
      container.scrollTo({ left: nextLeft, behavior: 'smooth' });
    } else if (buttonRect.right > containerRect.right - edgePadding) {
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const nextLeft = Math.min(
        maxScroll,
        container.scrollLeft + (buttonRect.right - (containerRect.right - edgePadding)),
      );
      arrowTargetRef.current = null;
      container.scrollTo({ left: nextLeft, behavior: 'smooth' });
    }
  }, [selectedCategory, categoryTabs]);

  const filteredStories = useMemo(() => {
    const normalizedCat = selectedCategory.trim().toLowerCase();
    const query = debouncedQuery.trim().toLowerCase();

    return liveStories.filter((story: any) => {
      if (normalizedCat && normalizedCat !== 'all' && !storyMatchesCategory(story, normalizedCat)) {
        return false;
      }

      if (query) {
        const matchTitle = story.title.toLowerCase().includes(query);
        const matchAuthor = story.authorName.toLowerCase().includes(query);
        const matchCategory = story.categoryName.toLowerCase().includes(query);
        if (!matchTitle && !matchAuthor && !matchCategory) {
          return false;
        }
      }

      return true;
    });
  }, [liveStories, selectedCategory, debouncedQuery, storyMatchesCategory]);

  const visibleStories = useMemo(
    () => filteredStories.slice(0, visibleCount),
    [filteredStories, visibleCount],
  );
  const hasMoreStories = visibleCount < filteredStories.length;

  return (
    <div
      className={`w-full overflow-x-clip py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 bg-[#FAF7EE] dark:bg-[#03261C] text-[#173D2E] dark:text-[#F8F5E9] transition-colors min-h-[80vh] ${
        currentTrack ? 'pb-36 sm:pb-40' : 'pb-16 sm:pb-20'
      }`}
    >
      {/* Header */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-black font-serif text-[#064E3B] dark:text-[#A7F3D0]">
          புத்தக வகைப்பாடுகள் (Categories)
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 mt-1.5 max-w-2xl font-tamil">
          அனைத்து ஒலிப்புத்தகங்களையும் வகை வாரியாக கேட்டு மகிழுங்கள்
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md w-full">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#064E3B]/60 dark:text-emerald-300/60" />
        <input
          type="search"
          value={searchQuery}
          onChange={handleSearchChange}
          placeholder="கதை தலைப்பு அல்லது எழுத்தாளர் பெயர் தேடு..."
          className="w-full pl-10 pr-9 py-2.5 rounded-full bg-white dark:bg-[#073224] border border-[#DDD5C0] dark:border-[#0E4738] focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/20 text-xs sm:text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-400 outline-none transition-all shadow-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Pills Bar (Live Active Categories Only) */}
      <div
        role="region"
        aria-label="Category filters navigation"
        className="relative flex items-center gap-1.5 sm:gap-2.5 w-full min-w-0"
      >
        <CategoryScrollButton
          direction="left"
          disabled={!canScrollLeft}
          onClick={() => scrollCategories('left')}
        />

        <div className="relative flex-1 min-w-0 overflow-hidden">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-6 z-10 bg-gradient-to-r from-[#FAF7EE] dark:from-[#03261C] to-transparent transition-opacity duration-200 ${
              canScrollLeft ? 'opacity-100' : 'opacity-0'
            }`}
          />

          <div
            ref={scrollContainerRef}
            onPointerDown={() => {
              arrowTargetRef.current = null;
              wheelTargetRef.current = null;
            }}
            className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto py-2 px-1.5 scrollbar-none overscroll-x-contain scroll-px-4"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-x',
            }}
          >
            {categoryTabs.map((tab) => {
              const isSelected =
                selectedCategory.toLowerCase() === tab.id.toLowerCase() ||
                selectedCategory.toLowerCase() === tab.name.toLowerCase() ||
                (tab.id === 'all' && (!selectedCategory || selectedCategory === 'all'));

              return (
                <button
                  key={tab.id}
                  type="button"
                  ref={(node) => {
                    if (node) {
                      tabButtonRefs.current.set(tab.id, node);
                    } else {
                      tabButtonRefs.current.delete(tab.id);
                    }
                  }}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectCategory(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all duration-200 flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] dark:focus-visible:ring-[#A7F3D0] focus-visible:ring-offset-1 ${
                    isSelected
                      ? 'bg-[#064E3B] border-[#064E3B] dark:border-[#10B981] text-white shadow-md shadow-emerald-950/20 scale-[1.03]'
                      : 'bg-white dark:bg-[#073224] border-[#E3DCBA] dark:border-[#0F4738] text-stone-700 dark:text-stone-300 shadow-sm hover:border-[#064E3B] hover:text-[#064E3B] dark:hover:border-[#A7F3D0] dark:hover:text-[#A7F3D0] hover:-translate-y-0.5 active:scale-95'
                  }`}
                >
                  <span className={isSelected ? 'text-[#A7F3D0]' : 'text-stone-500 dark:text-stone-400'}>
                    {tab.icon}
                  </span>
                  <span>{tab.name}</span>
                  {tab.tamilName && tab.tamilName !== tab.name && (
                    <span
                      className={`text-[10px] font-tamil font-normal ${
                        isSelected ? 'text-emerald-200' : 'text-stone-400 dark:text-stone-400'
                      }`}
                    >
                      ({tab.tamilName})
                    </span>
                  )}
                  {typeof tab.storyCount === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-[#E8F0E2] dark:bg-[#083325] text-[#064E3B] dark:text-[#A7F3D0]'
                      }`}
                    >
                      {tab.storyCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-0 w-6 z-10 bg-gradient-to-l from-[#FAF7EE] dark:from-[#03261C] to-transparent transition-opacity duration-200 ${
              canScrollRight ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        <CategoryScrollButton
          direction="right"
          disabled={!canScrollRight}
          onClick={() => scrollCategories('right')}
        />
      </div>

      {/* Live API Error Banner */}
      {isApiError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 flex items-center justify-between text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>
              நேரடி தரவுத்தளத்துடன் இணைக்க முடியவில்லை (Unable to load live stories).
            </span>
          </div>
          <button
            type="button"
            onClick={() => refetchApi()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200 font-bold"
            title="Retry"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Story Cards Grid */}
      {isApiLoading || isCategoriesLoading ? (
        <StoryGridSkeleton count={6} />
      ) : isSelectedCategoryUnavailable ? (
        <EmptyState
          title="வகைப்பாடு கிடைக்கவில்லை (Category Unavailable)"
          description={`"${selectedCategory}" என்ற வகைப்பாடு முடக்கப்பட்டுள்ளது அல்லது தற்போது இல்லை.`}
          actionLabel="மேலும் கதைகளைக் காட்டு (Load More Stories)"
          variant="outline"
          onAction={() => handleSelectCategory('all')}
        />
      ) : filteredStories.length === 0 ? (
        <EmptyState
          title="கதைகள் எதுவும் கிடைக்கவில்லை (No Stories Found)"
          description={
            debouncedQuery
              ? `"${debouncedQuery}" என்ற தேடலுக்கு பொருத்தமான கதைகள் இல்லை.`
              : 'தேர்ந்தெடுக்கப்பட்ட வகைப்பாட்டில் வெளியிடப்பட்ட கதைகள் எதுவும் இல்லை.'
          }
          actionLabel="மேலும் கதைகளைக் காட்டு (Load More Stories)"
          variant="outline"
          onAction={() => handleSelectCategory('all')}
        />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {visibleStories.map((story: any) => (
              <StoryCard
                key={story.id}
                id={story.id}
                slug={story.slug}
                title={story.title}
                authorName={story.authorName}
                categoryName={story.categoryName}
                language={story.language}
                totalEpisodes={story.totalEpisodes}
                totalDurationSeconds={story.totalDurationSeconds}
                coverImageUrl={story.coverImageUrl}
                firstEpisodeId={story.firstEpisodeId}
                audioUrl={story.audioUrl}
                vksbin={(story as any).vksbin}
              />
            ))}
          </div>

          {hasMoreStories && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                className="px-6 sm:px-8 py-3 rounded-full bg-[#064E3B] hover:bg-[#166534] text-white font-bold text-xs sm:text-sm shadow-md hover:scale-[1.02] active:scale-95 transition-all"
              >
                மேலும் கதைகளைக் காட்டு (Load More Stories)
              </button>
            </div>
          )}

          <AdSenseContainer placement="categories" />
        </div>
      )}
    </div>
  );
};

export default CategoriesPage;
