import React, { useEffect, useRef, useState } from 'react';
import {
  ADS_RUNTIME_CONFIG,
  ADSENSE_PUBLISHER_ID,
  isValidAdSlotId,
} from '../../config/ads.config';
import { useAdSense } from '../../hooks/useAdSense';

export interface AdSenseProps {
  slotId: string;
  format?: 'auto' | 'rectangle' | 'horizontal' | 'fluid';
  fullWidthResponsive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const AdSense: React.FC<AdSenseProps> = ({
  slotId,
  format = 'auto',
  fullWidthResponsive = true,
  className = '',
  style,
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const initializedRef = useRef(false);
  const [hasError, setHasError] = useState(false);
  const { canServeAds, scriptReady, consent } = useAdSense();

  const validSlot = isValidAdSlotId(slotId);

  useEffect(() => {
    initializedRef.current = false;
    setHasError(false);
  }, [slotId, consent.choice]);

  useEffect(() => {
    if (!validSlot || !canServeAds || !scriptReady || initializedRef.current) {
      return;
    }

    const insEl = insRef.current;
    if (!insEl) return;

    // Guard against duplicate AdSense initialization on the same <ins> element
    if (insEl.getAttribute('data-adsbygoogle-status')) {
      initializedRef.current = true;
      return;
    }

    try {
      const w = window as any;
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.requestNonPersonalizedAds = consent.choice === 'personalized' ? 0 : 1;
      w.adsbygoogle.push({});
      initializedRef.current = true;
    } catch {
      // Ad blocker or duplicate push error: fail silently without breaking UI or audio
      setHasError(true);
    }
  }, [validSlot, canServeAds, scriptReady, consent.choice]);

  if (!validSlot || !canServeAds || hasError) {
    return null;
  }

  return (
    <ins
      ref={insRef}
      className={`adsbygoogle block overflow-hidden ${className}`}
      style={{ display: 'block', ...style }}
      data-ad-client={ADSENSE_PUBLISHER_ID}
      data-ad-slot={slotId.trim()}
      data-ad-format={format}
      data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
      data-adtest={ADS_RUNTIME_CONFIG.testMode ? 'on' : undefined}
    />
  );
};

export default AdSense;
