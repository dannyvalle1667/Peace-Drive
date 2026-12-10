import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pause,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Gauge,
  ChevronDown,
} from 'lucide-react';
import {
  CameraView,
  HudSnapshot,
  MirrorConfig,
  RADIO_STATIONS,
} from '../types/game';

interface GameHudProps {
  hud: HudSnapshot;
  view: CameraView;
  stationIndex: number;
  radioEnabled: boolean;
  radioVolume: number;
  radioDeckOpen: boolean;
  isMuted: boolean;
  activeMirrorEdit: 'rearView' | 'sideLeft' | null;
  mirrorConfig: MirrorConfig;
  onToggleView: () => void;
  onOpenCustomize: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onPrevStation: () => void;
  onNextStation: () => void;
  onSelectStation: (idx: number) => void;
  onToggleRadio: () => void;
  onToggleRadioDeck: () => void;
  onChangeRadioVolume: (vol: number) => void;
  onToggleCruise: () => void;
  onSelectMirror: (m: 'rearView' | 'sideLeft' | null) => void;
  onNudgeMirror: (m: 'rearView' | 'sideLeft', dPan: number, dTilt: number) => void;
  onResetMirrors: () => void;
  onPedalChange: (pedal: 'gas' | 'brake', pressed: boolean) => void;
  onSteerButtonChange: (dir: 'left' | 'right', pressed: boolean) => void;
}

