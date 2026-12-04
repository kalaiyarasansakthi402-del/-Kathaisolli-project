export type AdConsentChoice = 'unset' | 'non_personalized' | 'personalized';

export interface AdConsentState {
  choice: AdConsentChoice;
  updatedAt: string | null;
}

const CONSENT_STORAGE_KEY = 'kathaisolli_ad_consent_v1';
const CONSENT_EVENT_NAME = 'kathaisolli:consent-updated';

export function getAdConsent(): AdConsentState {
  if (typeof window === 'undefined') {
    return { choice: 'unset', updatedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return { choice: 'unset', updatedAt: null };
    const parsed = JSON.parse(raw) as Partial<AdConsentState>;
    if (
      parsed.choice === 'personalized' ||
      parsed.choice === 'non_personalized' ||
      parsed.choice === 'unset'
    ) {
      return {
        choice: parsed.choice,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      };
    }
  } catch {
    // Ignore malformed storage values
  }
  return { choice: 'unset', updatedAt: null };
}

export function setAdConsent(choice: AdConsentChoice): AdConsentState {
  const next: AdConsentState = {
    choice,
    updatedAt: choice === 'unset' ? null : new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      if (choice === 'unset') {
        window.localStorage.removeItem(CONSENT_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
      }
      // Sync Google AdSense non-personalized flag before any ad request
      const w = window as any;
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.requestNonPersonalizedAds = choice === 'personalized' ? 0 : 1;
      w.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: next }));
    } catch {
      // Ignore storage quota or private mode failures
    }
  }

  return next;
}

export function withdrawAdConsent(): AdConsentState {
  return setAdConsent('unset');
}

export function subscribeAdConsent(listener: (state: AdConsentState) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(getAdConsent());
  window.addEventListener(CONSENT_EVENT_NAME, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CONSENT_EVENT_NAME, handler);
    window.removeEventListener('storage', handler);
  };
}
