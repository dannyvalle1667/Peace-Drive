import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenCustomize: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onOpenCustomize }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none">
      {/* Upper calm negative-space hero lockup */}
      <div className="max-w-xl pt-4 md:pt-8 pointer-events-auto">
        <svg
          viewBox="0 0 360 74"
          className="w-72 md:w-96 h-auto text-[#f8fafc] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
          aria-label="Driftline"
          role="img"
        >
          {/* Minimal horizon road emblem */}
          <path
            d="M4 54 Q 26 42, 48 54"
            fill="none"
            stroke="#f5b963"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="4"
            y1="61"
            x2="48"
            y2="61"
            stroke="rgba(248,250,252,0.45)"
            strokeWidth="1.5"
            strokeDasharray="6 5"
          />
          <text
            x="62"
            y="52"
            fill="currentColor"
            fontFamily="Outfit, sans-serif"
            fontWeight="600"
            fontSize="44"
            letterSpacing="-0.02em"
          >
            Driftline
          </text>
        </svg>

        <p className="mt-2 text-sm md:text-base text-slate-200/90 max-w-md leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
          An endless coastal highway with changing skies, lo-fi radio, and nowhere you need to be.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="px-6 py-3 rounded-lg bg-[#f5b963] hover:bg-[#f7c57b] active:scale-[0.98] text-[#11151d] font-display font-semibold text-sm tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
          >
            Start Drive
          </button>

          <button
            type="button"
            onClick={onOpenCustomize}
            className="px-5 py-3 rounded-lg bg-[#141923]/90 hover:bg-[#1c2331] text-slate-100 border border-white/15 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Customize Car
          </button>
        </div>
      </div>

      {/* Bottom single-line flat control hint */}
      <div className="flex items-center justify-between text-xs text-slate-200/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
        <p className="font-mono-tabular tracking-tight">
          W / ↑ Gas · S / ↓ Brake · A / D Steer · V Cockpit View · R Radio · Esc Pause
        </p>
      </div>
    </div>
  );
};
