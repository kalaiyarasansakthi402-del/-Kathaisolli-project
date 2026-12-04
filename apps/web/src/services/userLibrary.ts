/**
 * Kathaisolli User Library Service
 * Handles saving/removing audiobooks to "My Library", tracking listening progress,
 * and synchronizing between local storage and Firebase / API client.
 */

export interface SavedBookItem {
  id: string;
  slug: string;
  title: string;
  tamilTitle?: string;
  authorName?: string;
  coverImageUrl?: string;
  categoryName?: string;
  language?: string;
  totalEpisodes?: number;
  totalDurationSeconds?: number;
  savedAt: number;
  lastPlayedAt?: number;
  progressSec?: number;
  durationSec?: number;
  lastEpisodeId?: string;
  lastEpisodeTitle?: string;
}

const STORAGE_KEY_PREFIX = 'kathaisolli_saved_books_';
const PROGRESS_KEY_PREFIX = 'kathaisolli_progress_';

const getStorageKey = (userId?: string | null): string => {
  return `${STORAGE_KEY_PREFIX}${userId ? userId : 'local_user'}`;
};

/**
 * Retrieve all saved audiobooks for the current user
 */
export const getSavedBooks = (userId?: string | null): SavedBookItem[] => {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[LibraryService] Failed to read saved books:', err);
    return [];
  }
};

/**
 * Check if a specific audiobook is in the user's saved library
 */
export const isBookSaved = (bookId: string, userId?: string | null): boolean => {
  if (!bookId) return false;
  const books = getSavedBooks(userId);
  return books.some((b) => b.id === bookId || b.slug === bookId);
};

/**
 * Save an audiobook to the user's library
 */
export const saveBook = (
  book: Partial<SavedBookItem> & { id: string },
  userId?: string | null,
  api?: any,
): SavedBookItem[] => {
  const books = getSavedBooks(userId);
  const exists = books.find((b) => b.id === book.id || b.slug === book.id);

  let updated: SavedBookItem[];
  if (exists) {
    updated = books.map((b) =>
      b.id === book.id || b.slug === book.id
        ? { ...b, ...book, savedAt: b.savedAt || Date.now() }
        : b,
    );
  } else {
    const newItem: SavedBookItem = {
      id: book.id,
      slug: book.slug || book.id,
      title: book.title || 'தமிழ் ஆடியோ புத்தகம்',
      tamilTitle: book.tamilTitle,
      authorName: book.authorName || 'கதைசொல்லி',
      coverImageUrl: book.coverImageUrl || '/images/temple-sunset.jpg',
      categoryName: book.categoryName || 'General',
      language: book.language || 'Tamil',
      totalEpisodes: book.totalEpisodes || 1,
      totalDurationSeconds: book.totalDurationSeconds || 0,
      savedAt: Date.now(),
      progressSec: 0,
      durationSec: book.totalDurationSeconds || 0,
    };
    updated = [newItem, ...books];
  }

  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('kathaisolli:library-updated', { detail: { bookId: book.id, action: 'save' } }));
  } catch (err) {
    console.warn('[LibraryService] Failed to write saved books:', err);
  }

  // Sync to API backend if authenticated
  if (api?.library?.addFavorite && userId) {
    api.library.addFavorite(book.id).catch((syncErr: any) => {
      console.warn('[LibraryService] Background favorite sync notice:', syncErr);
    });
  }

  return updated;
};

/**
 * Remove an audiobook from the user's library
 */
export const removeBook = (
  bookId: string,
  userId?: string | null,
  api?: any,
): SavedBookItem[] => {
  const books = getSavedBooks(userId);
  const updated = books.filter((b) => b.id !== bookId && b.slug !== bookId);

  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('kathaisolli:library-updated', { detail: { bookId, action: 'remove' } }));
  } catch (err) {
    console.warn('[LibraryService] Failed to remove saved book:', err);
  }

  // Sync deletion to API backend if authenticated
  if (api?.library?.removeFavorite && userId) {
    api.library.removeFavorite(bookId).catch((syncErr: any) => {
      console.warn('[LibraryService] Background favorite removal notice:', syncErr);
    });
  }

  return updated;
};

/**
 * Toggle save status
 */
export const toggleSaveBook = (
  book: Partial<SavedBookItem> & { id: string },
  userId?: string | null,
  api?: any,
): { isSaved: boolean; books: SavedBookItem[] } => {
  const saved = isBookSaved(book.id, userId);
  if (saved) {
    const books = removeBook(book.id, userId, api);
    return { isSaved: false, books };
  } else {
    const books = saveBook(book, userId, api);
    return { isSaved: true, books };
  }
};

/**
 * Update listening progress for a book and individual chapter.
 * Preserves completion status (90% rule) and tracks the latest listened chapter per story.
 */
export const COMPLETION_THRESHOLD = 0.9;
const STORY_LAST_KEY_PREFIX = 'kathaisolli_story_last_';

export interface EpisodeProgressRecord {
  positionSec: number;
  durationSec: number;
  percent: number;
  isCompleted: boolean;
  lastPlayedAt: number;
  completedAt?: number | null;
}

export interface StoryLastListenedRecord {
  storyId: string;
  episodeId: string;
  episodeTitle?: string;
  positionSec: number;
  durationSec: number;
  lastPlayedAt: number;
}

const getUserScope = (userId?: string | null): string =>
  userId ? String(userId) : 'local_user';

const getEpisodeProgressKey = (episodeId: string, userId?: string | null): string =>
  `${PROGRESS_KEY_PREFIX}${getUserScope(userId)}_${episodeId}`;

const getStoryLastKey = (bookId: string, userId?: string | null): string =>
  `${STORY_LAST_KEY_PREFIX}${getUserScope(userId)}_${bookId}`;

