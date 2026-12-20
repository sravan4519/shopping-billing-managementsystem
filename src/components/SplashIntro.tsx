import React, { useEffect, useState } from 'react';
import { AppLanguage } from '../types/shop';

interface SplashIntroProps {
  language: AppLanguage;
  onFinish: () => void;
}

const SPLASH_COPY: Record<AppLanguage, { tagline: string; skip: string }> = {
  en: {
    tagline: 'Simple Billing, Stock & Profit',
    skip: 'Skip',
  },
  te: {
    tagline: 'సులభమైన బిల్లింగ్, స్టాక్ & లాభం',
    skip: 'దాటవేయి',
  },
  hi: {
    tagline: 'आसान बिलिंग, स्टॉक और मुनाफ़ा',
    skip: 'छोड़ें',
  },
};

export const SplashIntro: React.FC<SplashIntroProps> = ({ language, onFinish }) => {
  const [leaving, setLeaving] = useState(false);
  const copy = SPLASH_COPY[language];

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickExit = window.setTimeout(() => onFinish(), 220);
      return () => window.clearTimeout(quickExit);
    }

    const leaveTimer = window.setTimeout(() => setLeaving(true), 1520);
    const doneTimer = window.setTimeout(() => onFinish(), 1840);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => onFinish(), 200);
  };

  return (
    <div
      role="dialog"
      aria-label="DukanSmart"
      className={`ds-splash-overlay ${leaving ? 'ds-splash-leaving' : ''} fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#FFFFFF] to-[#F4F6F8] px-6 select-none`}
    >
      <div className="flex flex-col items-center text-center">
        {/* Custom Geometric Shop + Receipt Bill SVG Logo Mark */}
        <div className="ds-splash-mark w-20 h-20 rounded-2xl bg-[#0F766E] flex items-center justify-center border border-[#0D6B63]">
          <svg
            viewBox="0 0 64 64"
            className="w-12 h-12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Geometric receipt / storefront outline */}
            <path
              className="ds-splash-draw"
              pathLength={100}
              d="M15 24V49C15 50.6569 16.3431 52 18 52H46C47.6569 52 49 50.6569 49 49V24"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Minimal angled shop awning roofline */}
            <path
              className="ds-splash-draw"
              pathLength={100}
              d="M11 23L16.5 12H47.5L53 23C53 25.7614 50.7614 28 48 28C45.2386 28 43 25.7614 43 23C43 25.7614 40.7614 28 38 28C35.2386 28 33 25.7614 33 23C33 25.7614 30.7614 28 28 28C25.2386 28 23 25.7614 23 23C23 25.7614 20.7614 28 18 28C15.2386 28 11 25.7614 11 23Z"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Clean bill / ledger lines inside */}
            <path
              className="ds-splash-draw-delay"
              pathLength={100}
              d="M23 36H41"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              className="ds-splash-draw-delay"
              pathLength={100}
              d="M23 43.5H34"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Bold Brand Wordmark */}
        <h1 className="ds-splash-wordmark mt-6 text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
          DukanSmart
        </h1>

        <p className="ds-splash-tagline mt-1.5 text-sm font-medium text-[#4B5563]">
          {copy.tagline}
        </p>

        {/* Thin Deep Teal Progress Line */}
        <div className="mt-7 w-40 h-[2px] rounded-full bg-[#D1D5DB]/70 overflow-hidden">
          <div className="ds-splash-progress-fill h-full w-full bg-[#0F766E] rounded-full" />
        </div>
      </div>

      {/* Subtle Skip Affordance */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-8 text-xs font-medium text-[#6B7280] hover:text-[#111827] transition-colors px-3 py-1.5 rounded-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
      >
        {copy.skip}
      </button>
    </div>
  );
};
