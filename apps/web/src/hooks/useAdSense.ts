import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ADS_RUNTIME_CONFIG,
  ADSENSE_SCRIPT_SRC,
  isExcludedAdRoute,
} from '../config/ads.config';
import {
  getAdConsent,
  subscribeAdConsent,
  type AdConsentState,
} from '../services/consent';

let scriptLoadPromise: Promise<boolean> | null = null;

/**
 * Ensures the Google AdSense script is injected and loaded at most once,
 * asynchronously, and never in development mode unless explicitly testing.
 */
export function ensureAdSenseScriptLoaded(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }

  if (ADS_RUNTIME_CONFIG.isDev && !ADS_RUNTIME_CONFIG.testMode) {
    return Promise.resolve(false);
  }

  // Respect consent: default to non-personalized ads until explicit personalized consent
  const consent = getAdConsent();
  const w = window as any;
  w.adsbygoogle = w.adsbygoogle || [];
  w.adsbygoogle.requestNonPersonalizedAds = consent.choice === 'personalized' ? 0 : 1;

  const existingScript = document.querySelector<HTMLScriptElement>(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]',
  );
  if (existingScript) {
    if (existingScript.dataset.loaded === 'true' || Array.isArray(w.adsbygoogle)) {
      return Promise.resolve(true);
    }
    if (scriptLoadPromise) return scriptLoadPromise;
  }

  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    script.id = 'kathaisolli-adsense-script';
    script.async = true;
    script.src = ADSENSE_SCRIPT_SRC;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve(true);
    };
    script.onerror = () => {
      // Ad blocker or network failure: fail gracefully without throwing
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export function useAdSense() {
  const location = useLocation();
  const [consent, setConsent] = useState<AdConsentState>(() => getAdConsent());
  const [scriptReady, setScriptReady] = useState(false);

  const isExcludedRoute = isExcludedAdRoute(location.pathname);
  const canServeAds =
    !isExcludedRoute &&
    consent.choice !== 'unset' &&
    (!ADS_RUNTIME_CONFIG.isDev || ADS_RUNTIME_CONFIG.testMode);

  useEffect(() => {
    return subscribeAdConsent((next) => setConsent(next));
  }, []);

  useEffect(() => {
    if (!canServeAds) return;
    let active = true;
    ensureAdSenseScriptLoaded().then((ok) => {
      if (active) setScriptReady(ok);
    });
    return () => {
      active = false;
    };
  }, [canServeAds]);

  return {
    consent,
    isExcludedRoute,
    canServeAds,
    scriptReady,
    pathname: location.pathname,
  };
}