export const updateListeningProgress = (
  bookId: string,
  episodeId: string,
  positionSec: number,
  durationSec: number,
  episodeTitle?: string,
  userId?: string | null,
  forceCompleted = false,
): void => {
  if (!bookId && !episodeId) return;

  const targetEpId = episodeId || bookId;
  const now = Date.now();
  const safePos = Math.max(0, Math.floor(positionSec || 0));

  // 1. Store progress per episode (isolated per user, preserving prior completion)
  try {
    const progressKey = getEpisodeProgressKey(targetEpId, userId);
    const prev = getProgress(targetEpId, userId);
    const effectiveDur = Math.max(0, Math.floor(durationSec || prev?.durationSec || 0));
    const reachedCompletion =
      forceCompleted ||
      (effectiveDur > 0 && safePos >= effectiveDur * COMPLETION_THRESHOLD);
    const isCompleted = Boolean(prev?.isCompleted) || reachedCompletion;
    const completedAt = isCompleted ? prev?.completedAt || now : null;

    localStorage.setItem(
      progressKey,
      JSON.stringify({
        positionSec: safePos,
        durationSec: effectiveDur,
        isCompleted,
        lastPlayedAt: now,
        completedAt,
        timestamp: now,
      }),
    );
  } catch {}

  // 2. Always track latest listened chapter per story (even if story isn't bookmarked)
  if (bookId) {
    try {
      const prevStory = getStoryLastListened(bookId, userId);
      const effectiveDur = Math.max(
        0,
        Math.floor(durationSec || prevStory?.durationSec || 0),
      );
      const record: StoryLastListenedRecord = {
        storyId: bookId,
        episodeId: targetEpId,
        episodeTitle: episodeTitle || prevStory?.episodeTitle,
        positionSec: safePos,
        durationSec: effectiveDur,
        lastPlayedAt: now,
      };
      localStorage.setItem(getStoryLastKey(bookId, userId), JSON.stringify(record));
    } catch {}
  }

  // 3. Update progress in saved books collection if present
  const books = getSavedBooks(userId);
  const target = books.find((b) => b.id === bookId || b.slug === bookId);
  if (target) {
    const updated = books.map((b) => {
      if (b.id === bookId || b.slug === bookId) {
        return {
          ...b,
          progressSec: safePos,
          durationSec: Math.floor(durationSec || b.durationSec || 0),
          lastEpisodeId: targetEpId,
          lastEpisodeTitle: episodeTitle || b.lastEpisodeTitle,
          lastPlayedAt: now,
        };
      }
      return b;
    });

    try {
      localStorage.setItem(getStorageKey(userId), JSON.stringify(updated));
    } catch {}
  }

  try {
    window.dispatchEvent(
      new CustomEvent('kathaisolli:progress-updated', {
        detail: { bookId, episodeId: targetEpId, userId: getUserScope(userId) },
      }),
    );
  } catch {}
};

/**
 * Retrieve progress for a book or episode (user-isolated)
 */
export const getProgress = (
  id: string,
  userId?: string | null,
): EpisodeProgressRecord | null => {
  if (!id) return null;
  try {
    let raw = localStorage.getItem(getEpisodeProgressKey(id, userId));
    if (!raw && !userId) {
      // Legacy guest fallback
      raw = localStorage.getItem(`${PROGRESS_KEY_PREFIX}${id}`);
    }
    if (!raw) return null;
    const data = JSON.parse(raw);
    const pos = Math.max(0, Number(data.positionSec || 0));
    const dur = Math.max(0, Number(data.durationSec || 0));
    const isCompleted =
      Boolean(data.isCompleted) ||
      (dur > 0 && pos >= dur * COMPLETION_THRESHOLD);
    const percent = isCompleted
      ? 100
      : dur > 0
        ? Math.min(99, Math.round((pos / dur) * 100))
        : 0;
    return {
      positionSec: pos,
      durationSec: dur,
      percent,
      isCompleted,
      lastPlayedAt: Number(data.lastPlayedAt || data.timestamp || 0),
      completedAt: data.completedAt || null,
    };
  } catch {
    return null;
  }
};

export const getStoryLastListened = (
  bookId: string,
  userId?: string | null,
): StoryLastListenedRecord | null => {
  if (!bookId) return null;
  try {
    const raw = localStorage.getItem(getStoryLastKey(bookId, userId));
    if (!raw) return null;
    return JSON.parse(raw) as StoryLastListenedRecord;
  } catch {
    return null;
  }
};

export const getChapterStatus = (
  episodeId: string,
  userId?: string | null,
  isCurrentlyActive = false,
): {
  status: 'listened' | 'listening' | 'unlistened';
  positionSec: number;
  durationSec: number;
  percent: number;
  isCompleted: boolean;
  lastPlayedAt: number;
} => {
  const prog = getProgress(episodeId, userId);
  if (prog?.isCompleted) {
    return {
      status: 'listened',
      positionSec: prog.positionSec,
      durationSec: prog.durationSec,
      percent: 100,
      isCompleted: true,
      lastPlayedAt: prog.lastPlayedAt,
    };
  }
  if (isCurrentlyActive || (prog && (prog.positionSec > 0 || prog.lastPlayedAt > 0))) {
    return {
      status: 'listening',
      positionSec: prog?.positionSec || 0,
      durationSec: prog?.durationSec || 0,
      percent: prog?.percent || 0,
      isCompleted: false,
      lastPlayedAt: prog?.lastPlayedAt || 0,
    };
  }
  return {
    status: 'unlistened',
    positionSec: 0,
    durationSec: 0,
    percent: 0,
    isCompleted: false,
    lastPlayedAt: 0,
  };
};
