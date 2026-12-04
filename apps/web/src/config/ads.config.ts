export const ADSENSE_PUBLISHER_ID = 'ca-pub-1302734542390686';
export const ADSENSE_SCRIPT_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_PUBLISHER_ID}`;

export type AdPlacementKey =
  | 'home'
  | 'explore'
  | 'categories'
  | 'storyDetails'
  | 'search'
  | 'landing';

export interface AdPlacementConfig {
  key: AdPlacementKey;
  slotId: string;
  format: 'auto' | 'rectangle' | 'horizontal' | 'fluid';
  fullWidthResponsive: boolean;
  minHeightPx: number;
  label: string;
}

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : ({} as Record<string, any>);

export const ADS_RUNTIME_CONFIG = {
  publisherId: ADSENSE_PUBLISHER_ID,
  isDev: Boolean(env.DEV),
  testMode: env.VITE_ADSENSE_TEST_MODE === 'true',
  autoAdsEnabled: env.VITE_ADSENSE_AUTO_ADS === 'true',
};

/**
 * AdSense placements configured via Vite environment variables.
 * Placements without a real numeric Slot ID remain disabled to prevent
 * invalid AdSense requests or empty layout shifts.
 */
export const AD_PLACEMENTS: Record<AdPlacementKey, AdPlacementConfig> = {
  home: {
    key: 'home',
    slotId: String(env.VITE_ADSENSE_SLOT_HOME || '').trim(),
    format: 'auto',
    fullWidthResponsive: true,
    minHeightPx: 90,
    label: 'Sponsored',
  },
  explore: {
    key: 'explore',
    slotId: String(env.VITE_ADSENSE_SLOT_EXPLORE || '').trim(),
    format: 'auto',
    fullWidthResponsive: true,
    minHeightPx: 90,
    label: 'Sponsored',
  },
  categories: {
    key: 'categories',
    slotId: String(env.VITE_ADSENSE_SLOT_CATEGORIES || '').trim(),
    format: 'auto',
    fullWidthResponsive: true,
    minHeightPx: 90,
    label: 'Sponsored',
  },
  storyDetails: {
    key: 'storyDetails',
    slotId: String(env.VITE_ADSENSE_SLOT_STORY_DETAILS || '').trim(),
    format: 'auto',
    fullWidthResponsive: true,
    minHeightPx: 100,
    label: 'Sponsored',
  },
  search: {
    key: 'search',
    slotId: String(env.VITE_ADSENSE_SLOT_SEARCH || '').trim(),
    format: 'auto',
    fullWidthResponsive: true,
    minHeightPx: 90,
    label: 'Sponsored',
  },
  landing: {
    key: 'landing',
    slotId: String(env.VITE_ADSENSE_SLOT_LANDING || '').trim(),
    format: 'auto',
    fullWidthResponsive: true,
    minHeightPx: 90,
    label: 'Sponsored',
  },
};

/**
 * Routes where advertisements must NEVER be rendered:
 * auth flows, password reset, admin/moderator portals, protected account pages,
 * and dedicated audio playback screen.
 */
export const EXCLUDED_AD_ROUTE_PREFIXES = [
  '/login',
  '/register',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth',
  '/admin',
  '/my-library',
  '/library',
  '/favorites',
  '/history',
  '/playlists',
  '/notifications',
  '/settings',
  '/profile',
  '/player',
  '/story-submissions',
] as const;

export function isExcludedAdRoute(pathname: string): boolean {
  const normalized = pathname.toLowerCase();
  return EXCLUDED_AD_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

export function isValidAdSlotId(slotId: string): boolean {
  return /^\d{6,20}$/.test(slotId.trim());
}

export function isPlacementEnabled(placement: AdPlacementKey, pathname: string): boolean {
  if (isExcludedAdRoute(pathname)) return false;
  if (ADS_RUNTIME_CONFIG.isDev && !ADS_RUNTIME_CONFIG.testMode) return false;
  const config = AD_PLACEMENTS[placement];
  return Boolean(config && isValidAdSlotId(config.slotId));
}
