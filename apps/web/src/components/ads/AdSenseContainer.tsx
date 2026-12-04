import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  AD_PLACEMENTS,
  isPlacementEnabled,
  type AdPlacementKey,
} from '../../config/ads.config';
import { useAdSense } from '../../hooks/useAdSense';
import { AdSense } from './AdSense';

export interface AdSenseContainerProps {
  placement: AdPlacementKey;
  className?: string;
}

/**
 * Responsive, layout-safe container for Google AdSense Display Ads.
 * Renders nothing when the slot ID is unconfigured, on excluded routes,
 * in development mode (unless test mode is enabled), or before consent choice.
 * Never interferes with audio playback controls.
 */
export const AdSenseContainer: React.FC<AdSenseContainerProps> = ({
  placement,
  className = '',
}) => {
  const location = useLocation();
  const { canServeAds } = useAdSense();

  const config = AD_PLACEMENTS[placement];
  const enabled = isPlacementEnabled(placement, location.pathname);

  if (!enabled || !canServeAds || !config) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full my-6 px-3 sm:px-0 ${className}`}
    >
      <div className="max-w-4xl mx-auto rounded-2xl border border-[#E3DCBA]/80 dark:border-[#124835] bg-white/70 dark:bg-[#073224]/60 p-3 sm:p-4 shadow-sm overflow-hidden">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-400 text-center mb-2">
          {config.label}
        </p>
        <div
          className="w-full overflow-hidden flex items-center justify-center"
          style={{ minHeight: `${config.minHeightPx}px` }}
        >
          <AdSense
            slotId={config.slotId}
            format={config.format}
            fullWidthResponsive={config.fullWidthResponsive}
            className="w-full"
          />
        </div>
      </div>
    </aside>
  );
};

export default AdSenseContainer;