function formatClock(hour24: number): string {
  const h = Math.floor(((hour24 % 24) + 24) % 24);
  const m = Math.floor((hour24 - Math.floor(hour24)) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  view,
  stationIndex,
  radioEnabled,
  radioVolume,
  radioDeckOpen,
  isMuted,
  activeMirrorEdit,
  mirrorConfig,
  onToggleView,
  onOpenCustomize,
  onToggleMute,
  onPause,
  onPrevStation,
  onNextStation,
  onSelectStation,
  onToggleRadio,
  onToggleRadioDeck,
  onChangeRadioVolume,
  onToggleCruise,
  onSelectMirror,
  onNudgeMirror,
  onResetMirrors,
  onPedalChange,
  onSteerButtonChange,
}) => {
  const station = RADIO_STATIONS[stationIndex];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Unboxed clean telemetry */}
        <div className="pointer-events-auto flex flex-col gap-0.5 text-slate-100 drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-2xl md:text-3xl font-semibold tracking-tight">
              {Math.round(hud.speedKmh)}
            </span>
            <span className="text-xs text-slate-300 font-medium">km/h</span>
            {hud.cruiseControl && (
              <span className="text-xs text-[#f5b963] font-medium ml-1">· Cruise</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200/90 font-mono-tabular">
            <span>{formatClock(hud.timeOfDay)}</span>
            <span aria-hidden="true">·</span>
            <span>{hud.phaseLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{hud.sceneLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{hud.weatherLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{hud.distanceKm.toFixed(1)} km</span>
          </div>
        </div>

        {/* Top-Right: Radio Tuner & Compact Action Cluster */}
        <div className="pointer-events-auto relative flex flex-wrap items-center justify-end gap-2">
          {/* Compact FM Radio Tuner */}
          <div className="flex items-center bg-[#12161f]/92 border border-white/12 rounded-lg px-1.5 py-1 text-xs">
            <button
              type="button"
              onClick={onToggleRadio}
              title={radioEnabled ? 'Turn radio off' : 'Turn radio on'}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                radioEnabled ? 'text-[#f5b963] hover:bg-white/5' : 'text-slate-400 hover:bg-white/5'
              }`}
              aria-label={radioEnabled ? 'Turn radio off' : 'Turn radio on'}
            >
              <Radio className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onPrevStation}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Previous station"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleRadioDeck}
              className="flex items-center justify-center gap-1 px-2 min-w-[154px] text-center whitespace-nowrap hover:text-white cursor-pointer"
              aria-expanded={radioDeckOpen}
              title="Open radio station selector"
            >
              <span className="font-mono-tabular text-[#f5b963] font-medium">
                {station.freq}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-100 font-medium">{station.name}</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${radioDeckOpen ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onNextStation}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Next station"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleView}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#12161f]/92 hover:bg-[#1c2230] border border-white/12 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5 text-[#f5b963]" />
            <span>{view === 'HORIZONTAL' ? 'In-Car View' : 'Exterior View'}</span>
          </button>

          {view === 'COCKPIT' && (
            <button
              type="button"
              onClick={() => onSelectMirror(activeMirrorEdit ? null : 'rearView')}
              className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeMirrorEdit
                  ? 'bg-[#f5b963] text-[#11151d] border-[#f5b963]'
                  : 'bg-[#12161f]/92 hover:bg-[#1c2230] text-slate-100 border-white/12'
              }`}
            >
              Adjust Mirrors
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCustomize}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#12161f]/92 hover:bg-[#1c2230] border border-white/12 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Customize</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-[#12161f]/92 hover:bg-[#1c2230] border border-white/12 text-slate-200 transition-colors cursor-pointer"
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="p-2 rounded-lg bg-[#12161f]/92 hover:bg-[#1c2230] border border-white/12 text-slate-200 transition-colors cursor-pointer"
            aria-label="Pause"
            title="Pause (Esc)"
          >
            <Pause className="w-4 h-4" />
          </button>

          {/* Expandable Lo-Fi Radio Station Deck */}
          {radioDeckOpen && (
            <div className="absolute top-12 right-0 w-76 bg-[#11151d] border border-white/14 rounded-xl p-3.5 shadow-2xl z-30 text-xs">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-display font-semibold text-slate-100">
                  Lo-Fi FM Tuner
                </span>
                <button
                  type="button"
                  onClick={onToggleRadio}
                  className={`px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer ${
                    radioEnabled
                      ? 'border-[#f5b963]/50 text-[#f5b963]'
                      : 'border-white/15 text-slate-400'
                  }`}
                >
                  {radioEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="space-y-1.5 mb-3">
                {RADIO_STATIONS.map((st, idx) => {
                  const active = idx === stationIndex;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStation(idx)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#f5b963] bg-[#f5b963]/10'
                          : 'border-white/8 bg-[#171c26] hover:border-white/20'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-medium text-slate-100 truncate">{st.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{st.subtitle}</div>
                      </div>
                      <span className="font-mono-tabular text-[#f5b963] shrink-0">{st.freq}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 pt-2 border-t border-white/10 text-slate-300">
                <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={radioVolume}
                  onChange={(e) => onChangeRadioVolume(parseFloat(e.target.value))}
                  className="w-full accent-[#f5b963] cursor-pointer"
                  aria-label="Radio volume"
                />
                <span className="font-mono-tabular text-[11px] text-slate-400 w-8 text-right">
                  {Math.round(radioVolume * 100)}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Perimeter Row */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Cockpit Mirror Adjuster (above) + Steering Controls */}
        <div className="pointer-events-auto flex flex-col items-start gap-3">
          {view === 'COCKPIT' && activeMirrorEdit && (
            <div className="bg-[#12161f]/95 border border-white/14 rounded-xl p-3 text-xs text-slate-200 w-64 shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-slate-100">Mirror Adjustment</span>
                <button
                  type="button"
                  onClick={onResetMirrors}
                  className="flex items-center gap-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Center</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0b0e14] rounded-lg mb-3">
                <button
                  type="button"
                  onClick={() => onSelectMirror('rearView')}
                  className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    activeMirrorEdit === 'rearView'
                      ? 'bg-[#f5b963] text-[#11151d]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Rear-View
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMirror('sideLeft')}
                  className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    activeMirrorEdit === 'sideLeft'
                      ? 'bg-[#f5b963] text-[#11151d]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Side Mirror
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="grid grid-cols-3 gap-1 w-28">
                  <div />
                  <button
                    type="button"
                    onClick={() => onNudgeMirror(activeMirrorEdit, 0, -0.18)}
                    className="p-2 rounded bg-[#1d2432] hover:bg-[#2a3346] flex items-center justify-center cursor-pointer"
                    aria-label="Tilt mirror up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => onNudgeMirror(activeMirrorEdit, -0.18, 0)}
                    className="p-2 rounded bg-[#1d2432] hover:bg-[#2a3346] flex items-center justify-center cursor-pointer"
                    aria-label="Pan mirror left"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeMirror(activeMirrorEdit, 0, 0.18)}
                    className="p-2 rounded bg-[#1d2432] hover:bg-[#2a3346] flex items-center justify-center cursor-pointer"
                    aria-label="Tilt mirror down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeMirror(activeMirrorEdit, 0.18, 0)}
                    className="p-2 rounded bg-[#1d2432] hover:bg-[#2a3346] flex items-center justify-center cursor-pointer"
                    aria-label="Pan mirror right"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-[11px] text-slate-400 font-mono-tabular leading-relaxed">
                  <div>
                    Pan: {(mirrorConfig[activeMirrorEdit].pan * 100).toFixed(0)}%
                  </div>
                  <div>
                    Tilt: {(mirrorConfig[activeMirrorEdit].tilt * 100).toFixed(0)}%
                  </div>
                  <div className="text-slate-500 mt-1">Or drag mirror</div>
                </div>
              </div>
            </div>
          )}

          {/* Left-Side Steering Controls */}
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-[11px] text-slate-300/80 font-medium pl-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
              Steer
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => onSteerButtonChange('left', true)}
                onPointerUp={() => onSteerButtonChange('left', false)}
                onPointerLeave={() => onSteerButtonChange('left', false)}
                onPointerCancel={() => onSteerButtonChange('left', false)}
                className={`w-14 h-14 rounded-xl border flex items-center justify-center transition-colors cursor-pointer touch-none ${
                  hud.steerAmount < -0.1
                    ? 'bg-[#2a3344] border-[#f5b963] text-[#f5b963]'
                    : 'bg-[#12161f]/92 border-white/14 text-slate-200 hover:bg-[#1c2230]'
                }`}
                aria-label="Steer Left"
                title="Steer Left (A / ←)"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onPointerDown={() => onSteerButtonChange('right', true)}
                onPointerUp={() => onSteerButtonChange('right', false)}
                onPointerLeave={() => onSteerButtonChange('right', false)}
                onPointerCancel={() => onSteerButtonChange('right', false)}
                className={`w-14 h-14 rounded-xl border flex items-center justify-center transition-colors cursor-pointer touch-none ${
                  hud.steerAmount > 0.1
                    ? 'bg-[#2a3344] border-[#f5b963] text-[#f5b963]'
                    : 'bg-[#12161f]/92 border-white/14 text-slate-200 hover:bg-[#1c2230]'
                }`}
                aria-label="Steer Right"
                title="Steer Right (D / →)"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom-Right: Cruise Lock and Tactile Brake & Gas Pedals */}
        <div className="pointer-events-auto flex items-end gap-3">
          <button
            type="button"
            onClick={onToggleCruise}
            title="Toggle Cruise Control (K)"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mb-1 ${
              hud.cruiseControl
                ? 'bg-[#f5b963] text-[#11151d] border-[#f5b963]'
                : 'bg-[#12161f]/90 hover:bg-[#1c2230] text-slate-200 border-white/12'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Cruise</span>
          </button>

          <button
            type="button"
            onPointerDown={() => onPedalChange('brake', true)}
            onPointerUp={() => onPedalChange('brake', false)}
            onPointerLeave={() => onPedalChange('brake', false)}
            onPointerCancel={() => onPedalChange('brake', false)}
            aria-label="Brake pedal"
            title="Brake (S / ↓ / Space)"
            style={{
              transform: `scale(${1 - hud.brakeAmount * 0.06}) translateY(${hud.brakeAmount * 5}px)`,
            }}
            className={`relative w-16 h-20 rounded-xl border flex flex-col items-center justify-between p-2 transition-transform duration-75 cursor-pointer touch-none select-none ${
              hud.brakeAmount > 0.08
                ? 'bg-[#281b20] border-rose-400/70'
                : 'bg-[#141923]/95 border-white/15 hover:border-white/25'
            }`}
          >
            <div className="w-full space-y-1.5 opacity-45">
              <div className="h-1 bg-slate-300 rounded-full" />
              <div className="h-1 bg-slate-300 rounded-full" />
              <div className="h-1 bg-slate-300 rounded-full" />
            </div>
            <span className="text-[11px] font-medium text-slate-200 tracking-wide">
              Brake
            </span>
          </button>

          <button
            type="button"
            onPointerDown={() => onPedalChange('gas', true)}
            onPointerUp={() => onPedalChange('gas', false)}
            onPointerLeave={() => onPedalChange('gas', false)}
            onPointerCancel={() => onPedalChange('gas', false)}
            aria-label="Gas pedal"
            title="Accelerate (W / ↑)"
            style={{
              transform: `scale(${1 - hud.throttleAmount * 0.06}) translateY(${hud.throttleAmount * 6}px)`,
            }}
            className={`relative w-14 h-28 rounded-xl border flex flex-col items-center justify-between p-2 transition-transform duration-75 cursor-pointer touch-none select-none ${
              hud.throttleAmount > 0.08
                ? 'bg-[#252116] border-[#f5b963]'
                : 'bg-[#141923]/95 border-white/15 hover:border-white/25'
            }`}
          >
            <div className="w-full space-y-2 opacity-45">
              <div className="h-1 bg-slate-300 rounded-full" />
              <div className="h-1 bg-slate-300 rounded-full" />
              <div className="h-1 bg-slate-300 rounded-full" />
              <div className="h-1 bg-slate-300 rounded-full" />
              <div className="h-1 bg-slate-300 rounded-full" />
            </div>
            <span className="text-[11px] font-medium text-[#f5b963] tracking-wide">
              Gas
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
