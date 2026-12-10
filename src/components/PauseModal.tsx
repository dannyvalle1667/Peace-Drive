import React from 'react';
import { CameraView } from '../types/game';

interface PauseModalProps {
  view: CameraView;
  distanceKm: number;
  onResume: () => void;
  onToggleView: () => void;
  onOpenCustomize: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  view,
  distanceKm,
  onResume,
  onToggleView,
  onOpenCustomize,
  onExitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#090c12]/65 p-4">
      <div className="w-full max-w-sm bg-[#12161f] border border-white/14 rounded-2xl p-6 shadow-2xl">
        <h2 className="font-display text-xl font-semibold text-slate-100">Drive Paused</h2>
        <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
          Distance cruised · {distanceKm.toFixed(1)} km
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-lg bg-[#f5b963] hover:bg-[#f7c57b] text-[#11151d] font-display font-semibold text-sm transition-colors cursor-pointer"
          >
            Resume Drive
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleView();
              onResume();
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1a202c] hover:bg-[#232b3b] text-slate-100 border border-white/10 text-sm font-medium transition-colors cursor-pointer"
          >
            Switch to {view === 'HORIZONTAL' ? 'In-Car View' : 'Exterior View'}
          </button>

          <button
            type="button"
            onClick={() => {
              onResume();
              onOpenCustomize();
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1a202c] hover:bg-[#232b3b] text-slate-100 border border-white/10 text-sm font-medium transition-colors cursor-pointer"
          >
            Customize Car & Sky
          </button>

          <button
            type="button"
            onClick={onExitToTitle}
            className="w-full py-2 px-4 rounded-lg text-slate-400 hover:text-slate-200 text-xs font-medium transition-colors cursor-pointer mt-1"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
