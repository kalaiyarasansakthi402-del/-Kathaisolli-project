import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { isExcludedAdRoute } from '../../config/ads.config';
import {
  getAdConsent,
  setAdConsent,
  subscribeAdConsent,
  type AdConsentState,
} from '../../services/consent';
import { usePlayer } from '../../context/PlayerContext';

export const ConsentBanner: React.FC = () => {
  const location = useLocation();
  const { currentTrack } = usePlayer();
  const [consent, setConsent] = useState<AdConsentState>(() => getAdConsent());

  useEffect(() => {
    return subscribeAdConsent((next) => setConsent(next));
  }, []);

  // Do not show on excluded routes (auth, admin, player, sensitive settings)
  if (isExcludedAdRoute(location.pathname)) {
    return null;
  }

  // Hide once user has made an explicit choice
  if (consent.choice !== 'unset') {
    return null;
  }

  // Lift banner above the mini-player dock if audio is currently active
  const bottomOffsetClass = currentTrack ? 'bottom-20 sm:bottom-24' : 'bottom-4';

  return (
    <aside
      role="dialog"
      aria-label="Privacy and Advertisement Consent"
      className={`fixed left-3 right-3 sm:left-6 sm:right-6 ${bottomOffsetClass} z-40 max-w-3xl mx-auto rounded-2xl bg-[#FAF7EE] dark:bg-[#073224] border-2 border-[#064E3B]/25 dark:border-[#10B981]/30 shadow-2xl p-4 sm:p-5 text-[#173D2E] dark:text-[#F8F5E9]`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#E8F0E2] dark:bg-[#064E3B] text-[#064E3B] dark:text-[#A7F3D0] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
            <p className="font-bold text-[#064E3B] dark:text-[#A7F3D0]">
              Privacy &amp; Ad Preferences
            </p>
            <p className="text-[#173D2E]/85 dark:text-stone-300">
              Kathaisolli uses essential storage for audiobook playback and Google AdSense to keep stories free. Choose whether to allow personalized ads or continue with non-personalized ads. See our{' '}
              <Link to="/privacy" className="underline font-semibold text-[#064E3B] dark:text-[#A7F3D0]">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAdConsent('non_personalized')}
            className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl border border-[#064E3B]/30 dark:border-[#A7F3D0]/30 bg-white dark:bg-[#03261C] text-[#064E3B] dark:text-[#A7F3D0] text-xs font-bold hover:bg-[#E8F0E2] dark:hover:bg-[#0B3D2E] transition-colors whitespace-nowrap"
          >
            Non-Personalized Only
          </button>
          <button
            type="button"
            onClick={() => setAdConsent('personalized')}
            className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#166534] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            Accept Personalized Ads
          </button>
        </div>
      </div>
    </aside>
  );
};

export default ConsentBanner;
